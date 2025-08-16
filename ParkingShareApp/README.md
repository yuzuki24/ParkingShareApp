# ParkingShare App

駐車場シェア + 即時マップ表示アプリ

## 📱 アプリ概要

個人や法人が空いている駐車場をシェアできるサービスです。ユーザーは現在地付近または目的地周辺の駐車場を即時にマップ上で検索・予約可能で、駐車場オーナーは駐車場を登録・管理できます。

## 🎯 主要機能

### ユーザー側（借りる人）
- 🗺️ **マップ表示**: 現在地取得と駐車場ピン表示
- 🔍 **駐車場検索**: 現在地・目的地検索
- 📋 **駐車場詳細**: 写真・料金・営業時間・空き状況
- 📅 **予約・決済**: 日時選択とダミー決済
- 👤 **マイページ**: プロフィール・予約履歴

### オーナー側（貸す人）
- 🏢 **駐車場登録**: 住所・写真・料金設定
- 📊 **予約管理**: 予約一覧・ステータス管理
- 💰 **収益管理**: 収益表示・レポート
- ⚙️ **オーナー管理**: 駐車場編集・削除

## 🛠 技術スタック

- **フレームワーク**: Expo (React Native)
- **状態管理**: Redux Toolkit
- **ナビゲーション**: React Navigation
- **マップ**: react-native-maps
- **位置情報**: expo-location
- **画像処理**: expo-image-picker
- **UI**: expo-linear-gradient, @expo/vector-icons
- **言語**: TypeScript

## 🚀 セットアップ

### 前提条件
- Node.js (v16以上)
- npm または yarn
- Expo CLI
- iOS Simulator または Android Emulator

### インストール手順

1. **リポジトリのクローン**
```bash
git clone <repository-url>
cd ParkingShareApp
```

2. **依存関係のインストール**
```bash
npm install
```

3. **Expo CLIのインストール（未インストールの場合）**
```bash
npm install -g @expo/cli
```

4. **アプリの起動**
```bash
npm start
```

5. **デバイスでの実行**
- iOS: `npm run ios`
- Android: `npm run android`
- Web: `npm run web`

## 📱 アプリの使い方

### 初回起動
1. アプリを起動すると認証画面が表示されます
2. メールアドレスとパスワードを入力するか、「ゲストとして利用」を選択
3. ユーザータイプ（借りる人/貸す人）を選択

### ユーザー機能
1. **駐車場検索**: マップ上で駐車場を探す
2. **詳細確認**: ピンをタップして駐車場詳細を確認
3. **予約**: 日時を選択して予約
4. **履歴確認**: マイページで予約履歴を確認

### オーナー機能
1. **駐車場登録**: 基本情報・料金・営業時間・写真を設定
2. **予約管理**: 予約の承認・拒否・完了処理
3. **収益確認**: 収益サマリーとレポート

## 🏗 プロジェクト構造

```
ParkingShareApp/
├── src/
│   ├── components/
│   │   └── common/
│   │       ├── Button.tsx
│   │       └── Card.tsx
│   ├── screens/
│   │   ├── common/
│   │   │   ├── AuthScreen.tsx
│   │   │   └── RoleSelectionScreen.tsx
│   │   ├── user/
│   │   │   ├── MapScreen.tsx
│   │   │   ├── ParkingDetailScreen.tsx
│   │   │   ├── BookingScreen.tsx
│   │   │   └── UserProfileScreen.tsx
│   │   └── owner/
│   │       ├── OwnerDashboardScreen.tsx
│   │       ├── ParkingRegistrationScreen.tsx
│   │       ├── OwnerBookingManagementScreen.tsx
│   │       └── OwnerProfileScreen.tsx
│   ├── store/
│   │   └── store.ts
│   └── types/
│       └── index.ts
├── App.tsx
├── package.json
└── README.md
```

## 🔧 設定

### 環境変数
現在はダミーデータを使用していますが、本格運用時には以下の環境変数を設定してください：

```env
# Firebase設定
FIREBASE_API_KEY=your_api_key
FIREBASE_AUTH_DOMAIN=your_auth_domain
FIREBASE_PROJECT_ID=your_project_id
FIREBASE_STORAGE_BUCKET=your_storage_bucket
FIREBASE_MESSAGING_SENDER_ID=your_sender_id
FIREBASE_APP_ID=your_app_id

# Google Maps API
GOOGLE_MAPS_API_KEY=your_google_maps_api_key

# Stripe設定（決済用）
STRIPE_PUBLISHABLE_KEY=your_stripe_publishable_key
```

## 🚧 開発状況

### 実装済み機能
- ✅ 認証・ユーザー管理
- ✅ マップ表示・位置情報取得
- ✅ 駐車場検索・詳細表示
- ✅ 予約システム（ダミー）
- ✅ オーナー管理画面
- ✅ 収益管理（ダミー）

### 今後の実装予定
- 🔄 Firebase連携
- 🔄 リアルタイム決済（Stripe）
- 🔄 プッシュ通知
- 🔄 評価・レビュー機能
- 🔄 チャット機能
- 🔄 多言語対応

## 🐛 トラブルシューティング

### よくある問題

1. **依存関係のエラー**
```bash
npm install --force
```

2. **Metro bundlerのキャッシュクリア**
```bash
npx expo start --clear
```

3. **iOS Simulatorでの位置情報エラー**
- シミュレーターの位置情報を有効にする
- アプリの位置情報許可を確認

4. **Android Emulatorでのマップ表示エラー**
- Google Play Servicesが有効か確認
- API Keyが正しく設定されているか確認

## 📄 ライセンス

このプロジェクトはMITライセンスの下で公開されています。

## 🤝 コントリビューション

1. このリポジトリをフォーク
2. 機能ブランチを作成 (`git checkout -b feature/AmazingFeature`)
3. 変更をコミット (`git commit -m 'Add some AmazingFeature'`)
4. ブランチにプッシュ (`git push origin feature/AmazingFeature`)
5. プルリクエストを作成

## 📞 サポート

質問や問題がある場合は、Issueを作成してください。

---

**注意**: このアプリは現在プロトタイプ段階です。本格運用前にセキュリティ、パフォーマンス、ユーザビリティの改善が必要です。
