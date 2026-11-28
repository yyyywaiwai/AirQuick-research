# AirDrop / Quick Share 共存検証（2026-10-31）

目的は、追加ボタンや切替 UI を設けず、純正 AirDrop 画面で Apple 端末と Android Quick Share 端末の両方を発見し、双方と送受信できること。下記は**検証時点の記録**であり、実験後の現在状態を示すものではない。

## 最新の結果と片付け

指定された実機機能条件は `3e53ab5839a795c266c9afdcbd6565ade2c2db5ccd3a0045e2f6ef2eca10fb7d` で確認した。純正候補画面に Apple と Android が表示され、51 B サンプルの双方との 4 方向転送、完了を待つ逐次送信の両順序、純正バナーのスワイプ消去後にプロセス再起動なしで受信へ続ける経路が成功した。Quick Share は Android が AP 未接続の条件でも双方向を確認。下記の先行失敗、未検証の範囲、一般的な安定性についての制約は残る。

最終確認時、iPhone は検証済み Core と tweak、filter が有効で、受信設定は元の Contacts Only、lease は不在。記録時の最新 panic は試験前の 04:56 のものだった。Android は Bluetooth OFF、Wi-Fi ON・AP 接続、許可済みの充電中画面維持 `15`。page scan の元値は不明で今回の phase では変更していない。Mac は Bluetooth・Wi-Fi ON、AirDrop は元の Everyone のまま、Finder はデスクトップへ戻した。撮影用の端末内一時画像、staged deb と補助スクリプトは削除し、受信ファイルは保持した。根拠：iPhone 最終状態（`research/evidence/coexist-final-installed-state-20261031.json`）、Mac・Android 最終状態（`research/evidence/coexist-final-host-android-state-20261031.json`）、端末内一時ファイル整理（`research/evidence/coexist-device-temp-cleanup-20261031.json`）。

検証済みパッケージは `packages/dev.airquick_0.1.0_iphoneos-arm64.deb` に配置され、SHA-256 は上記 `3e53…` と一致する。これらは特定の端末・ファイル・操作での結果であり、長期安定性、すべての形式やネットワーク構成、並行転送、画面残留時の自動回復を保証するものではない。

## 検証マトリクス

| 対象 | AirQuick 無効の基準 | 旧共存候補 `0dc6…` | cache 修正版 `3e53…` |
| --- | --- | --- | --- |
| Mac → iPhone、純正 AirDrop | **PASS**：51 B・SHA-256 一致 | **PASS**：新規 51 B・SHA-256 一致 | **PASS**：新規 51 B・SHA-256 一致 |
| iPhone → Mac、純正 AirDrop | **PASS**：51 B・SHA-256 一致 | **PASS**：画面を開き直した再試行 | **PASS**：新規 51 B・SHA-256 一致 |
| iPhone → Android、純正 UI / Quick Share | 対象外 | **PASS**：PIN・新規 51 B・SHA-256 一致 | **PASS**：PIN・新規 51 B・SHA-256 一致 |
| Android → iPhone、Quick Share / 純正 UI | 対象外 | **PASS**：PIN・純正受諾・SHA-256 一致 | **PASS**：PIN・純正受諾・新規 51 B・SHA-256 一致 |
| 同一の純正候補画面に Mac と Android が同時に表示 | 対象外 | **PASS**：追加ボタンなし | **PASS**：同一画面から双方へ逐次送信 |
| Android が AP 未接続の Quick Share 双方向転送 | 対象外 | **PASS**：各試行前後に AP 未接続 | **PASS**：試行時の Android AP 未接続を確認 |
| 同一画面の逐次送信、Apple → Android と逆順 | 対象外 | QS → Apple 初回は待機、画面を開き直して成功 | **PASS**：完了を待って次を選択した両順序 |
| プロセス再起動なしの逐次送信 → Quick Share 受信 | 対象外 | 未検証 | **PASS**：純正完了バナーをスワイプで消去後、純正受諾 |

以前の Quick Share 双方向 51 B 試験は別スコープの実績であり、Apple AirDrop との同時存在を証明しない。共存候補では各方向を独立に再検証し、旧ファイルで成功と誤認しないよう、新規保存先・サイズ・ハッシュを確認する。

## ネイティブ基準：Mac ↔ iPhone

AirQuick filter を無効にし、対象の sharingd と拡張を再起動した状態で実施。Mac の所有テストファイルは **51 B**、SHA-256 は `381eddbc99968df7e8af4bb8b83ca94c68cadb7aaa85c7d87891acaaffb48c3c`。対象 iPhone は USB の DeviceName に加え、iPhone の AirDrop を Off にした際に候補が消え、Everyone に戻した際に再出現することで照合した。他の My Devices は変更しなかった。

1. **Mac → iPhone：** Finder の純正 AirDrop で送信し、「送信済み」を確認。iPhone の iCloud Downloads に新規 `airquick-native-mac-to-iphone-20261031.txt` が生成され、51 B、inode `9476573`、上記 SHA-256 一致。事前に対象ファイルが存在しないことを確認した。
2. **iPhone → Mac：** iPhone の Quick Look 共有から純正 AirDrop の対象 Mac を選択し、「送信済み」を確認。事前に存在しなかった同名ファイルが Mac の Downloads に生成され、51 B、inode `125122079`、同じ SHA-256 を確認した。

両回とも受信確認操作は行われず自動受信された。これは今回観測された挙動であり、他の端末やアカウント構成でも同じとは限らない。Mac 側の帰路確認では途中の検索が不在を報告したが、その後 Downloads の正しいパスにある新規ファイルを検証している。

証拠：
- 基準時の設定状態（`research/evidence/coexist-native-baseline-state-20261031.json`）
- Mac 送信元（`research/evidence/coexist-native-mac-source-20261031.json`）
- iPhone 側の事前確認（`research/evidence/coexist-native-baseline-mac-send-before-20261031.json`） / 受信確認（`research/evidence/coexist-native-baseline-mac-send-after-20261031.json`）
- Mac 側の事前確認（`research/evidence/coexist-native-baseline-mac-return-before-20261031.json`） / 受信確認（`research/evidence/coexist-native-baseline-phone-return-verified-20261031.json`）

基準時の記録では Mac の Bluetooth・Wi-Fi は ON、Mac の元の AirDrop 可視性は Everyone。iPhone の元の設定は Contacts Only で、基準試験中は Everyone。Android の Bluetooth は OFF。最終確認結果は冒頭を参照。

## 検証範囲と残る論点

基準試験は AirQuick 無効で実施した。従来の Quick Share 専用パッケージは共存候補の検証とは区別する。片方の候補の消失・復帰時に他方が維持されること、最新候補での純正拒否・取消の経路、並行転送は今回の検証範囲では未確認。旧候補での逐次送信の待機については後述の修正版で同じ順序を再試行して成功したが、先行した並行試行の失敗や青い画面残留の原因は未確定。

## 共存候補：同時発見

共存候補パッケージ SHA-256 `0dc6fbd289e0fd281dce2e78ab5cce0b95730836a4df0acf8837d76c66bfbe0e` 導入後、純正「コピーを AirDrop」画面に対象 Mac と Android の両候補が同時表示され、追加ボタンはなかった。同時発見の記録（`research/evidence/coexist-simultaneous-discovery-20261031.json`）。発見のみの結果であり、転送の成功や共通 AP 不要の通信を証明するものではない。

### 共存候補での転送結果

- **iPhone → Android：** 両画面の PIN `0600` を照合し、Android の「受信しました」を確認。受信前は対象ファイル不在、受信後は inode `52876`、51 B、SHA-256 `381eddbc99968df7e8af4bb8b83ca94c68cadb7aaa85c7d87891acaaffb48c3c` で送信元と一致した。Android の Wi-Fi は ON だが試験前後とも未接続、wlan0 の IPv4 アドレス・ルートは 0 件。これはこの方向の試行時に Android が AP に接続していなかった証拠であり、逆方向の成功や使用媒体の特定までは示さない。送信後も Apple の Mac 候補は表示された。記録（`research/evidence/coexist-quickshare-outbound-20261031.json`）
- **iPhone → Mac：** Quick Share 送信直後に同じ候補画面から Mac を選んだ初回は「待機中」のまま進まず、原因は未解明。純正 AirDrop 画面を閉じて開き直した再試行で「送信済み」、受信前に不在だった新規ファイルの inode `125149428`、51 B、同じ SHA-256 を確認した。これは旧 `0dc6…` の結果で、後述の `3e53…` では同順序の逐次操作に成功した。記録（`research/evidence/coexist-native-outbound-verified-20261031.json`）
- **Mac → iPhone：** Mac 側「送信済み」、iPhone 側で純正 Quick Look の自動表示を確認。事前に不在だったファイルは inode `9477081`、51 B、同じ SHA-256。今回の試行では明示的な受諾操作はなかった。記録（`research/evidence/coexist-native-inbound-verified-20261031.json`）
- **Android → iPhone：** 両画面の PIN `6848` を照合し、iPhone の純正 AirDrop バナーを実スクリーンショットで確認して「受け入れる」を操作。Android は「送信しました」と表示した。新規ファイル `airquick-ble-51-20261031 4.txt` は inode `9477155`、51 B、SHA-256 `7005f7154254555ff7ea408149f3e0ad44f0249ef5e4293b5b796e109c7abcea` で Android の送信元と一致。実施者は受信前の対象ファイル不在も確認した。Android の Wi-Fi は ON で、試験前後とも AP 未接続、wlan0 の IPv4 アドレス・ルートは 0 件。記録（`research/evidence/coexist-quickshare-inbound-verified-20261031.json`）

以上の Quick Share 双方向は、各試行の前後に Android が AP に接続していない条件で成功した。経路の媒体や、すべてのネットワーク構成での動作までは特定・検証していない。

## アンインストール後の復元確認

共存候補の実機試験後、`scripts/uninstall.sh` によるアンインストールを実行した。AirQuick の plist、退避済み plist、dylib、Core 本体が不在で、先の受信ファイルが保持されていることを確認した。古い共有シートを閉じて開き直した純正候補画面では、Mac が表示され、受信待機中の Android Quick Share 候補は表示されなかった。

さらにアンインストール後の iPhone → Mac 純正 AirDrop で「送信済み」を確認。Mac 上の新規ファイルは inode `125154642`、51 B、SHA-256 `381eddbc99968df7e8af4bb8b83ca94c68cadb7aaa85c7d87891acaaffb48c3c` で送信元と一致した。これは当該方向の復元確認であり、アンインストール後の逆方向や全機能の復元を示すものではない。

証拠：アンインストール実行ログ（`research/evidence/coexist-uninstall-command-20261031.log`）、対象ファイルと受信物保持（`research/evidence/coexist-uninstall-payload-20261031.json`）、純正候補画面（`research/evidence/coexist-uninstalled-picker-20261031.json`）、純正送信の検証（`research/evidence/coexist-uninstalled-native-outbound-verified-20261031.json`）。この記録時点ではパッケージ未導入で、待機不具合の修正版は別途検証予定。

## 連続操作の診断と host 試験

Quick Share 送信後、同じ純正候補画面で Mac を選んだ際に待機した事象について、診断版の記録には純正選択経路と、2 回の native item request がいずれも phase 0 のイベントとして残っている。これらのイベントだけでは待機の原因や、修正による実機での解消を確定できない。native request の記録（`research/evidence/coexist-diagnostic-native-request-events-20261031.json`）、前後のイベント（`research/evidence/coexist-diagnostic-sequence-events-20261031.json`）。

item cache を含む修正候補の host suite は `AIRQUICK_HOST_ONLY=1 ./scripts/test.sh` で終了コード 0。Simulator は明示的にスキップされており、host の成功は純正画面の連続転送や実機での待機解消の証明ではない。試験結果（`research/evidence/coexist-cache-host-suite-20261031.json`）。記録時点で修正版パッケージはビルド中であり、実機未導入。

## cache 修正版の実機試験

共存候補 `3e53…` では同じ純正候補画面を閉じずに **iPhone → Android Quick Share → Mac AirDrop** の順で送信できた。Quick Share は両側 PIN `6266` を照合し、Android の受信後に新規ファイル inode `49245`、51 B、SHA-256 `381eddbc99968df7e8af4bb8b83ca94c68cadb7aaa85c7d87891acaaffb48c3c` を確認。続けて Mac 候補を選んだところ iPhone 側は「送信済み」と表示し、事前一覧になかった新規ファイル `airquick-coexist-mac-to-iphone-20261031 2.txt` は inode `125183833`、51 B、同じ SHA-256 だった。

根拠：Android 受信前（`research/evidence/coexist-cache-android-before-20261031.txt`） / 受信後（`research/evidence/coexist-cache-android-after-20261031.txt`）、Mac 受信前（`research/evidence/coexist-cache-mac-before-20261031.json`） / 受信後（`research/evidence/coexist-cache-mac-after-20261031.json`）。これは `0dc6…` で観測した順序についての修正版実機結果。逆順と受信 2 方向の追加結果は以下に記す。

同じ `3e53ab5839a795c266c9afdcbd6565ade2c2db5ccd3a0045e2f6ef2eca10fb7d` で追加確認した結果：

- **Mac → iPhone：** Mac の「送信済み」と、事前に不在だった新規ファイル inode `9477528`、51 B、同じ SHA-256 を確認。iPhone の Quick Look には旧ファイルが残っていたため、新規受信の根拠は新しいプレビューではなくファイルシステム確認である。記録（`research/evidence/coexist-cache-native-inbound-verified-20261031.json`）
- **逆順の連続送信：** 新しい独立ファイルを使い、同一 picker で Mac への純正 AirDrop 完了後、Android に Quick Share を送信。両方で iPhone 側「送信済み」、Android 側「受信しました」を確認し、PIN は `8230` で一致。Mac の新規ファイル inode `125201181`、Android の新規ファイル inode `29393` はそれぞれ 51 B、同じ SHA-256。根拠：Mac 前（`research/evidence/coexist-cache-native-first-fresh-before-20261031.json`） / 後（`research/evidence/coexist-cache-native-first-fresh-after-20261031.json`）、Android 前（`research/evidence/coexist-cache-reverse-android-before-20261031.txt`） / 後（`research/evidence/coexist-cache-reverse-android-after-20261031.txt`）。
- **先行する別の逆順試行は失敗：** Mac の処理完了を待たずに Quick Share を選択し、PIN `2265` の承認が 30 秒の期限に達して転送は cancelled。Mac 側も後に辞退となりファイルは確認されなかった。並行試行であり、上記の完了後に次を選んだ逐次試行とは区別する。原因は未解明で、cache のスコープや寿命の不具合とは断定しない。イベント記録（`research/evidence/coexist-cache-reverse-first-trial-20261031.json`）

修正版の Android → iPhone 受信は下記の再試行で成功。拒否・取消、並行転送の扱いは引き続き未検証または未解決。

### 修正版の Quick Share 受信と画面の残留

Android → iPhone は、両画面で PIN `5750` を照合し、純正 AirDrop バナーで「受け入れる」を操作。Android は「送信しました」と表示し、受信前一覧になかった `airquick-ble-51-20261031 5.txt` は inode `9477786`、51 B、SHA-256 `7005f7154254555ff7ea408149f3e0ad44f0249ef5e4293b5b796e109c7abcea` で送信元と一致。Android は試験前後とも Wi-Fi ON・AP 未接続、wlan0 IPv4 とルートは 0 件だった。受信結果（`research/evidence/coexist-cache-qs-inbound-verified-20261031.json`）、受信前（`research/evidence/coexist-cache-qs-inbound-before-20261031.json`） / 受信後（`research/evidence/coexist-cache-qs-inbound-after-20261031.json`）。

ただし、その前の PIN `7344` の試行では、直前の Mac への純正送信後も残った progress バナーが受信要求を覆い、未承認のままタイムアウトした。先行試行の記録（`research/evidence/coexist-cache-qs-inbound-obscured-first-20261031.json`）。AirDropUI のみの再起動では空の表示が残り、上記成功は AirDrop・sharingd・AirDropUI の対象再起動と Everyone の Off → On、相手の再選択後に得たもの。自動復帰の成功は示していない。画面残留の原因は未解決で、AirQuick 無効の純正基準との比較を進めている。

同じ `3e53…` で 4 方向および逐次送信の両順序は成功した。先行した画面残留と並行試行の失敗は、条件を分けて引き続き記録する。

### progress バナーの対照試験

AirQuick filter 無効の純正 Apple 間送信でも、「送信済み」後のシステムバナーにチェックマークが 1 分以上残り、純正の上方向スワイプで消去できた。したがって、**完了バナーが残ること自体**は AirQuick 固有の不具合の証拠ではない。

`3e53…` を再有効化して対象 3 プロセスを再起動した後、新しい共有画面で **iPhone → Mac** の純正送信を実施し、新規 Mac ファイル inode `125244590`、51 B、SHA-256 `381eddbc99968df7e8af4bb8b83ca94c68cadb7aaa85c7d87891acaaffb48c3c` を確認した。実施者は完了チェックマークの表示を画像で確認。続けて同じ候補画面から Quick Share を送り、PIN `5147` を両画面で照合して承認、新規 Android ファイル inode `53652`、51 B、同じ SHA-256 を確認した。送信後のシステムバナーは純正送信のチェックマークのままで、先行試行の青い残留表示はこの通常の逐次操作では再現しなかった。根拠：Mac ファイル（`research/evidence/coexist-progress-native-only-file-20261031.json`）、Android 受信前（`research/evidence/coexist-progress-qs-before-20261031.txt`） / 受信後（`research/evidence/coexist-progress-qs-after-20261031.txt`）。画面表示の記述は実施者による画像確認に基づき、撮影用の端末内一時画像は片付け時に削除した。

先行する青い残留表示には繰り返しの再起動、並行試行、既存の表示状態が交絡しており、原因は引き続き未確定。

### プロセス再起動なしの送受信継続

同じ `3e53…` で、iPhone → Mac の純正送信が完了し、同一候補画面からの iPhone → Android の Quick Share 送信も完了した後、残った純正完了バナーを上方向スワイプで消去。設定の Everyone を選び、Android → iPhone の Quick Share 受信を続けた。両画面の PIN `0213` を確認して純正画面で受諾し、Android は「送信しました」と表示。受信前になかった `airquick-ble-51-20261031 6.txt` は inode `9478320`、51 B、SHA-256 `7005f7154254555ff7ea408149f3e0ad44f0249ef5e4293b5b796e109c7abcea` で送信元と一致した。

前後の AirDrop・sharingd・AirDropUI の PID はすべて一致し、継続中に手動プロセス再起動は行っていない。Android は試験前後とも Wi-Fi ON・AP 未接続、IPv4／route 0 と実施者が確認した。継続結果（`research/evidence/coexist-continuity-verified-20261031.json`）、受信前一覧（`research/evidence/coexist-continuity-rx-before-20261031.json`）。今回の通常逐次操作における継続成功であり、先行した青い表示からの自動回復や並行転送全般を証明するものではない。最終状態は冒頭に記載した。

### 最終の試験ツール整理

実施者が作成した macOS XCTest runner と localhost 限定 USB SSH tunnel を終了した。iPhone の SSH サービス・AirQuick の有効状態は変更していない。端末上の今回の一時 helper、staged deb、撮影物を削除し、受信ファイルは保持した。ホスト上の未加工 UI／ログ画像は hash を記録して削除し、本文の限定結果・JSON・build／host 試験ログを残した。試験プロセス整理（`research/evidence/coexist-final-tool-cleanup-20261031.json`） / 端末一時物（`research/evidence/coexist-device-temp-cleanup-20261031.json`） / ホスト一時物（`research/evidence/coexist-final-ephemeral-cleanup-20261031.json`）。
