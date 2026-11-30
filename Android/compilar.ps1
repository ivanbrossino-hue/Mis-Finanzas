# Compila el APK del detector de pagos.
# Las herramientas (JDK 17, Android SDK, Gradle) y TODA la salida de compilación viven en
# %USERPROFILE%\android-dev, fuera de OneDrive, para no sincronizar miles de archivos temporales.
# Uso (desde cualquier carpeta):  powershell -ExecutionPolicy Bypass -File android\compilar.ps1
$ErrorActionPreference = 'Stop'

$base = Join-Path $env:USERPROFILE 'android-dev'
$env:JAVA_HOME = Join-Path $base 'jdk17'
$env:ANDROID_HOME = Join-Path $base 'sdk'
$env:ANDROID_SDK_ROOT = $env:ANDROID_HOME
$env:GRADLE_USER_HOME = Join-Path $base 'gradle-home'
$env:MF_BUILD_DIR = (Join-Path $base 'build') -replace '\\', '/'
$env:Path = (Join-Path $env:JAVA_HOME 'bin') + ';' + $env:Path

Set-Location $PSScriptRoot
$cache = (Join-Path $base 'project-cache') -replace '\\', '/'
& "$PSScriptRoot\gradlew.bat" --project-cache-dir $cache assembleDebug
if ($LASTEXITCODE -ne 0) { throw 'Falló la compilación (mirá los errores de arriba).' }

$apk = Join-Path $base 'build\app\outputs\apk\debug\app-debug.apk'
$salida = Join-Path $PSScriptRoot 'salida'
New-Item -ItemType Directory -Force -Path $salida | Out-Null
Copy-Item $apk (Join-Path $salida 'MisFinanzas.apk') -Force
Write-Host ''
Write-Host "APK listo: $salida\MisFinanzas.apk"
