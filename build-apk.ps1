# build-apk.ps1 : construit l'APK de débogage de Varotra
# Utilisation (PowerShell, dossier varotra) :  .\build-apk.ps1

function Verifier($etape) {
  if ($LASTEXITCODE -ne 0) {
    Set-Location $PSScriptRoot
    throw "Échec à l'étape : $etape"
  }
}

Set-Location $PSScriptRoot

Write-Host "1/3 Construction de l'application web..."
npm run build
Verifier "npm run build"

Write-Host "2/3 Synchronisation avec Android..."
npx cap sync android
Verifier "npx cap sync android"

Write-Host "3/3 Construction de l'APK..."
Set-Location "$PSScriptRoot\android"
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$env:ANDROID_SDK_ROOT = $env:ANDROID_HOME
.\gradlew.bat assembleDebug
Verifier "gradlew assembleDebug"
Set-Location $PSScriptRoot

$apk = Join-Path $PSScriptRoot "android\app\build\outputs\apk\debug\app-debug.apk"
Write-Host ""
Write-Host "APK prêt : $apk"