# ADR-014 Native host と JavaScript テストを Bun で実行する

## Status

Accepted — 2026-12-05。ADR-013 の起動方式を更新する。

## Context

Native Messaging の登録、翻訳サーバの自動起動、JavaScript テストに Node.js が必要だった。
Issue #10 は、Node.js がない環境での実行を求めている。

## Decision

- 共通の JavaScript ランタイムは Bun 1.4.5 以上とする。
- 登録時の Bun の絶対パスで両 Native host を起動する。
- Bun の `node:` 互換 API で既存の JavaScript を実行する。
- launcher は `--no-env-file` を指定する。作業ディレクトリの `.env` を自動で読み込ませない。

## Alternatives

### Deno

- JavaScript と `node:` API の互換機能を提供する。
- プロジェクトのテストスイートでの互換性は未確認である。

### Python への移植

- ローカル翻訳で既に使用するランタイムを再利用できる。
- Native Messaging と ChatGPT の認証処理を移植し、拡張機能の JavaScript テスト環境も用意する必要がある。

## Rationale

Node.js が見つからない PATH で現行の JavaScript テスト115件が Bun 1.4.5 で通過した。
Bun の互換 API を使用すると、既存の認証、ストリーミング、Native Messaging のコードを再利用できる。

## Consequences

### Positive

- セットアップとテストに必要な JavaScript ランタイムを Bun に統一できる。
- Chrome 起動時にシェルの PATH からランタイムを探す必要がなくなる。

### Negative

- 既存利用者は Bun を導入し、Native host を再登録する。
- 登録した Bun の実行パスが変わった場合は再登録する。

## References

- [Issue #10](https://github.com/tkumata/discord-translate/issues/10)
- [ADR-013 nvm の Node.js を Native host 起動時に解決する](013-resolve-nvm-node-at-startup.md)
- [移行計画](../plans/active/2026-12-05-remove-nodejs-runtime.md)
