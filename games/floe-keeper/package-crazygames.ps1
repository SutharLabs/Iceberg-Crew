[CmdletBinding()]
param([switch]$FullLaunch)

$ErrorActionPreference = 'Stop'
$gameRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$releaseRoot = Join-Path (Split-Path -Parent (Split-Path -Parent $gameRoot)) 'release'
$archiveName = if ($FullLaunch) { 'iceberg-crew-crazygames-full-launch.zip' } else { 'iceberg-crew-crazygames.zip' }
$archive = Join-Path $releaseRoot $archiveName
$files = @(
    'index.html', 'style.css', 'cut-geometry.js', 'ice-render.js', 'game.js',
    'animal-models-penguin-fox.js', 'animal-models-mammals.js', 'animal-render.js',
    'floe-breakup.js', 'ice-audio.js', 'water-audio.js', 'animal-audio.js',
    'underside-levels.js', 'underside-rules.js', 'underside-render.js', 'underside-material.js', 'underside-volume.js',
    'training.js', 'iceberg-crew-logo.png', 'floe-crew-icon.png', 'missions.json'
) | ForEach-Object { Join-Path $gameRoot $_ }
$indexHtml = [System.IO.File]::ReadAllText((Join-Path $gameRoot 'index.html'))
$disabledFlag = '{"rewardedAds":false}'
if (!$indexHtml.Contains($disabledFlag)) { throw 'The source entry page must default to Basic Launch with rewarded ads disabled.' }
New-Item -ItemType Directory -Force -Path $releaseRoot | Out-Null
Compress-Archive -LiteralPath $files -DestinationPath $archive -Force
if ($FullLaunch) {
    Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem
    $zip = [System.IO.Compression.ZipFile]::Open($archive, [System.IO.Compression.ZipArchiveMode]::Update)
    try {
        $zip.GetEntry('index.html').Delete()
        $entry = $zip.CreateEntry('index.html', [System.IO.Compression.CompressionLevel]::Optimal)
        $writer = [System.IO.StreamWriter]::new($entry.Open())
        try { $writer.Write($indexHtml.Replace($disabledFlag, '{"rewardedAds":true}')) }
        finally { $writer.Dispose() }
    } finally { $zip.Dispose() }
}
Write-Output "Created $archive"
