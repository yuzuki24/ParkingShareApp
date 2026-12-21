"""投稿済み(公開時刻を過ぎた)動画が、だれでも見られる状態かを確認する。
YouTube の oEmbed は公開・限定公開の動画だけ情報を返し、非公開や削除済みは 401/404 になる。"""
import json
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

state = json.loads((Path(__file__).resolve().parent.parent / ".state" / "uploaded.json").read_text())
now = datetime.now(timezone.utc)
for name, v in state.items():
    if not isinstance(v, dict) or not v.get("id") or v.get("deleted"):
        continue
    when = v.get("publish_at")
    due = when and datetime.fromisoformat(when) <= now
    url = f"https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/shorts/{v['id']}"
    try:
        with urllib.request.urlopen(url, timeout=20) as r:
            res = "公開中" if r.status == 200 else f"HTTP {r.status}"
    except urllib.error.HTTPError as e:
        res = {401: "非公開(見られない)", 403: "非公開(見られない)", 404: "見つからない/削除"}.get(e.code, f"HTTP {e.code}")
    print(f"{name:32s} {v['id']}  予定 {when}  {'公開時刻を過ぎた' if due else '予約中'}  → {res}")
