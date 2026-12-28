@echo off
cd /d "%~dp0..\.."
call nx run animatrona-mobile:build-android-release
exit /b %errorlevel%
