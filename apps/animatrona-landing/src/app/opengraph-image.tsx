import { ImageResponse } from 'next/og'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

/**
 * Динамическая генерация Open Graph изображения
 * Отображается при шаринге ссылки в соцсетях
 */

export const alt = 'Animatrona — шесть приложений для просмотра аниме'
export const size = {
  width: 1200,
  height: 630,
}
export const contentType = 'image/png'

export default async function OGImage() {
  const icons = await Promise.all(['desktop', 'player', 'mobile', 'tv', 'tracker', 'ipfs-player'].map(async (name) => ({
    name: name === 'ipfs-player' ? 'IPFS Player' : name === 'tv' ? 'TV' : name[0].toUpperCase() + name.slice(1),
    data: await readFile(join(process.cwd(), 'public/icons', name + '.svg'), 'base64'),
  })))
  return new ImageResponse(
    <div
      style={{
        background: 'linear-gradient(135deg, #0a0a0b 0%, #1a1a2e 50%, #16213e 100%)',
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: 'system-ui, sans-serif',
      }}
    >
      {/* Декоративные круги */}
      <div
        style={{
          position: 'absolute',
          top: -100,
          right: -100,
          width: 400,
          height: 400,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(139, 61, 255, 0.3) 0%, transparent 70%)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          bottom: -150,
          left: -150,
          width: 500,
          height: 500,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(255, 64, 129, 0.2) 0%, transparent 70%)',
        }}
      />

      {/* Логотип */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 20,
          marginBottom: 40,
        }}
      >
        <span
          style={{
            fontSize: 72,
            fontWeight: 700,
            background: 'linear-gradient(135deg, #ffffff 0%, #d5baff 100%)',
            backgroundClip: 'text',
            color: 'transparent',
          }}
        >
          Animatrona
        </span>
      </div>

      <div style={{ display: 'flex', gap: 24 }}>
        {icons.map((icon) => (
          <div
            key={icon.name}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 20,
              width: 148,
              color: '#fff',
              fontSize: 24,
            }}
          >
            {/* ImageResponse получает SVG из памяти. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={'data:image/svg+xml;base64,' + icon.data} width={126} height={126} alt="" />
            <span>{icon.name}</span>
          </div>
        ))}
      </div>
      {/* URL */}
      <div
        style={{
          position: 'absolute',
          bottom: 40,
          color: '#c4bfd5',
          fontSize: 20,
        }}
      >
        animatrona.letar.best
      </div>
    </div>,
    {
      ...size,
    },
  )
}
