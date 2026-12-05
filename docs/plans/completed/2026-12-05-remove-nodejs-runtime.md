# Issue #10 Node.js 依存を廃止する

## Status

- Phase: completed
- Approval: Jev 1.14.0 が承認。Issue の網羅性 0.80、検証条件 0.96、翻訳・認証動作の維持 0.91。

## Goal

Node.js がない macOS で、セットアップ、ローカル翻訳、ChatGPT 翻訳、テストを実行できるようにする。

## Scope

- 共通の JavaScript 実行環境を Bun 1.4.5 以上に変更する。
- 登録コマンドと両 launcher を Bun に切り替え、nvm 専用の起動処理を削除する。
- Bun が備える `node:` API の互換機能を使い、既存の JavaScript を再利用する。
- 旧 npm テストコマンドを Bun の直接実行に置き換える。
- 調査では、Node.js が見つからない PATH で Bun 1.4.5 を実行した。現行の JavaScript テスト115件が通過した。

## Non-goals

- Chrome 拡張機能の本体、翻訳 API、認証フロー、保存形式の変更。
- ローカル翻訳の Python、MLX-LM、固定モデルの変更。
- npm パッケージの追加。

## Required Behavior

- MUST: Chrome から両 Native host を、登録済みの Bun の絶対パスで起動する。
- MUST: 再登録で旧 launcher と manifest を同じ host 名の新しい登録に置き換える。
- MUST: 両翻訳先の起動、停止、異常時の処理を現行仕様どおりにする。
- MUST: ChatGPT の署名検証、認証情報の保存、翻訳ストリーミングを維持する。
- MUST: JavaScript テストと既存の Python 検証を Node.js なしで実行できるようにする。
- MUST: Bun の導入、既存利用者の再登録、実行パス変更時の対処を README に記載する。

## Tasks

### Task 1: Native Messaging の登録と起動を Bun に移行する

- Objective: Chrome から Node.js なしで両翻訳先を起動できるようにする。
- Scope: 登録スクリプト、生成する launcher、旧 nvm テストと対応する再登録テスト。Native host 本体には Bun で実行できない箇所が確認された場合だけ互換性の修正を加える。
- Acceptance Criteria: 再登録後、Chrome と同じ最小 PATH で両 launcher が Bun を起動する。既存の caller 検証、プロセス停止、ポート競合時の動作を維持する。
- Verification: 一時ホームに旧形式の登録を用意して上書きを確認する。両 launcher の実行先と引数、および既存の Native Messaging テストを確認する。

### Task 2: テストとセットアップ手順を更新する

- Objective: Node.js なしでのセットアップ、翻訳、検証の手順を提供する。
- Scope: テストの実行コマンドと README。現行文書では Node.js の前提と起動手順のみを更新する。新しい ADR で ADR-013 の起動方式を更新する。
- Acceptance Criteria: README の手順で両翻訳先を登録できる。Node.js と npm が見つからない PATH で既存の検証範囲を実行できる。
- Verification: Task 1 の完了後、`bun test extension/tests scripts/tests`、Python の供給網テストと CLI 自己検証を実行する。実 Chrome では、各翻訳先の自動起動、受信訳と下書き訳、翻訳先の切替、拡張機能の無効化に伴う停止を確認する。ローカルは実モデルを使用し、ChatGPT は認証済みアカウントと合成テキストを使用する。実機の前提を満たせない場合は、該当項目を未確認として記録する。

## Verification Results

- JavaScript 115件、Python 8件、検証 CLI の自己検証が通過した。検証時の PATH では Node.js と npm を解決できなかった。
- 一時ホームの Bun ランチャーで実モデルを起動した。ヘルスチェック、CORS、日英両方向のストリーミング翻訳、Native host の入力終了による停止を確認した。
- 実モデルの固定例のうち、`markdown-url` は太字内の原文を保持できなかった。同じ例は従来の Node.js 起動でも失敗した。
- Chrome 上の操作と実アカウントでの ChatGPT 翻訳は未確認。ChatGPT 用のポート8766は既存プロセスが使用中だった。

## References

- [Issue #10](https://github.com/tkumata/discord-translate/issues/10)
- [ADR-012 選択した翻訳先のサーバを拡張から起動する](../../adr/012-provider-specific-server-startup.md)
- [ADR-013 nvm の Node.js を Native host 起動時に解決する](../../adr/013-resolve-nvm-node-at-startup.md)
- [Bun の Node.js API 互換性](https://bun.com/docs/runtime/nodejs-compat)
