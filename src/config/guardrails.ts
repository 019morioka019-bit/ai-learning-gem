export const GUARDRAILS = {
    maxApiCallsPerTask: 3,
    allowChat: false,
    allowRetry: false,
    showChainOfThought: false,
    maxSummaryLength: 100,
    maxDiagnosisPoints: 3,
} as const;
