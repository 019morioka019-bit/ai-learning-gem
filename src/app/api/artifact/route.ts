import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { runGemini, buildStep3Prompt } from '@/lib/gemini';

function parseBracketedOutput(text: string, keys: string[]) {
    const result: Record<string, string> = {};
    keys.forEach(key => {
        const regex = new RegExp(`【${key}】\\n?([\\s\\S]*?)(?=【|$)`, 'g');
        const match = regex.exec(text);
        if (match) {
            result[key] = match[1].trim();
        }
    });
    return result;
}

export async function POST(req: Request) {
    try {
        const { taskId } = await req.json();

        const existing = await prisma.artifact.findUnique({ where: { task_id: taskId } });
        if (existing) {
            return NextResponse.json({ error: 'Artifact already exists for this task' }, { status: 400 });
        }

        const task = await prisma.task.findUnique({
            where: { id: taskId },
            include: { analysis: true, diagnosis: true }
        });
        if (!task || !task.analysis || !task.diagnosis) throw new Error('Task component missing');

        const diag = task.diagnosis;
        const diagnosisContext = `業務要約：\n${task.analysis.analysis_summary}\n\n主原因：\n${diag.root_cause}\n\n改善ポイント：\n1. ${diag.improvement_1}\n2. ${diag.improvement_2}\n3. ${diag.improvement_3}`;

        // Gemini Step3 プロンプト実行
        const rawOutput = await runGemini(buildStep3Prompt(diagnosisContext));

        const parsed = parseBracketedOutput(rawOutput, ['成果物タイトル', '成果物', '利用前提']);
        const conds = parsed['利用前提']?.split('\n').map(l => l.replace(/^-\s*/, '').trim()).filter(Boolean) || [];

        // artifacts INSERT
        await prisma.artifact.create({
            data: {
                task_id: taskId,
                title: parsed['成果物タイトル'] || '無題の成果物',
                body: parsed['成果物'] || rawOutput,
                usage_condition_1: conds[0] || '',
                usage_condition_2: conds[1] || '',
                usage_condition_3: conds[2] || '',
            },
        });

        // roadmap_progress UPDATE（展開）
        await prisma.roadmapProgress.update({
            where: { task_id: taskId },
            data: { current_phase: '展開' },
        });

        return NextResponse.json({
            artifact_title: parsed['成果物タイトル'],
            artifact_body: parsed['成果物'],
            usage_conditions: conds.slice(0, 3),
            nextPhase: 'COMPLETED'
        });
    } catch (error: any) {
        console.error('Artifact API Error:', error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
