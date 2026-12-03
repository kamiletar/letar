$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true

$repo = (git -C $PSScriptRoot rev-parse --show-toplevel).Trim()
$baseline = '781fb05423f291f4ff9f02f48684e30407a83d6c'
$destination = Join-Path $repo '.claude/artifacts/lt110/context-v1'
New-Item -ItemType Directory -Force $destination | Out-Null
foreach ($file in Get-ChildItem -LiteralPath $PSScriptRoot -Recurse -File) {
    if ($file.Name -in 'prepare.ps1', 'README.md') { continue }
    $name = [IO.Path]::GetRelativePath($PSScriptRoot, $file.FullName) -replace '\.fixture$', ''
    $target = Join-Path $destination $name
    New-Item -ItemType Directory -Force (Split-Path $target) | Out-Null
    Copy-Item -LiteralPath $file.FullName -Destination $target -Force
}

$routeDir = Join-Path $destination 'app/api/og-node'
New-Item -ItemType Directory -Force $routeDir | Out-Null
$route = (git -C $repo show "${baseline}:apps/mandala/src/app/api/og-image/route.ts") -join "`n"
$route = $route.Replace("'@letar/image-upload/server'", "'./serve-uploads'")
$route = $route.Replace('      const croppedImage = await sharp(fullPath)', "      const imageStart = performance.now()`n      const croppedImage = await sharp(fullPath)")
$route = $route.Replace("          'Content-Type': 'image/jpeg',", "          'Content-Type': 'image/jpeg',`n          'Server-Timing': 'image;dur=' + (performance.now() - imageStart).toFixed(3),")
Set-Content -LiteralPath (Join-Path $routeDir 'route.ts') -Value $route -Encoding utf8NoBOM
foreach ($file in 'serve-uploads.ts', 'storage-backend.ts') {
    $source = git -C $repo show "${baseline}:libs/image-upload/src/server/$file"
    Set-Content -LiteralPath (Join-Path $routeDir $file) -Value $source -Encoding utf8NoBOM
}
Write-Output $destination
