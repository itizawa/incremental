# GPUが足りない!〜ベンチマークを駆け上がれ〜

AI開発スタートアップの開発者になって、データと計算資源を集めてモデルを学習させ、6つのベンチマークで人間超え(AGI)を目指す放置系インクリメンタルゲームです。ブラウザだけで動きます(ランキングのみ任意の小さなバックエンドを使用)。

要件定義と開発プロンプト集は [docs/requirements.md](docs/requirements.md) にあります。

## 遊び方

1. 「データを手で集める」(C / スペースキー)でデータを集め、中古ゲーミングPCを買って計算力を作ります。
2. データと計算力がたまったら「学習ラン開始」(T キー)。モデルが賢くなり、ベンチマークのスコアが上がります。
3. スコアが上がるとAPI収益(資金)が増えます。資金で設備やアップグレードを買い、放置でも回るようにしましょう。
4. 「自動再学習スクリプト」で学習が自動化されます。どのデータレシピを使うか、研究者をどのベンチマークに割り当てるかはあなたの判断です。
5. 安全運転テストを放置すると炎上イベントが増えます。アライメント投資も忘れずに。
6. 「屁理屈アリーナ」が40%に届くと世代交代できます。ひらめきを得てツリーで永続強化しましょう。
7. 6つのベンチマークすべてで人間トップを超えればAGI到達。到達後もエンドレスで続けられます。

進行は 30 秒ごとと画面を離れたときに自動保存され、閉じている間もオフライン進行します(初期上限12時間、ひらめきツリーで最大72時間)。設定画面からセーブのエクスポート/インポートができます。

| キー         | 操作                     |
| ------------ | ------------------------ |
| C / スペース | データを手で集める       |
| T            | 学習ランを開始           |
| P            | 世代交代・ひらめきツリー |
| S            | 設定                     |
| ?            | ヘルプ                   |
| Esc          | ダイアログを閉じる       |

## 開発

Node.js 22 以上を想定しています。

```bash
npm install
npm run dev          # 開発サーバー
npm test             # テスト(Vitest)
npm run lint         # ESLint
npm run typecheck    # 型チェック
npm run format       # Prettier で整形
npm run build        # 本番ビルド(dist/)
npm run sim          # バランス検証シミュレーション
```

`npm run sim` は「最適に近い購入戦略」と「ほぼ放置」の2種類のボットで進行をシミュレートし、マイルストーンの到達時間を目標(最初の自動化10分以内、世代交代2〜4時間、AGI数日)と比べて出力します。`SIM_HOURS=72` で上限時間、`SIM_VERBOSE=1` で1時間ごとのスコア推移を表示します。

### ディレクトリ

| パス              | 内容                                                                                                                        |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `src/game/`       | ゲームロジック。UI 非依存の純粋関数(tick、学習ラン、イベント、世代交代、セーブ、オフライン進行)                             |
| `src/data/`       | コンテンツ定義(設備、ベンチマーク、アップグレード、解放、イベント、ニュース、実績、ひらめきツリー、サウンド)と `balance.ts` |
| `src/store/`      | Zustand ストアと設定                                                                                                        |
| `src/components/` | React コンポーネント                                                                                                        |
| `src/audio/`      | サウンド再生(Web Audio)                                                                                                     |
| `src/i18n/ja.ts`  | UI 文字列                                                                                                                   |
| `src/shared/`     | ゲームとランキング API で共有するコード(結果コード)                                                                         |
| `worker/`         | ランキング API(Cloudflare Workers + D1)                                                                                     |
| `scripts/sim.ts`  | バランス検証                                                                                                                |

### サウンド素材の差し替え

現在の BGM・SE は Web Audio で合成した仮の音です。素材を使う場合は `src/assets/audio/` に `bgm_normal.ogg` や `se_click.ogg` のように置き、`src/data/sounds.ts` の該当項目に `file: 'bgm_normal.ogg'` を追加してください。素材の出典は [CREDITS.md](CREDITS.md) に記録します。

## デプロイ

ゲーム本体は静的サイトです。`npm run build` で生成される `dist/` をそのまま配信できます(相対パスでビルドしているのでサブディレクトリでも動きます)。

- **Cloudflare Pages**: ビルドコマンド `npm run build`、出力ディレクトリ `dist`
- **GitHub Pages / Netlify**: 同様に `dist/` を公開

### Cloudflare への自動デプロイ

`.github/workflows/deploy.yml` が main へのマージごとに、ランキング API(Workers + D1)とゲーム本体(Pages)をまとめてデプロイします。D1 データベースと Pages プロジェクトが無ければ初回に作成します。

1. Cloudflare ダッシュボードで API トークンを作成する(「Edit Cloudflare Workers」テンプレートに **Account / D1 / Edit** と **Account / Cloudflare Pages / Edit** を追加)
2. GitHub リポジトリの Settings → Secrets and variables → Actions に次の2つを登録する
   - `CLOUDFLARE_API_TOKEN`: 1 のトークン
   - `CLOUDFLARE_ACCOUNT_ID`: ダッシュボード右側に表示されるアカウント ID
3. Actions の「Deploy to Cloudflare」を手動実行するか、main にマージする

公開 URL は `https://gpu-ga-tarinai.pages.dev`(名前が使われていれば末尾が変わります)で、ワークフローの Summary にゲームと API の URL が表示されます。Secrets が未設定のあいだはデプロイをスキップします。Workers を初めて使うアカウントでは、先にダッシュボードの Workers & Pages を一度開いて workers.dev のサブドメインを登録しておいてください。

### ランキング API を手動でデプロイする場合

オンラインランキングを使わない場合、この手順は不要です。ゲームは結果コードと自己ベストのローカル表示だけで動きます。

1. `cd worker && cp wrangler.toml.example wrangler.toml`
2. `npx wrangler d1 create gpu-ga-tarinai-ranking` を実行し、表示された `database_id` を `wrangler.toml` に書く
3. `npx wrangler d1 execute gpu-ga-tarinai-ranking --remote --file=schema.sql`
4. `wrangler.toml` の `ALLOWED_ORIGINS` にゲームの公開 URL を書く
5. `npx wrangler deploy`
6. ゲームのビルド時に環境変数 `VITE_RANKING_API_URL` に Worker の URL を設定する(例: `VITE_RANKING_API_URL=https://gpu-ga-tarinai-ranking.<account>.workers.dev npm run build`)

| 環境変数 / 設定        | 場所                   | 内容                                                          |
| ---------------------- | ---------------------- | ------------------------------------------------------------- |
| `VITE_RANKING_API_URL` | ゲームのビルド時       | ランキング API の URL。未設定ならオンラインランキングは非表示 |
| `ALLOWED_ORIGINS`      | `worker/wrangler.toml` | CORS を許可するオリジン(カンマ区切り)                         |
| `DB`                   | `worker/wrangler.toml` | D1 データベースのバインディング                               |

API は `POST /scores`(`{ nickname, code }`)と `GET /scores?version=1.0.0&metric=realTime` の2つだけです。サーバー側でハッシュ検証、下限タイム(6時間)、IP ごとのレート制限(60秒に1回)、ニックネームの長さと禁止語をチェックし、ゲームバージョンと計測方法ごとにランキングを分けています。クライアント完結のゲームなので不正対策はベストエフォートです。

### ランキングの計測方法

未確定のため `src/data/balance.ts` の `ranking.metric` で切り替えられるようにしています。既定は「初回起動からの実時間」(オフライン進行の上限は全員共通)で、`'activeTime'` にするとゲームを開いていた時間で計測します。

## ライセンス・クレジット

素材のクレジットは [CREDITS.md](CREDITS.md) を参照してください。
