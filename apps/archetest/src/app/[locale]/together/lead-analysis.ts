import { leadScenarios } from './lead-scenarios'
import type { Point } from './model'

export type LeadershipRole = 'manager' | 'employee'

// Снимки включают только шкалы, прошедшие проверку покрытия. Здесь порог редакционный:
// с более слабыми баллами у нас нет основания предлагать этот конкретный сюжет.
const salient = 40

export function analyseLeadership(mine: Point[], other: Point[], role: LeadershipRole) {
  const managerScores = role === 'manager' ? mine : other
  const employeeScores = role === 'manager' ? other : mine
  const supported = (points: Point[], code: Point['code']) =>
    points.find((point) =>
      point.code === code && Number.isFinite(point.score) && point.score >= salient && point.score <= 100
    )

  const candidates = leadScenarios.flatMap((scene) => {
    const [first, second] = scene.scales
    const directions = first === second ? [[first, second]] : [[first, second], [second, first]]
    return directions.flatMap(([managerCode, employeeCode], i) => {
      const manager = supported(managerScores, managerCode)
      const employee = supported(employeeScores, employeeCode)
      return manager && employee
        ? [{ scene, manager, employee, forward: i === 0, weight: Math.min(manager.score, employee.score) }]
        : []
    })
  }).sort((a, b) => b.weight - a.weight)

  return candidates.filter(({ scene }, i) => candidates.findIndex((candidate) => candidate.scene.id === scene.id) === i)
}
