param(
    [string]$Destination = 'C:\BackupSync\letar\s3-media',
    [string]$WinSCPDirectory = 'C:\Program Files (x86)\WinSCP',
    [Parameter(Mandatory = $true)][string]$HostKeyFingerprint
)

$ErrorActionPreference = 'Stop'
Add-Type -Path (Join-Path $WinSCPDirectory 'WinSCPnet.dll')
$sessionOptions = New-Object WinSCP.SessionOptions -Property @{
    Protocol = [WinSCP.Protocol]::Sftp
    HostName = 's3.letar.best'
    UserName = 'letar-media-ro'
    SshHostKeyFingerprint = $HostKeyFingerprint
    SshPrivateKeyPath = Join-Path $PSScriptRoot 'media-read.ppk'
}
$options = New-Object WinSCP.TransferOptions
$options.TransferMode = [WinSCP.TransferMode]::Binary
$options.ResumeSupport.State = [WinSCP.TransferResumeSupportState]::On
$session = New-Object WinSCP.Session
$session.ExecutablePath = Join-Path $WinSCPDirectory 'WinSCP.exe'
$statusPath = Join-Path $PSScriptRoot 'media-backup-status.txt'

try {
    $session.Open($sessionOptions)
    $criteria = [WinSCP.SynchronizationCriteria]::Time -bor [WinSCP.SynchronizationCriteria]::Size
    $changes = $session.CompareDirectories('Local', $Destination, '/media', $false, $true, $criteria, $options)
    foreach ($change in $changes) {
        $bytes = $change.Remote.Length
        if ($change.IsDirectory) {
            $bytes = ($session.EnumerateRemoteFiles($change.Remote.FileName, '*', 'AllDirectories') |
                Measure-Object -Property Length -Sum).Sum
        }

        $volume = (Get-Item -LiteralPath $Destination).PSDrive.Name
        if ((Get-PSDrive -Name $volume).Free -lt (20GB + $bytes)) {
            throw 'Insufficient space for s3 media backup. Keep 20 GiB free on the destination volume.'
        }
        $change.Resolve($session, $options) | Out-Null
    }

    "$(Get-Date -Format o) OK. Updated entries: $($changes.Count)." | Set-Content -LiteralPath $statusPath
} catch {
    "$(Get-Date -Format o) ERROR. $($_.Exception.Message)" | Set-Content -LiteralPath $statusPath
    throw
} finally {
    $session.Dispose()
}
