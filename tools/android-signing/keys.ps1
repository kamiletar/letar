#requires -Version 7.4
# Пароли существуют в открытом виде только в памяти процесса сборки и его потомков.
param(
    [Parameter(Mandatory)][ValidateSet('Create','Build','Verify','Backup','Restore','TestBackup','VerifyApk')][string]$Action,
    [Parameter(Mandatory)][ValidateSet('player','mobile','tv')][string]$App,
    [string]$BackupFile
)
$ErrorActionPreference = 'Stop'
if (!$IsWindows) { throw 'Для локального хранилища требуется Windows DPAPI.' }
$repo = (Resolve-Path "$PSScriptRoot/../..").Path
$base = Join-Path ([Environment]::GetFolderPath('LocalApplicationData')) 'Letar/AndroidSigning'
$aliasName = "animatrona-$App"
$homeDir = Join-Path $base $aliasName
$keyPath = Join-Path $homeDir 'release.p12'
$secretPath = Join-Path $homeDir 'password.dpapi'
$prefix = @{ player='FPA'; mobile='ANIMATRONA_MOBILE'; tv='ANIMATRONA_TV' }[$App]
$project = if ($App -eq 'player') { 'animatrona-folder-player-android' } else { $aliasName }
$dir = Join-Path $repo "apps/$project"
function Assert-OutsideRepo([string]$Path) {
    if (![IO.Path]::IsPathFullyQualified($Path) -or [IO.Path]::GetFullPath($Path).StartsWith("$repo\", [StringComparison]::OrdinalIgnoreCase)) {
        throw 'Выберите абсолютный путь вне рабочего дерева.'
    }
}
Assert-OutsideRepo $homeDir
function Invoke-KeyUtility {
    & keytool.exe @args
    if ($LASTEXITCODE -ne 0) { throw 'Ошибка keytool. Файлы не перезаписываются.' }
}
function Get-CertificateId([string]$File, [string]$Variable) {
    $certFile = Join-Path $homeDir ([guid]::NewGuid().ToString() + '.cer')
    try {
        Invoke-KeyUtility -exportcert -alias $aliasName -keystore $File '-storepass:env' $Variable -file $certFile 2>$null
        return (Get-FileHash -LiteralPath $certFile -Algorithm SHA256).Hash
    } finally {
        if (Test-Path -LiteralPath $certFile) { Remove-Item -LiteralPath $certFile }
    }
}
function Set-SecretVariable([string]$Name,[securestring]$Secret) {
    $credential = [pscredential]::new($aliasName,$Secret)
    [Environment]::SetEnvironmentVariable($Name,$credential.GetNetworkCredential().Password,'Process')
}
if ($Action -in 'Backup','Restore') {
    Assert-OutsideRepo $BackupFile
    if ($Action -eq 'Backup' -and (Test-Path -LiteralPath $BackupFile)) { throw 'Файл уже существует.' }
    if ($Action -eq 'Restore' -and !(Test-Path -LiteralPath $BackupFile -PathType Leaf)) { throw 'Копия не найдена.' }
}
try {
    if ($Action -in 'Create','Restore') {
        if (Test-Path -LiteralPath $homeDir) { throw 'Каталог уже существует. Замена ключей запрещена.' }
        $null = New-Item -ItemType Directory -Path $homeDir
        $sid = [Security.Principal.WindowsIdentity]::GetCurrent().User
        $acl = Get-Acl -LiteralPath $homeDir
        $acl.SetAccessRuleProtection($true,$false)
        $acl.AddAccessRule([Security.AccessControl.FileSystemAccessRule]::new($sid,'FullControl','ContainerInherit,ObjectInherit','None','Allow'))
        Set-Acl -LiteralPath $homeDir -AclObject $acl
        $random = [Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
        $secret = ConvertTo-SecureString $random -AsPlainText -Force
        ConvertFrom-SecureString $secret | Set-Content -LiteralPath $secretPath -Encoding ascii
        Set-SecretVariable 'LETAR_SIGN_LOCAL' $secret
        if ($Action -eq 'Create') {
            Invoke-KeyUtility -genkeypair -storetype PKCS12 -keystore $keyPath -alias $aliasName -keyalg RSA -keysize 3072 -sigalg SHA256withRSA -validity 12000 -dname "CN=$aliasName" '-storepass:env' LETAR_SIGN_LOCAL '-keypass:env' LETAR_SIGN_LOCAL
        } else {
            Set-SecretVariable 'LETAR_SIGN_BACKUP' (Read-Host 'Пароль резервной копии' -AsSecureString)
            $original = Get-CertificateId $BackupFile 'LETAR_SIGN_BACKUP'
            Invoke-KeyUtility -importkeystore -srckeystore $BackupFile '-srcstorepass:env' LETAR_SIGN_BACKUP -srcalias $aliasName -destkeystore $keyPath -deststoretype PKCS12 '-deststorepass:env' LETAR_SIGN_LOCAL '-destkeypass:env' LETAR_SIGN_LOCAL -noprompt
            if ($original -ne (Get-CertificateId $keyPath 'LETAR_SIGN_LOCAL')) { throw 'Сертификаты не совпали.' }
        }
    }
    if (!(Test-Path -LiteralPath $secretPath) -or !(Test-Path -LiteralPath $keyPath)) { throw 'Локальная подпись не настроена. Сборка отменена.' }
    Set-SecretVariable 'LETAR_SIGN_LOCAL' (Get-Content -LiteralPath $secretPath | ConvertTo-SecureString)
    $fingerprint = Get-CertificateId $keyPath 'LETAR_SIGN_LOCAL'
    Write-Output "$aliasName SHA-256 $fingerprint"
    if ($Action -in 'Backup','TestBackup') {
        $temporary = $Action -eq 'TestBackup'
        if ($temporary) {
            $BackupFile = Join-Path $homeDir ([guid]::NewGuid().ToString() + '.p12')
            $env:LETAR_SIGN_BACKUP = [Convert]::ToBase64String([Security.Cryptography.RandomNumberGenerator]::GetBytes(32))
        } else {
            $password = Read-Host 'Новый пароль переносимой копии из менеджера паролей' -AsSecureString
            if ($password.Length -lt 20) { throw 'Используйте не менее 20 случайных символов ASCII.' }
            Set-SecretVariable 'LETAR_SIGN_BACKUP' $password
        }
        try {
            Invoke-KeyUtility -importkeystore -srckeystore $keyPath '-srcstorepass:env' LETAR_SIGN_LOCAL -srcalias $aliasName -destkeystore $BackupFile -deststoretype PKCS12 '-deststorepass:env' LETAR_SIGN_BACKUP '-destkeypass:env' LETAR_SIGN_BACKUP -noprompt
            if ($fingerprint -ne (Get-CertificateId $BackupFile 'LETAR_SIGN_BACKUP')) { throw 'Сертификаты не совпали.' }
            Invoke-KeyUtility -certreq -keystore $BackupFile '-storepass:env' LETAR_SIGN_BACKUP -alias $aliasName >$null
            Write-Output 'Копия подписывает запрос тем же ключом.'
        } finally {
            if ($temporary -and (Test-Path -LiteralPath $BackupFile)) { Remove-Item -LiteralPath $BackupFile }
        }
    }
    if ($Action -eq 'Build') {
        [Environment]::SetEnvironmentVariable($prefix+'_KEYSTORE',$keyPath,'Process')
        [Environment]::SetEnvironmentVariable($prefix+'_KEY_ALIAS',$aliasName,'Process')
        [Environment]::SetEnvironmentVariable($prefix+'_STORE_PASSWORD',$env:LETAR_SIGN_LOCAL,'Process')
        [Environment]::SetEnvironmentVariable($prefix+'_KEY_PASSWORD',$env:LETAR_SIGN_LOCAL,'Process')
        $env:LETAR_SIGN_LOCAL = $null
        $wrapper = if ($App -eq 'player') { "$dir/node_modules/@react-native/gradle-plugin/gradlew.bat" } else { "$dir/android/gradlew.bat" }
        & $wrapper -p "$dir/android" --no-daemon --no-configuration-cache --no-build-cache :app:verifyReleaseKey :app:assembleRelease
        if ($LASTEXITCODE -ne 0) { throw 'Сборка APK завершилась ошибкой.' }
    }
} finally {
    $env:LETAR_SIGN_LOCAL = $null
    $env:LETAR_SIGN_BACKUP = $null
    if ($Action -eq 'Build') {
        foreach ($suffix in '_KEYSTORE','_KEY_ALIAS','_STORE_PASSWORD','_KEY_PASSWORD') {
            [Environment]::SetEnvironmentVariable($prefix+$suffix,$null,'Process')
        }
    }
}

if ($Action -in 'Build','VerifyApk') {
    $sdk = if ($env:ANDROID_HOME) { $env:ANDROID_HOME } else { $env:ANDROID_SDK_ROOT }
    $tools = Get-ChildItem -LiteralPath (Join-Path $sdk 'build-tools') -Directory |
        Where-Object { $_.Name -match '^\d+\.\d+\.\d+$' } |
        Sort-Object { [version]$_.Name } -Descending | Select-Object -First 1
    $apk = Join-Path $dir 'android/app/build/outputs/apk/release/app-release.apk'
    if (!$tools -or !(Test-Path -LiteralPath $apk)) { throw 'Нужны Android Build Tools и собранный APK.' }
    $info = & (Join-Path $tools.FullName 'apksigner.bat') verify --verbose --print-certs $apk
    if ($LASTEXITCODE -ne 0) { throw 'Не удалось проверить подпись APK.' }
    # Build Tools 37 добавляет номер схемы перед Signer. Старые версии используют Signer #1.
    $certs = @($info | ForEach-Object {
        if ($_ -match '^(?:V[0-9.]+ )?Signer(?: #\d+)?:? certificate SHA-256 digest: ([0-9a-f]{64})$') { $Matches[1] }
    } | Sort-Object -Unique)
    if ($info -notcontains 'Number of signers: 1' -or $certs.Count -ne 1 -or $certs[0] -ne $fingerprint) {
        throw 'Сертификат APK не совпадает с локальным ключом.'
    }
    $package = & (Join-Path $tools.FullName 'aapt.exe') dump badging $apk
    if ($LASTEXITCODE -ne 0 -or !$package[0].StartsWith("package: name='com.letar.animatrona.$App' ")) {
        throw 'Неверный идентификатор приложения.'
    }
    & (Join-Path $PSScriptRoot "verify-ass.ps1") -Apk $apk
    $package | Where-Object { $_ -match '^(package:|native-code:)' }
}
