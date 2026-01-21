import { NextResponse } from "next/server";
import { step1Analyze } from "@/lib/gemini";
import { prisma } from "@/lib/prisma";

function parseStep1Result(text: string) {
    const keys = ['業務要約', '業務カテゴリ', '成果物タイプ'];
    const result: Record<string, string> = {};
    keys.forEach(key => {
        const regex = new RegExp(`【${key}】\\n?([\\s\\S]*?)(?=【|$)`, 'g');
        const match = regex.exec(text);
        if (match) {
            result[key] = match[1].trim();
        }
    });
    return {
        summary: result['業務要約'] || "",
        jobCategory: result['業務カテゴリ'] || "",
        deliverableType: result['成果物タイプ'] || "",
    };
}

export async function POST(req: Request) {
    try {
        const { taskId, rawInput } = await req.json();

        if (!rawInput) {
            return NextResponse.json({ error: "EMPTY_INPUT" }, { status: 400 });
        }

        // 再実行防止
        const existing = await prisma.analysis.findUnique({ where: { task_id: taskId } });
        if (existing) {
            return NextResponse.json({ error: "ALREADY_ANALYZED" }, { status: 409 });
        }

        // プロンプト生成と実行
        const result = await step1Analyze(rawInput);

        // 解析結果をパース
        const parsed = parseStep1Result(result);

        // DB保存
        await prisma.analysis.create({
            data: {
                task_id: taskId,
                analysis_summary: parsed.summary,
                job_category: parsed.jobCategory,
                deliverable_type: parsed.deliverableType,
            },
        });

        // 現在地更新
        await prisma.roadmapProgress.upsert({
            where: { task_id: taskId },
            update: { current_phase: "活用" },
            create: { task_id: taskId, current_phase: "活用" },
        });

        return NextResponse.json(parsed);
    } catch (error: any) {
        console.error('Analysis API Error:', error);
        return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
    }
}
