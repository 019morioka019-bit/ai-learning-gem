# Git設定をリセットして強制プッシュするスクリプト (Final Fix版)
Write-Host "=== Git設定の修復を開始します ==="
$ErrorActionPreference = 'Continue'
git remote remove origin 2>$null
git remote add origin https://github.com/019morioka019-bit/ai-learning-gem.git
git branch -M main
git add .
git commit -m "fix: restore gemini step exports (build fix)"
Write-Host "=== GitHubへ強制送信中... ==="
git push -f origin main
Write-Host "=== 完了しました！Vercelを確認してください ==="
Pause
