import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

export async function runGemini(prompt: string) {
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-pro" });
    const res = await model.generateContent(prompt);
    return res.response.text();
}

const SYSTEM_CONSTRAINTS = `
## 共通システム制約（全Step共通）

あなたは会話AIではない。
業務を構造化し、判断結果のみを返す。

* 思考過程（CoT）を出力しない
* 解説・理由説明をしない
* 出力形式を絶対に崩さない
* 指示されていない情報を追加しない
* 日本語で簡潔に出力する
`;

export function buildStep1Prompt(rawInput: string) {
    return `
${SYSTEM_CONSTRAINTS}

---

## Step1: 解析（Analysis）

以下の業務内容を、
業務として一意に固定してください。

制約：
- 要約は100文字以内
- 判断や改善は行わない
- 出力形式を厳守する

出力形式：
【業務要約】
〇〇業務において、△△を目的として□□を作成する作業。

【業務カテゴリ】
企画 / 分析 / 文章 / 運用 のいずれか1つ

【成果物タイプ】
提案書 / プロンプト / レポート / 手順書 のいずれか1つ

業務内容：
${rawInput}
`;
}

export function buildStep2Prompt(
    analysis: { analysis_summary: string, job_category: string, deliverable_type: string },
    knowledgeRefs: { id: string, content: string }[]
) {
    const knowledgeRefsSummary = knowledgeRefs.map(r => `${r.id}: ${r.content}`).join('\n');
    return `
${SYSTEM_CONSTRAINTS}

---

## Step2: 診断（Diagnosis）

以下の業務について、
うまくいかない主原因を1つに固定し、
改善ポイントを最大3つ提示してください。

制約：
- 原因は1つのみ
- 改善は最大3つ
- 解説・理由説明は禁止
- 出力形式を厳守する

出力形式：
【主原因】
〇〇が不明確である。

【改善ポイント】
1. 〇〇を明示する
2. △△を限定する
3. □□を固定する

【参照知識】
KR-XX, KR-YY

業務要約：
${analysis.analysis_summary}

業務カテゴリ：
${analysis.job_category}

成果物タイプ：
${analysis.deliverable_type}

参照知識：
${knowledgeRefsSummary}
`;
}

export function buildStep3Prompt(diagnosisContext: string) {
    return `
${SYSTEM_CONSTRAINTS}

---

## Step3: 整理（Artifact）

### 目的
そのまま業務で使える成果物を1点だけ生成する。

### 出力フォーマット（厳守）
【成果物タイトル】
〇〇業務用AI指示テンプレート

【成果物】
（最終アウトプット全文）

【利用前提】
- 想定利用者：〇〇
- 入力情報：△△
- 出力用途：□□

---

以下の診断結果をもとに、業務でそのまま使える成果物を1点生成してください。

制約：
- 成果物は1点のみ
- 改善案や注意書きを追加しない
- 出力形式を厳守する

${diagnosisContext}
`;
}
export async function step1Analyze(rawInput: string) {
    const prompt = buildStep1Prompt(rawInput);
    return await runGemini(prompt);
}

export async function step2Diagnose(
    analysis: { analysis_summary: string, job_category: string, deliverable_type: string },
    knowledgeRefs: { id: string, content: string }[]
) {
    const prompt = buildStep2Prompt(analysis, knowledgeRefs);
    return await runGemini(prompt);
}


