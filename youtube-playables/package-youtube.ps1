$ErrorActionPreference = "Stop"

$repoRoot = Split-Path -Parent $PSScriptRoot
$src = Join-Path $repoRoot "games\floe-keeper"
$stage = Join-Path $repoRoot "release\youtube-stage"
$releaseDir = Join-Path $repoRoot "release"
$buildsDir = Join-Path $repoRoot "builds\youtube"

New-Item -ItemType Directory -Force -Path $releaseDir, $buildsDir | Out-Null
if (Test-Path $stage) { Remove-Item -Recurse -Force $stage }
New-Item -ItemType Directory -Force -Path $stage | Out-Null

# 1. Copy clean HTML5 game files (exclude dev docs/scripts)
Get-ChildItem -Path $src -File | Where-Object {
    $_.Extension -notin @('.md', '.ps1') -and $_.Name -ne 'metadata.template.json'
} | Copy-Item -Destination $stage -Force

# 2. Add YouTube Playables SDK adapter
Copy-Item (Join-Path $PSScriptRoot "yt-playables-adapter.js") (Join-Path $stage "yt-playables-adapter.js") -Force

# 3. Strip CrazyGames SDK and inject official YouTube Playables SDK v1 + adapter first in <head>
$indexPath = Join-Path $stage "index.html"
$html = Get-Content -Path $indexPath -Raw -Encoding UTF8
$html = $html -replace '<script[^>]*crazygames-sdk[^>]*></script>', ''
$ytTags = "<head>`r`n  <script src=`"https://www.youtube.com/game_api/v1`"></script>`r`n  <script src=`"./yt-playables-adapter.js`"></script>"
$html = $html -replace '<head>', $ytTags
Set-Content -Path $indexPath -Value $html -Encoding UTF8 -NoNewline

# 4. Package ZIP with index.html at root
$zipRelease = Join-Path $releaseDir "iceberg-crew-youtube.zip"
$zipTracked = Join-Path $buildsDir "iceberg-crew-youtube.zip"
if (Test-Path $zipRelease) { Remove-Item -Force $zipRelease }
if (Test-Path $zipTracked) { Remove-Item -Force $zipTracked }
Compress-Archive -Path "$stage\*" -DestinationPath $zipRelease -CompressionLevel Optimal
Copy-Item $zipRelease $zipTracked -Force
Remove-Item -Recurse -Force $stage

Write-Host "YouTube Playables build ready:"
Write-Host "  - $zipRelease"
Write-Host "  - $zipTracked"
