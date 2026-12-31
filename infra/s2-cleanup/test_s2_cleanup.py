"""Проверки на фикстурах без обращения к Docker и рабочему кэшу."""
import json
import subprocess
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import s2_cleanup as gc


def image(n, repo='web', aliases=()):
    return dict(Id=str(n), Created=n, RepoTags=[f'{repo}:{n:09x}', *aliases])


class IsolatedState(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        marker = patch.object(gc, 'ALERT', Path(folder.name) / 'sent')
        marker.start()
        self.addCleanup(marker.stop)


class Policy(IsolatedState):
    def test_retention_uses_success_order_and_distinct_ids(self):
        rows = [image(n) for n in range(1, 8)]
        rows[4]['RepoTags'] = ['web:rollback-123']
        for row in rows:
            row['Tagged'] = 1
        # Версии 6, 2, 1 успешны позже 5. Сборка 3 без подтверждения.
        history = {'web': {'at': 6, 'success': {'5': 2, '1': 3, '2': 4, '6': 5, '7': 6},
                           'last': {'5': 7, '1': 6, '2': 6, '6': 6}}}
        def plan():
            return gc.candidates(rows, {'web': '7'}, set(), 10, history)
        self.assertEqual(plan(), [('web:rollback-123', '5')])
        self.assertFalse(gc.candidates(rows, {'web': '7'}, {'5'}, 10, history))
        self.assertFalse(gc.candidates(rows, {'web': '7'}, set(), 7, history))
        self.assertFalse(gc.candidates(rows, {'web': '7'}, set(), 10, {}))
        rows[4]['Tagged'] = 11
        self.assertFalse(plan())
        rows[4]['Tagged'] = 1
        rows[4]['RepoTags'].append('web:before')
        self.assertFalse(plan())
        rows[4]['RepoTags'].pop()
        del history['web']['success']['2']
        self.assertFalse(plan())

    def test_health_needs_two_observations_and_resets_after_gap(self):
        state = {}
        for ts in [100, 110, 3700]:
            gc.observe(state, {'web': ('a', 'start')}, {'a'}, ts)
            if ts < 3700:
                self.assertFalse(state['web']['success'])
        self.assertEqual(state['web']['success'], {'a': 3700})
        gc.observe(state, {}, set(), 7300)
        self.assertEqual(state['web']['last']['a'], 7300)
        gc.observe(state, {}, set(), 18000)
        self.assertFalse(state.get('web', {}).get('success'))

    def test_observation_roundtrip_and_dry_run(self):
        path = gc.ALERT.parent / 'history.json'
        live = ['id', 'studio:1234567', True, [], 'start', 'healthy']
        image_row = ['id', ['studio:1234567'], '2026-01-01T00:00:00Z', None]
        def scan():
            return ['container', json.dumps(live), 'id', json.dumps(image_row)]
        with patch.object(gc, 'HISTORY', path), patch.object(gc.time, 'time', side_effect=[1, 2, 3602, 7202]), \
                patch.object(gc, 'docker') as docker:
            docker.side_effect = scan() * 3
            gc.inventory()
            self.assertFalse(path.exists())
            gc.inventory(record=True)
            gc.inventory(record=True)
            state = json.loads(path.read_text())['studio']
            self.assertEqual(state['success'], {'id': 3602})
            live[-1] = 'unhealthy'
            docker.side_effect = scan()
            gc.inventory(record=True)
            state = json.loads(path.read_text())['studio']
            self.assertNotIn('sample', state)
            self.assertEqual(state['last']['id'], 7202)

    def test_no_independent_sha_rotation(self):
        for name in ['deploy-affected.sh', 'scripts/deploy-release.sh']:
            script = (Path(__file__).resolve().parents[2] / name).read_text(encoding='utf8')
            self.assertNotIn('docker rmi "${app}:{}"', script)
            self.assertNotIn('docker rmi "${APP}:{}"', script)

    def test_no_pressure_only_records_history(self):
        with patch.object(gc, 'available', return_value=20 * gc.GIB), \
                patch.object(gc, 'busy', return_value=False), \
                patch.object(gc, 'inventory', return_value=([], set())) as scan, \
                patch.object(gc, 'docker') as call:
            gc.run(True)
            scan.assert_called_once_with(record=True)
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

    def test_images_are_report_only_even_under_pressure(self):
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
            docker.assert_called_once_with('builder', 'prune', '--all', '--force', '--filter', 'until=24h')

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


class Telegram(IsolatedState):
    def test_node_sender_without_network(self):
        fake = """
        let calls = 0
        global.fetch = async (url, opts) => {
          calls++
          const { chat_id, text } = JSON.parse(opts.body)
          if (chat_id !== '123' || opts.redirect !== 'error') throw Error()
          if (calls === 1 && url.endsWith('/getChat'))
            return Response.json({ ok: true, result: { type: 'private' } })
          if (calls === 2 && url.endsWith('/sendMessage') && text === 'Тест s2')
            return Response.json({ ok: true, result: { message_id: 7 } })
          throw Error()
        }
        process.on('exit', () => console.log(calls))
        """
        with patch.dict('os.environ', TELEGRAM_BOT_TOKEN='fake', TELEGRAM_CHAT_ID='123',
                        TELEGRAM_API_ROOT='https://api.telegram.org'):
            for script, status, count in [(fake, 0, 2), (fake.replace('private', 'group'), 1, 1),
                                          (fake.replace('message_id: 7', 'message_id: null'), 1, 2)]:
                result = subprocess.run(['node', '-e', script + gc.TELEGRAM_JS],
                                        input='Тест s2'.encode(), capture_output=True, timeout=5)
                self.assertEqual((result.returncode, result.stdout.strip()), (status, str(count).encode()))

    def test_docker_timeout(self):
        with patch.object(subprocess, 'run', side_effect=subprocess.TimeoutExpired('docker', 25)):
            self.assertFalse(gc.send_telegram('Тест'))

    def test_threshold_recovery_and_deduplication(self):
        with patch.object(gc, 'send_telegram', return_value=True) as send:
            gc.notify(1, 10 * gc.GIB)
            send.assert_not_called()
            gc.notify(1, 10 * gc.GIB - 1)
            gc.notify(1, 8 * gc.GIB)
            send.assert_called_once()
            self.assertIn('s2', send.call_args.args[0])
            self.assertNotIn('10,00 ГиБ', send.call_args.args[0])
            gc.notify(1, 22 * gc.GIB)
            gc.notify(3 * gc.GIB, 7 * gc.GIB)
            self.assertEqual(send.call_count, 2)
            self.assertIn('7,00 ГиБ', send.call_args.args[0])

    def test_delivery_failure_does_not_suppress_next_attempt(self):
        with patch.object(gc, 'send_telegram', side_effect=[False, True]) as send:
            gc.notify(1, 2)
            self.assertFalse(gc.ALERT.exists())
            gc.notify(1, 2)
            self.assertTrue(gc.ALERT.exists())
            self.assertEqual(send.call_count, 2)

    def test_only_post_cleanup_and_no_dry_run(self):
        with patch.object(gc, 'available', return_value=8 * gc.GIB), \
                patch.object(gc, 'busy', return_value=False), \
                patch.object(gc, 'browser_plan', return_value=[]), \
                patch.object(gc, 'inventory', return_value=([], set())), \
                patch.object(gc, 'docker', return_value='ok'), \
                patch.object(gc, 'send_telegram', return_value=True) as send:
            gc.run(False)
            send.assert_not_called()
            gc.run(True)
            send.assert_called_once()
            with patch.object(gc, 'available', return_value=gc.TARGET):
                gc.run(True)
                self.assertFalse(gc.ALERT.exists())


if __name__ == '__main__':
    unittest.main()
