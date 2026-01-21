'use server';

import { prisma } from '@/lib/prisma';
import { step1Analyze, step2Diagnose, runGemini, buildStep3Prompt } from '@/lib/gemini';
import { Phase } from '@/constants/phaseDefinitions';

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

export async function processTaskStep(
    taskId: string | null,
    phase: Phase,
    data: any
) {
    if (phase === 'INITIAL') {
        // 1. tasks INSERT (1回のみ、カテゴリ・成果物タイプも初期入力としてセット)
        const task = await prisma.task.create({
            data: {
                user_id: 'default-user',
                session_id: 'default-session',
                raw_input: data.input,
                job_category: data.category,
                deliverable_type: data.deliverableType,
            },
        });

        // 2. roadmap_progress INSERT (利用)
        await prisma.roadmapProgress.create({
            data: {
                task_id: task.id,
                current_phase: '利用',
            },
        });

        // Step1 API 実行
        const rawOutput = await step1Analyze(data.input);
        const parsed = parseBracketedOutput(rawOutput, ['業務要約', '業務カテゴリ', '成果物タイプ']);

        // analyses INSERT
        await prisma.analysis.create({
            data: {
                task_id: task.id,
                analysis_summary: parsed['業務要約'] || rawOutput.slice(0, 100),
                job_category: parsed['業務カテゴリ'] || data.category,
                deliverable_type: parsed['成果物タイプ'] || data.deliverableType,
            },
        });

        // roadmap_progress UPDATE (活用)
        await prisma.roadmapProgress.update({
            where: { task_id: task.id },
            data: { current_phase: '活用' },
        });

        return {
            taskId: task.id,
            analysis_summary: parsed['業務要約'],
            job_category: parsed['業務カテゴリ'],
            deliverable_type: parsed['成果物タイプ'],
            nextPhase: 'ANALYZED' as Phase
        };
    }

    if (phase === 'ANALYZED' && taskId) {
        const task = await prisma.task.findUnique({
            where: { id: taskId },
            include: { analysis: true }
        });
        if (!task || !task.analysis) throw new Error('Task/Analysis not found');

        const knowledgeRefs = await prisma.knowledgeRef.findMany({
            where: { job_category: task.analysis.job_category },
            take: 3,
            orderBy: { priority: 'asc' }
        });

        const rawOutput = await step2Diagnose(
            task.analysis.analysis_summary,
            task.analysis.job_category,
            task.analysis.deliverable_type,
            knowledgeRefs.map(r => `${r.id}: ${r.content}`)
        );

        const parsed = parseBracketedOutput(rawOutput, ['主原因', '改善ポイント', '参照知識']);
        const imps = parsed['改善ポイント']?.split('\n').map(l => l.replace(/^\d+\.\s*/, '').trim()).filter(Boolean) || [];

        // diagnoses INSERT
        const diagnosis = await prisma.diagnosis.create({
            data: {
                task_id: taskId,
                root_cause: parsed['主原因'] || '不明',
                improvement_1: imps[0] || '',
                improvement_2: imps[1] || '',
                improvement_3: imps[2] || '',
            },
        });

        // diagnosis_knowledge_refs INSERT
        const refIds = parsed['参照知識']?.split(',').map(s => s.trim()).filter(Boolean) || [];
        for (const rId of refIds.slice(0, 3)) {
            const kr = await prisma.knowledgeRef.findUnique({ where: { id: rId } });
            if (kr) {
                await prisma.diagnosisKnowledgeRef.create({
                    data: {
                        diagnosis_id: diagnosis.id,
                        knowledge_ref_id: rId,
                    }
                });
            }
        }

        // roadmap_progress UPDATE (深耕)
        await prisma.roadmapProgress.update({
            where: { task_id: taskId },
            data: { current_phase: '深耕' },
        });

        return {
            root_cause: parsed['主原因'],
            improvement_points: imps.slice(0, 3),
            nextPhase: 'DIAGNOSED' as Phase
        };
    }

    if (phase === 'DIAGNOSED' && taskId) {
        return { nextPhase: 'IMPROVED' as Phase };
    }

    if (phase === 'IMPROVED' && taskId) {
        const task = await prisma.task.findUnique({
            where: { id: taskId },
            include: { diagnosis: true }
        });
        if (!task || !task.diagnosis) throw new Error('Task/Diagnosis not found');

        const diag = task.diagnosis;
        const diagnosisContext = `業務要約：\n${task.analysis.analysis_summary}\n\n主原因：\n${diag.root_cause}\n\n改善ポイント：\n1. ${diag.improvement_1}\n2. ${diag.improvement_2}\n3. ${diag.improvement_3}`;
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

        // roadmap_progress UPDATE (展開)
        await prisma.roadmapProgress.update({
            where: { task_id: taskId },
            data: { current_phase: '展開' },
        });

        return {
            artifact_title: parsed['成果物タイトル'],
            artifact_body: parsed['成果物'],
            usage_conditions: conds.slice(0, 3),
            nextPhase: 'COMPLETED' as Phase
        };
    }

    return { nextPhase: phase };
}
