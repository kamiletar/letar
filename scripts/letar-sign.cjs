// Локальная подпись Windows. Отпечаток хранится вне репозитория, ключ остаётся в Windows.
const { execFileSync, spawnSync } = require('node:child_process')
const fs = require('node:fs')
const path = require('node:path')

function localBuild(env, platform) {
  return platform === 'win32' && !env.CI && !env.CSC_LINK && !env.WIN_CSC_LINK && !env.LETAR_SKIP_LOCAL_SIGN
}

function shouldSign(file, product) {
  const relative = path.relative(process.cwd(), file).split(path.sep).join('/')
  if (!/^dist(?:-electron)?\//.test(relative)) { return false }
  const parts = relative.split('/')
  return (parts.length === 2 && /\.exe$/i.test(file))
    || (parts.length === 3 && /^win(?:-\w+)?-unpacked$/.test(parts[1]) && parts[2] === product + '.exe')
}

function signFile(file) {
  const code = [
    "$ErrorActionPreference='Stop'",
    "$c=Get-Item -LiteralPath ('Cert:\\CurrentUser\\My\\'+$env:LETAR_SIGN_ID)",
    "if(!$c.HasPrivateKey -or $c.Subject -ne 'CN=Letar' -or $c.NotAfter -le (Get-Date)){throw 'Invalid Letar certificate'}",
    '$f=$env:LETAR_SIGN_FILE',
    '$old=Get-AuthenticodeSignature -LiteralPath $f',
    "if($old.Status -eq 'Valid' -and $old.SignerCertificate.Thumbprint -eq $c.Thumbprint){exit 0}",
    "if($old.Status -ne 'NotSigned'){throw ('Existing signature: '+$old.Status)}",
    '$null=Set-AuthenticodeSignature -LiteralPath $f -Certificate $c -HashAlgorithm SHA256',
    '$sig=Get-AuthenticodeSignature -LiteralPath $f',
    "if($sig.Status -ne 'Valid' -or $sig.SignerCertificate.Thumbprint -ne $c.Thumbprint){throw $sig.StatusMessage}",
  ].join(';')
  execFileSync(path.join(process.env.ProgramFiles, 'PowerShell/7/pwsh.exe'), [
    '-NoProfile',
    '-NonInteractive',
    '-Command',
    code,
  ], { windowsHide: true, env: { ...process.env, LETAR_SIGN_FILE: path.resolve(file) } })
  console.log('Letar Authenticode OK:', path.basename(file))
}

// В версии 26 без явного списка хешей сначала приходит вызов для SHA-1.
async function sign({ path: file, hash }, packager) {
  if (hash === 'sha256' && shouldSign(file, packager.appInfo.productFilename)) { signFile(file) }
}

async function afterPack({ appOutDir, packager }) {
  if (packager.appInfo.id === 'com.letar.upscale-desktop') {
    signFile(path.join(appOutDir, 'resources/realesrgan/upscale-cpu.exe'))
  }
}

if (require.main === module) {
  const args = ['--win', ...process.argv.slice(2)]
  const config = path.resolve(process.env.LOCALAPPDATA || '.', 'Letar/code-signing.sha1')
  if (localBuild(process.env, process.platform) && fs.existsSync(config)) {
    const id = fs.readFileSync(config, 'utf8').trim()
    if (!/^[0-9A-F]{40}$/i.test(id)) { throw new Error('Проверьте отпечаток Letar') }
    process.env.LETAR_SIGN_ID = id
    process.env.ELECTRON_BUILDER_DISABLE_BUILD_CACHE = 'true'
    args.push(
      '--config.win.signAndEditExecutable=true',
      '--config.win.signExecutable=true',
      '--config.win.signtoolOptions.sign=' + __filename,
      '--config.afterPack=' + __filename,
    )
  }
  const cli = require.resolve('electron-builder/cli.js', { paths: [process.cwd()] })
  const run = spawnSync(process.execPath, [cli, ...args], { stdio: 'inherit' })
  if (run.error) { throw run.error }
  process.exitCode = run.status ?? 1
}

module.exports = { afterPack, sign, localBuild, shouldSign }
