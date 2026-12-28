import { prisma } from '@/lib/db'
import { getImageUrl } from '@/lib/images/get-image-url'
import { unstable_cache } from 'next/cache'
import { NextResponse } from 'next/server'

/**
 * API для получения манифеста прекеширования.
 * Возвращает список URL всех страниц и изображений для оффлайн-режима.
 *
 * ОПТИМИЗАЦИЯ ПАМЯТИ:
 * - Лимит на количество записей (защита при большом количестве контента)
 * - Кэширование на 1 час
 */

// Манифест запрашиваем только во время работы сервера.
export const dynamic = 'force-dynamic'

// Лимиты для защиты от OOM при большом количестве контента
const MAX_MANDALAS = 500
const MAX_PRODUCTS = 500
const MAX_IMAGES_PER_PRODUCT = 5

// Статические страницы приложения
// Роуты соответствуют [locale]/(main)/* структуре
const STATIC_PAGES = ['/', '/offline/', '/mandalas/', '/shop/', '/about-elfafeya/', '/about-mandalas/', '/contacts/']

// Кешируем только успешные данные. После ошибки следующий запрос заново проверит БД.
const getManifest = unstable_cache(
  async () => {
    // Получаем опубликованные мандалы с изображениями (с лимитом)
    const mandalas = await prisma.mandala.findMany({
      where: { published: true },
      select: {
        slug: true,
        image: { select: { path: true } },
        centerImage: { select: { path: true } },
      },
      orderBy: { order: 'asc' },
      take: MAX_MANDALAS,
    })

    // Получаем опубликованные товары с изображениями (с лимитом)
    const products = await prisma.product.findMany({
      where: { published: true },
      select: {
        slug: true,
        images: {
          select: { image: { select: { path: true } } },
          orderBy: { order: 'asc' },
          take: MAX_IMAGES_PER_PRODUCT, // Ограничиваем изображения на товар
        },
      },
      orderBy: { order: 'asc' },
      take: MAX_PRODUCTS,
    })

    // Формируем список страниц
    const pages = [
      ...STATIC_PAGES,
      ...mandalas.map((m) => `/mandalas/${m.slug}`),
      ...products.map((p) => `/shop/${p.slug}`),
    ]

    // Формируем список изображений
    const images: string[] = []

    // Изображения мандал
    for (const m of mandalas) {
      if (m.image?.path) {
        images.push(getImageUrl(m.image.path))
      }
      if (m.centerImage?.path) {
        images.push(getImageUrl(m.centerImage.path))
      }
    }

    // Изображения товаров
    for (const p of products) {
      for (const pi of p.images) {
        if (pi.image?.path) {
          images.push(getImageUrl(pi.image.path))
        }
      }
    }

    return {
      pages,
      images,
      stats: {
        pagesCount: pages.length,
        imagesCount: images.length,
        mandalasCount: mandalas.length,
        productsCount: products.length,
      },
    }
  },
  ['mandala-precache-manifest'],
  { revalidate: 3600 },
)

export async function GET() {
  try {
    return NextResponse.json(await getManifest())
  } catch (error) {
    console.error('[precache-manifest] Ошибка:', error)
    // В случае ошибки возвращаем только статические страницы
    return NextResponse.json({
      pages: STATIC_PAGES,
      images: [],
      stats: {
        pagesCount: STATIC_PAGES.length,
        imagesCount: 0,
        mandalasCount: 0,
        productsCount: 0,
      },
      error: 'Не удалось загрузить данные из БД',
    })
  }
}
