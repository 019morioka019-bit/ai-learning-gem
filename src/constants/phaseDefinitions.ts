export type Phase = 'INITIAL' | 'ANALYZED' | 'DIAGNOSED' | 'IMPROVED' | 'COMPLETED';

export const PHASE_DEFINITIONS: Record<Phase, { label: string; nextAction: string }> = {
    INITIAL: { label: '利用: 業務定義中', nextAction: '解析プロセスを実行します' },
    ANALYZED: { label: '活用: 解析完了', nextAction: '診断フェーズへ移行します' },
    DIAGNOSED: { label: '深耕: 診断完了', nextAction: '改善案を確定し、成果物を生成します' },
    IMPROVED: { label: '深耕: 確定済', nextAction: '成果物を持ち出してください' },
    COMPLETED: { label: '展開: 成果物確定', nextAction: '業務への展開が可能です' },
} as const;
