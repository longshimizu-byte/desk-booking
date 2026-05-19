# デスク予約システム（共有版）

ブラウザから席の予約・キャンセル・定期予約ができる、複数人で共有可能なWebアプリです。
データはサーバーのPostgreSQLに保存されるため、誰がアクセスしても同じ予約状況が見えます。

## 構成

- フロントエンド: 単一の `index.html`（HTML + CSS + JavaScript）
- バックエンド: Node.js (Express) — `server.js`
- データベース: PostgreSQL (Renderの無料インスタンス想定)

## ローカルで動かす（任意）

```bash
npm install
# PostgreSQLを起動して接続文字列を設定
export DATABASE_URL="postgres://user:pass@localhost:5432/dbname"
npm start
# → http://localhost:3000 でアクセス
```

## Renderへのデプロイ

1. このリポジトリをGitHubにプッシュ
2. Render で **PostgreSQL** を作成し、Internal Database URL をコピー
3. Render で **Web Service** を作成、リポジトリを連携
   - Build Command: `npm install`
   - Start Command: `npm start`
   - 環境変数 `DATABASE_URL` に手順2の値を設定
4. デプロイ完了後の `https://○○.onrender.com` を共有

## 注意

- 認証機能はありません。URLを知っている人は誰でも予約・編集できます。
- 無料プランのWeb Serviceは15分アクセスがないとスリープし、次回アクセス時に10〜30秒待たされます。
- 8秒ごとに他ユーザーの変更をポーリングして反映します。同時編集時は最後の保存が勝ちます。
