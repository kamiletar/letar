"""Сквозной прогон на одноразовом AOSP Player35 с установленным APK."""
import os
import re
import subprocess
import time
from xml.etree import ElementTree as ET

PKG = "com.letar.animatrona.player"
SERIAL = os.getenv("ANDROID_SERIAL", "")
DEMO_HASH = "6f34e0a6113b12693dc4d58fba239cc032ca884e801ec19163167bde6faeb3c6"
AUDIO = "Studio B"
SIGNS = "Внешние · Надписи · Studio A"


def check_device(serial, name, virtual):
    if (serial, name, virtual) != ("emulator-5580", "Player35", "1"):
        raise RuntimeError("Нужен отдельный эмулятор Player35 на порту 5580")


def check_tracks(ui, audio=AUDIO):
    active = {node.get("content-desc") for node in ui.iter("node") if node.get("checked") == "true"}
    if active != {audio, SIGNS}:
        raise RuntimeError(f"Выбраны другие дорожки: {active}")


def shell(command):
    return subprocess.check_output(["adb", "-s", SERIAL, "shell", command],
                                   encoding="utf-8", timeout=20).strip()


def label(node):
    return node.get("content-desc") or node.get("text", "")


def screen(*expected):
    for _ in range(3):
        data = subprocess.check_output(["adb", "-s", SERIAL, "exec-out", "uiautomator", "dump", "/dev/tty"],
                                       encoding="utf-8", timeout=20)
        if "</hierarchy>" in data:
            ui = ET.fromstring(data[:data.index("</hierarchy>") + len("</hierarchy>")])
            if set(expected) <= {label(n) for n in ui.iter("node")}:
                return ui
        time.sleep(0.5)
    raise RuntimeError(f"Экран не содержит {expected}")


def tap(ui, title):
    node = next(n for n in ui.iter("node") if label(n) == title)
    left, top, right, bottom = map(int, re.findall(r"\d+", node.get("bounds")))
    shell(f"input tap {(left + right) // 2} {(top + bottom) // 2}")
    time.sleep(0.6)


def launch():
    shell(f"am start -W {PKG}/.MainActivity")
    time.sleep(1.5)


def tracks():
    shell("input tap 73 1672; sleep 0.6")
    return screen(AUDIO, SIGNS)


def verify_demo():
    digest = shell(r"cd /sdcard/Download/Animatrona-Demo && find . -type f -exec sha256sum {} \; | sort | sha256sum")
    if not digest.startswith(DEMO_HASH):
        raise RuntimeError("Проверьте содержимое Animatrona-Demo")


def check_missing():
    folder = "/sdcard/Download/Animatrona-Demo"
    for path in (folder + "/Тест - 02.mkv", folder):
        shell(f"am force-stop {PKG}")
        shell(f"test ! -e '{path}.hidden' && mv '{path}' '{path}.hidden'")
        try:
            launch()
            if path == folder:
                screen("Папка недоступна. Подключите накопитель или выберите другую папку.", "Выбрать папку")
            elif any(label(n) == "Серия 02" for n in screen("Серия 01").iter("node")):
                raise RuntimeError("В библиотеке осталась отсутствующая серия")
        finally:
            shell(f"test ! -e '{path}' && mv '{path}.hidden' '{path}'")
    verify_demo()
    print("Проверено исчезновение серии и папки, демофайлы восстановлены", flush=True)


def run():
    check_device(SERIAL, shell("getprop ro.boot.qemu.avd_name"), shell("getprop ro.kernel.qemu"))
    if not shell("wm size").endswith("1080x1920") or not shell(f"pm path {PKG}"):
        raise RuntimeError("Проверьте размер экрана и установку Player")
    verify_demo()
    if shell(f"pm clear {PKG}") != "Success":
        raise RuntimeError("Не удалось очистить данные тестового плеера")
    launch()
    tap(screen("Выбрать папку"), "Выбрать папку")
    tap(screen("Files in Animatrona-Demo", "Тест - 01.mkv", "Тест - 02.mkv", "USE THIS FOLDER"), "USE THIS FOLDER")
    tap(screen("ALLOW"), "ALLOW")
    print("Доступ подтверждён", flush=True)
    tap(screen("Серия 01", "Серия 02"), "Серия 01")
    # Во время воспроизведения короткого ролика UI Automator не дожидается покоя.
    shell("sleep 1; input tap 540 1526; sleep 0.6")
    screen("Смотреть", "Тест - 01.mkv")
    tap(tracks(), AUDIO)
    time.sleep(1)
    tap(tracks(), SIGNS)
    shell("sleep 1; input tap 520 1387; sleep 0.8")
    screen("Смотреть", "0:03")
    menu = tracks()
    check_tracks(menu)
    for audio in ("Studio A", AUDIO):
        tap(menu, audio)
        time.sleep(1)
        menu = tracks()
        check_tracks(menu, audio)
    print("Пауза 0:03, Studio B и надписи выбраны", flush=True)
    shell("input tap 1005 1462; sleep 0.5; input tap 615 1468; sleep 0.5")
    tap(screen("До 30 кадров/с"), "До 30 кадров/с")
    tap(screen("0:03", "Следующая серия"), "Следующая серия")
    screen("Тест - 02.mkv", "Смотреть")
    check_tracks(tracks())
    print("Дорожки перенесены на вторую серию", flush=True)
    shell(f"am force-stop {PKG}")
    launch()
    tap(screen("0:03 / 0:08", "Серия 01"), "Серия 01")
    shell("sleep 0.8; input tap 540 1526; sleep 0.6")
    screen("Смотреть", "Тест - 01.mkv")
    check_tracks(tracks())
    shell("input tap 1005 1462; sleep 0.5")
    screen("Плавность ASS · до 30 кадров/с")
    print("После перезапуска сохранены позиция, дорожки и плавность ASS", flush=True)
    check_missing()


if __name__ == "__main__":
    if os.getenv("PLAYER_RESET_AVD") != "Player35" or SERIAL != "emulator-5580":
        raise SystemExit("Для сброса данных укажите PLAYER_RESET_AVD=Player35 и ANDROID_SERIAL=emulator-5580")
    run()
