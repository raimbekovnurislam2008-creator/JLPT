# N5 Quest — build debug APK on Windows after installing Android Studio / Android SDK.
$ErrorActionPreference = "Stop"
$project = Split-Path -Parent $PSScriptRoot
Set-Location $project

if (-not (Test-Path "android\gradlew.bat")) {
    throw "Android project is missing. Run npm run android:prepare first."
}
if (-not (Test-Path "www\index.html")) { throw "Missing web app at www\index.html." }

& npx.cmd cap sync android
if ($LASTEXITCODE -ne 0) { throw "Capacitor sync failed." }
& node scripts/integrate-android-updater.cjs
if ($LASTEXITCODE -ne 0) { throw "Native updater integration failed." }
& node scripts/integrate-android-icon.cjs
if ($LASTEXITCODE -ne 0) { throw "Launcher icon integration failed." }

Push-Location "android"
try {
    & ".\gradlew.bat" assembleDebug
    if ($LASTEXITCODE -ne 0) { throw "Gradle build failed. Check Android Studio SDK and JDK settings." }
} finally { Pop-Location }

$apk = Join-Path $project "android\app\build\outputs\apk\debug\app-debug.apk"
if (Test-Path $apk) {
    Write-Host "APK CREATED: $apk" -ForegroundColor Green
} else { throw "Build completed but app-debug.apk was not found." }
