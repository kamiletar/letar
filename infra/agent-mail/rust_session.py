"""Возобновление фиксированной сессии Agent Mail Rust без ротации токена."""

import argparse
from contextlib import closing
from http.client import HTTPConnection, HTTPException
import json
import os
from pathlib import Path
import re


class MailError(Exception):
    pass


class MailClient:
    def __init__(self, port, bearer_token):
        self.connection = HTTPConnection("127.0.0.1", port, timeout=30)
        self.bearer_token = bearer_token
        self.session_id = None
        self.request_id = 0

    def close(self):
        self.connection.close()

    def request(self, method, params, notification=False):
        request = {"jsonrpc": "2.0", "method": method, "params": params}
        if not notification:
            self.request_id += 1
            request["id"] = self.request_id
        headers = {
            "Accept": "application/json, text/event-stream",
            # Локальный Rust допускает запуск без bearer. При наличии токена передаём его ниже.
            "Content-Type": "application/json",
        }
        if self.bearer_token:
            headers["Authorization"] = f"Bearer {self.bearer_token}"
        if self.session_id:
            headers["Mcp-Session-Id"] = self.session_id
        self.connection.request("POST", "/mcp/", json.dumps(request).encode(), headers)
        response = self.connection.getresponse()
        new_session = response.getheader("Mcp-Session-Id")
        if new_session:
            self.session_id = new_session
        if not 200 <= response.status < 300:
            raise MailError(f"{method}: HTTP {response.status}")
        if notification:
            response.read()
            return None
        if response.getheader("Content-Type", "").startswith("text/event-stream"):
            for line in response:
                if line.startswith(b"data:"):
                    decoded = json.loads(line[5:])
                    if decoded.get("id") == request["id"]:
                        break
            else:
                raise MailError(f"{method}: в потоке MCP отсутствует ответ")
            response.close()
            self.connection.close()
        else:
            decoded = json.load(response)
        if decoded.get("id") != request["id"] or "error" in decoded:
            raise MailError(f"{method}: сервер MCP отклонил запрос")
        return decoded["result"]

    def initialize(self):
        self.request("initialize", {
            "protocolVersion": "2025-03-26",
            "clientInfo": {"name": "letar-rust-session", "version": "1"},
            "capabilities": {},
        })
        self.request("notifications/initialized", {}, notification=True)

    def call(self, name, **arguments):
        response = self.request("tools/call", {"name": name, "arguments": arguments})
        if response.get("isError"):
            raise MailError(f"{name}: Agent Mail отклонил запрос")
        if "structuredContent" in response:
            return response["structuredContent"]
        return json.loads(response["content"][0]["text"])


def resume_session(client, project, name, token, paths, reason, ttl, inbox_limit):
    identity = {"project_key": project, "agent_name": name}
    # Этот вызов проверяет токен и не вызывает register_agent для существующего имени.
    status = client.call("unretire_agent", **identity, registration_token=token)
    if status.get("status") != "active" or status.get("agent_name") != name:
        raise MailError("Сервер не подтвердил точное имя активного агента")
    agent = client.call("whois", **identity, include_recent_commits=False)
    if agent.get("name") != name or "id" not in agent:
        raise MailError("Сервер не подтвердил профиль агента")
    inbox = client.call(
        "fetch_inbox", **identity, limit=inbox_limit, include_bodies=True, mark_read=False,
    )
    reservations = None
    if paths:
        reservations = client.call(
            "file_reservation_paths", **identity, paths=paths, reason=reason,
            ttl_seconds=ttl, exclusive=True,
        )
    return {
        "agent": {"id": agent["id"], "name": agent["name"]},
        "file_reservations": reservations,
        "inbox": inbox,
    }


def registration_token(name, table):
    supplied = os.environ.get("AGENT_MAIL_REGISTRATION_TOKEN")
    if supplied:
        return supplied
    for line in table.read_text(encoding="utf-8-sig").splitlines():
        cells = line.strip().strip("|").split("|")
        if len(cells) != 3 or cells[1].strip().strip("`") != name:
            continue
        field = cells[2].strip()
        codes = re.findall(r"`([^`]+)`", field) or [field]
        tokens = [value for value in codes if re.fullmatch(r"[A-Za-z0-9_-]{32,128}", value)]
        if len(tokens) == 1:
            return tokens[0]
        break
    raise MailError("Для указанного имени не найден один токен регистрации")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", required=True, type=int)
    parser.add_argument("--project", default="c-web-letar")
    parser.add_argument("--agent", required=True)
    table = Path.home() / ".claude/projects/C--web-letar/memory/agent_fixed_names_tokens.md"
    parser.add_argument("--token-table", type=Path, default=table)
    parser.add_argument("--path", action="append", default=[])
    parser.add_argument("--reason", default="")
    parser.add_argument("--ttl", type=int, default=3600)
    parser.add_argument("--inbox-limit", type=int, default=10)
    args = parser.parse_args()
    if not 1 <= args.port <= 65535 or not 1 <= args.inbox_limit <= 50 or args.ttl < 60:
        parser.error("Проверьте порт, ttl (от 60 секунд) и размер inbox (1–50)")
    bearer = os.environ.get("AGENT_MAIL_HTTP_TOKEN")
    try:
        token = registration_token(args.agent, args.token_table)
        with closing(MailClient(args.port, bearer)) as client:
            client.initialize()
            result = resume_session(
                client, args.project, args.agent, token, args.path, args.reason,
                args.ttl, args.inbox_limit,
            )
        print(json.dumps(result, ensure_ascii=False, indent=2))
    except (MailError, HTTPException, OSError, ValueError, KeyError, IndexError) as error:
        # Ошибки транспорта и декодера могут содержать части входных данных.
        detail = str(error) if isinstance(error, MailError) else type(error).__name__
        parser.exit(1, f"Сессия Agent Mail не подтверждена. {detail}\n")


if __name__ == "__main__":
    main()
