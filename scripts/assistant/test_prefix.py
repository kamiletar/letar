"""Проверки общего префикса без сервера модели."""

import hashlib
import json
from pathlib import Path
import unittest
from unittest.mock import Mock

from runtime import LocalRuntime


class PrefixTests(unittest.TestCase):
    def setUp(self):
        self.runtime = LocalRuntime(Path("unused"), Path("unused.lock"))
        self.runtime.start = Mock(return_value="ready")
        self.runtime._request = Mock(side_effect=self.complete)

    def complete(self, route, timeout, body):
        self.assertEqual(route, "/v1/chat/completions")
        request = json.loads(body)
        question = json.loads(request["messages"][-1]["content"])["query"]
        return {
            "choices": [{"message": {"content": question}}],
            "usage": {"prompt_tokens": 80, "completion_tokens": 2},
            "timings": {"prompt_n": 10 if request["cache_prompt"] else 80},
        }

    def ask(self, text, question, *, reuse=True):
        payload = {"messages": [{"role": "user", "content": json.dumps({"source": text, "query": question})}]}
        if reuse:
            payload["cachePrefix"] = hashlib.sha256(text.encode()).hexdigest()
        return self.runtime.infer(payload)

    def test_same_prefix_has_two_independent_completions(self):
        first = self.ask("first\nlast", "one")
        second = self.ask("first\nlast", "two")
        self.assertEqual([first["text"], second["text"]], ["one", "two"])
        self.assertEqual((first["metrics"]["cache"], second["metrics"]["cache"]), ("miss", "hit"))
        self.assertEqual(second["metrics"]["inputTokens"], 80)
        self.assertEqual(second["metrics"]["replayedTokens"], 10)
        self.assertEqual(self.runtime._request.call_count, 2)

    def test_prefix_changes_and_non_document_calls_clear_slot(self):
        self.ask("first\nlast", "one")
        self.assertEqual(self.ask("first\nrevised", "two")["metrics"]["cache"], "miss")
        self.assertEqual(self.ask("new\nrevised", "three")["metrics"]["cache"], "miss")
        self.assertEqual(self.ask("new\nrevised", "four", reuse=False)["metrics"]["cache"], "disabled")
        self.assertEqual(self.ask("new\nrevised", "five")["metrics"]["cache"], "miss")
        self.runtime.close()
        self.assertEqual(self.ask("new\nrevised", "six")["metrics"]["cache"], "miss")

    def test_failure_clears_prefix(self):
        self.ask("first\nlast", "one")
        self.runtime._request.side_effect = None
        self.runtime._request.return_value = {}
        self.assertEqual(self.ask("first\nlast", "two")["status"], "review")
        self.runtime._request.side_effect = self.complete
        self.assertEqual(self.ask("first\nlast", "three")["metrics"]["cache"], "miss")
