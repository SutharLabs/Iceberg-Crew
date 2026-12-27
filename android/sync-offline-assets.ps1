# Run before building the debug APK with a local Android SDK and Gradle.
[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$gameRoot = Join-Path (Split-Path -Parent $PSScriptRoot) 'games/floe-keeper'
$androidMain = Join-Path $PSScriptRoot 'app/src/main'
$gameAssets = Join-Path $androidMain 'assets/game'
$launcherResources = Join-Path $androidMain 'res/mipmap-xxxhdpi'

$runtime = @(
    'index.html', 'style.css', 'cut-geometry.js', 'ice-render.js', 'game.js',
    'animal-models-penguin-fox.js', 'animal-models-mammals.js', 'animal-render.js',
    'floe-breakup.js', 'ice-audio.js', 'water-audio.js', 'animal-audio.js',
    'underside-levels.js', 'underside-rules.js', 'underside-render.js', 'underside-material.js', 'underside-volume.js',
    'training.js', 'iceberg-crew-logo.png', 'floe-crew-icon.png', 'missions.json'
)
$indexHtml = [System.IO.File]::ReadAllText((Join-Path $gameRoot 'index.html'))
$sdkTag = '<script\b[^>]*\s+src\s*=\s*(["''])https://sdk\.crazygames\.com/crazygames-sdk-v3\.js\1[^>]*>\s*</script\s*>'
$offlineHtml = $indexHtml -replace $sdkTag, ''
if ($offlineHtml -match 'https://sdk\.crazygames\.com/crazygames-sdk-v3\.js') {
    throw 'The Android entry page still references the CrazyGames SDK.'
}

New-Item -ItemType Directory -Force -Path $gameAssets, $launcherResources | Out-Null
$runtime | Where-Object { $_ -ne 'index.html' } | ForEach-Object {
    Copy-Item -LiteralPath (Join-Path $gameRoot $_) -Destination $gameAssets -Force
}
[System.IO.File]::WriteAllText((Join-Path $gameAssets 'index.html'), $offlineHtml)
Copy-Item -LiteralPath (Join-Path $gameRoot 'floe-crew-icon.png') `
    -Destination (Join-Path $launcherResources 'ic_launcher.png') -Force
