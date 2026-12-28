# Релизная подпись Android

У каждого приложения отдельный сертификат. Запускайте команды из корня на Windows под своей учётной записью. Нужны PowerShell 7.4+, JDK с keytool, Android SDK с Build Tools, настроенные JAVA_HOME и ANDROID_HOME и установленные зависимости репозитория.

| Приложение        | Пакет                       | Имя в keys.ps1 | Сборка                                                       |
| ----------------- | --------------------------- | -------------- | ------------------------------------------------------------ |
| Animatrona Player | com.letar.animatrona.player | player         | `nx run @letar/animatrona-folder-player-android:apk-release` |
| Animatrona Mobile | com.letar.animatrona.mobile | mobile         | `nx run animatrona-mobile:build-android-release`             |
| Animatrona TV     | com.letar.animatrona.tv     | tv             | `nx run animatrona-tv:build-android-release`                 |

При сборке проверяются подпись, совпадение сертификата с локальным ключом и идентификатор приложения. Для каждого ABI проверяются наличие JNI-моста и SHA-256 [сборки libass](../../libs/exoplayer-ass/native/README.md), для всего пакета — наличие уведомлений рендерера. Цель собирает APK в `android/app/build/outputs/apk/release/` внутри приложения. В магазин ничего не отправляется. Перед сборкой проверьте изменения кода и зависимости, которым передаётся доступ к подписи. Используйте доверенную рабочую копию. Сборка получает параметры подписи через окружение дочернего процесса. Не включайте трассировку окружения и не публикуйте дампы.

## Ключ и переносимая копия

`Create` нужен только для **нового** приложения. После публикации восстанавливайте исходный ключ. При ошибке не заменяйте существующий каталог. Хранилище PKCS12 и защищённый Windows DPAPI пароль находятся в `%LOCALAPPDATA%\Letar\AndroidSigning\animatrona-<имя>`. DPAPI привязан к профилю Windows. Одного копирования каталога для перехода на другой компьютер недостаточно.

```powershell
# Проверить доступ и вывести открытый SHA-256 сертификата
pwsh -NoProfile -File tools/android-signing/keys.ps1 Verify player

# Проверить подпись готового APK и сравнить с сертификатом ключа
pwsh -NoProfile -File tools/android-signing/keys.ps1 VerifyApk player

# Проверить экспорт, подпись запроса и удалить временную копию
pwsh -NoProfile -File tools/android-signing/keys.ps1 TestBackup player

# Только при создании совершенно нового приложения
pwsh -NoProfile -File tools/android-signing/keys.ps1 Create player
```

**До первой публикации** сделайте резервные копии для всех приложений. Подготовьте защищённое хранилище вне репозитория и отдельный случайный пароль для каждого файла в менеджере паролей. Используйте от 20 печатных символов ASCII. Подставьте существующую папку на независимом носителе. Сценарий запрашивает пароль скрытым вводом.

```powershell
pwsh -NoProfile -File tools/android-signing/keys.ps1 Backup player -BackupFile 'X:\Android\player.p12'
pwsh -NoProfile -File tools/android-signing/keys.ps1 Backup mobile -BackupFile 'X:\Android\mobile.p12'
pwsh -NoProfile -File tools/android-signing/keys.ps1 Backup tv -BackupFile 'X:\Android\tv.p12'
```

Проверьте восстановление в чистом профиле Windows. Сравните SHA-256 с исходным, затем подпишите проверочную сборку. Для Mobile и TV подставьте соответствующие имя и файл.

```powershell
pwsh -NoProfile -File tools/android-signing/keys.ps1 Restore player -BackupFile 'X:\Android\player.p12'
```

## Проверка обновления

Сверьте сертификат командой `apksigner verify --verbose --print-certs`, пакет, код версии и архитектуры командой `aapt dump badging`. Код версии вычисляется из package.json как `major × 1000000 + minor × 1000 + patch`. Проверьте обновление поверх предыдущей подписанной версии на отдельном тестовом устройстве. Сертификат должен совпасть, а код версии вырасти. Не удаляйте установку с пользовательской историей. Debug APK с другой подписью не подходит для проверки обновления.

Подробнее в [руководстве Android](https://developer.android.com/studio/publish/app-signing) и [инструкции RuStore](https://www.rustore.ru/help/guides/sign-apk).
