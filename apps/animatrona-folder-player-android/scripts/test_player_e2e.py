"""Проверки защиты от сброса основного приложения и ложного выбора."""
import unittest
from xml.etree import ElementTree as ET

from player_e2e import check_device, check_tracks


class PlayerTest(unittest.TestCase):
    def test_only_dedicated_emulator(self):
        check_device("emulator-5580", "Player35", "1")
        for args in [("phone", "Player35", "1"), ("emulator-5580", "Other", "1"),
                     ("emulator-5580", "Player35", "0")]:
            with self.assertRaises(RuntimeError):
                check_device(*args)

    def test_both_radios_must_be_checked(self):
        ui = ET.fromstring('<root><node content-desc="Studio B" checked="true"/>'
                           '<node content-desc="Внешние · Надписи · Studio A" checked="true"/></root>')
        check_tracks(ui)
        for node in ui:
            node.set("checked", "false")
            with self.assertRaises(RuntimeError):
                check_tracks(ui)
            node.set("checked", "true")


if __name__ == "__main__":
    unittest.main()
