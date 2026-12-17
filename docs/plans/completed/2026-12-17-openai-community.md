# OpenAI Developer Community の投稿を翻訳する

## Status

- Phase: completed
- Approval: 2026-12-17、Jev 1.14.0。要件網羅 0.79、サイト間の分離 0.95、回帰検証 0.91。各項目の基準は 0.70。

## Goal

Issue #14 に従い、先頭投稿と各返信を個別に日本語へ翻訳する。
投稿欄では下書きを英語に翻訳する。

## Scope

Chrome 拡張に `https://community.openai.com/` を追加する。
既存の翻訳先、通信、保存、表示と復元の処理を使う。
対象サイトと使い方を README と現行仕様に反映する。

## Non-goals

他のサイト、タイトル、検索、投稿済み本文の編集、自動投稿は対象外とする。
翻訳サーバや依存関係は変更しない。

## Required Behavior

拡張が ON のときだけボタンを表示する。
利用者が押した本文だけを翻訳する。
空白や 8,000 UTF-16 コード単位を超える本文は送らない。
再描画でボタンを重複させない。OFF 時に UI と処理を破棄する。

## Task 1: 対象サイトと投稿を識別する

- Objective: 先頭投稿と返信に「翻訳」を各 1 個表示する。
- Scope: manifest、content script、worker の送信元検証、受信処理を更新する。
- Acceptance Criteria: HTTPS の対象 2 ホストの最上位だけを許可する。
  bridge.html の公開先も限定する。
  Community ではスレッドの article 内の .cooked 本文を使う。
  投稿固有の data-post-id に専用の接頭辞を付ける。
  翻訳、保存照会、削除で別サイトの ID を拒否する。
  原文を残し、途中訳、完成訳、再試行、保存復元、削除を維持する。
- Verification: 公開スレッドで DOM を確認する。
  先頭と返信、動的追加、本文変更、偽ホスト、ID の混同を検証する。

## Task 2: 投稿前の下書きを英訳する

- Objective: 新規投稿と返信の本文欄に「英語に翻訳」を 1 個表示する。
- Scope: Discourse の Markdown 欄とリッチテキスト欄の通常の文章に対応する。
- Acceptance Criteria: 複雑な要素を含むリッチテキストと IME 変換中の入力は保護する。
  同じ欄の未変更の下書きにだけ完成訳を反映する。
  元の文章と改行を復元できる。失敗時は原文を保護する。
  編集や移動後の古い応答を破棄する。投稿操作は行わない。
- Verification: 両形式で英訳、復元、途中編集、対象外の入力を検証する。
  bun test extension/tests scripts/tests で Discord の回帰も確認する。

## Verification

- Chrome で公開スレッドの先頭投稿と返信 7 件の本文を識別した。
- スクロールで URL 末尾の投稿番号が変わることを確認した。
  同じスレッド内で番号が変わっても英訳と復元を維持する。
- Chrome の模擬画面で返信の追加、本文変更、両形式の英訳と復元を確認した。
  編集後と別スレッドへの移動後に古い結果を破棄した。
- Bun の 119 件、Python の 8 件と自己検証が成功した。
- ログイン後の投稿欄と実際の翻訳サーバを組み合わせた動作は未確認である。

## References

- [Issue #14](https://github.com/tkumata/discord-translate/issues/14)
- [仕様書](../../current/SPECIFICATIONS.md)
- [Discourse の投稿欄](https://github.com/discourse/discourse/blob/d26d898469334860761e17fb68561102f20973c5/frontend/discourse/app/components/composer-body.js)
