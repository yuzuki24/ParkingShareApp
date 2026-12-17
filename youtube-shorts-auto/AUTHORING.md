# 台本の自動追加 (毎日のスケジュール実行用の手順)

毎日1回、Claude のスケジュール実行がこの手順で新しい台本を2本追加して push します。
push すると GitHub Actions が動画を作り、YouTube に 12:00 / 19:00 (日本時間) の予約公開でアップロードします。

## 手順
1. ブランチ `claude/youtube-video-summary-no371e` を最新にする。
2. 未アップロードの台本数を数える: `episodes/*.json` のうち `.state/uploaded.json` に無いもの。
   **6本以上あれば何も追加せず終了**(ストック過多を防ぐ)。
3. `topics.md` の「予定」の上から2つを選ぶ(予定が少なければ、同じルールで新しい「なぜ？」ネタを5つ以上追記してから選ぶ)。
4. 既存の `episodes/004_onion_tears.json` と同じ形式で、次の番号の JSON を2本書く。
5. `topics.md` で選んだネタを「投稿済み・作成済み」に番号付きで移す。
6. `python3 -c "import json,glob;[json.load(open(f)) for f in glob.glob('youtube-shorts-auto/episodes/*.json')]"` で JSON を確認。
7. コミットして `git push -u origin claude/youtube-video-summary-no371e`。

## 台本のルール
- `series` は「雑学ラップ部」。`format: "song"`, `bpm: 90`, `beat: "trap"`, `adlibs: true`, `voice` は既存と同じ(四国めたん/セクシー)。
- シーンは7つ、各シーンの `lines` は2行。7つ目は締め(`["毎日ひとつ なぜを{解決}", "フォローして 次も{チェック}"]`)。
- 1行は読み(カナ)で **16モーラ以内**。韻を踏む語を `{}` で囲む(1行に1か所)。
- `hook` は「〜 {英語っぽいカタカナ}」の短い1行(例「食べ物で染まる {ピンク}」)。
- `big` は4〜8文字の見出し。`source` に出典(論文・NASA・大学・公的機関など)を書き、説明文の「参考:」にも入れる。
- 事実は確かな出典があるものだけ。諸説ある内容は「〜説」「〜と言われる」と書く。
- 健康・医療・お金・時事・政治・事故/災害は扱わない。ブランドのロゴやお酒が大きく映る映像は避ける。
- `title` は「〜の理由をラップで #雑学 #shorts」形式、`tags` は8個前後。

## 背景動画 (Pexels、APIキー不要)
- WebSearch で `allowed_domains: ["pexels.com"]`、クエリ「pexels video <英語の被写体>」で探し、
  `https://www.pexels.com/video/<slug>-<ID>/` の ID を各シーンの `"video": "pexels:<ID>"` に入れる。
- 動画が見つからないシーンは写真の ID を `"photo": "pexels:<ID>"` に入れる(ゆっくりズームで表示)。
- 同じ動画を連続するシーンで使わない。内容とシーンが合っているものを選ぶ。
