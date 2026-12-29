// Один и тот же вектор используется на телефоне и в каталоге RuStore.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import sharp from 'sharp'

const root = join(import.meta.dirname, '..')
const resource = (path) => readFileSync(join(root, 'android/app/src/main/res', path), 'utf8')
const background = resource('values/identity.xml').match(/>(#[a-fA-F0-9]{6})</)?.[1]
const paths = [
  ...resource('drawable/ic_player_mark.xml').matchAll(/android:fillColor="([^"]+)" android:pathData="([^"]+)"/g),
]
if (!background || !paths.length) { throw new Error('Проверьте ресурсы значка') }
const content = paths.map(([, color, d]) => '<path fill="' + color + '" d="' + d + '"/>').join('')
// Убираем по 18 dp с каждой стороны адаптивного слоя, как при показе значка в лаунчере.
const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="18 18 72 72">' + content
  + '</svg>'
await sharp(Buffer.from(svg)).flatten({ background }).png().toFile(join(root, 'rustore/icon.png'))
