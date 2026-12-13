import { expect, test } from 'bun:test'
import { compareTasks, readTree, resolveCommit } from './check-task-collisions.mjs'

const task = (title, path = 'tasks/LT-001-a.md') => new Map([['LT-001', { title, path }]])

test('перенос в архив и редактирование общей карточки не создают новый номер', () => {
  expect(compareTasks(new Map(), task('A'), task('A', 'tasks/done/2026-12/LT-001-a.md'))).toEqual([])
  expect(compareTasks(task('A'), task('B'), task('C'))).toEqual([])
})

test('одно имя файла не скрывает разные заголовки и наоборот', () => {
  expect(compareTasks(new Map(), task('A'), task('B'))[0].id).toBe('LT-001')
  expect(compareTasks(new Map(), task('A'), task('A', 'tasks/LT-001-b.md'))).toHaveLength(1)
  expect(compareTasks(new Map(), task('A'), new Map())).toEqual([])
})

test('дубликат внутри дерева и неизвестная ревизия не дают чистый отчёт', () => {
  expect(() => readTree('abc blob 123\ttasks/LT-001-a.md\0abc blob 456\ttasks/LT-001-b.md\0')).toThrow('LT-001')
  expect(() => resolveCommit('--help')).toThrow()
})
