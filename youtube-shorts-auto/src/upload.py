"""レンダリング済みのmp4をYouTube Data API v3でアップロードする。

必要な環境変数 (GitHub Secrets に登録):
    YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN
任意:
    YT_PRIVACY  public / unlisted / private (既定 private)

使い方:
    python src/upload.py episodes/001_xxx.json out/001_xxx.mp4
アップロード済みのものは .state/uploaded.json に記録され、二重投稿しない。
"""
from __future__ import annotations

import json
import os
import sys
from pathlib import Path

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


def upload(ep_path: Path, video: Path, token: str) -> str:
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


def main(pairs: list[tuple[Path, Path]]) -> None:
    state = json.loads(STATE.read_text()) if STATE.exists() else {}
    todo = [(e, v) for e, v in pairs if e.name not in state]
    if not todo:
        print("新規アップロードなし")
        return
    token = access_token()
    for ep, video in todo:
        vid = upload(ep, video, token)
        state[ep.name] = vid
        STATE.parent.mkdir(parents=True, exist_ok=True)
        STATE.write_text(json.dumps(state, ensure_ascii=False, indent=2) + "\n")
        print(f"uploaded {ep.name} -> https://youtube.com/shorts/{vid}")


if __name__ == "__main__":
    args = [Path(a) for a in sys.argv[1:]]
    if len(args) % 2:
        raise SystemExit("usage: upload.py EP.json VIDEO.mp4 [EP.json VIDEO.mp4 ...]")
    main(list(zip(args[0::2], args[1::2])))
