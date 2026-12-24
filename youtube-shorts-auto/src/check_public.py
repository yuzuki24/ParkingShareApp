"""投稿済み(公開時刻を過ぎた)動画が、だれでも見られる状態かを確認する。
YouTube の oEmbed は公開・限定公開の動画だけ情報を返し、非公開や削除済みは 401/404 になる。"""
import json
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

import os
import urllib.parse


def stats(ids):
    """リフレッシュトークンに閲覧権限(youtube.readonly)があれば再生数・高評価・コメント数を返す。"""
    cid, sec, rt = (os.environ.get(k) for k in ("YT_CLIENT_ID", "YT_CLIENT_SECRET", "YT_REFRESH_TOKEN"))
    if not (cid and sec and rt and ids):
        return {}
    try:
        tok = json.load(urllib.request.urlopen(urllib.request.Request(
            "https://oauth2.googleapis.com/token", data=urllib.parse.urlencode({
                "client_id": cid, "client_secret": sec, "refresh_token": rt,
                "grant_type": "refresh_token"}).encode()), timeout=20))["access_token"]
        out = {}
        for i in range(0, len(ids), 50):
            q = urllib.parse.urlencode({"part": "statistics", "id": ",".join(ids[i:i + 50])})
            r = json.load(urllib.request.urlopen(urllib.request.Request(
                "https://www.googleapis.com/youtube/v3/videos?" + q,
                headers={"Authorization": "Bearer " + tok}), timeout=20))
            out.update({it["id"]: it["statistics"] for it in r.get("items", [])})
        return out
    except Exception as e:  # 閲覧権限がない(投稿だけの)トークンでは 403 になる
        print("再生数は取得できませんでした(閲覧権限なし):", e)
        return {}


state = json.loads((Path(__file__).resolve().parent.parent / ".state" / "uploaded.json").read_text())
now = datetime.now(timezone.utc)
st = stats([v["id"] for v in state.values() if isinstance(v, dict) and v.get("id") and not v.get("deleted")])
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
    s = st.get(v["id"])
    extra = f"  再生 {s.get('viewCount')} / 高評価 {s.get('likeCount')} / コメント {s.get('commentCount')}" if s else ""
    print(f"{name:32s} {v['id']}  予定 {when}  {'公開時刻を過ぎた' if due else '予約中'}  → {res}{extra}")
