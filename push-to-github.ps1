# Script to push LordsFX to GitHub
# Usage: .\push-to-github.ps1 YOUR_GITHUB_USERNAME

param(
    [Parameter(Mandatory=$true)]
    [string]$GithubUsername
)

Write-Host "🚀 Pushing LordsFX to GitHub..." -ForegroundColor Cyan
Write-Host ""

# Add remote
Write-Host "📡 Adding GitHub remote..." -ForegroundColor Yellow
git remote remove origin 2>$null  # Remove if exists
git remote add origin "https://github.com/$GithubUsername/lordsfx.git"

Write-Host "✅ Remote added: https://github.com/$GithubUsername/lordsfx.git" -ForegroundColor Green
Write-Host ""

# Push to GitHub
Write-Host "⬆️  Pushing to GitHub..." -ForegroundColor Yellow
git push -u origin main

Write-Host ""
Write-Host "✅ Successfully pushed to GitHub!" -ForegroundColor Green
Write-Host "🌐 Repository URL: https://github.com/$GithubUsername/lordsfx" -ForegroundColor Cyan
Write-Host ""
Write-Host "⚠️  If this is a new repository, make sure you created it on GitHub first:" -ForegroundColor Yellow
Write-Host "   https://github.com/new" -ForegroundColor Yellow
