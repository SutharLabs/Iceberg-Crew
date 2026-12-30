$ErrorActionPreference = "Stop"

$repoRoot = Split-Path -Parent $PSScriptRoot
$src = Join-Path $repoRoot "games\floe-keeper"
$stage = Join-Path $repoRoot "release\facebook-stage"
$releaseDir = Join-Path $repoRoot "release"
$buildsDir = Join-Path $repoRoot "builds\facebook"

New-Item -ItemType Directory -Force -Path $releaseDir, $buildsDir | Out-Null
if (Test-Path $stage) { Remove-Item -Recurse -Force $stage }
New-Item -ItemType Directory -Force -Path $stage | Out-Null

# 1. Copy clean HTML5 game files (exclude dev docs/scripts)
Get-ChildItem -Path $src -File | Where-Object {
    $_.Extension -notin @('.md', '.ps1') -and $_.Name -ne 'metadata.template.json'
} | Copy-Item -Destination $stage -Force

# 2. Add Facebook Instant Games manifest + adapter
Copy-Item (Join-Path $PSScriptRoot "fbapp-config.json") (Join-Path $stage "fbapp-config.json") -Force
Copy-Item (Join-Path $PSScriptRoot "fb-instant-adapter.js") (Join-Path $stage "fb-instant-adapter.js") -Force

# 3. Swap CrazyGames SDK for FBInstant SDK v7.1 + adapter inside index.html
$indexPath = Join-Path $stage "index.html"
$html = Get-Content -Path $indexPath -Raw -Encoding UTF8
$html = $html -replace '<script[^>]*crazygames-sdk[^>]*></script>', ''
$fbTags = "  <script src=`"https://connect.facebook.net/en_US/fbinstant.7.1.js`"></script>`r`n  <script src=`"./fb-instant-adapter.js`"></script>`r`n</head>"
$html = $html -replace '</head>', $fbTags
Set-Content -Path $indexPath -Value $html -Encoding UTF8 -NoNewline

# 4. Package ZIP with index.html and fbapp-config.json at root
$zipRelease = Join-Path $releaseDir "iceberg-crew-facebook.zip"
$zipTracked = Join-Path $buildsDir "iceberg-crew-facebook.zip"
if (Test-Path $zipRelease) { Remove-Item -Force $zipRelease }
if (Test-Path $zipTracked) { Remove-Item -Force $zipTracked }
Compress-Archive -Path "$stage\*" -DestinationPath $zipRelease -CompressionLevel Optimal
Copy-Item $zipRelease $zipTracked -Force
Remove-Item -Recurse -Force $stage

Write-Host "Facebook Instant Games build ready:"
Write-Host "  - $zipRelease"
Write-Host "  - $zipTracked"
