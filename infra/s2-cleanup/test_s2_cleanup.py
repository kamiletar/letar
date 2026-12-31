"""Проверки на фикстурах без обращения к Docker и рабочему кэшу."""
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import s2_cleanup as gc


def image(n, repo='web', aliases=()):
    return dict(Id=str(n), Created=n, RepoTags=[f'{repo}:{n:09x}', *aliases])


class Policy(unittest.TestCase):
    def test_only_old_single_sha_before_three_previous(self):
        rows = [image(n) for n in range(1, 9)]
        rows += [image(9, 'web-db'), image(10, 'other')]
        rows[1] = image(2, aliases=['web:rollback'])
        rows[2] = image(3, aliases=['other:latest'])
        self.assertEqual(gc.candidates(rows, {'web': '8'}, {'4', '8'}, 6),
                         [('web:000000001', '1')])

    def test_unknown_active_or_rollback_keeps_previous_and_newer(self):
        rows = [image(n) for n in range(1, 8)]
        for active in ({}, {'web': 'unknown'}, {'web': '4'}):
            self.assertFalse(gc.candidates(rows, active, set(), 100))
        self.assertFalse(gc.candidates(rows, {'web': '7'}, set(), 1))

    def test_bad_tag_and_aliases_are_not_versions(self):
        rows = [image(n) for n in range(1, 5)]
        rows += [dict(Id='x', Created=2, RepoTags=['web:latest', 'web:before'])]
        self.assertFalse(gc.candidates(rows, {'web': '4'}, set(), 100))

    def test_no_pressure_no_docker(self):
        with patch.object(gc, 'available', return_value=20 * gc.GIB), patch.object(gc, 'docker') as call:
            gc.run(True)
            call.assert_not_called()

    def test_busy_skips(self):
        with patch.object(gc, 'available', return_value=1), patch.object(gc, 'busy', return_value=True), \
                patch.object(gc, 'docker') as call:
            gc.run(True)
            call.assert_not_called()

    def test_browser_cache(self):
        with tempfile.TemporaryDirectory() as d:
            base = Path(d).resolve()
            for v in range(150, 155):
                p = base / 'chrome' / f'linux-{v}.0.0.1' / 'chrome-linux64'
                p.mkdir(parents=True)
                (p / 'chrome').touch()
            profile = base / 'chrome/linux-151.0.0.1/chrome-linux64/Default'
            profile.mkdir()
            old = base / 'chrome/linux-150.0.0.1'
            self.assertEqual(list(gc.obsolete(base, (152, 0, 0, 1), 10**10)), [old])
            self.assertFalse(list(gc.obsolete(base, (160, 0, 0, 1), 10**10)))
            self.assertFalse(list(gc.obsolete(base, (152, 0, 0, 1), 0)))

    def test_dry_run_and_recheck_before_removal(self):
        candidate = ('web:000000001', 'id')
        with patch.object(gc, 'available', return_value=15 * gc.GIB), \
                patch.object(gc, 'busy', return_value=False), \
                patch.object(gc, 'browser_plan', return_value=[]), \
                patch.object(gc, 'inventory', return_value=([candidate], set())) as inventory, \
                patch.object(gc, 'docker', return_value='ok') as docker:
            gc.run(False)
            docker.assert_not_called()
            inventory.side_effect = [([candidate], set()), ([], set())]
            gc.run(True)
            docker.assert_called_once_with('builder', 'prune', '--all', '--force', '--filter', 'until=24h')
            docker.reset_mock()
            inventory.side_effect = None
            gc.run(True)
            docker.assert_called_with('image', 'rm', '--no-prune', candidate[0])

    def test_critical_pressure_stops_when_target_reached(self):
        with patch.object(gc, 'available', side_effect=[1, 1, 1, 1, gc.TARGET, gc.TARGET]), \
                patch.object(gc, 'busy', return_value=False), \
                patch.object(gc, 'browser_plan', return_value=[]), \
                patch.object(gc, 'inventory', return_value=([('web:000000001', 'id')], set())), \
                patch.object(gc, 'docker', return_value='ok') as docker:
            gc.run(True)
            self.assertEqual(docker.call_count, 2)
            docker.assert_called_with('builder', 'prune', '--all', '--force')

    def test_mounted_cache_is_kept(self):
        with patch.object(gc, 'command', return_value=''), patch.object(gc, 'pinned') as pinned:
            for path in [gc.CACHE.parent, gc.CACHE, gc.CACHE / 'chrome']:
                self.assertEqual(gc.browser_plan({path}), [])
            pinned.assert_not_called()


if __name__ == '__main__':
    unittest.main()
