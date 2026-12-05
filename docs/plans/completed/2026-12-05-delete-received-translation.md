# 受信メッセージの完成訳を削除する

## Status

- Phase: completed
- Approval: 2026-12-05、Jev 1.14.0。要求の網羅 0.97、削除対象の限定 0.92、検証条件 0.94。承認基準は各項目 0.70。

## Goal

受信メッセージの完成訳を、画面と端末内の保存領域から個別に削除できるようにする。

## Scope

- 生成直後と保存から復元した受信完成訳の削除操作。
- content script、worker、受信翻訳の永続キャッシュ。
- 自動検証と、要件定義書、仕様書、設計書、README の同期。

## Non-goals

- Discord の原文、下書きの英訳、別の翻訳先や編集前の保存訳の削除。
- メモリキャッシュの方針変更、一括削除、別タブの表示との即時同期。

## Required Behavior

- MUST: 完成訳ブロックにキーボードで操作できる「削除」ボタンを表示する。
- MUST: 生成中のブロックは削除操作の対象外とする。
- MUST: 表示した訳文のメッセージ ID、原文、翻訳先に対応する保存項目を削除する。
- MUST: 保存項目がすでに存在しない場合は削除成功として扱う。
- MUST: 削除成功後に完成訳を取り除き、「翻訳」ボタンを表示する。
- MUST: 再読み込み後も削除済みの訳文を自動復元しない。
- MUST: 利用者は「翻訳」の押下で、同じメッセージの訳文を再度表示・保存できる。
- MUST: 削除操作だけで翻訳 API を呼ばない。
- MUST: 削除に失敗した場合は完成訳を保持し、エラーを知らせて再試行を可能にする。

## Tasks

### Task 1: 受信完成訳の個別削除

- Objective: 完成訳の表示と端末内の保存項目を、1回の操作で削除する。
- Scope: 受信 UI、worker のメッセージ入口、永続キャッシュ、現在文書と README。
- Acceptance Criteria: 保存検索と同じ sender、入力の検証を削除要求に適用する。
- Acceptance Criteria: 翻訳先は完成または復元時の値を使用する。
- Acceptance Criteria: worker は既存の保存キー生成とストレージ操作の直列化を使う。
- Acceptance Criteria: 削除中の重複操作を抑止する。
- Acceptance Criteria: 編集、DOM の交換、OFF 後に古い応答で表示を変更しない。
- Acceptance Criteria: 同文の別メッセージ、別翻訳先の保存訳、設定を保持する。
- Verification: 自動テストで生成直後、復元後、削除失敗、再試行を確認する。
- Verification: 自動テストで保存キーの分離、再読み込み、遅延応答を確認する。
- Verification: `bun test extension/tests scripts/tests` と `git diff --check` を実行する。
- Verification: Chrome の確認では、削除後の再読み込みと再翻訳を確認する。

## Verification Results

- `bun test extension/tests scripts/tests` は118件すべて成功した。
- Chrome for Testing の一時プロファイルで、キーボード操作による削除を確認した。
- 合成メッセージの原文が残り、保存項目が消え、再読み込みで復元されないことを確認した。
- 模擬の翻訳先を使い、手動の再翻訳で訳文が表示され、再保存されることを確認した。

## References

- [Issue #12](https://github.com/tkumata/discord-translate/issues/12)
- [要件定義書](../../current/REQUIREMENTS.md)
- [仕様書](../../current/SPECIFICATIONS.md)
- [設計書](../../current/DESIGN.md)
