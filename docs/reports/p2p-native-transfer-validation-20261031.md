# P2P 候補：純正 UI での実機転送検証（2026-10-31）

## v2：同一候補で 51 B の双方向転送

同じ v2 package（SHA-256 `12311a09423ff84053e83b641d52178db2c928286ba4a10bd1961e885b551082`）を、方向ごとに期限付き lease の下でインストールし、純正 UI と Android 標準 Quick Share の間で試験した。端末に適用された Core は `ec0c2311b7ccc54a336693b4eebba6069008cf67b47bde274c14b8083065bdcd`、tweak は `49137915a0e2d781ac9cabcbfd9ed7c06dd119088c096360dd3af1114e9ca9e7`。P2P は compile-time の選択で、設定への opt-in 書き込みは行っていない。

### iPhone → Android

AirDrop 専用画面から 51 B のファイルを選択し、両端の PIN `1333` を照合して Android で受諾した。iPhone の純正画面は `1333 · Xiaomi 14, 送信済み`、Android は「受信しました」と表示した（iPhone のラベル（`research/evidence/p2p-native-outbound2-native-terminal-labels-20261031.json`）、Android のラベル（`research/evidence/p2p-native-outbound2-android-terminal-labels-20261031.json`））。

Android の Quick Share 保存先に新たに現れた `airquick-ble-51-20261031 2.txt` は、51 B、inode `36741`、mtime `1793421086`、SHA-256 `7005f7154254555ff7ea408149f3e0ad44f0249ef5e4293b5b796e109c7abcea` で、送信元と一致した（転送前（`research/evidence/p2p-native-outbound-android-before-files-20261031.txt`）、転送後の hash（`research/evidence/p2p-native-outbound2-android-after-files-20261031.txt`）、属性（`research/evidence/p2p-native-outbound2-android-new-file-stat-20261031.txt`））。

AirDrop PID 5419 のログでは P2P backend の要求・利用可能、候補 1 件、`public.file-url` provider、`connecting` → `waiting` → `finished` を観測した（native（`research/evidence/p2p-native-outbound2-native-live-20261031.txt`）、SDK（`research/evidence/p2p-native-outbound2-sdk-live-20261031.txt`））。Android は試験前後とも Wi-Fi ON、AP 未接続、IPv4 と経路は 0 件だった（前（`research/evidence/p2p-native-outbound2-network-before-20261031.json`）、後（`research/evidence/p2p-native-outbound2-network-after-20261031.json`））。

### Android → iPhone

同じ v2 で Android から送信し、iPhone の純正受信バナーの PIN `2933` を照合して受諾した。Android は「送信しました」を表示し、iCloud Downloads の新規 `airquick-ble-51-20261031 3.txt` は 51 B、inode `9475959`、mtime ns `1793421382074157544`、SHA-256 `7005f7154254555ff7ea408149f3e0ad44f0249ef5e4293b5b796e109c7abcea` で送信元と一致した（バナー（`research/evidence/p2p-native-inbound2-stock-banner-pin2933-20261031.jpg`）、Android のラベル（`research/evidence/p2p-native-inbound2-android-terminal-labels-20261031.json`）、ファイル一覧：前（`research/evidence/p2p-native-inbound2-before-files-20261031.json`）・後（`research/evidence/p2p-native-inbound2-after-files-20261031.json`））。既存 11 件の記録属性は維持され、新たに 1 件が加わった。

`sharingd` PID 5501 のログでは P2P backend の要求・利用可能、受信確認と state 1、受諾後の state 5 完了 `success=1`・`hasError=0`、invalidate を記録した（native（`research/evidence/p2p-native-inbound2-native-live-20261031.txt`）、SDK（`research/evidence/p2p-native-inbound2-sdk-live-20261031.txt`））。最終バナーの screenshot は取得していない。転送後の Android は Wi-Fi ON・AP 未接続・IPv4／経路 0 件だった（記録（`research/evidence/p2p-native-inbound2-network-after-20261031.json`））。

両方向の 60 秒 live capture はそれぞれ終了コード 0。各試行後に以前の package、Core／tweak の hash、`Contacts Only` と `P2PEnabled` 不在を復元 journal に記録した（送信（`research/evidence/p2p-native-outbound2-result-20261031.json`）、受信（`research/evidence/p2p-native-inbound2-result-20261031.json`））。試験中の PID 変更をクラッシュと推定しない。

## v1：Android → iPhone の 51 B 受信

P2P SDK を含む候補 package を期限付きの復元 lease の下で端末にインストールし、Android 標準 Quick Share から iPhone の純正受信 UI に 51 B の自前ファイルを送った。Android と iPhone の表示 PIN `8687` を照合し、iPhone の受信バナーで受諾した。Android 側には「送信しました」が表示され、iPhone の iCloud Downloads に新しい 51 B ファイルが現れた。SHA-256 は送信元と一致した。

- 候補 `.deb` SHA-256：`078865aa380ed0b90d94f806f4c7aa3d3cd17d1a6499dace976475428be86ae2`。実機に適用された署名済み Core は `3691826e75d64db084c2ef4ff6fb1a4cc424eef6c6f6d9cf8edb74edf1c72c3b`、tweak は `49137915a0e2d781ac9cabcbfd9ed7c06dd119088c096360dd3af1114e9ca9e7`。候補稼働中の `sharingd` PID は 5191 だった（install（`research/evidence/p2p-native-inbound-install-20261031.txt`）、実行・復元 journal（`research/evidence/p2p-native-inbound-result-20261031.json`））。
- 送信元は Android 上の自前ファイル `/sdcard/Download/airquick-ble-51-20261031.txt`。iPhone の純正バナーでの PIN 表示は 保存画像（`research/evidence/p2p-native-inbound-stock-banner-pin8687-20261031.jpg`）、Android の完了表示は ラベルのみを抽出した記録（`research/evidence/p2p-native-inbound-android-terminal-labels-20261031.json`） を参照。受諾は当時の 375×812 画面上の座標 `(270, 152)` で操作した。
- 受信後の新規ファイルは `airquick-ble-51-20261031 2.txt`、51 B、inode `9474972`、mtime ns `1793420190998721199`、SHA-256 `7005f7154254555ff7ea408149f3e0ad44f0249ef5e4293b5b796e109c7abcea`。試験前後の一覧を比較すると、既存 10 件の inode と記録属性は維持され、新しい 1 件が加わっていた（前（`research/evidence/p2p-native-inbound-before-files-20261031.json`）、後（`research/evidence/p2p-native-inbound-after-files-20261031.json`））。
- 転送後の Android は Wi-Fi ON、AP 未接続、`wlan0` の IPv4 アドレス 0 件・経路 0 件だった（ネットワーク記録（`research/evidence/p2p-native-inbound-network-after-20261031.json`））。この記録は転送後の状態であり、別時点の接続状態を推測しない。

## v1：iPhone → Android は候補が表示されず未送信

同じ `078865…` 候補で、Android 標準 Quick Share を受信待機にして iPhone の純正 AirDrop 専用画面から送信を試みた。開始前の Android は Wi-Fi ON・AP 未接続で、`wlan0` の IPv4 アドレスと経路は 0 件だった（ネットワーク記録（`research/evidence/p2p-native-outbound-network-before-20261031.json`））。

- AirDrop process PID 5323 のログでは、modern browser が開始し `ready=1 candidates=0` となった。SDK 側の capture は成功したがイベントは 0 件だった（native ログ（`research/evidence/p2p-native-outbound-native-live-20261031.txt`）、SDK ログ（`research/evidence/p2p-native-outbound-sdk-live-20261031.txt`））。候補が現れなかった原因はログだけでは確定しない。
- 試験時間のローカル上限 68 秒が経過し、送信開始・PIN 照合・payload 転送には到達しなかった。その後、以前の package と Core／tweak の hash、`Contacts Only`、`P2PEnabled` 不在を復元 journal で確認した（実行・復元記録（`research/evidence/p2p-native-outbound-result-20261031.json`）、package rollback（`research/evidence/p2p-native-outbound-package-rollback-20261031.txt`））。即時の空 PID 一覧はその後のサービス稼働を証明しない。
- 準備中に受信済み 51 B ファイルを通常タップした際、iGameGod が開き、有効な deb ではない旨のエラーを表示した。すぐに OK で閉じて Files に戻り、注入などの操作は行っていない。原因や既定のファイル関連付けは未特定であり、このエラーはファイル破損を示すものではない。試験前にはコンテキストメニューの Quick Look で 51 B の内容を表示できた。

設定 suite の process 間での見え方は調査対象の仮説で、根本原因として未確定。既定の P2P 有効化方法は見直し中であり、修正や再試験の完了を示すものではない。

## v1 受信試験：ログ取得と復元の限界

受信試験の native／SDK の live log capture は、指定した 75 秒が `icli` の上限 60 秒を超え、両方とも終了コード 1 で失敗した（native（`research/evidence/p2p-native-inbound-native-live-20261031.txt`）、SDK（`research/evidence/p2p-native-inbound-sdk-live-20261031.txt`））。そのため native の最終 state、SDK の protocol 経路、最終バナー表示はこの試験では確認できていない。上の受信結果は PIN 表示・Android の完了表示・新規ファイルと hash による確認である。

試験後、以前の package を再適用した（rollback（`research/evidence/p2p-native-inbound-package-rollback-20261031.txt`））。journal では元の Core／tweak の hash 一致、`P2PEnabled` 設定が存在しないこと、受信設定 `Contacts Only` を記録している。再起動直後の空 PID 一覧だけを、その後のサービス稼働を示す証拠にはしない。

## 未検証

v2 の双方向成功は各方向 51 B・1 回の限定試験の結果である。v1 の outbound は未達成だった。通常の source build／vendor 昇格後の最終成果物はまだ実機検証しておらず、大きなファイル、切断・取消、長時間のバックグラウンド動作も未確認。これらの成功を P2P 製品全体の完成とは扱わない。SDK と host build の範囲は [統合候補の検証](p2p-sdk-integration-validation-20261031.md) を参照。
