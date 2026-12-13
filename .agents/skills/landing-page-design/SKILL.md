---
name: landing-page-design
description: "Создание и доработка лендингов: бриф одним сообщением, структура, тексты, CTA, визуальная система и проверка готовности. Используй для посадочных и маркетинговых страниц; не применяй автоматически к кабинетам, дашбордам и отдельным компонентам."
---

# Landing Page Design

A landing page is not a homepage. A homepage serves multiple intents. A landing page wins one intent:

**one offer → one audience → one primary action.**

This skill has two halves. **Part A** decides what the page says and how it is structured. **Part B** is the non negotiable visual system. Work through A before touching B.

## Адаптация для Letar

Источник: https://github.com/elayadesign/ai-design-skills/tree/main/skills/landing-page-design
Установлено 2026-10-26. Авторская методика ниже сохранена; правила этого раздела имеют приоритет над ней.

- Применяй навык к лендингам и маркетинговым страницам. Обычные кабинеты, дашборды и компоненты вне лендинга не входят в область навыка.
- Собери недостающий бриф одним сообщением. Сначала используй сведения о продукте из текущего запроса и документации проекта, не спрашивай уже известное.
- Работай в существующем стеке проекта: Next.js, Chakra UI v3, его токены и recipes. Таблицы Tailwind ниже служат визуальным ориентиром; не устанавливай Tailwind, библиотеки иконок или анимации только ради следования этим примерам.
- Сохраняй бренд, действующую тему и согласованное направление дизайна. Списки шрифтов, цветов, запреты курсива и градиентов, плавающая навигация и обязательный tagline reveal ниже — авторские предпочтения для нового дизайна, а не требования ко всем сайтам. Выбирай их по задаче. Не нарушай русскую орфографию ради запрета дефисов.
- Отзывы, люди, клиенты, логотипы, показатели, цены, гарантии и условия оффера — только из подтверждённых материалов. Не выдумывай доказательства и не подбирай правдоподобные цифры. Если фактов нет, запроси их или убери соответствующий блок; вымышленные примеры допустимы только в явно обозначенном демонстрационном макете.
- Структура A2 — набор возможных секций: включай только нужные для конкретного оффера. Не обещай рост конверсии без измерений.
- Предпочитай доступную статическую страницу. Анимация опциональна; учитывай reduced motion, клавиатуру, контраст, мобильные экраны и отсутствие JS. Не скрывай основной текст до загрузки клиентского кода.
- Для форм, темы, адаптивной навигации и SEO применяй соответствующие проектные навыки. В итоговой проверке проверь реальную работу CTA, ссылки, адаптивность и отсутствие горизонтального скролла.

## Scope

Apply to landing pages and marketing pages, following the Letar adaptation above and the user's explicit instructions.

**Companion skill.** For upgrading an _existing_ site rather than building a new one, use `redesign-existing-projects` ([github.com/elayadesign/redesign-skill](https://github.com/elayadesign/redesign-skill)). It diagnoses generic patterns and defers to this file for every concrete value.

---

# PART A — Strategy and structure

## A1. Intake

Gather these before designing or writing. Ask only for what is missing, and ask in one batch rather than one question at a time.

**Purpose**

- What is the ONE primary action? (trial, demo, buy, waitlist, download)
- What is the offer, exactly what do they get?
- What counts as a conversion? (click, signup, purchase)

**Audience and context**

- Who is the ICP?
- What problem are they trying to solve?
- Top three objections, meaning why they do not convert today
- Traffic source: ads, search, social, email
- What do visitors already know when they land?

**Proof and assets**

- Proof points: logos, testimonials, numbers, case studies
- Screenshots, demo video, product GIFs
- Guarantees, refund terms, cancellation terms

**Constraints**

- Brand voice: casual or professional
- Design direction: minimal editorial, playful 3D, glass UI
- Mobile priority?

If the user cannot answer, make a reasonable assumption, state it in one line, and continue. Do not stall the build.

## A2. Page structure

**Above the fold (required)**

1. Headline, outcome plus audience
2. Subheadline, clarifies how and adds specificity
3. Primary CTA, clear verb plus what they get
4. One proof signal, logo strip, stat, or short testimonial
5. Hero visual, product screenshot or video, or a strong illustration

**Mid page (the argument)**
6. Problem to solution, one section
7. Benefits, three to five, outcome driven
8. How it works, three steps
9. Social proof, testimonials or a case study

**Bottom (objection handling)**
10. FAQ, six to twelve questions
11. Risk reversal, trial, cancel anytime, guarantee
12. Final CTA, identical to the top

Include the mandatory tagline reveal section from B11 somewhere in the mid page argument, typically right after the hero or after benefits.

## A3. Layout selection

Pick one and say why.

| Type                              | Use when                                                                                   |
| --------------------------------- | ------------------------------------------------------------------------------------------ |
| **A. Classic hero plus sections** | The product is understandable from a hero screenshot. Most common.                         |
| **B. Long form story**            | You need to educate and overcome skepticism.                                               |
| **C. Minimal conversion page**    | High intent traffic (email to known users), or a short offer like a download or waitlist.  |
| **D. Comparison page**            | Search intent includes alternatives ("X vs Y", "best for"). Usually paired with SEO pages. |

## A4. Conversion rules

### Проверка обещания в Letar

В ревью покажи цепочку «источник перехода → заголовок → доказательство и условия → кнопка → фактический результат».
Для каждого разрыва приведи исходную фразу, замену и способ проверки. Если источник неизвестен, отметь это.
Сохрани намерение посетителя. Если реклама преувеличивает, предложи поправить и её.

Например, для запроса «Расчёт стоимости доставки» замени неподтверждённое «Экономим 80%» на
«Расчёт стоимости доставки». Чтобы вернуть процент, нужны исходная цена и цена сравнения
для сопоставимых маршрутов, грузов и тарифов, период, выборка и способ расчёта.
Один удачный заказ можно описать как частный случай с его условиями.
Если доказательство есть, поставь его рядом с утверждением и сохрани ограничения.

На ширине 360 CSS px прочитай экран сверху вниз. Сначала заголовок, затем существенное
условие (например, подтверждённый минимум заказа) и способ получения расчёта, затем
«Открыть форму запроса». Одинаково яркую кнопку «О компании» сделай вторичной ссылкой.
Уже различимую вспомогательную ссылку оставь. Сверь визуальный порядок с порядком фокуса.

Ориентиры на 2026-12-13 — [NN/g о визуальной иерархии](https://www.nngroup.com/articles/visual-hierarchy-ux-definition/)
для масштаба, контраста и группировки и [GOV.UK о кнопках](https://design-system.service.gov.uk/components/button/)
для ясной подписи и приоритета действия. Это рекомендации по дизайну. Ширина примера
и способ измерения ниже выбраны для Letar. По макету можно оценить иерархию,
а работу кнопки и влияние на конверсию предстоит проверить.

**Make the next step obvious.** One primary CTA. Never place competing CTAs above the fold.

**Write benefit first.** Features are what it does. Benefits are what that means for them.

**Be specific.**

- ❌ "Save time and streamline"
- ✅ "Export the weekly report as CSV" (if supported)

**Reduce risk.** Explain verified terms before commitment. Omit unconfirmed guarantees.

**Treat objections as a section, not a footnote.** Move the FAQ earlier for high friction offers. Put proof directly beside the claim it supports.

## A5. Copywriting

**Headline formulas**

- "{Outcome} without {pain}"
- "The {category} for {audience}"
- "Ship {result} in {time}"

**Subheadline.** One or two sentences. Clarify what it is and who it is for.

**CTA.** Name the immediate action. Use “Request a demo” for a request and “Book a demo” for an actual reservation.

**Benefit bullets.** Bold benefit, then the proof or detail. Example: **Faster iteration** — generate three layout variants in one click.

Note: the copy rules in B1 still apply. No hyphens inside sentences, no orphaned words.

## A6. Build order

Work section by section, in this order:

1. Hero
2. Benefits
3. How it works
4. Proof
5. FAQ
6. Final CTA

Never rebuild the whole page on each iteration. Section by section keeps control and keeps diffs reviewable.

### Проверка результата в Letar

1. На тестовой странице пройди с телефона от CTA до результата. При открытой клавиатуре
   проверь доступность полей и «Отправить запрос». Воспроизведи отказ, включая HTTP 200
   с `success:false`. Покажи причину у поля, верни к нему фокус, сохрани остальные данные.
   Исправь ввод и повтори. Проверь одну принятую заявку на сервере и точное подтверждение
   на экране. Если цель — скачать каталог, проверь открытие нужного файла без лишних шагов.
2. Различай клик, попытку, приём сервером и целевой статус. При отказе исключи сообщение
   об успехе и `trackComplete()`. По [соглашению Letar](/.claude/docs/form-analytics-goals.md)
   вызывай его после успешной отправки с учётом согласия. [Хук](/libs/forms/src/lib/analytics/use-form-analytics.ts)
   лишь посылает событие. Если заявку подтверждают позже, сверь статус в системе заявок.
3. Для заявок заранее зафиксируй метрику — подтверждённые заявки без дублей за согласованное
   окно на уникальный подходящий визит. Одинаково определяй пригодность визитов и учитывай
   согласие в обеих частях отношения. Сравни охват согласием, каналы, устройства и периоды.
   Покажи числители и знаменатели. Если кликов больше, а доля подтверждений меньше,
   победы нет. Проверь отказы и потери учёта до вывода о причине.
4. Сначала устрани ложный успех в обеих версиях. Предложи обратимую проверку одной гипотезы.
   Например, «Открыть форму расчёта» вместо «Перейти к форме» уточнит цель и повысит долю
   подтверждений. Оставь остальное одинаковым, случайно закрепи посетителей за A или B.
   До старта задай объём выборки, срок и порог. Пример решения — нижняя граница 95% интервала
   разницы B − A выше нуля, доля ошибок на попытку и доля дублей не выросли.
   При нехватке данных оставь A, при ухудшении откати B. В ревью ограничься планом
   без публикации и сбора данных.

## A7. SEO and AEO

**Do not index** ad only campaign pages or highly time bound offers. Use `noindex` or keep them behind a non indexed path.

**Do index** evergreen offers and pages where search intent matches the promise. Add a clear title and meta description, internal links from the homepage and feature pages, and the FAQ in plain question and answer form for AEO. Add FAQ schema if appropriate.

## A8. Pitfalls

- Too many CTAs above the fold
- Vague value prop: "streamline", "optimize"
- A large feature list with no outcomes
- Proof buried at the bottom
- Mobile layout that breaks readability
- No clear next step

---

# PART B — Visual system

Every visual value must resolve through these rules instead of being invented ad hoc.

## B1. Typography

### Fonts

**Use:** Geist, Manrope, Geist Mono, Poppins.

**Never use:** Inter, Roboto, Arial, Open Sans, Helvetica.

**Never use italic fonts** anywhere in the interface.

**One typeface per site.** Do not pair two fonts unless the prompt explicitly asks for it. Geist Mono is allowed alongside a primary font only for code, data, or numeric UI where a monospace is functionally required.

**Never use ultra bold weights** (900 / black). Cap at semibold or bold.

### Copy rules

**No hyphens in text.** Do not use `-` inside body copy, headings, or labels. Rewrite the phrase instead.

**No orphaned words.** A single word must never sit alone on the last line. Apply `text-wrap: balance` for headings and `text-wrap: pretty` for body copy.

### Type scale

Always resolve font sizes to Tailwind's default type scale. Never leave arbitrary values in place, including `text-[19px]`, `font-size: 22px`, or `1.4rem`.

If an existing size does not land exactly on a step, snap it to the **closest step below**, taking both the size and its paired line height.

| Class       | Size            | Line height |
| ----------- | --------------- | ----------- |
| `text-xs`   | 12px (0.75rem)  | 16px        |
| `text-sm`   | 14px (0.875rem) | 20px        |
| `text-base` | 16px (1rem)     | 24px        |
| `text-lg`   | 18px (1.125rem) | 28px        |
| `text-xl`   | 20px (1.25rem)  | 28px        |
| `text-2xl`  | 24px (1.5rem)   | 32px        |
| `text-3xl`  | 30px (1.875rem) | 36px        |
| `text-4xl`  | 36px (2.25rem)  | 40px        |
| `text-5xl`  | 48px (3rem)     | 1           |
| `text-6xl`  | 60px (3.75rem)  | 1           |
| `text-7xl`  | 72px (4.5rem)   | 1           |
| `text-8xl`  | 96px (6rem)     | 1           |
| `text-9xl`  | 128px (8rem)    | 1           |

Do not combine scale snapping with independently set custom line heights elsewhere in an audit. Tracking and line height may only be adjusted **within** the value the matched step already provides, so the two rules never fight each other.

### Button type

- Main buttons: `text-base` (16px), semibold.
- Smaller header buttons: `text-sm` (14px), semibold.

## B2. Spacing

Only these values. Nothing between them, nothing outside them.

| Token       | Value |
| ----------- | ----- |
| Spacing-0   | 0     |
| Spacing-25  | 2px   |
| Spacing-50  | 4px   |
| Spacing-75  | 8px   |
| Spacing-100 | 12px  |
| Spacing-200 | 16px  |
| Spacing-300 | 24px  |
| Spacing-400 | 32px  |
| Spacing-500 | 40px  |
| Spacing-600 | 48px  |
| Spacing-700 | 64px  |
| Spacing-800 | 80px  |
| Spacing-900 | 96px  |

**Main buttons:** 8px vertical padding, 12px horizontal padding.

## B3. Corner radius

Only use Tailwind's radius values.

**Nested radius formula.** When a shape sits inside another shape and the gap between them is **less than 32px**:

```
inner radius = outer radius − gap
```

Apply this only when the result is **greater than 2**. Below that, leave the inner shape square or unchanged.

Example: an outer card at `rounded-2xl` (16px) with 8px of internal padding gives an inner element an 8px radius (`rounded-lg`).

## B4. Borders and backgrounds

- **Never apply a border to only one side of a card.** Borders go all the way around or not at all.
- **Never use gradients in backgrounds.** Backgrounds are flat.

### Dark mode background colors

Use only these:

`#000000` · `#181818` · `#1F1F1F` · `#272727` · `#313131` · `#131209`

## B5. Hero section

### Heading color

- **Dark theme:** left to right gradient on the heading text, `#FFFFFF` → `#9B9B9B`.
- **Light theme:** left to right gradient on the heading text, `#000000` → `#666666`.

This is the one place gradients are used, and only on text, never on the background.

### Layout

- Heading and subheading both get a **max width of 680px**.
- Read the heading copy and insert line breaks at **meaningful** points.
- Never break a line in a way that cuts a phrase awkwardly or makes the sentence harder to read. Break where the thought breaks.

## B6. Icons

**Use:** Phosphor, Solar, or Iconamoon.

**Never use:** Material Icons, Material Symbols.

## B7. Motion

Motion should feel weighted and decelerate into place. Never ship a browser default curve (`ease`, `linear`, `ease-in-out`).

**Base curve:** `ease-[cubic-bezier(0.22,1,0.36,1)]` with `duration-500` for layout and position changes. Color and opacity shifts on hover may use `duration-300`, never shorter than 200ms.

Animate only `transform` and `opacity`. Never animate `top`, `left`, `width`, or `height`.

Respect `prefers-reduced-motion`: replace movement with a plain opacity change.

### Navigation

**Resting state.** A compact bar that floats off the top edge rather than sitting flush against it, centered and sized to its content. It uses a translucent surface over a background blur so page content stays faintly visible behind it. Spacing comes from B2, radius from B3.

**Menu toggle.** The open and close icon transforms between its two states instead of swapping instantly. Use an icon from B6 or draw the lines yourself; either way the change is animated with the base curve.

**Mobile menu.** Opens as a full height panel, not a small dropdown. The panel background uses the theme's base surface at high opacity with a strong blur.

**Link entrance.** Links inside the open menu arrive one after another in reading order, each moving up a short distance (Spacing-300, 24px) while fading in. Step each item 60ms after the previous one and cap the total sequence at 400ms so long menus never feel slow.

### Scroll reveals

Sections entering the viewport rise a short distance (Spacing-400, 32px) and fade from 0 to full opacity over 600 to 800ms on the base curve. Reveal each section once; do not replay on scroll back up.

Trigger reveals with `IntersectionObserver` or Framer Motion's `whileInView`. Never attach work to an unthrottled `window.addEventListener('scroll')`, since it runs on every frame and drags down mobile performance.

---

## B8. Content realism

Every piece of sample content should read like it came from a real product with real users.

- **Write the copy.** No placeholder Latin, no "Your headline here". Draft real sentences in the product's voice.
- **People, brands and logos.** Use verified, approved material. Omit unsupported testimonials and customer lists.
- **Numbers.** Preserve source values, precision, scope and dates.
- **Banned filler words.** Do not write "revolutionize", "supercharge", "cutting edge", "effortless", "transform your workflow", "take it to the next level", "harness the power", or "world class". Say what the product does in plain terms instead.
- **Sentence case** for headings and buttons.
- **System messages.** Confirmations are calm and specific ("Invoice sent to Dana"). Errors say what failed and what to do next ("Upload failed. The file is over 20 MB."). No cute interjections, no exclamation marks.

## B9. States

Every interactive element ships with its full state set:

- **Hover** — background shift, slight scale, or translate
- **Active** — `scale(0.98)` or `translateY(1px)` for physical feedback
- **Focus** — a visible focus ring. Accessibility requirement, not optional.
- **Loading** — skeleton loaders shaped like the real layout, not circular spinners
- **Empty** — a composed "getting started" view, never a blank panel
- **Error** — inline and specific. Never `window.alert()`.

No dead links. A button pointing at `#` is either linked or visually disabled. The current page must be indicated in the navigation.

## B10. Ship requirements

Things that get forgotten and make a page feel unfinished:

- Privacy policy and terms links in the footer
- A custom, branded 404
- Client side form validation for email format and required fields
- A skip to content link for keyboard users
- Cookie consent where the jurisdiction requires it
- A branded favicon
- `<title>`, meta description, `og:image`, and social sharing tags
- Alt text on every meaningful image
- Semantic HTML: `<nav>`, `<main>`, `<article>`, `<aside>`, `<section>`
- A way back from every page

## B11. Tagline reveal section (mandatory)

Every landing page includes one large type section stating the core benefit or tagline, separate from the hero. It sits further down the page as its own moment, not stacked directly under the hero.

**Copy**

- Minimum two lines of text.
- A benefit statement or tagline, written in the voice of A5, not a generic section heading.

**Typography**

- Size `text-4xl` to `text-6xl` depending on line count, following the B1 type scale.
- Max width capped like the hero, so lines break at meaningful points per B5.

**Animation**

- Text starts in a subtle, muted tone, roughly 25 to 35% opacity of the theme's base text color.
- As the section scrolls into view, each word transitions individually from that muted tone to the full text color, in reading order.
- Words activate one at a time as they cross a trigger line, not the entire block flipping at once. The transition uses the base curve from B7, never a linear fade.
- Implement with `IntersectionObserver` per word, or a single scroll listener throttled through `requestAnimationFrame`. Never an unthrottled `window.addEventListener('scroll')`, per B7.

---

# Output format

When generating a landing page from scratch, return these in order before writing code:

1. **Page outline** — sections and their order
2. **Hero copy** — headline, subheadline, CTA, proof line
3. **Benefits** — three to five outcome driven bullets
4. **How it works** — three steps
5. **FAQ** — six to twelve questions and answers
6. **SEO / AEO** — index or noindex recommendation, plus title and meta if indexed
7. **Layout recommendation** — A, B, C, or D, and why

Then build section by section per A6.

---

# Quick checklist

**Strategy**

- [ ] One offer, one audience, one primary action
- [ ] No competing CTAs above the fold
- [ ] Claims supported by evidence and terms visible before commitment
- [ ] Mobile action checked through failure, retry and confirmed outcome, or marked untested
- [ ] Proof sits next to the claim it supports
- [ ] Layout type chosen deliberately

**Visual**

- [ ] Single approved typeface, no italics, no ultra bold
- [ ] No hyphens in copy, no orphaned words
- [ ] Every font size lands on a Tailwind scale step
- [ ] Every spacing value comes from the spacing table
- [ ] Nested radii follow the formula
- [ ] No single sided card borders, no background gradients
- [ ] Hero heading and subheading capped at 680px with meaningful line breaks
- [ ] Icons from Phosphor, Solar, or Iconamoon
- [ ] Every transition uses the B7 base curve, scroll reveals use IntersectionObserver
- [ ] Tagline reveal section present, minimum two lines, words activate one at a time on scroll

**Content and ship**

- [ ] Real draft copy, verified names and numbers, no banned filler words
- [ ] Hover, active, focus, loading, empty, and error states all present
- [ ] No dead links, current nav item indicated
- [ ] 404, legal links, form validation, favicon, meta tags, alt text

---

## Credits

Parts of this skill were adapted from [taste-skill](https://github.com/Leonxlnx/taste-skill) by Leon Lin ([@LexnLin](https://x.com/LexnLin)), MIT licensed. Its redesign audit structure, content realism checks, and motion and navigation ideas informed the matching sections here, which have since been rewritten.

<details>
<summary>taste-skill license</summary>

```
MIT License

Copyright (c) 2026 Leonxlnx

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

</details>
