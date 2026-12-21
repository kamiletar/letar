import { horizonInk } from '@/theme/horizon/graphics'
import { ImageResponse } from 'next/og'

export const size = { width: 180, height: 180 }
export const contentType = 'image/png'

/** Полный знак с охранным полем для домашнего экрана. */
export default function AppleIcon() {
  return new ImageResponse(
    <svg width="180" height="180" viewBox="-11 -11 66 66" fill="none">
      <rect x="-11" y="-11" width="66" height="66" fill={horizonInk.sky} />
      <g stroke={horizonInk.star} strokeWidth="1.4">
        <circle cx="22" cy="22" r="17" />
        <ellipse cx="22" cy="22" rx="8" ry="22" transform="rotate(45 22 22)" />
        <path fill={horizonInk.star} stroke="none" d="M22 7Q23 21 35 22Q23 23 22 37Q21 23 9 22Q21 21 22 7" />
        <circle cx="35" cy="11" r="2" fill={horizonInk.star} />
      </g>
    </svg>,
    { ...size },
  )
}
