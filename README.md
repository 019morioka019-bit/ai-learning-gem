# AI Learning GEM

AIを「使える人」から、AI活用を「業務として説明・再現・展開できる人」へ。

## 行動制約（絶対ルール）

本プロジェクトは以下の制約を厳守して構築されます。
これらは Antigravity Agent の行動指針であり、逸脱は許されません。

1. **チャットUIの禁止**: 自由な対話を許さず、構造化された入力のみを受け付ける。
2. **再質問の禁止**: 「AIに聞き直す」というUXを排除する。
3. **説明責任の優先**: 「AIが言ったから」ではなく、業務要件に基づく判断基準を提示する。
4. **API制限**: 1業務あたり最大3コール（解析・診断・整理）。
5. **判断の固定化**:
   - `config/guardrails.ts` によるハードリミット。
   - `constants/phaseDefinitions.ts` による進行管理。

## 技術構成

- **Framework**: Next.js 15 (App Router)
- **AI**: Google Gemini API
- **DB**: SQLite (Prisma)
- **Style**: Dark Mode Minimalist (Vanilla CSS + Tailwind)

## 開発状況

詳細は `task.md` を参照してください。
