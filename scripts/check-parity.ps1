$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$cfg = Get-Content (Join-Path $root 'shared/game-config.json') -Raw | ConvertFrom-Json
$webJs = Get-Content (Join-Path $root 'games/floe-keeper/game.js') -Raw
$rbxLevels = Get-Content (Join-Path $root 'roblox/src/Shared/Levels.luau') -Raw
$rbxGeom = Get-Content (Join-Path $root 'roblox/src/Shared/CutGeometry.luau') -Raw

$ok = $true
foreach ($prop in $cfg.species.PSObject.Properties) {
    $name = $prop.Name
    $mass = $prop.Value.mass
    $clr = $prop.Value.clearance
    if ($rbxLevels -notmatch "$name\s*=\s*\{\s*mass\s*=\s*$mass,\s*clearance\s*=\s*$clr") {
        Write-Host "MISMATCH Roblox species: $name ($mass / $clr)"
        $ok = $false
    }
    if ($webJs -notmatch "$name\s*:\s*\{mass:\s*$(($mass.ToString('0.00')).TrimStart('0')),\s*clearance:\s*$(($clr.ToString('0.000')).TrimStart('0'))") {
        Write-Host "MISMATCH Web/Android species: $name ($mass / $clr)"
        $ok = $false
    }
}
if ($rbxGeom -notmatch "isUnderside and $($cfg.physics.undersideStiffnessScale) or $($cfg.physics.surfaceStiffnessScale)") {
    Write-Host "MISMATCH Roblox stiffness constants"
    $ok = $false
}
if ($ok) {
    Write-Host "PARITY OK: Web, Android, and Roblox match shared/game-config.json"
} else {
    exit 1
}
