"""レンダリング済みのmp4をYouTube Data API v3でアップロードする。

必要な環境変数 (GitHub Secrets に登録):
    YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN
任意:
    YT_PRIVACY   public / unlisted / private (既定 private)。YT_SCHEDULE 指定時は無視
    YT_SCHEDULE  予約公開の時刻 (例 "12:00,19:00")。空なら即時に YT_PRIVACY で公開
    YT_TZ        YT_SCHEDULE の時間帯 (既定 Asia/Tokyo)
    YT_START_AT  最初の1本だけ公開する日時を指定 (例 "2026-12-19T18:00")。以降は YT_SCHEDULE の枠
    MAX_UPLOADS  1回の実行でアップロードする最大本数 (既定 4。API上限 1日約6本)

使い方:
    python src/upload.py episodes/001_xxx.json out/001_xxx.mp4
アップロード済みのものは .state/uploaded.json に記録され、二重投稿しない
(ファイル名かタイトルが記録と一致したらスキップ)。手動で投稿した動画は
"manual_titles": ["タイトル", ...] に書いておけば自動ではアップロードしない。
"""
from __future__ import annotations

import datetime as dt
import json
import os
import sys
from pathlib import Path
from zoneinfo import ZoneInfo

import requests

ROOT = Path(__file__).resolve().parent.parent
STATE = ROOT / ".state" / "uploaded.json"


def access_token() -> str:
    r = requests.post("https://oauth2.googleapis.com/token", data={
        "client_id": os.environ["YT_CLIENT_ID"],
        "client_secret": os.environ["YT_CLIENT_SECRET"],
        "refresh_token": os.environ["YT_REFRESH_TOKEN"],
        "grant_type": "refresh_token",
    }, timeout=30)
    r.raise_for_status()
    return r.json()["access_token"]


def next_slot(state: dict) -> dt.datetime | None:
    """予約枠: 直前に予約した枠の次 (ただし今から2時間以上先) の空き時刻。"""
    spec = os.environ.get("YT_SCHEDULE", "").strip()
    if not spec:
        return None
    tz = ZoneInfo(os.environ.get("YT_TZ", "Asia/Tokyo"))
    start = os.environ.get("YT_START_AT", "").strip()
    if start:
        st = dt.datetime.fromisoformat(start)
        st = st if st.tzinfo else st.replace(tzinfo=tz)
        taken = {dt.datetime.fromisoformat(v["publish_at"]) for v in state.values()
                 if isinstance(v, dict) and v.get("publish_at")}
        if st >= dt.datetime.now(tz) + dt.timedelta(minutes=20) and st not in taken:
            return st
    times = sorted(dt.time.fromisoformat(t.strip()) for t in spec.split(","))
    floor = dt.datetime.now(tz) + dt.timedelta(hours=2)
    last = [dt.datetime.fromisoformat(v["publish_at"]) for v in state.values()
            if isinstance(v, dict) and v.get("publish_at")]
    if last:
        floor = max(floor, max(last).astimezone(tz) + dt.timedelta(minutes=1))
    day = floor.date()
    while True:
        for t in times:
            c = dt.datetime.combine(day, t, tz)
            if c >= floor:
                return c
        day += dt.timedelta(days=1)


def upload(ep_path: Path, video: Path, token: str, publish_at: dt.datetime | None = None) -> str:
    ep = json.loads(ep_path.read_text(encoding="utf-8"))
    desc = ep["description"].replace("\n\n背景映像: Pexels", "")
    credits = video.with_suffix(".credits.txt")
    if credits.exists() and credits.read_text(encoding="utf-8").strip():
        desc += "\n\n映像・写真クレジット:\n" + credits.read_text(encoding="utf-8").strip()
    meta = {
        "snippet": {
            "title": ep["title"][:100],
            "description": desc[:5000],
            "tags": ep.get("tags", []),
            "categoryId": "27",  # Education
            "defaultLanguage": "ja",
            "defaultAudioLanguage": "ja",
        },
        "status": {
            "privacyStatus": os.environ.get("YT_PRIVACY", "private"),
            "selfDeclaredMadeForKids": False,
        },
    }
    if publish_at:
        meta["status"]["privacyStatus"] = "private"
        meta["status"]["publishAt"] = publish_at.astimezone(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    size = video.stat().st_size
    init = requests.post(
        "https://www.googleapis.com/upload/youtube/v3/videos",
        params={"uploadType": "resumable", "part": "snippet,status"},
        headers={"Authorization": f"Bearer {token}",
                 "Content-Type": "application/json; charset=UTF-8",
                 "X-Upload-Content-Type": "video/mp4",
                 "X-Upload-Content-Length": str(size)},
        data=json.dumps(meta), timeout=60)
    init.raise_for_status()
    with video.open("rb") as f:
        r = requests.put(init.headers["Location"], data=f,
                         headers={"Content-Type": "video/mp4", "Content-Length": str(size)},
                         timeout=600)
    r.raise_for_status()
    return r.json()["id"]


def _norm(t: str) -> str:
    import re, unicodedata
    t = unicodedata.normalize("NFKC", t or "")
    return re.sub(r"#\S+|\s|[{}「」『』？?！!、。・【】()（）]", "", t).lower()


def done_titles(state: dict) -> set[str]:
    titles = {_norm(t) for t in state.get("manual_titles", [])}
    titles |= {_norm(v.get("title", "")) for v in state.values() if isinstance(v, dict)}
    titles.discard("")
    return titles


def main(pairs: list[tuple[Path, Path]]) -> None:
    state = json.loads(STATE.read_text()) if STATE.exists() else {}
    todo = []
    for e, v in pairs:
        title = json.loads(e.read_text(encoding="utf-8")).get("title", "")
        if e.name in state or _norm(title) in done_titles(state):
            print(f"skip (投稿済み) {e.name}")
        elif v.exists():
            todo.append((e, v))
    todo = todo[: int(os.environ.get("MAX_UPLOADS", "4"))]
    if not todo:
        print("新規アップロードなし")
        return
    token = access_token()
    for ep, video in todo:
        at = next_slot(state)
        vid = upload(ep, video, token, at)
        title = json.loads(ep.read_text(encoding="utf-8")).get("title", "")
        state[ep.name] = {"id": vid, "title": title, "publish_at": at.isoformat() if at else None}
        STATE.parent.mkdir(parents=True, exist_ok=True)
        STATE.write_text(json.dumps(state, ensure_ascii=False, indent=2) + "\n")
        print(f"uploaded {ep.name} -> https://youtube.com/shorts/{vid}"
              + (f" (公開予約 {at:%m/%d %H:%M})" if at else ""))


if __name__ == "__main__":
    args = [Path(a) for a in sys.argv[1:]]
    if len(args) % 2:
        raise SystemExit("usage: upload.py EP.json VIDEO.mp4 [EP.json VIDEO.mp4 ...]")
    main(list(zip(args[0::2], args[1::2])))
