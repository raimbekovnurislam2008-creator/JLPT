# N5 Quest — one-command Android project setup for Windows PowerShell.
# From VS Code terminal: npm run android:prepare
param([switch]$OpenStudio)
$ErrorActionPreference = "Stop"
$project = Split-Path -Parent $PSScriptRoot
Set-Location $project

function Invoke-Checked([string]$Executable, [string[]]$ArgsList) {
    & $Executable @ArgsList
    if ($LASTEXITCODE -ne 0) {
        throw "$Executable $($ArgsList -join ' ') failed (exit code $LASTEXITCODE)."
    }
}
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    throw "Node.js not installed. Install Node.js LTS from https://nodejs.org/en/download, reopen VS Code and try again."
}
if (-not (Get-Command npm.cmd -ErrorAction SilentlyContinue)) {
    throw "npm.cmd was not found. Reinstall Node.js LTS and reopen VS Code."
}
if (-not (Test-Path "www\index.html")) { throw "www\index.html not found. Run from the correct N5 Quest folder." }
if (-not (Test-Path "capacitor.config.json")) { throw "capacitor.config.json is missing." }

Write-Host "[1/3] Installing N5 Quest dependencies..." -ForegroundColor Cyan
Invoke-Checked "npm.cmd" @("install")

Write-Host "[2/3] Ensuring native Android project exists..." -ForegroundColor Cyan
if (-not (Test-Path "android\app\src\main\AndroidManifest.xml")) {
    if (Test-Path "android") {
        throw "The android folder exists but has no AndroidManifest.xml. Back it up before removing/recreating it."
    }
    Invoke-Checked "npx.cmd" @("cap", "add", "android")
}

Write-Host "[3/3] Syncing web app and plugins into Android..." -ForegroundColor Cyan
Invoke-Checked "node" @("scripts/prepare-kana-audio.cjs")
Invoke-Checked "node" @("scripts/prepare-word-audio.cjs")
Invoke-Checked "python" @("scripts/prepare-extra-audio.py")
Invoke-Checked "npx.cmd" @("cap", "sync", "android")
Invoke-Checked "node" @("scripts/integrate-android-updater.cjs")
Invoke-Checked "node" @("scripts/integrate-android-icon.cjs")

Write-Host "Android project is ready in: $project\android" -ForegroundColor Green
$studioPaths = @(
    "$env:ProgramFiles\Android\Android Studio\bin\studio64.exe",
    "$env:LOCALAPPDATA\Programs\Android Studio\bin\studio64.exe"
)
$studio = $studioPaths | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $studio) {
    Write-Warning "Android Studio not found at common locations. Install it from https://developer.android.com/studio"
    Write-Host "After installation use: npm run android:open"
} elseif ($OpenStudio) {
    & $studio "$project\android"
} else {
    Write-Host "Next: npm run android:open" -ForegroundColor Yellow
}
