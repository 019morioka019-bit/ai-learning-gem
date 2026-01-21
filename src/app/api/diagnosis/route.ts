import { NextResponse } from "next/server";
import { step2Diagnose } from "@/lib/gemini";
import { prisma } from "@/lib/prisma";

function parseStep2Result(text: string) {
    const keys = ['主原因', '改善ポイント', '参照知識'];
    const result: Record<string, string> = {};
    keys.forEach(key => {
        const regex = new RegExp(`【${key}】\\n?([\\s\\S]*?)(?=【|$)`, 'g');
        const match = regex.exec(text);
        if (match) {
            result[key] = match[1].trim();
        }
    });

    const improvements = result['改善ポイント']?.split('\n')
        .map(line => line.replace(/^\d+\.\s*/, '').trim())
        .filter(Boolean) || [];

    const refIds = result['参照知識']?.split(',')
        .map(s => s.trim())
        .filter(Boolean) || [];

    return {
        rootCause: result['主原因'] || "",
        improvements,
        refIds
    };
}

export async function POST(req: Request) {
    try {
        const { taskId } = await req.json();

        // 1. Diagnosis存在確認
        const analysis = await prisma.analysis.findUnique({ where: { task_id: taskId } });
        if (!analysis) {
            return NextResponse.json({ error: "ANALYSIS_NOT_FOUND" }, { status: 400 });
        }

        // 2. 再実行防止
        const existing = await prisma.diagnosis.findUnique({ where: { task_id: taskId } });
        if (existing) {
            return NextResponse.json({ error: "ALREADY_DIAGNOSED" }, { status: 409 });
        }

        // 3. knowledge_ref 自動選択（SQLロジックに準拠）
        const refs = await prisma.knowledgeRef.findMany({
            where: {
                job_category: analysis.job_category,
                deliverable_type: analysis.deliverable_type,
            },
            orderBy: { priority: "asc" },
            take: 3,
        });

        // 4. プロンプト生成と実行
        const result = await step2Diagnose(
            {
                analysis_summary: analysis.analysis_summary,
                job_category: analysis.job_category,
                deliverable_type: analysis.deliverable_type
            },
            refs.map(r => ({ id: r.id, content: r.content || "" }))
        );

        // 5. 結果パース
        const parsed = parseStep2Result(result);

        // 6. DB保存 (diagnoses INSERT)
        const diagnosis = await prisma.diagnosis.create({
            data: {
                task_id: taskId,
                root_cause: parsed.rootCause,
                improvement_1: parsed.improvements[0] || null,
                improvement_2: parsed.improvements[1] || null,
                improvement_3: parsed.improvements[2] || null,
            },
        });

        // 7. 中間テーブル保存
        for (const ref of refs) {
            await prisma.diagnosisKnowledgeRef.create({
                data: {
                    diagnosis_id: diagnosis.id,
                    knowledge_ref_id: ref.id,
                },
            });
        }

        // 8. 現在地更新 (roadmap_progress UPDATE)
        await prisma.roadmapProgress.update({
            where: { task_id: taskId },
            data: { current_phase: "深耕" },
        });

        return NextResponse.json(parsed);
    } catch (error: any) {
        console.error('Diagnosis API Error:', error);
        return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
    }
}
