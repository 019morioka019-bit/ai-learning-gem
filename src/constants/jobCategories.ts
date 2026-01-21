export const JOB_CATEGORIES = [
    { id: 'planning', label: '企画', icon: '📝' },
    { id: 'analysis', label: '分析', icon: '📊' },
    { id: 'writing', label: '文章', icon: '✍️' },
    { id: 'operation', label: '運用', icon: '⚙️' },
] as const;

export type JobCategoryId = typeof JOB_CATEGORIES[number]['id'];
