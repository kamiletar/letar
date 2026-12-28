# Сверяем именно упакованные файлы, чтобы обнаружить пропущенный ABI и устаревший кэш.
param([Parameter(Mandatory)][string]$Apk)
$ErrorActionPreference = 'Stop'
$manifest = Join-Path $PSScriptRoot '../../libs/exoplayer-ass/native/sha256.json'
$hashes = Get-Content -Raw -LiteralPath $manifest | ConvertFrom-Json -AsHashtable
$zip = [IO.Compression.ZipFile]::OpenRead($Apk)
try {
    $notice = $zip.GetEntry('assets/animatrona-ass.json')
    if (!$notice -or !$notice.Length) { throw 'Нет уведомлений libass в APK' }
    $libs = @($zip.Entries | Where-Object { $_.FullName -cmatch '^lib/[^/]+/[^/]+\.so$' })
    $abis = @($libs | ForEach-Object { $_.FullName.Split('/')[1] } | Sort-Object -Unique)
    if ($abis -cnotcontains 'arm64-v8a') { throw 'APK без arm64-v8a' }
    foreach ($abi in $abis) {
        if (!$hashes.ContainsKey($abi)) { throw "Неизвестный ABI в APK — $abi" }
        foreach ($name in 'libass-bridge.so','libass.so') {
            $entries = @($libs | Where-Object { $_.FullName -ceq "lib/$abi/$name" })
            if ($entries.Count -ne 1 -or $entries[0].Length -eq 0) { throw "Проверьте $abi/$name в APK" }
            if ($name -eq 'libass.so') {
                $stream = $entries[0].Open()
                try { $digest = (Get-FileHash -InputStream $stream -Algorithm SHA256).Hash }
                finally { $stream.Dispose() }
                if ($digest -ne $hashes[$abi]) { throw "Неверная сборка libass для $abi" }
            }
        }
        Write-Output "Проверены libass и JNI для $abi"
    }
} finally {
    $zip.Dispose()
}
