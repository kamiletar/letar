import { z } from 'zod/v4'

const LATIN_LETTERS = 'ABEKMHOPCTYX'
const CYRILLIC_LETTERS = 'АВЕКМНОРСТУХ'
const LETTER_VARIANTS = /[ABEKMHOPCTYX]/g
const PLATE_NUMBER_FORMAT = /^[АВЕКМНОРСТУХ]\d{3}[АВЕКМНОРСТУХ]{2}\d{2,3}$/

/** Убирает пробельные символы, поднимает регистр и заменяет латинские двойники. */
export function normalizePlateNumber(value: string): string {
  return value.toUpperCase().replace(/\s/g, '').replace(
    LETTER_VARIANTS,
    (letter) => CYRILLIC_LETTERS.charAt(LATIN_LETTERS.indexOf(letter)),
  )
}

/** Проверяет форму записи номера вида А123ВС77 или А123ВС799. */
export function validatePlateNumber(value: string): boolean {
  return PLATE_NUMBER_FORMAT.test(normalizePlateNumber(value))
}

/** Нормализует номер и проверяет обязательное значение. */
export function plateNumberSchema() {
  return z.string().transform(normalizePlateNumber).refine(
    (value) => PLATE_NUMBER_FORMAT.test(value),
    { message: 'Введите номер в формате А123ВС77' },
  )
}
