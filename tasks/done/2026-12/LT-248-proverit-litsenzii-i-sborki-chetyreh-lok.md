---
id: LT-248
title: Проверить лицензии и сборки четырёх локальных моделей
status: done
size: M
area: qwen-lab
priority: 3
blocked_by: []
owner: qwen-lab-codex
stage: ""
source: tasks/README.md · Локальные модели
created: 2026-12-13
updated: 2026-12-15
closed: 2026-12-15
---

## Что и зачем

Отделить пригодность для запуска от права учить другую модель. Основа — LT-247 и .claude/docs/qwen-training-data.md.

См. [маршрут](/tasks/README.md#локальные-модели). Рабочий каталог — `.claude/artifacts/qwen-lab/`, прежние материалы — `.claude/artifacts/q35-lora/`.

## Приёмка

В новом models.json у каждого варианта есть URL, ревизия, файл, байты, SHA256, дата, лицензия и отдельные решения по запуску и обучению с обоснованием. Проверить, что неизвестные права исключают обучение.

## План

1. На Hugging Face сверить Qwen/Qwen3.5-9B, openai/gpt-oss-20b (включая USAGE_POLICY), Qwen/Qwen3.6-27B, google/gemma-4-26B-A4B-it и условия конкретных GGUF. Зафиксировать ссылки на первоисточники и ограничения вывода и производных работ.
2. Проверить Get-FileHash для локальных Qwen3.5-9B-Q8_0.gguf и gpt-oss-20b-MXFP4.gguf в C:/ai/models. Сверить ggml-org/gpt-oss-20b-GGUF, unsloth/Qwen3.6-27B-GGUF (UD-IQ3_XXS и Q3_K_S), для Gemma выбрать наибольший проверяемый instruct GGUF до 12 ГиБ с поддержкой llama.cpp. Пока без загрузок. Если происхождение сборки не подтверждено, пометить исключённой.

## Журнал

- 2026-12-15: Сверены версии Hugging Face, лицензии Apache-2.0 и USAGE_POLICY gpt-oss. Get-FileHash подтвердил обе локальные сборки. Зафиксированы пять вариантов в `.claude/artifacts/qwen-lab/models.json`. Agent Mail по адресу 127.0.0.1:8765 недоступен. Проверены текущие владельцы и git status очереди.

## Итог

Паспорт пяти GGUF для четырёх моделей готов, два файла проверены побайтно по SHA-256. Использование вывода в обучении требует допуска партии LT-257.
