# AirQuickApp 実装・実機検証（2026-11-03）

## 成果物

- アプリ名: AirQuickApp、Bundle ID: `com.yyyywaiwai.AirQuickApp`
- iOS deployment target: 16.0。実機 arm64 と arm64 Simulator を構成。
- Compose Multiplatform 1.12.2 / Material3 1.12.0-alpha03 / Kotlin 2.4.20。
- 開発署名 IPA: `.build/airquick-app/AirQuickApp-0.1.0-development.ipa`（約26 MiB）
- IPA SHA-256: `d39f712abc9c5f8a0f6c75d5088b301e29b0001b04e28237901f03435d425ada`
- 最終 `AirQuickApp.debug.dylib` SHA-256: `310fc9f6dd7440795e702ac5afa86aaff3d572b4e88141e9e123900c82567787`
- Apple Development 署名の検証 PASS。App Store 配布用の archive / export / 審査は未実施。

## 実機で観測したこと

Xiaomi 14（Android 16 / Google Play 開発者サービス 26.43.30）と iPad Air M2（iPadOS 27.0.1）を使用。iPad には通常の開発署名でインストールし、アプリ内に脱獄用 AirDrop hook を組み込んでいない。

| 項目 | 結果 |
|---|---|
| インストール・起動 | 最終ビルドを iPad に導入し、実画面を確認 |
| 相互発見・確認コード | 両方向で相手が表示され、PIN 一致を確認後に承認 |
| Xiaomi → iPad | `AirQuickApp-check-20261103.txt`、71 B、保存と SHA-256 一致 |
| iPad → Xiaomi | `AirQuickApp-roundtrip-1MiB.bin`、1,048,576 B、保存と SHA-256 一致 |
| 同名ファイルの再受信 | 71 B ファイルを2回受信。UUID別ディレクトリに両方残り、同じ SHA-256。履歴にも2件表示 |
| ファイル選択 | iOS Document Picker からアプリの1 MiBファイルを選択、コピー後に実送信 |
| 効果音 | iPad の AVAudioPlayer が `receive_consent` / `receive_success` / `send_success` を `started=1` と記録 |
| 最終受信UI | Quick Share と同様にカード内へ PIN・承認ボタン・完了状態を表示し、最終ビルドで受信成功 |

検証ファイルの SHA-256:

```text
71 B: 55f492d165357036b511a20352ea95378c732615b8a621ae2157f9c7c6f065af
1 MiB: fbbab289f7f94b25736c58be46a994c441fd02552cc6022352e3d86d2fab7c83
```

最終UIビルドでは受信を再確認。逆方向1 MiB転送はその直前の同じ通信・Swiftホスト実装のビルドで確認した。最終差分は受信カードのレイアウトと端末一覧の安定ソート。

初期試行中、再描画で並び順が変わった端末一覧の古い座標で iPhone 12 mini が選択されたため、承認前に送信をキャンセルした。ファイルは送信していない。その後、端末名による指定で Xiaomi を選択し、UI に安定ソートと回帰テストを追加した。

画像: [受信承認](validation/ipad-consent.png)、[同名2件の受信履歴](validation/ipad-downloads.png)。元の実行ログ・実機から回収した検証ファイル・個人情報を含む原画面は `.build/airquick-app/validation` に保存（Git 対象外）。

## 修正とホスト検証

- Compose の初回起動時検証で不足した `CADisableMinimumFrameDurationOnPhone=true` を追加。
- 通常アプリの `gethostname()` が `localhost` となるため、アプリ条件では公開 API の端末名を使う。
- 実機探索中の signal 13 終了を受け、起動時に SIGPIPE を無視。再試行で Document Picker と送信を完了。発生箇所の stack trace は得られておらず、特定の BLE stream が発生源とは断定していない。
- 同意前の受信停止による接続残留をアプリ条件内で修正。通常 tweak の媒体設定・停止経路は維持。
- 受信ごとのディレクトリ分離、送信ファイル検証、バックグラウンド停止、JSON入力検証、同意応答の重複抑止を検証。
- Kotlin/JVM 6 tests、Swift Transport / Downloads / SoundEvents、SIGPIPE socketpair test、app/tweak媒体選択、P2P flag監査fixtureが PASS。
- 既存 P2P adapter / bridge / lifecycle integrated tests、EndpointInfo tests が PASS。既存 tweak の全試験スイートを通したわけではない。
- 実機ビルドの C/C++/ObjC 14 response files、NearbyConnections とアプリの Swift importer、5 capability flags を監査して PASS。
- 全 app Mach-O について MobileWiFi・AQHotspotConnection 関連参照と private framework link は検出されなかった。全 private API の不在を保証する調査ではない。

## 未確認・制約

- iOS 16 実機、共通LANなし、大容量・長時間・多数ファイル、切断・復帰の網羅試験は未実施。BLE/LAN 構成での相互転送を確認したが、各転送の実媒体をパケット解析で確定していない。
- エラー音は素材・振り分けの単体テストまで。実機で意図的な転送エラーを起こした再生確認は未実施。音の再生開始ログは、音量・消音状態を含めた音響的な確認ではない。
- SDK の stream error 時の pending completion に既存の注意点が残る。詳細は [SIGPIPE 調査](sigpipe.md)。
- Googleアカウント、QR、共有拡張、バックグラウンド受信、Androidの転送用APへの自動参加は対象外。
- APK由来の素材は公開・再配布権を未確認。全文字描画や全画面の1:1一致は未検証。
- 選択したファイルのコピーは `Documents/Outgoing` に残る。元ファイルは変更しない。

未脱獄アプリのビルド手順・範囲は [README](monorepo-app-readme.md)、APKの出所は [FINDINGS](quickshare-ui/FINDINGS.md) を参照。
