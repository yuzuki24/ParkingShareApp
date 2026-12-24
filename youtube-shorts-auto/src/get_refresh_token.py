"""初回だけ自分のPCで実行し、YouTubeアップロード用のリフレッシュトークンを取得する。

    pip install requests
    python get_refresh_token.py CLIENT_ID CLIENT_SECRET

表示されたURLをブラウザで開いてチャンネルのGoogleアカウントで許可すると、
ブラウザが http://localhost:8765/?code=... に戻り、トークンが表示されます。
"""
import sys
import urllib.parse
from http.server import BaseHTTPRequestHandler, HTTPServer

import requests

CLIENT_ID, CLIENT_SECRET = sys.argv[1], sys.argv[2]
REDIRECT = "http://localhost:8765/"
# upload: 投稿 / readonly: 再生数などの確認(自動で伸びた動画を分析するため)
SCOPE = "https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.readonly"

url = "https://accounts.google.com/o/oauth2/v2/auth?" + urllib.parse.urlencode({
    "client_id": CLIENT_ID, "redirect_uri": REDIRECT, "response_type": "code",
    "scope": SCOPE, "access_type": "offline", "prompt": "consent"})
print("このURLをブラウザで開いてください:\n" + url)

code = {}


class H(BaseHTTPRequestHandler):
    def do_GET(self):
        q = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
        code["v"] = q.get("code", [""])[0]
        self.send_response(200)
        self.end_headers()
        self.wfile.write("OK。ターミナルに戻ってください。".encode())

    def log_message(self, *a):
        pass


HTTPServer(("localhost", 8765), H).handle_request()
r = requests.post("https://oauth2.googleapis.com/token", data={
    "code": code["v"], "client_id": CLIENT_ID, "client_secret": CLIENT_SECRET,
    "redirect_uri": REDIRECT, "grant_type": "authorization_code"}, timeout=30)
r.raise_for_status()
print("\nYT_REFRESH_TOKEN =", r.json()["refresh_token"])
