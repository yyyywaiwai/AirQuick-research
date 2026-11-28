# docs/ の構成

- `notes/` — 日付を持たない調査メモ・設計メモ
- `reports/` — 実機検証や修正の記録（ファイル名末尾の `-2026MMDD` が日付）
- `app/` — AirQuickApp の検証記録・アイコン素材

実験用コードや生ログなどの一次資料は [../research/](../research/) にあります。`.build/` と `research/evidence/` は公開リポジトリに含まれないローカル成果物で、本文中のこれらのパスは記録としての参照です。

## reports/

### 2026-10-31

- [AirDrop / Quick Share 共存検証（2026-10-31）](reports/coexistence-validation-20261031.md)
- [端末名変更と Quick Share の実機検証（2026-10-31）](reports/device-rename-validation-20261031.md)
- [同一 LAN の受信中断：2026-10-31 の実機記録](reports/disconnect-validation-20261031.md)
- [native process の BLE 広告・発見較正（2026-10-31）](reports/p2p-native-radio-validation-20261031.md)
- [P2P 候補：純正 UI での実機転送検証（2026-10-31）](reports/p2p-native-transfer-validation-20261031.md)
- [P2P SDK 統合候補の検証（2026-10-31）](reports/p2p-sdk-integration-validation-20261031.md)
- [共通 Wi-Fi がない場合の Nearby 接続調査](reports/p2p-transport-investigation-20261031.md)
- [2026-10-31 の watchdog panic と現在の端末状態](reports/panic-20261031.md)
- [送信完了判定の修正と再試験](reports/peer-completion-validation-20261031.md)
- [共有形式の実機検証：2026-10-31](reports/semantic-share-validation-20261031.md)
- [UUID 通知への一本化と iPhone 12 mini 実機試験（2026-10-31）](reports/uuid-subject-validation-20261031.md)

### 2026-11-01

- [PC不要の診断deb 0.2.0 検証](reports/diagnostics-standalone-validation-20261101.md)
- [診断用tweak 0.2.1 検証](reports/diagnostics-v021-validation-20261101.md)
- [iOS 15〜27の静的互換性調査と修正候補](reports/ios15-27-static-compatibility-20261101.md)
- [iPhone 8 / iOS 16.7.9 診断ログの解析](reports/iphone8-ios16-diagnostic-review-20261101.md)
- [iPhone 8 / iOS 16.7.9 の送受信不具合ログ調査](reports/iphone8-ios16-log-review-20261101.md)
- [iPhone 8 / iOS 16.7.9：診断0.2.1のログ解析](reports/iphone8-ios16-v021-log-review-20261101.md)
- [0.1.1候補：選択時終了・複数候補・受信の再調査](reports/iphone8-selection-multipeer-fix-20261101.md)

### 2026-11-02

- [共通 LAN なしの Wi-Fi 切り替えと初期接続・再送の修正](reports/direct-wifi-upgrade-20261102.md)
- [745 MB 転送中のメモリ上限終了を修正](reports/large-transfer-memory-fix-20261102.md)
- [大容量転送のクラッシュ修正と Wi-Fi LAN 復旧](reports/large-transfer-wifi-fix-20261102.md)
- [転送専用 Wi-Fi の探索タイムアウト修正（0.1.3）](reports/wifi-discovery-fix-20261102.md)

### 2026-11-03

- [5 GHz 優先と大容量転送の実機検証（0.1.5）](reports/5ghz-priority-validation-20261103.md)
- [Quick Share 端末アイコンの共通化（0.1.12）](reports/device-icon-unification-20261103.md)
- [Everyone の10分制限オプションの実機検証（0.1.6）](reports/everyone-timeout-device-validation-20261103.md)
- [Everyone の10分制限を切り替えるオプションの静的調査](reports/everyone-timeout-option-20261103.md)
- [iPhone 6s / iOS 15.8.8：更新後に古い受信処理が残る問題を修正](reports/ios15-receive-upgrade-fix-20261103.md)
- [iPhone 8 / iOS 16.7.9：0.1.8の受信ログと承認通知の修正](reports/iphone8-consent-log-fix-20261103.md)
- [iPhone 8 / iOS 16.7.9：受け入れ後の受信停止を調査](reports/iphone8-receive-finalization-fix-20261103.md)
- [LAN外の速度低下・終盤停止：ログ解析と進捗・誤切断修正](reports/lan-outside-stability-fix-20261103.md)
- [AirDrop 純正進捗表示の統合（0.1.7）](reports/progress-circle-integration-20261103.md)

### 2026-11-07

- [tweak の端末名設定とアイコンの実機確認](reports/tweak-device-name-icons-validation-20261107.md)

## notes/

- [Android Quick Share 実機調査](notes/android.md)
- [ビルド・テストと実機証拠](notes/build-test.md)
- [実機検証：51 B の双方向転送は成功、完全置換は未達](notes/device-validation.md)
- [iOS 実機の UI 自動化：調査と現行方針](notes/ios-automation.md)
- [iOS 17 の専用 AirDrop 画面：探索モデル調査](notes/modern-discovery.md)
- [iOS 17 ネイティブ AirDrop UI 統合調査](notes/native-integration.md)
- [iOS 17 Network の private factory 戻り値の所有権](notes/network-private-ownership.md)
- [2026-10-31 watchdog と受信実装の静的監査](notes/panic-receive-audit.md)
