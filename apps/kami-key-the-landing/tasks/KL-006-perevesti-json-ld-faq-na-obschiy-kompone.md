---
id: KL-006
title: Перевести JSON-LD FAQ на общий компонент @letar/seo
status: idea
size: ""
area: seo
priority: 3
blocked_by: []
owner: ""
stage: ""
source: ""
created: 2026-12-13
updated: 2026-12-13
---

## Что и зачем

На главной уже используется общий JsonLdScript. В клиентском компоненте FAQ ещё есть прямая
вставка JSON через dangerouslySetInnerHTML. Привести обе секции к одному способу вывода.

## Приёмка

- [ ] В итоговом HTML одна FAQPage с теми же вопросами и ответами, что в раскрываемых блоках.
- [ ] При смене компонента не вырос клиентский бандл за счёт серверных зависимостей.

## План

В начале новой сессии запусти time_start для kami-key-the-landing с sessionRef текущего чата.
Проверь границу клиента в apps/kami-key-the-landing/src/app/_components/faq-section.tsx.
Сверь apps/kami-key-the-landing/src/app/page.tsx и libs/seo/src/lib/json-ld-script.tsx.
Используй JsonLdScript и toJsonLdHtml, при необходимости вынеси общие данные и рендер схемы
на сервер. Дополни apps/kami-key-the-landing/scripts/check-seo.mjs проверкой FAQPage,
проверь сборку и работу аккордеона.

## Журнал

## Итог
