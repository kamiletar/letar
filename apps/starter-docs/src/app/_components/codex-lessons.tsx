import { codexLessons, codexLessonsMarkdownPath, lessonIntro, lessonModes, lessonPrompt } from '../_codex-lessons'

import { CopyButton } from './copy-button'

export function CodexLessons() {
  return (
    <>
      <p>{lessonIntro}</p>
      <p>
        <a href={codexLessonsMarkdownPath}>Открыть задания в Markdown</a>
      </p>
      {codexLessons.map((lesson) => (
        <section className="codex-prompt" key={lesson.id} aria-labelledby={lesson.id}>
          <h2 id={lesson.id}>{lesson.title}</h2>
          <p>{lesson.description}</p>
          {lessonModes.map((mode) => (
            <details key={mode.id}>
              <summary>{mode.label}</summary>
              <CopyButton
                value={lessonPrompt(lesson, mode)}
                label="Скопировать промпт"
                className="button prompt-copy"
              />
              <pre tabIndex={0}><code>{lessonPrompt(lesson, mode)}</code></pre>
            </details>
          ))}
        </section>
      ))}
    </>
  )
}
