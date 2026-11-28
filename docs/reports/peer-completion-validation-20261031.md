# 送信完了判定の修正と再試験

## 現行版でも完全置換は未達

2026-10-31 の導入版は `3b77842f5fab46cd49206458105574b63bf90d7e37b0c671cf6050c6417a49dc`。同一 Wi-Fi LAN で、純正 AirDrop UI からの HTTPS URL・4 MiB ファイル送信と、純正受信確認による 51 B 受信を確認した。製品に新しいボタンは追加していない。

共通 Wi-Fi のない転送は、別の検証用 helper v12b で 51 B の双方向転送を確認した段階。製品の純正 UI、バックグラウンドでの自動接続、SDK のファイル作成前の同意確認には未統合であり、利用者の完了条件は満たしていない。[P2P の実機記録](p2p-transport-investigation-20261031.md)

次は受信承諾前の FILE 拒否と BLE/L2CAP を製品へ接続し、実行主体のバックグラウンド動作を確認したうえで、純正 UI だけでの共通 Wi-Fi なしの双方向転送を検証する。helper を前面起動した結果を、バックグラウンドでの自動接続の成功とは扱わない。

## 旧版の表示と受信結果が食い違った

旧 `5cdd…` 版では、Safari の `https://example.com/airquick-final-20261031#stock-ui`（UTF-8 52 B）を PIN 0951 で送った際、iPhone は「送信済み」、Android は「ファイルを転送できません」と表示した。一方、過去と同じ HTTP 53 B の検証 URL は PIN 7180 で受信・内容一致した。全送信が失敗したとは扱わない。URL の違いやタイミングの影響は未確定である。

旧コードは `NWConnection.send` のローカル処理完了で成功を通知し、切断を始めていた。これは相手の保存成功の証拠ではない。また、受信 parser は DATA 用の項目を ACK にも要求していた。両方を修正したが、旧 HTTPS 試行の失敗原因を一つに確定したわけではない。証拠：`research/evidence/native-5cdd-url-comparison-20261031.json`。

## URL とファイルの終了判定を共通化した

- ローカルの全 payload 書き込み完了だけでは成功にせず、相手の正常切断を最大 60 秒待つ。途中切断、エラー、取消、timeout は一度だけ失敗として通知する。
- PAYLOAD_ACK は DATA より先に判別する。ID を照合し、`total_size` の値は成功判定に使わない。ACK 単独でも成功にはしない。DATA 側の型・サイズ・offset 検証は維持する。
- 終了時は未完了のファイル handle と timer を閉じる。ログは固定ラベルと数値に限定する。

変更箇所は `Sources/AirQuickCore/NearbyConnection.swift`、`OutboundNearbyConnection.swift`、`AQTransferIO.swift` と関連する 2 つの host test。相手の正常 EOF も、相手アプリによる保存成功を厳密に証明するものではないため、実機試験では Android の表示と保存物を別途確認した。

## 修正版の実機結果

| 経路 | 実測結果 | 根拠 |
|---|---|---|
| iPhone → Android、HTTPS URL 52 B | PIN 7822 を照合。Android「受信しました」と URL 全文一致、純正専用画面「送信済み」 | `peerfix-https-native-send-live-20261031.txt`、`peerfix-current-transfer-results-20261031.json` |
| iPhone → Android、4 MiB FILE | PIN 0860 を照合。新規 `(2).bin` は 4,194,304 B、SHA-256 `2b07811057df887086f06a67edc6ebf911de8b6741156e7a2eb1416a4b8b1b2e`。Android 受信完了。native への finished 通知を記録したが、送信済み表示の撮影は間に合わなかった | `peerfix-file-outbound-before-20261031.txt`、`peerfix-file-outbound-after-20261031.txt`、`peerfix-file-native-send-live-20261031.txt` |
| Android → iPhone、51 B FILE | PIN 3288 とファイル名を照合して純正バナーで受諾。新規ファイル inode 9471652、SHA-256 `7005f7154254555ff7ea408149f3e0ad44f0249ef5e4293b5b796e109c7abcea`。Android 送信完了。受信完了バナーの撮影は間に合わなかった | `peerfix-native-inbound-files-before-20261031.json`、`peerfix-native-inbound-files-after-20261031.json`、`peerfix-native-inbound-final-live-20261031.txt` |

上表のファイルはすべて `research/evidence/` 内。送信の両 trace は `localwritecomplete=1 → remoteclose=1 → terminalcategory=1 → modern finished` を記録した。導入された tweak / Core の SHA は package 内のバイナリと一致した（`research/evidence/peer-completion-installed-health-20261031.json`）。

## テストと後片付け

`scripts/build-package.sh` の iOS 17 / arm64e build と package 検査は成功。`scripts/test.sh` の Simulator より前の host 全項目を同じ順番で再実行し、exit 0 を確認した。状態テストに加え、実 Network.framework loopback で、ローカル書き込みだけでは非完了、正常 FIN、早期 FIN、error、cancel、timeout、terminal の重複防止を確認した。ログ：`.build/build-peer-completion-20261031.log`、`.build/tests-peer-completion-host-20261031.log`。Simulator XCTest は環境のバージョン不一致が残り、今回実行していない。

helper は削除済み。iPhone は Wi-Fi ON / IPv4 取得・Contacts Only、Android は非公開・Bluetooth OFF・Wi-Fi ON に戻した。充電中の画面維持 15 は利用者の許可により維持。page scan の元値は不明のままで、推測による変更はしていない。QA HTTP server は停止した。受信物・元の写真は保持し、追加した自前の trustcache hash は一括消去していない。根拠：`research/evidence/peerfix-final-phone-restored-20261031.json`、`peerfix-final-android-restored-20261031.json`、`peerfix-qa-http-stopped-20261031.json`。

自前の iPhone 一時ファイルは、後半に追加した 31 件もローカルコピーとの SHA 一致を確認して削除した（`research/evidence/peerfix-owned-tmp-cleanup-20261031.jsonl`）。アカウント情報を含む生の UI 記録は整理し、転送結果と復元状態の必要な観測は JSON に残した。UI 整理スクリプトの最初の実行が JSON 数値の処理で停止したため、一部の生記録は整理途中で削除済みとなった。必須の保存物・転送結果は先に記録しており、ソースや端末データはこのスクリプトで変更していない。詳細は `research/evidence/peerfix-ui-filtered-and-cleanup-20261031.json`。

Files の以前の共有画面を閉じる途中、書類スキャン画面へ誤遷移した。撮影操作をせずキャンセルし、Files の最近の項目へ戻った。該当する一時 UI 記録は後片付け対象とした。

## 未検証事項と復元

修正版での大容量切断・再試行、全形式・すべての共有元アプリ、長時間・ロック中の動作は未検証。実 GMS からの PAYLOAD_ACK 受信も今回の trace では観測していない。04:56 の watchdog panic の原因・再発防止も未確定。最終確認で新しい panic report は見つからなかったが、安定性の保証ではない。

アンインストールするには、README の [導入と復元](../monorepo-readme.md#導入と復元) に従い、転送終了後に `scripts/uninstall.sh` を実行して `sharingd` / `AirDrop` を再起動する。現行版と旧版は `.build/rollback/` に保持した。以前の削除・再導入試験は履歴であり、この修正版でアンインストールを再実行したとは扱わない。
