# 雑学ラップ部 uploader — YouTubeショート自動生成・投稿

> **YouTube channel:** [雑学ラップ部 (@zatsugaku_rap_bu)](https://www.youtube.com/@zatsugaku_rap_bu) — ▶ YouTube
> 本ツールは **YouTube API Services** を利用しています / This tool uses YouTube API Services.
>
> - [Privacy Policy / プライバシーポリシー](PRIVACY.md)
> - [Terms of Service / 利用規約](TERMS.md)
> - [YouTube Terms of Service](https://www.youtube.com/t/terms) ・ [Google Privacy Policy](https://policies.google.com/privacy)
> - アクセスの取り消し / Revoke access: https://security.google.com/settings/security/permissions

目標: **チャンネル登録者 10,000人**
チャンネル: **雑学ラップ部** (@zatsugaku_rap_bu)。身近な疑問に、研究や公的機関の出典つきで、韻を踏んだラップで1分以内に答える縦型ショートです。

## 曲形式 (`"format": "song"`, 現在の既定)
- 構成: サビ(2小節) → ヴァース(8) → サビ → ヴァース(6) → サビ の20小節・約53秒。最後がサビで終わり、ショートのループ再生で頭のサビへ途切れずに戻る
- サビ1小節目はチャンネル共通の歌メロ「なぜなぜ なぜなぜ♪」(VOICEVOXの歌声)。2小節目は回ごとの `"hook"` の一行(高い声を重ねる)
- ラップは VOICEVOX の自然なモーラの長短を活かしたまま小節に収め、言葉(アクセント句)の頭だけを16分音符へ寄せる(機械っぽさを避けつつビートに乗る)。韻は少し強調、ヴァースの行末に合いの手
- 見入らせる工夫: 歌詞はカラオケ式(今歌っている言葉がアクセント色、歌い終えた言葉は白、これからは半透明。発音タイミングはVOICEVOXのモーラ長から算出)/ 写真は半小節ごとに寄り⇔引きを切り替えてカット感 / 場面転換に「シュッ」の効果音
- ビート: 歌い出しはドラム薄め、サビ前は後半でドラムを止めてライザー、サビはオープンハット追加。サビの映像は毎拍フラッシュ

## ラップ形式 (`"format": "rap"`)
- `src/beat.py` … ビートをプログラムで合成。`"beat": "trap"` で洋楽風トラップ(16分/3連ハイハットロール・808スライド・ベル)、既定はブーンバップ。サンプル音源を使わないので著作権の心配なし。エピソードごとにコード進行が変わる
- `src/rap.py` … 歌詞1行=1小節。行頭をダウンビートに合わせ、小節に収まる速さに自動調整。`{}` で囲んだ韻をアクセント色で表示、拍に合わせて背景がズーム、小節頭でフラッシュ
- `src/tts.py` … 声。GitHub Actions では **VOICEVOX**(人間に近い自然な声)を使用。既定は「玄野武宏/ノーマル」、Variables の `VOICEVOX_SPEAKER` で変更可。ローカルで VOICEVOX が無いときは Open JTalk(機械的な声)
  - VOICEVOX のキャラクターは各利用規約に従う必要があります(多くは商用可・クレジット必須)。クレジット「VOICEVOX:キャラ名」は説明欄に自動で入ります

- `"adlibs": true` で行末に合いの手(イェー/レッツゴー等)、`"voice": {"speaker": "四国めたん/セクシー", "pitch": -0.02}` でエピソードごとに声を指定
- `src/voice_samples.py` … 声の聴き比べ動画 (`python src/voice_samples.py out/x.mp4 female trap`)

```json
{"format": "rap", "bpm": 82, "beat": "trap", "adlibs": true, "scenes": [{"big": "心臓×3", "photo": "pexels:3046629", "bg": "octopus underwater",
  "lines": ["タコの心臓 なんと{三つ}", "なぜ三つ？ 今から{解説}"]}]}
```

## 仕組み

```
Claude(毎日のスケジュールタスク)        GitHub Actions
  ネタ選び → 台本JSONを episodes/ に追加 ─push→  render.py: 音声合成(Open JTalk) + スライド + ffmpeg → mp4
                                                upload.py: YouTube Data API で投稿 → .state/uploaded.json に記録
```

- `episodes/*.json` … 1本ぶんの台本(タイトル・説明・タグ・シーン)
- `src/render.py` … 1080x1920 / 60秒以内のmp4を生成。背景はシーンごとに Pexels の実写動画(無料・商用可)、音声は Open JTalk、字幕はフレーズ単位で音声と同期
- `src/upload.py` … 未投稿のものだけアップロード(二重投稿しない)
- `src/get_refresh_token.py` … 初回だけ手元PCで実行するOAuth用スクリプト
- `topics.md` … ネタ帳(投稿済み・予定)

## 調査結果とジャンル選定の理由

| 観点 | 調査で分かったこと | 判断 |
|---|---|---|
| 伸びる形式 | 顔出しなしの解説・雑学・物語系ショートが伸びやすい。教育系ショートは視聴完了率が高い | 顔出しなしの解説ショート |
| 定番テーマ | 科学の雑学・歴史・宇宙・未解決事件・お金の解説が「顔出しなしで成立する実績フォーマット」 | 科学・生き物・身近な「なぜ？」 |
| 収益化ルール | 2026年7月にYouTubeが「Inauthentic content」の基準を明確化。**汎用的・繰り返しの量産動画は収益化対象外**。AIの利用自体は可だが、チャンネル全体で独自性を審査 | 毎回「出典」と「意外な一言」を入れ、テンプレの使い回しに見えないようにする |

出典: [lilys.ai: Best YouTube Shorts Niches 2026](https://lilys.ai/en/notes/youtube-shorts-automation-20251230/best-youtube-shorts-niches-2026) / [revid.ai: AI YouTube Shorts 2026](https://www.revid.ai/blog/ai-youtube-shorts) / [digen.ai: 顔出しなしチャンネル 2026](https://resource.digen.ai/how-to-create-faceless-youtube-channels-2026-ja/) / [Tubefilter: inauthentic content policy](https://www.tubefilter.com/2026/07/13/youtube-inauthentic-content-monetization-policy-update/) / [TechCrunch](https://techcrunch.com/2026/07/20/youtube-clarifies-policies-around-ai-slop-and-upsetting-videos/)

### 伸びている動画から取り入れた「型」(内容のコピーはしない)
1. **冒頭1秒で疑問を提示**(「タコの心臓はなぜ3つ？」)。質問は画面上部に常時表示
2. **画面中央にキーワードを大きく**、下に字幕 → 無音でも理解できる
3. **40〜50秒**で完結、最後に「毎日1つ、なぜを解決」で登録を促す
4. **進捗バー**で最後まで見てもらう
5. 1テーマ1答え。シリーズ化して「次も見たい」にする

## 1万人までの運用計画

| 期間 | 投稿 | やること |
|---|---|---|
| 1〜30日 | 毎日1〜2本 | ジャンル内でテーマを幅広く試す(生き物/体/宇宙/食べ物/日常) |
| 31〜90日 | 毎日2本 | YouTube Studioで「視聴維持率」「スワイプされずに視聴された割合」上位のテーマに寄せる |
| 91日〜 | 毎日2〜3本 | 伸びた回の続編・シリーズ化、長尺(まとめ回)も検討 |

※ショートは1本のバズで数千人単位の登録が入ることがある一方、伸びる保証はありません。上位の動画の傾向を見て `topics.md` を更新していきます。

## 初期設定(あなたの作業・初回だけ)

Googleアカウント/チャンネルの作成は本人確認(電話番号・CAPTCHA)があるため自動化できません。

1. **チャンネル作成**: YouTubeで新しいチャンネル(ブランドアカウント推奨)を作成。名前例「1分でわかる なぜ？」
2. **Google Cloud**: [console.cloud.google.com](https://console.cloud.google.com/) でプロジェクトを作成 → 「YouTube Data API v3」を有効化
3. **OAuth同意画面**: 外部 / スコープ `youtube.upload` / **公開ステータスを「本番環境」にする**(「テスト」のままだとトークンが7日で失効します)
4. **認証情報**: 「OAuthクライアントID」→ 種類「デスクトップアプリ」→ クライアントIDとシークレットを控える
5. **トークン取得**(手元PCで): `python src/get_refresh_token.py <CLIENT_ID> <CLIENT_SECRET>` → チャンネルのアカウントで許可
6. **GitHub Secrets**: リポジトリ Settings → Secrets and variables → Actions に
   `YT_CLIENT_ID` / `YT_CLIENT_SECRET` / `YT_REFRESH_TOKEN` を登録
7. **実写背景**: [pexels.com/api](https://www.pexels.com/api/) で無料のAPIキーを取得し、Secrets に `PEXELS_API_KEY` として登録(未登録だと背景はグラデーションになります)
8. (任意)Variables に `YT_PRIVACY` = `public`

### 重要: 公開設定について
YouTubeの規約で、**監査(audit)前のAPIプロジェクトからの投稿は「非公開」に固定**されます。
- 最初はStudioで手動で「公開」に切り替える(1本数秒)
- 並行して [YouTube API Services 監査フォーム](https://support.google.com/youtube/contact/yt_api_form) を申請すると、以後は自動で公開投稿できます

### 枠(クォータ)
アップロード1本 = 1,600ユニット / 1日10,000ユニット → **1日最大6本**まで。

## 台本の書き方
各シーンに `say`(読み上げ)・`big`(中央の大見出し)・`bg`(背景素材の英語検索語, 例 `octopus underwater`)・`video`(任意, 使うPexels動画を固定 例 `pexels:15623347` ※APIキー不要)・`photo`(任意, 使う写真を固定 例 `pexels:3046629`)・`source`(任意, 出典) を書きます。
背景は `video` 指定のPexels動画(公式ダウンロードリンク経由・キー不要) → Pexels動画検索(要 `PEXELS_API_KEY`) → `photo` 指定の実写写真(ゆっくりズーム＋パン) → Wikimedia Commons(キー不要・CC0/PD/CC BY のみ) → グラデーション の順に使います。Commons素材のクレジットは説明欄に自動で追記されます。
任意で `assets/bgm.mp3` を置くとBGMを小さく敷きます(著作権フリー音源のみ)。

## ローカルで試す
```bash
pip install -r requirements.txt   # ffmpeg も必要
python src/render.py episodes/001_octopus_hearts.json --out out
```
