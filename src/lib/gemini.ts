// src/lib/gemini.ts
import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

const model = genAI.getGenerativeModel({
    model: "gemini-1.5-pro",
});

async function run(prompt: string): Promise<string> {
    const result = await model.generateContent(prompt);
    return result.response.text();
}

/**
 * Step 1: Analyze
 */
export async function step1Analyze(input: string): Promise<string> {
    return run(`
あなたは業務分析AIです。
以下の業務内容を分析してください。

【業務内容】
${input}

出力は簡潔な日本語で。
`);
}

/**
 * Step 2: Diagnose
 */
export async function step2Diagnose(analysis: string): Promise<string> {
    return run(`
以下は業務分析結果です。
これを元に課題・論点を診断してください。

【分析結果】
${analysis}

箇条書きで出力してください。
`);
}

/**
 * Step 3: Finalize
 */
export async function step3Finalize(diagnosis: string): Promise<string> {
    return run(`
以下は診断結果です。
これを元に、最終的な成果物を作成してください。

【診断結果】
${diagnosis}

業務でそのまま使える形式で出力してください。
`);
}
