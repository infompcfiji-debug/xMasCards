<#
.SYNOPSIS
  Automated one-command deployment for Ministry of Policing & Communications Greeting Cards.
  Pushes updates to BOTH GitHub (GitHub Pages) and Google Apps Script (GAS via clasp).

.EXAMPLE
  .\deploy-all.ps1
  .\deploy-all.ps1 -Message "Updated Christmas card wording"
  .\deploy-all.ps1 -SkipGAS
#>

param(
  [string]$Message = ("Update greeting cards (" + (Get-Date -Format "yyyy-MM-dd HH:mm") + ")"),
  [switch]$SkipGitHub,
  [switch]$SkipGAS
)

$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$GasDir   = Join-Path $RepoRoot "gas-app"

function Write-Step($text) {
  Write-Host "`n============================================================" -ForegroundColor DarkYellow
  Write-Host "  $text" -ForegroundColor Yellow
  Write-Host "============================================================" -ForegroundColor DarkYellow
}

Set-Location $RepoRoot

# ============================================================
# 1. PUSH TO GITHUB (UPDATES GITHUB PAGES AUTOMATICALLY)
# ============================================================
if (-not $SkipGitHub) {
  Write-Step "1/2 — Pushing to GitHub (infompcfiji-debug/xMasCards)"

  $originUrl = git remote get-url origin 2>$null
  if (-not $originUrl) {
    git remote add origin "https://github.com/infompcfiji-debug/xMasCards.git"
    Write-Host "Added origin: https://github.com/infompcfiji-debug/xMasCards.git" -ForegroundColor Cyan
  }

  git add -A
  $status = git status --porcelain
  if ($status) {
    git commit -m $Message
    Write-Host "Committed changes: $Message" -ForegroundColor Green
  } else {
    Write-Host "No new local changes to commit." -ForegroundColor Gray
  }

  Write-Host "Pushing branch 'main' to GitHub..." -ForegroundColor Cyan
  git push -u origin main
  Write-Host "GitHub push complete! Live site: https://infompcfiji-debug.github.io/xMasCards/" -ForegroundColor Green
}

# ============================================================
# 2. PUSH & DEPLOY TO GOOGLE APPS SCRIPT (VIA CLASP)
# ============================================================
if (-not $SkipGAS) {
  Write-Step "2/2 — Pushing to Google Apps Script (gas-app/)"

  if (-not (Get-Command npx -ErrorAction SilentlyContinue)) {
    Write-Host "Node.js / npx was not found in PATH. Install Node.js to enable automated GAS push." -ForegroundColor Red
    exit 1
  }

  # Check clasp login (~/.clasprc.json)
  $claspRc = Join-Path $env:USERPROFILE ".clasprc.json"
  if (-not (Test-Path $claspRc)) {
    Write-Host "First-time setup: Signing into Google Apps Script (clasp)..." -ForegroundColor Cyan
    Write-Host "Note: Make sure Apps Script API is enabled at https://script.google.com/home/usersettings" -ForegroundColor DarkGray
    npx --yes @google/clasp login
  }

  Set-Location $GasDir

  # Link existing GAS project once via .clasp.json
  $claspJson = Join-Path $GasDir ".clasp.json"
  if (-not (Test-Path $claspJson)) {
    Write-Host "`nFirst-time GAS link needed:" -ForegroundColor Cyan
    Write-Host "  In script.google.com -> Project Settings (gear icon) -> copy 'Script ID'." -ForegroundColor Gray
    $scriptId = Read-Host "Paste your Google Apps Script ID (or press Enter to create a brand-new GAS project)"

    if ([string]::IsNullOrWhiteSpace($scriptId)) {
      Write-Host "Creating a new Google Apps Script project..." -ForegroundColor Cyan
      npx --yes @google/clasp create --type webapp --title "MPC 3D Season's Greeting Cards 2026-2027"
    } else {
      $configObj = @{
        scriptId = $scriptId.Trim()
        rootDir  = $GasDir
      } | ConvertTo-Json
      Set-Content -Path $claspJson -Value $configObj -Encoding UTF8
      Write-Host "Linked to GAS Script ID: $($scriptId.Trim())" -ForegroundColor Green
    }
  }

  Write-Host "Pushing Code.gs, Card3D.html, StaticCards.html, Admin.html, CoatOfArms.html, appsscript.json..." -ForegroundColor Cyan
  npx --yes @google/clasp push --force

  # Update existing Web App deployment if saved, or create a new deployment version
  $deployIdFile = Join-Path $GasDir ".clasp-deployment-id"
  if (Test-Path $deployIdFile) {
    $depId = (Get-Content $deployIdFile -Raw).Trim()
    if ($depId) {
      Write-Host "Updating existing GAS Web App deployment ($depId)..." -ForegroundColor Cyan
      npx --yes @google/clasp deploy -i $depId -d $Message
    }
  } else {
    Write-Host "`nChecking existing GAS deployments..." -ForegroundColor Cyan
    npx --yes @google/clasp deployments
    $depId = Read-Host "Paste your active Web App Deployment ID (starts with AKfycb...) to update in-place, or press Enter to create a new version"
    if ([string]::IsNullOrWhiteSpace($depId)) {
      npx --yes @google/clasp deploy -d $Message
    } else {
      Set-Content -Path $deployIdFile -Value $depId.Trim() -Encoding UTF8
      npx --yes @google/clasp deploy -i $depId.Trim() -d $Message
    }
  }

  Set-Location $RepoRoot
  Write-Host "Google Apps Script push & deploy complete!" -ForegroundColor Green
}

Write-Host "`nAll deployments finished successfully." -ForegroundColor Green
