import { JobCategoryId } from './jobCategories';

export interface DeliverableType {
    id: string;
    label: string;
    categoryId: JobCategoryId;
}

export const DELIVERABLE_TYPES: DeliverableType[] = [
    { id: 'project_brief', label: 'プロジェクト概要書', categoryId: 'planning' },
    { id: 'requirement_doc', label: '要件定義書', categoryId: 'planning' },
    { id: 'data_insight', label: 'データ分析結果', categoryId: 'analysis' },
    { id: 'report_summary', label: 'レポート要約', categoryId: 'analysis' },
    { id: 'marketing_copy', label: 'マーケティングコピー', categoryId: 'writing' },
    { id: 'technical_blog', label: '技術ブログ記事', categoryId: 'writing' },
    { id: 'meeting_minutes', label: '議事録(清書)', categoryId: 'operation' },
    { id: 'task_list', label: 'タスク分解リスト', categoryId: 'operation' },
] as const;
