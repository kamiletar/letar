import Link from 'next/link'

import { planningPath } from '../_codex-planning'
import { CodeBlock } from './code-block'

export function AgentsGuide() {
  return (
    <>
      <p>
        <Link href={planningPath}>Обсудить идею и подготовить дорожную карту с Codex</Link>
      </p>
      <h2>Откройте монорепозиторий в Codex или Claude Code</h2>
      <p>
        В корне есть <code>AGENTS.md</code> и навыки для Codex в <code>.agents/skills/</code> и для Claude Code в{' '}
        <code>.claude/skills/</code>. Вызовите{' '}
        <code>repo</code>, чтобы выбрать Nx-проект и найти его инструкции. Когда закончите работу, вызовите{' '}
        <code>end-session</code>{' '}
        для проверки diff, подведения итогов и фиксации Git SHA. При настроенном учёте времени навык остановит таймер
        текущей сессии.
      </p>
      <h2>Создайте приложение и общую библиотеку</h2>
      <p>
        Из корня монорепозитория используйте навыки <code>new-app</code> и <code>new-lib</code>{' '}
        или запустите генераторы. Подставьте scope вашей команды и свободный порт.
      </p>
      <CodeBlock
        label="Создание приложения и библиотеки"
        code={'bun run nx g @letar/nx:new-app catalog --scope=my-team --port=3100\nbun run nx g @letar/nx:new-lib catalog-domain --scope=my-team\nbun install\nbun run check'}
      />
      <p>
        Каждый генератор создаёт проектный навык. Он хранится рядом с кодом приложения или библиотеки. Откройте сессию
        из каталога проекта или начните с его <code>AGENTS.md</code>.
      </p>
      <h2>Добавьте навык существующему проекту</h2>
      <CodeBlock label="Команда из корня" code="bun run nx g @letar/nx:skills --project=catalog" />
      <p>
        Подставьте имя Nx-проекта. Команда добавит недостающие файлы навыка и сохранит инструкции команды. Используйте
        {' '}
        <code>project-skill</code>, чтобы дополнить навык технологиями, командами и правилами проекта.
      </p>
      <h2>Подключите общий проект в двух монорепозиториях</h2>
      <ol>
        <li>Храните код, историю и проектный навык в одном приватном Git-репозитории приложения.</li>
        <li>
          Подключите этот репозиторий как submodule в каждом монорепозитории. Согласуйте зависимости, aliases и команды
          приложения в обеих оболочках.
        </li>
        <li>
          Ведите ветки и PR внутри репозитория приложения. Сверяйте Git SHA в обоих окружениях, прежде чем обновлять
          указатель submodule.
        </li>
      </ol>
      <h2>Используйте общий стек</h2>
      <p>
        Навыки <code>zenstack</code>, <code>better-auth</code> и <code>forms</code>{' '}
        ведут от модели и политик доступа до сессии и формы с серверной проверкой. Готовая связка этих частей работает в
        {' '}
        <Link href="/docs/game-example">учебной библиотеке игр</Link>.
      </p>
    </>
  )
}
