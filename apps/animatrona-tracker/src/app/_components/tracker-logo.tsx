import Image from 'next/image'

/** У названия и вкладки браузера общий SVG из метаданных App Router. */
export function TrackerLogo({ size }: { size: number }) {
  return <Image src="/icon.svg" width={size} height={size} alt="" unoptimized />
}
