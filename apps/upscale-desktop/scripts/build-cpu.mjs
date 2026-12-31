import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const folder = resolve('../../.claude/artifacts/upscale-cpu')
mkdirSync(folder, { recursive: true })
const zip = join(folder, 'src.zip')
if (!existsSync(zip)) {
  const response = await fetch('https://codeload.github.com/Tencent/ncnn/zip/refs/tags/20261020')
  if (!response.ok) { throw Error('Ошибка загрузки исходников ncnn ' + response.status) }
  writeFileSync(zip, new Uint8Array(await response.arrayBuffer()))
}
if (
  createHash('sha256').update(readFileSync(zip)).digest('hex')
    !== 'ca7643d59d50b8ff455edfe4b08c64da0355028ef57d87ac8fa5264d1d18e4ab'
) {
  throw Error('Не совпала контрольная сумма исходников ncnn')
}
execFileSync('tar.exe', ['-xf', zip], { cwd: folder, windowsHide: true })
const commands = String.raw`@echo off
call "%ProgramFiles(x86)%\Microsoft Visual Studio\2019\BuildTools\VC\Auxiliary\Build\vcvars64.bat" || exit /b 1
cmake -S ncnn-20261020 -B cpu -G Ninja -DCMAKE_BUILD_TYPE=Release -DNCNN_BUILD_WITH_STATIC_CRT=ON -DNCNN_VULKAN=OFF -DNCNN_BUILD_BENCHMARK=OFF -DNCNN_BUILD_TOOLS=OFF -DNCNN_BUILD_EXAMPLES=OFF -DNCNN_AVX512=OFF -DNCNN_AVX512VNNI=OFF -DNCNN_AVX512BF16=OFF -DNCNN_AVX512FP16=OFF -DNCNN_OPENMP=ON -DCMAKE_INSTALL_PREFIX=sdk || exit /b 1
cmake --build cpu --target install --parallel 6 || exit /b 1
cl /nologo /EHsc /O2 /MT /utf-8 /std:c++17 /I sdk\include\ncnn ..\..\..\apps\upscale-desktop\native\upscale.cpp /Fe:upscale-cpu.exe /link sdk\lib\ncnn.lib ole32.lib windowscodecs.lib vcomp.lib || exit /b 1`
writeFileSync(join(folder, 'make-cpu.cmd'), commands.split('\n').join('\r\n') + '\r\n')
execFileSync('cmd.exe', ['/d', '/c', 'make-cpu.cmd'], { cwd: folder, windowsHide: true, stdio: 'inherit' })
copyFileSync(join(folder, 'upscale-cpu.exe'), 'vendor/realesrgan/upscale-cpu.exe')
copyFileSync(join(folder, 'ncnn-20261020/LICENSE.txt'), 'vendor/realesrgan/LICENSE-ncnn.txt')
