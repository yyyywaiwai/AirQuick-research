# native process の BLE 広告・発見較正（2026-10-31）

## sharingd：広告の観測

iPhone の `sharingd` 内で一時的な Nearby Connections BLE probe を動かしたところ、Android 標準 Quick Share の送信画面でテスト用候補が表示された。Android は Wi-Fi が ON のままアクセスポイント未接続で、`wlan0` の IPv4 アドレスと経路はいずれも 0 件だった。この条件で、iPhone 側の「すべての人」を選択してから 5 秒後と 12 秒後の両方に候補が見えていた。最初に表示された正確な時刻は測っていない。

根拠：Android 画面・ネットワーク状態・復元記録（`research/evidence/p2p-radio2-sharingd-android-discovery-20261031.json`）、sharingd の較正ログ（`research/evidence/p2p-radio2-sharingd-ble-live-20261031.txt`）。

## sharingd：試験範囲と観測

- 独立 helper v12b で使用した SDK を固定した一時 Core に、較正専用の BLE probe を組み込んだ。probe は接続要求を拒否し、ファイルを送受信しない。既存の受信ライフサイクルに連動し、「すべての人」選択時に BLE 広告を開始する。実装条件は [AQP2PRadioProbe.swift](../../Sources/AirQuickCore/AQP2PRadioProbe.swift) を参照。
- Android の送信画面では、開始前は候補がなく、5 秒後と 12 秒後の snapshot に `AQ-BLE-Sharingd-Probe` が表示された。3 時点とも Wi-Fi ON、AP 未接続、`wlan0` の IPv4 アドレス 0 件・経路 0 件だった。SSID、アドレス、認証情報は記録していない。
- `sharingd` のログは central／peripheral とも `state=5`、`CBManager.authorization=2`、広告開始および GATT service 追加の成功 callback を記録した。これは候補の表示と併せて、当該試行における BLE 広告の到達を支持する。
- Apple SDK の `CBManager.h` では state 5 は Powered On、authorization 2 は Denied である。一方、system process で成功 callback と Android 側の候補表示が同時に観測されている。この数値だけで一般アプリと同じ権限処理、または system process における例外の仕組みを断定しない。`Bundle.main` からは Bluetooth usage description が見つからなかったが、それ自体も原因や必要な変更を証明しない。通常アプリの要件については [Apple の Bluetooth usage description](https://developer.apple.com/documentation/bundleresources/information-property-list/nsbluetoothalwaysusagedescription) を参照。
- 試験後、「連絡先のみ」の選択操作を記録し、元の Core を復元した。復元後の SHA-256 `24c9d604ded5208100fedeee060ee0a7b3cc27817ff809ed558f63c8258063fe` は 試験前に記録した元の Core（`research/evidence/p2p-radio-original-core-20261031.json`） と一致する。選択操作の記録だけから、後続の設定状態や現在の状態を推測しない。

## AirDrop extension：SDK 発見の観測

別試行では Android 標準 Quick Share を受信待機にし、iPhone の AirDrop extension 内で同じ較正用 SDK の BLE discovery を開始した。Android は試行前・5 秒後・12 秒後のいずれも Wi-Fi ON、AP 未接続、`wlan0` の IPv4 アドレス 0 件・経路 0 件だった。

- AirDrop process の PID 4955 で `init process=2`、scan 中 `state=5`、`CBManager.authorization=0` を記録した。Apple SDK の enum 上、authorization 0 は Not Determined であり、利用許可や長期利用可能性を単独で示すものではない。
- ログ上、version 2 の BLE header が有効で bloom filter が一致し、L2CAP の open と advertisement fetch が成功した。取得した advertisement の解析と PCP の service hash 照合も成功し、03:37:45 UTC に `found count=1 valid=1 type=1` が記録された。
- この callback は probe 内の結果であり、純正 UI の候補として公開していない。取得した AX tree は PID 818、件数 0 で、AirDrop process PID 4955 の候補表示を確認できるものではない。**純正 AirDrop 画面に候補が表示されたとは判断しない。**
- 試験後の Core SHA-256 は `24c9d604ded5208100fedeee060ee0a7b3cc27817ff809ed558f63c8258063fe` で、試験前の元 Core と一致した。

根拠：Android 受信待機・ネットワーク状態・復元記録（`research/evidence/p2p-radio3-airdrop-android-discovery-20261031.json`）、AirDrop の較正ログ（`research/evidence/p2p-radio3-airdrop-ble-live-20261031.txt`）。

## この結果で確認していないこと

これは**広告と SDK 内 discovery の較正**であり、純正 AirDrop 画面への候補表示、純正 UI 経由の P2P 接続、PIN 照合、受信承認、ファイル転送は確認していない。共有シートと受信 UI への統合、接続拒否の実際の callback、長時間・画面ロック中・バックグラウンドの継続動作、再起動後の挙動も未検証である。

独立 helper v12b による 51 B の双方向転送は別試験として [P2P transport 調査](p2p-transport-investigation-20261031.md) に記録している。helper での成功を、これらの native process 内 probe や製品統合の転送成功に読み替えない。通常アプリのバックグラウンド広告では Local Name が送信されないなどの制約があるが、[Apple の公開仕様](https://developer.apple.com/documentation/corebluetooth/cbperipheralmanager/startadvertising%28_%3A%29)が今回の system process にどのように適用されるかは、この短時間試験では確定しない。

## 復元と試験後の確認

復元記録（`research/evidence/p2p-native-radio-restoration-20261031.json`） では、元の Core の SHA-256 一致に加え、iPhone の受信設定が preferences と AX の両方で「連絡先のみ」、Android が Bluetooth OFF・Wi-Fi ON・AP 接続中だった。関連 CrashReporter の照会時点で最新の報告 mtime は `1793390235.0239136` で、radio2／radio3 の開始前だった。これは照会時に新しい報告が見当たらなかったという記録であり、長期安定性の証明ではない。

試験中の自前の一時 UI capture 35 件は、必要な情報を除外・整理した証拠を保存した後に削除した（cleanup manifest（`research/evidence/p2p-native-radio-ephemeral-cleanup-20261031.json`））。継続中の検証に使う端末上の staged probe と backup は残している。Info.plist や TCC に恒久的な変更は加えていない。

iOS 上の Python `monotonic` は process ごとに起点が異なることが観測されたため、更新後の一時復元 lease は process 間で共有できる Unix deadline と、各 process 内の 90 秒 monotonic 上限を併用する。host と端末の自己試験は PASS と記録されている。旧試行については watch を新規起動し、Core の復元をそれぞれ確認している。
