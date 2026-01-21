const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    const refs = [
        {
            title: '企画：MECEによる分解',
            category: 'planning',
            deliverableType: 'project_brief',
            phase: 'ANALYSIS',
            priority: 1,
            content: '全体を漏れなく重複なく分解し、ボトルネックを特定せよ。',
        },
        {
            title: '運用：タスク優先度マトリクス',
            category: 'operation',
            deliverableType: 'task_list',
            phase: 'IMPROVEMENT',
            priority: 1,
            content: '緊急度と重要度で分類し、即座に手を打つべき2割に集中せよ。',
        },
        {
            title: '文章：PREP法',
            category: 'writing',
            deliverableType: 'technical_blog',
            phase: 'FINALIZATION',
            priority: 1,
            content: '結論(P)→理由(R)→具体例(E)→結論(P)の順で構造化せよ。',
        },
    ];

    for (const ref of refs) {
        await prisma.knowledgeRef.upsert({
            where: { id: ref.title }, // 簡易化のためタイトルをID代わりに使用（本来はcuid）
            update: ref,
            create: { ...ref, id: ref.title },
        });
    }

    console.log('Seed data inserted.');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
