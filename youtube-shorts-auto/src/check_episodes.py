"""台本の重複チェック。同じネタ・同じタイトルの動画を二度作らないために、
番号・タイトル・疑問文(hook_title)・サビ(hook)が他の台本と重なっていたら失敗する。

    python src/check_episodes.py
"""
from __future__ import annotations

import json
import re
import sys
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def norm(s: str) -> str:
    s = unicodedata.normalize("NFKC", s or "")
    s = re.sub(r"#\S+", "", s)                      # ハッシュタグ
    s = re.sub(r"[\s{}「」『』？?！!、。・【】()（）]", "", s)
    return s.lower()


def main() -> int:
    seen: dict[tuple[str, str], str] = {}
    errors = []
    for p in sorted((ROOT / "episodes").glob("*.json")):
        try:
            ep = json.loads(p.read_text(encoding="utf-8"))
        except json.JSONDecodeError as e:
            errors.append(f"{p.name}: JSONエラー {e}")
            continue
        keys = {"番号": str(ep.get("id")), "ファイル番号": p.name.split("_")[0],
                "タイトル": norm(ep.get("title", "")), "疑問文": norm(ep.get("hook_title", "")),
                "サビ": norm(ep.get("hook", ""))}
        for kind, v in keys.items():
            if not v:
                continue
            if (kind, v) in seen:
                errors.append(f"{p.name}: {kind}が {seen[(kind, v)]} と重複")
            seen[(kind, v)] = p.name
    for e in errors:
        print("NG", e)
    print("重複なし" if not errors else f"{len(errors)} 件の重複")
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
