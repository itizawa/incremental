# CLAUDE.md

ブラウザ向けインクリメンタルゲーム「GPUが足りない!」。仕様は docs/requirements.md(要件定義・プロンプト集)を参照。

## 確かめ方

- push 前に `npm run format:check && npm run lint && npm run typecheck && npm test && npm run build` を通す(CI と同じ)
- バランスを変えたら `npm run sim` で目標(自動化10分以内・世代交代2〜4時間・AGI数日)を確認する

## ルール

- ゲームロジックは `src/game/` に UI 非依存の純粋関数で書く
- コンテンツは `src/data/` にデータ駆動で定義。バランス値は `src/data/balance.ts` に集約
- UI 文字列は `src/i18n/ja.ts` に集約
- 外部画像は使わず CSS/SVG/絵文字。音声素材は CREDITS.md で出典管理
- 実在の企業名・モデル名は使わずパロディにする
- アクセシビリティ(キーボード操作、コントラスト、prefers-reduced-motion)を守る
