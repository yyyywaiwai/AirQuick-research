# 端末名変更と Quick Share の実機検証（2026-10-31）

## 対象と結論

旧候補 `3479…` と BLE のみを許可する最新候補 `6a8129…` で iPhone の端末名を変更し、`sharingd` と AirDrop 関連プロセスを再起動せずに、Android 側の表示名の更新と 51 B の双方向転送を確認した。送信側の名前を変更後、Android の承認前に元の名前へ戻しても、その送信は完了し、保存先の SHA-256 も一致した。iPhone 12 mini / iOS 17.0 (21A329) と Android を対象とした限定試験であり、全 OS・端末・ネットワークや長時間の安定性を保証するものではない。

旧候補では AP 接続条件で受信失敗も観測した。最新候補は BLE のみを許可することで、AP 接続中の双方向転送を確認したが、Wi-Fi LAN の EOF の根本原因は未解明である。最新候補では AP 接続・未接続の両条件で 51 B の双方向転送を確認した。

## 変更内容とホスト試験

- `EndpointInfo` は端末名を最大 113 UTF-8 バイトに収め、途中で分割された文字を除去する。空の場合は `AirQuick` を使う。113 バイト、長い日本語、文字境界、空文字を含む fixture を追加した。
- Darwin では `AQCurrentHostName()` が `gethostname` を読み、失敗または空文字なら `AirQuick` を返す。実際の改名を挟んだ同一プロセスの時間付き probe では `NSProcessInfo.hostName` が改名前の値のままだった（記録（`.build/device-rename/same-process-timed-probe.json`））。これを踏まえてプロセス内キャッシュに依存しない取得に変更した。
- 既存の Everyone 設定の約 2 秒ごとの監視で名前を再確認する。名前が変われば、受信や送信の進行中はそのまま待ち、アイドル時に advertising を非同期停止して新しい名前で再開する。送信要求に使う endpoint 情報はスナップショットとして保持する。停止に失敗した場合は、受信 Off の場合も含め約 2 秒後に停止を再試行する。
- パッケージ ID fixture を含むホスト全 suite は、旧候補（ログ（`.build/device-rename/host-suite-final.log`））および BLE-only 最新候補（ログ（`.build/device-rename/host-suite-ble-final.log`））で PASS。Simulator は `AIRQUICK_HOST_ONLY=1` のため実行していない。ホストでの試験と実機の無線・UI 動作は別の検証である。

## 旧候補 `3479…` と導入

候補 `.deb` は device-rename/packages（`.build/device-rename/packages`） 内に保存し、通常の `packages/` の成果物とは区別する。

| 対象 | SHA-256 |
| --- | --- |
| 候補 `.deb` | `3479c1bda94ab8ea8b824f7857bb9e8ab43bab81ee19980fe7f75672ffea56f0` |
| 展開した AirQuickCore | `639e86658f0fb27c389214fcddb92124e87fc9c6626a766fc9a63174a9eefac9` |
| 展開した AirQuick.dylib | `18b6cb3b9cb5952a12d6b9d5df00af31c7f2312f4be947d9a0976146793cd013` |

実機では `dev.airquick` から `com.yyyywaiwai.airquick` への置換を実施し、dpkg の旧パッケージ削除と新パッケージ設定、および導入済み Core / tweak の上記ハッシュを確認した（導入ログ（`.build/device-rename/install.log`）、候補の provenance（`.build/device-rename/package-provenance.log`））。

## 旧候補 `3479…`：AP 未接続時の実機結果

Android は Wi-Fi ON、AP 未接続で、IPv4 とルートがない状態で試験した。以下の 51 B ファイルの SHA-256 はすべて `7005f7154254555ff7ea408149f3e0ad44f0249ef5e4293b5b796e109c7abcea`。

1. Android → iPhone：PIN `9544` を照合して受信。iPhone の `Downloads/airquick-ble-51-20261031 7.txt`、inode `9483493`、51 B を確認した（保存記録（`.build/device-rename/incoming-after-noap.txt`））。
2. iPhone の端末名を `iPhone 12mini` から `AirQuick Rename Test` に変更。稼働中の同じ `sharingd` PID `7197` のまま、Android 側の相手表示が `AirQuick-Rename-Test` に更新された。
3. iPhone → Android：上記 `7.txt` を選び、変更後の名前で PIN `0842` が表示された状態から、Android で承認する**前**に端末名を `iPhone 12mini` に戻した。その後の受信は完了し、Android の `Download/Quick Share/airquick-ble-51-20261031 7.txt`、inode `50401`、51 B のハッシュが一致した（Android 保存記録（`.build/device-rename/outgoing-android-after.txt`）、iPhone 側 PID 記録（`.build/device-rename/outgoing-iphone-after.txt`））。
4. 名前を戻した後に Android → iPhone を再試行し、PIN `7465` を照合。iPhone の `Downloads/airquick-ble-51-20261031 8.txt`、inode `9483863`、51 B のハッシュが一致した（保存記録（`.build/device-rename/incoming-after-rename.txt`））。

この改名・転送の一連の操作中、AirDrop、`sharingd`、AirDrop UI daemon は再起動していない。一方、Files の PID `1338` では以前の共有シートが残って応答しなかったため、Files **のみ**を `icli app kill --force` で終了して開き直し、新しい共有 UI が使えることを確認した。これは Files 側の対処であり、共有プロセスの再起動ではない。

## 最新候補 `6a8129…`：BLE のみで AP 接続時を再検証

最新候補は Nearby SDK の許可媒体を BLE のみに指定し、Wi-Fi LAN が選ばれないようにした。これは今回の既知条件を避けるための回避策であり、Wi-Fi LAN の EOF の原因を修正したことを意味しない。UI の追加や変更はない。

| 対象 | SHA-256 |
| --- | --- |
| 候補 `.deb` | `6a812923847adaa5ff87848aad750ddfff7ab024d356b285fe28eca4e75136f8` |
| 展開した AirQuickCore | `3a685620125b32e4f3ad147ab449efa5248945f3d0e8334af29a5bdbbe25540b` |
| 展開した AirQuick.dylib | `848499385aa40bdeac22f3e98ab41b0e75dc6d2e355d9a0c822178b71aa46467` |

検証後、同一ハッシュの候補を通常の packages/com.yyyywaiwai.airquick_0.1.0_iphoneos-arm64.deb に昇格し、旧候補 `3479…` は別途保持した。実機では新 ID の同じ `0.1.0` へ上書き導入し、健全性とハッシュ、フィルタ、PID を確認した（build provenance（`.build/device-rename-ble/package-provenance.log`）、導入ログ（`.build/device-rename-ble/install.log`）、昇格記録（`.build/device-rename-ble/promotion.log`）、保持記録（`.build/device-rename-ble/retained.log`））。

安全監視については、最初の `watch` は引数が誤っており usage を表示して終了した。その後、引数を修正した監視 PID `7498` を起動し、健全性などを確認した後に停止した（起動記録（`.build/device-rename-ble/startup.log`）、保持記録（`.build/device-rename-ble/retained.log`））。最初の監視が有効だったとは扱わない。

Android は Wi-Fi ON・AP 接続状態で、試験の前（`.build/device-rename-ble/ap-before.txt`）と後（`.build/device-rename-ble/ap-after.txt`）のどちらでも `ap_connected=True` を確認した。以下は 51 B、SHA-256 `7005f7154254555ff7ea408149f3e0ad44f0249ef5e4293b5b796e109c7abcea` の同一内容についての結果である。

1. Android → iPhone：PIN `4711` を照合し、`Downloads/airquick-ble-51-20261031 9.txt`、inode `9484908` の保存とハッシュ一致を確認した（記録（`.build/device-rename-ble/ap-rx-files-after.txt`））。
2. iPhone の端末名を `iPhone 12mini` から **`AirQuick Rename Test`** に変更。Android の相手表示が `AirQuick-Rename-Test` に更新され、`sharingd` は同じ PID `7481` だった（改名後 PID（`.build/device-rename-ble/post-rename-pids.txt`）、送信後 PID（`.build/device-rename-ble/ap-tx-iphone-after.log`））。
3. iPhone → Android：`9.txt` を送信し、変更後の名前で PIN `9568` が表示された後、Android で承認する前に端末名を `iPhone 12mini` に戻した。iPhone の送信済み表示と、Android の `Download/Quick Share/airquick-ble-51-20261031 9.txt`、inode `50826`、51 B のハッシュ一致を確認した（Android 保存記録（`.build/device-rename-ble/ap-tx-android-after.txt`）、iPhone 表示（`.build/device-rename-ble/ap-tx-success-private.jpg`））。

### 最新候補：AP 未接続の追加試験

同じ `6a8129…` のまま、Android の Wi-Fi を ON にし AP から切断した。試験の前（`.build/device-rename-ble/noap-before.txt`）と後（`.build/device-rename-ble/noap-after.txt`）のどちらも AP 未接続で、`wlan0` の IPv4 とルートが 0 件であることを確認した。

1. Android → iPhone：PIN `8649` を照合し、`Downloads/airquick-ble-51-20261031 10.txt`、inode `9485179`、51 B の保存と上記 SHA-256 の一致を確認した（記録（`.build/device-rename-ble/noap-rx-files-after.txt`））。
2. iPhone → Android：同じ `10.txt` を PIN `4401` で送信し、純正 UI の送信済み表示と、Android の `Download/Quick Share/airquick-ble-51-20261031 10.txt`、inode `45651`、51 B の同じ SHA-256 を確認した（Android 保存記録（`.build/device-rename-ble/noap-tx-android-after.txt`）、iPhone 表示（`.build/device-rename-ble/noap-tx-success-private.jpg`））。

最新候補の試験を通じて `sharingd` PID `7481` は変わらず、Files の再起動も行っていない。上の旧候補での Files 再起動とは区別する（送信後 PID（`.build/device-rename-ble/noap-tx-iphone-after.log`））。AP 接続・未接続の結果はいずれも BLE のみを許可した構成の限定試験であり、Wi-Fi LAN 経路の修復を示すものではない。

最新候補では Apple / Mac の相手表示のみを確認し、Apple 端末との実転送は再試験していない。旧 `3e53…` の Apple 転送結果は別の[過去の検証記録](coexistence-validation-20261031.md)であり、最新候補の証拠にはしない。大容量転送・速度と、Unicode 名への実機改名も未検証である。

要約した持続的な検証データは device-rename-verified-20261031.json（`research/evidence/device-rename-verified-20261031.json`） を参照。

## Wi-Fi LAN 経路の未解決事項

最初の AP 接続状態での Android → iPhone 受信は、PIN の照合に至る前に失敗した。Android のログでは `WIFI_LAN` の `EndpointChannel` 作成後、UKEY2 メッセージ交換中の `EOFException` と `STATUS_ENDPOINT_IO_ERROR`（8012）が記録されている（ログ（`.build/device-rename/rx1-android-log-private.txt`））。これだけでは Wi-Fi LAN 経路の根本原因を特定できず、端末名変更が原因とも確定していない。BLE のみを許可する回避策では、上述のとおり AP 接続中の双方向転送を確認したが、Wi-Fi LAN 自体の修復を確認したわけではない。

## 試験終了時の状態

以下は 2026-10-31 16:24 JST 時点の観測であり、その後の状態を保証するものではない（検証サマリー（`research/evidence/device-rename-verified-20261031.json`）、端末状態（`.build/device-rename-ble/final-device-check.json`）、後片付け（`.build/device-rename-ble/cleanup.json`））。

- iPhone の名前は `iPhone 12mini` に復元。AirDrop の受信設定は最後の確認時点で「すべての人」、純正の 10 分間の期限付き設定を維持した。`com.yyyywaiwai.airquick` は導入済み、`dev.airquick` は未導入だった。
- Android は Bluetooth / Wi-Fi ON、保存済み AP の自動接続 ON に戻し、AP 接続を確認した。Quick Share は「誰にも許可しない」で、一時的な受信画面を閉じた。
- この試験で使用したリモート一時ファイル、ステージング、監視・補助ファイルは削除し、待機中の watch / lease はない。専用 USB proxy も停止した。受信済みテストファイルは残した。
- 新たに追加した CDHash 4 件は追記型 trustcache に残っている。trustcache 全体の消去は行っていない。最後の確認では基準より新しい `panic-full` はなかったが、長期安定性の証明にはならない。

`.build/device-rename/` と `.build/device-rename-ble/` の画像や詳細ログはローカルの検証資料であり、共有前に個人情報を確認すること。
