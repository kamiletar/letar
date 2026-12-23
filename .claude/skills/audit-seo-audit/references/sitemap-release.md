# Карта сайта, очередь обхода и проверка выпуска

Сначала проверь [добавление Sitemap в Яндекс](/.claude/docs/first-release.md#если-яндекс-не-даёт-добавить-sitemap) и [обход Google](/.claude/docs/first-release.md#если-google-обработал-карту-но-страниц-нет).

## Проверенный пример для KamiKeyThe

Из корня Letar в PowerShell выполни команды для опубликованного сайта. У Node-проверки
успех обозначен кодом выхода 0, вывод может быть пустым.

```powershell
curl.exe -fsS https://kamikeythe.letar.best/robots.txt
curl.exe -fsS https://kamikeythe.letar.best/sitemap.xml
node apps/kami-key-the-landing/scripts/check-seo.mjs
$LASTEXITCODE
```

Скрипт ожидает ровно три пути — `/`, `/changelog/` и `/privacy/`. Он запрашивает их без следования
редиректам, сверяет HTTP 200, карту, ссылку на неё, canonical, og:url, H1, отдельные признаки
noindex и присутствие SoftwareApplication только на главной. Для другого проекта составь собственную
выборку. Тест не обращается к поисковым консолям.

Отдельно проверь переходы со старых адресов и ссылки на внутренние страницы в исходном HTML.
Первая команда в цикле показывает статус и Location каждого шага. Вторая проверка выводит
совпавшие ссылки главной.

```powershell
foreach ($path in @('privacy', 'changelog')) {
  curl.exe -fsSL -o NUL -D - "https://kamikeythe.letar.best/$path" | Select-String '^(HTTP/|Location:)'
}
$html = (curl.exe -fsS https://kamikeythe.letar.best/) -join ' '
[regex]::Matches($html, '<a\b[^>]*href="/(?:privacy|changelog)/"') | ForEach-Object { $_.Value }
```

Скрипт ищет конкретные фрагменты HTML. При расхождении проверь теги вручную с учётом порядка
атрибутов и директивы robots `none`. Если называешь версию релиза, укажи источник версии
(например, подтверждение Deploy agent). По одному коду выхода скрипта версию установить нельзя.
