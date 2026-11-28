# 大容量転送のクラッシュ修正と Wi-Fi LAN 復旧

2026-11-01〜02 JST、USB 接続の iPhone 12 mini / iOS 17.0 と Xiaomi 14 で調査した。

## 結論と残る制約

日本語のファイル名による承認直後のクラッシュを修正した。Wi-Fi LAN の暗号化ハンドシェイクが失敗する原因も修正し、BLE 限定を解除した。ファイル取得・接続準備中の表示は「準備中」とし、PIN が得られてから承認待ちへ進める。

**共通 LAN なしでも通常の Quick Share 相当の速度にする要件は未達。** 現在の製品候補は初期接続に BLE / Wi-Fi LAN を使えるが、接続後の Wi-Fi 自動切替は無効のまま。共通 LAN 内でも Bonjour の TXT 解決が遅れ、初期接続が BLE になる試行を観測した。常時高速になることや、Android 同士の Quick Share と同速度になることは確認していない。

## 原因と変更

### 承認直後のクラッシュ

利用者が選択済みだった日本語名・約 745 MB のファイルで再現した。クラッシュ記録は `GNCFilePayload(CppConversions).toCpp` → `strlen` の NULL 参照を示した。SDK はファイルパスと名前をプロセス既定の文字コードで変換しており、変換が失敗した NULL を `std::string` に渡していた。

ローカルパスは `fileSystemRepresentation`、転送先名とフォルダは `UTF8String` を使う。変換結果が NULL の場合は無効な payload を返す。ファイル名の日本語を削除したり、利用者の原本を改名したりする処理は追加していない。

### Wi-Fi ハンドシェイクの失敗

`kRefactorBleL2cap` を有効にすると、`BaseEndpointChannel.Read` が Wi-Fi の TCP フレームにも BLE の `DispatchPacket` を適用していた。実機の段階ログで、UKEY2 Message 1 送信後にこの分岐から失敗することを確認した。Write 側と同じく BLE / BLE_L2CAP の場合だけ BLE の処理を使うよう修正した。

`AQP2PTransport` の広告・探索・接続要求は BLE / Wi-Fi LAN を許可する。受信前 gate、同意、payload ID・サイズ検査、epoch、公開確認は維持する。

### 無効な自動切替の通知を抑止

共通 LAN 内で初期接続が BLE になった再試験では、Android が Wi-Fi への帯域切替を要求した。SDK の epoch 対応前の BWU processor はそのフレームを処理しないため、約 25 秒後に切断された。

初期接続で使える媒体と、接続後に切替できる媒体を分ける。実験用 gate が有効な製品では、接続要求の upgrade capabilities に Wi-Fi を通知しない。初期 Wi-Fi LAN 接続は許可したままで、未対応の切替を約束しない。この変更は BLE 自体の高速化ではない。

## 実機の観測

テストファイルは乱数の `大容量テスト-64MiB.bin`、67,108,864 B。SHA-256 は次のとおり。

```text
9e6b3c78b93f80193bbf72233700d14f2319b22c51926abc995adcfe9d9dcc3b
```

| 試行 | 結果 |
| --- | --- |
| 旧 BLE 限定経路 | 約 25 KB/秒。64 MiB の完了確認前に試験を取り消した |
| フレーム修正後、iPhone → Android、Wi-Fi LAN | 23:59、PIN 6743。約 16 秒で完了。Android の新規保存ファイルと SHA-256 一致 |
| clean build 後、Android → iPhone、Wi-Fi LAN | 00:16〜17、PIN 1965。承認から純正完了通知まで約 13.5 秒。iCloud Drive Downloads の新規保存ファイルと SHA-256 一致 |
| 同一 LAN での後続 iPhone → Android | Bonjour の TXT 待ち中に BLE が選択された。未対応の BWU による切断を再現し、upgrade capabilities の追加修正対象にした |
| upgrade capabilities 修正後、iPhone → Android、Wi-Fi LAN | 00:28、PIN 0564。約 15 秒で完了。新規の `(1)` ファイルも 64 MiB・SHA-256 一致。Wi-Fi の初期接続と UKEY2 暗号化を維持し、upgrade capabilities は BLE のみであることを Android ログで確認 |
| 共通 LAN なしの Hotspot 試作 | Android の Wi-Fi 未接続を確認。PIN 3701。Android は転送用 P2P Group を作成したが、iOS の参加 API が失敗。高速転送は未達 |

上記の時刻は JST。ホストと Android の時計にはずれがあるため、異なる端末の時刻差を速度計算に使わない。速度は概算で、Android 同士との比較測定は行っていない。

00:28 の試験前にホストから Android の Bonjour サービスを `dns-sd -L` で解決した。TXT 取得のタイミングに影響した可能性があるため、この成功を、ホストなしでも初期接続が常に Wi-Fi になる証拠とは扱わない。

## 導入候補

最終候補は `.build/large-transfer/final-v2-packages/com.yyyywaiwai.airquick_0.1.1_iphoneos-arm64.deb`。SHA-256 は `2462d14abec1420ebc61cb7e1ca888704023334958bd3d2f0a7a2dbda7b3f5d8`。iPhone に導入し、関連プロセスを再起動した。日本語名の修正、フレーム修正、準備中表示、初期 BLE / Wi-Fi LAN 許可、無効な BWU capability の抑止を含む。Hotspot 試作と SDK 診断 sink は含まない。

同じ 0.1.1 表記の先行候補とはハッシュで区別する。復元用の旧パッケージと導入前のバイナリは `.build/large-transfer/rollback/` に保存している。

## 共通 LAN なしで残る作業

試作では `autoUpgradeBandwidth`、Hotspot medium、dynamic role switch を有効にし、Android の Hotspot 作成と iOS への upgrade request 到着まで確認した。AirDrop 拡張では `NEHotspotConfigurationHelper failed to communicate to helper server`、result 107 を記録した。通常アプリ向け Hotspot entitlement は対象プロセスに見当たらず、実行主体・sandbox・foreground 条件の調査が必要。result 107 だけから拒否箇所を断定しない。

この試作は製品候補に含めていない。通常の Quick Share は共通 Wi-Fi 不要で、Bluetooth による発見後に端末間 Wi-Fi で転送する。[Google の説明](https://www.android.com/intl/en_ca/quick-share/with-android/)。iOS SDK の Hotspot は相手が作成した Wi-Fi に参加する構成で、必要な capability は通常アプリ向けの案内にある。[Nearby iOS セットアップ](https://developers.google.com/nearby/connections/swift/get-started)

次の実装では、参加処理を実行できる主体、接続解除時の元 AP への復帰、BWU の非同期処理・再試行・切断を通した epoch 保持、UKEY2 暗号化の維持を確認する必要がある。単に既存の BWU フレームを通過させる変更は採用していない。

## 回帰テストと証拠

- `test-file-payload-utf8.sh` は製品の変換メソッドを抽出する。ASCII が既定の runtime を再現し、日本語・絵文字・結合文字・欠損値を検査する。旧コードは exit 139、修正版は PASS。
- `test-channel-framing.sh` は製品 Read の分岐を抽出し、flag ON/OFF と BLE / BLE_L2CAP / Wi-Fi LAN / Hotspot / Bluetooth / AWDL を検査する。upstream は assert 失敗、修正版は PASS。無効な BWU を通知しない設定も検査する。
- host 全 suite、arm64 / arm64e の Core / tweak の clean build、SDK 固定ソースとパッケージの検査は PASS。Simulator は実行していない。
- 最終再試験中、既存 provider fixture の固定 50 ms 待ちによる失敗を複数のコピー完了検査で観測した。ファイル処理の完了条件を最大 3 秒待つ検査へ変更し、エラー・上限・取消の assert は維持した。変更後の provider fixture は連続 4 回 PASS。製品の provider timeout は変更していない。

生ログ、クラッシュ、画面、途中候補と原本の復元用コピーは `.build/large-transfer/` に保持する。これらは個人情報を含みうるため、公開用資料とは分ける。試験で追加した CDHash の記録も同じ場所にあり、trustcache 全体は削除しない。

試験後は iPhone を「連絡先のみ」に戻し、Android の元の保存 AP への自動接続を ON に戻して接続を確認した。Quick Share の一時受信画面は終了した。Bluetooth / Wi-Fi とファイル原本は保持している。
