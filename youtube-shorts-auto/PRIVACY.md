# Privacy Policy / プライバシーポリシー — 雑学ラップ部 uploader

最終更新 / Last updated: 2026-12-17

「雑学ラップ部 uploader」(以下「本ツール」)は、YouTubeチャンネル「雑学ラップ部」(https://www.youtube.com/@zatsugaku_rap_bu)の運営者が、
自分のチャンネルに自作のショート動画をアップロードするためだけに使う個人用ツールです。

## 1. YouTube API Services の利用
- 本ツールは **YouTube API Services** を利用しています。
- 本ツールを利用することで、**YouTube 利用規約** (https://www.youtube.com/t/terms) に同意したものとみなされます。
- **Google プライバシーポリシー**: https://policies.google.com/privacy
- 利用する権限は動画アップロード (`https://www.googleapis.com/auth/youtube.upload`) のみで、使用する API は `videos.insert` のみです。

## 2. 取得・利用・保存する情報
- 運営者本人の OAuth 認証情報(リフレッシュトークン)のみを、運営者の GitHub Actions の暗号化シークレットに保存します。
- 保存するのは、アップロードした動画の ID と公開予約日時のみです(二重投稿防止のため)。
- 運営者以外のユーザーの個人情報や YouTube のデータを取得・保存・表示することはありません。
- Cookie やトラッキング技術は使用しません。

## 3. 共有
- 情報を第三者に販売・提供・共有することはありません。情報は YouTube へのアップロードのためにのみ Google(YouTube)に送信されます。

## 4. データの削除とアクセスの取り消し
- 本ツールのアクセス権は、Google アカウントのセキュリティ設定 (https://security.google.com/settings/security/permissions) からいつでも取り消せます。
- 取り消し後、またはリクエストから 7 日以内に、保存している認証情報を削除します。保存しているその他のデータ(動画IDと予約日時)も要望に応じて削除します。
- 認証済みの API データは最長 30 日を超えて保持しません(動画IDの記録を除く)。

## 5. お問い合わせ
YouTubeチャンネル「雑学ラップ部」のチャンネルページ、または本リポジトリの Issue からご連絡ください。

---

**English summary:** This is a private, single-user tool that uploads the owner's own videos to the owner's own YouTube channel using
YouTube API Services (videos.insert, youtube.upload scope only). By using it you agree to the YouTube Terms of Service
(https://www.youtube.com/t/terms); the Google Privacy Policy (https://policies.google.com/privacy) applies.
Only the owner's OAuth token (stored as an encrypted GitHub secret) and the IDs/scheduled times of uploaded videos are stored.
No other user data is collected or shared. Access can be revoked at any time at https://security.google.com/settings/security/permissions,
and stored credentials are deleted within 7 days of revocation or request.
