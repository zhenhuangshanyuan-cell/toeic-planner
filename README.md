# TOEIC 逆算学習プランナー

試験日・教材を登録するだけで、毎日の学習タスクをAIが自動生成し、Notionに書き込むアプリです。

## 機能

- **逆算プラン生成**: 試験日・教材・1日の学習時間からClaude APIが日次タスクを自動生成
- **Notion自動書き込み**: 生成したプランをNotionの学習計画DBに一括登録
- **毎日のチェックイン**: タスクの完了チェック＋振り返りメモ
- **自動リスケ**: 達成率が80%未満の日があると、残りのプランをAIが再計算してNotionも更新

## セットアップ

### 1. 依存関係インストール

```bash
npm install
```

### 2. Notion側の準備

#### 2-1. Notionインテグレーション作成
1. https://www.notion.so/my-integrations にアクセス
2. 「新しいインテグレーション」をクリック
3. 名前を入力（例: TOEIC Planner）して作成
4. 表示される **Internal Integration Token** をコピー → `NOTION_API_KEY` に使用

#### 2-2. Notionデータベース作成
以下のプロパティを持つデータベースをNotionに作成してください：

| プロパティ名 | 型 |
|---|---|
| タスク名 | タイトル（デフォルト） |
| 予定日 | 日付 |
| 完了 | チェックボックス |
| 内容 | テキスト |
| 合計時間 | 数値 |

#### 2-3. データベースIDを取得
NotionのデータベースURLから取得:
```
https://www.notion.so/xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx?v=...
                      ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
                      これが DATABASE_ID
```

#### 2-4. インテグレーションをDBに接続
データベースページ右上の「…」→「コネクト」→ 作成したインテグレーションを選択

### 3. 環境変数設定

```bash
cp .env.local.example .env.local
```

`.env.local` を開いて以下を入力：

```
ANTHROPIC_API_KEY=sk-ant-...（AnthropicのAPIキー）
NOTION_API_KEY=secret_...（Notionのインテグレーショントークン）
NOTION_DATABASE_ID=...（NotionのデータベースID）
```

### 4. 起動

```bash
npm run dev
```

ブラウザで http://localhost:3000 を開く

## 使い方

### 初回セットアップ（約2分）
1. **01 基本設定**: 試験日・目標スコア・1日の学習時間を入力
2. **02 教材登録**: 使う参考書を追加（名前・ページ数・周回数）
3. **プランを生成**: ボタンを押すとClaudeが逆算してNotionに書き込み

### 毎日のルーティン（1分）
1. http://localhost:3000/checkin を開く
2. 今日のタスクをチェック
3. 振り返りメモを入力して保存
4. 達成率が低い場合は「自動リスケ」ボタンでNotionを更新

### プラン全体の確認
http://localhost:3000/plan でカレンダー形式の全期間プランを確認できます

## ディレクトリ構成

```
toeic-planner/
├── app/
│   ├── page.tsx              # 設定画面（Step 1〜3）
│   ├── checkin/page.tsx      # 毎日のチェックイン
│   ├── plan/page.tsx         # プラン全体表示
│   └── api/
│       ├── generate-plan/    # Claude API → Notion書き込み
│       ├── checkin/          # Notion完了フラグ更新
│       └── reschedule/       # 自動リスケ → Notion更新
├── lib/
│   ├── claude.ts             # Claude API（プラン生成・リスケ）
│   ├── notion.ts             # Notion API（読み書き）
│   └── storage.ts            # ローカルストレージ（プラン・チェックイン）
└── types/index.ts            # 型定義
```
