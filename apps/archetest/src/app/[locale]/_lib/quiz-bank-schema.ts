import { z } from 'zod/v4'

/** Версия выданной порции проходит без подмены от гостевого черновика до записи в аккаунт. */
export const quizBankVersionSchema = z.union([z.literal(3), z.literal(4), z.literal(5)])
export type QuizBankVersion = z.infer<typeof quizBankVersionSchema>
