# iPhone 8 / iOS 16.7.9 の送受信不具合ログ調査

報告された送受信不具合の停止箇所を調べるため、提供ログと現在の実装を照合した。機種・OS は報告者の申告で、対象端末には接続していない。

**送信側では、周辺端末の広告検出後、BLE 接続が ready になる前に切断・再試行されている。受信側は初期化からの記録がなく、原因は未特定。** この記録だけを根拠に、UUID 選択処理や iOS 16 の UI 互換性を原因とした修正は行わない。

## 送信側は広告取得用の接続途中で止まっている

行番号は提供された原本の 1 始まり。Bluetooth アドレス・端末 UUID・端末名はこの報告に転記しない。

| 時刻 | 原本の行 | 記録と解釈 |
| --- | --- | --- |
| 01:08:58 | 3887–3889 | `l2cap_open ok=0`、`l2cap_cache usable=0`。記録開始前に始まった別の取得試行も失敗している。開始条件は欠落。 |
| 01:08:58 | 5759–5763 | `AirDrop(AirQuickCore)[5306]` が `scan_start`、`scanning=1 state=5` を記録。少なくとも AirDrop 側 Core はロードされ、スキャンしている。 |
| 01:09:02 | 12367–12372 | 23 B のデータは直接広告としての parse が失敗するが、広告ヘッダーとしては `valid=1 version=2`、`header_bloom match=1`。`gatt_queued` → `l2cap_open_start` → `cb_connect_request` に進む。完全な相手情報取得・候補表示成功の証拠ではない。 |
| 01:09:03 | 12431–12446 | 同じ Bluetooth 接続対象への LE 接続が `status=0`、`Successful outgoing connection` となる。物理接続が一度も成功しなかったわけではない。 |
| 01:09:03 | 12465–12467 | 同じ接続ハンドルについて暗号化コールバックが `STATUS 4803` を記録。 |
| 01:09:03 | 12691–12705 | `LE_ReadRemoteVersionInformationComplete ... STATUS 762`、切断理由 `762`、`linkReady:0`、`Device disconnected without being ready`、再試行。 |
| 01:09:03–04 | 12752–12783、12915–12929 | 再接続後も `4803`、`762`、ready 前の切断・再試行を繰り返す。 |
| 01:09:08 | 15722–15734 | 接続スキャンの変更に伴うキャンセル後に `status 702`。この値だけを最初の故障原因とは扱わない。 |

記録全体で `AQBLE-DIAG:cb_connect ok=1`、`AQBLE-DIAG:l2cap_fetch` は 0 件。該当試行の広告取得完了、PIN、転送完了も確認されていない。LE の一時的な成功と、CoreBluetooth の接続成功通知、Quick Share の接続・転送成功は別段階である。

現実装では、`ble.cc` の `AQFetchL2capAdvertisement` が `ConnectOverL2cap` を呼び、その完了後に `l2cap_open ok=...` を記録する。Apple 側は `GNCBLEMedium.m` の `didConnectPeripheral` で `cb_connect ok=1` を記録し、その後 L2CAP を開く。この順序とログを照合すると、01:09:02 の試行は広告取得用 BLE 接続の準備段階にある。ファイル本文転送や UUID 選択通知まで到達した証拠はない。

`4803` と `762` はログに出た値のまま記載する。公開仕様の Bluetooth エラーコードと同一と仮定せず、暗号鍵の不一致・権限拒否・iPhone 8 のハードウェア非対応などへの読み替えはしていない。暗号化エラーと切断が同一試行で観測されたことは確かだが、前者が後者の根本原因かは未確定。

## 受信側の失敗箇所は記録に含まれていない

記録全体で `sharingd(AirQuickCore)`、`AirQuick:`、`AQBLE-DIAG:advertising_started` は 0 件。Everyone に連動した受信開始、受信広告、相手からの要求、純正受信確認 UI のどこまで進んだかを判定する情報がない。

これは「sharingd に tweak が入っていない」と同義ではない。起動直後のログ欠落、取得条件、受信操作が記録範囲外などの可能性が残る。送信側で観測した切断と、Android → iPhone の受信不具合を同じ原因とは決めない。

## UUID 通知だけでは iOS 16 の UI 互換性を確認したことにならない

現在のソースには次の前提が残る。いずれも、今回の端末で不一致だったことが証明された項目ではなく、次に確認すべき項目である。

- `AQModernIntegration.mm:28–36,317–343`：純正 navigation の共有項目要求 selector と型、Combine の UUID subject を使用する選択経路。
- `AQModernDiscovery.mm:176–186,429–463`：application-service descriptor と private Network 関数を使用する候補注入経路。
- `AQBrowser.mm:274–300`：legacy 経路の node selector の型と browser の `_people` ivar。
- `AQLifecycle.mm:20–26,69–95`：`DiscoverableMode` が NSString の `Everyone` であること、設定取得の同期・期限、bridge の存在。
- `AQReceiving.mm:179–188,221–247`：`SDAirDropClassroomTransferManager`、`CRKConcreteSharingAirDropTransfer` と受信確認用 private API。

ログには `AirDropBrowserViewController did appear`（11952 行）と `SFBrowserCallBack`（6397、11601 行）がある。ただし、これだけでは実際の browser class、必要 selector の型、UUID subject の使用、候補の追加成功は確定しない。iOS 17.0 で UUID 共通経路が動作したことと、iOS 16.7.9 の UI・受信 ABI が一致することは分けて検証する必要がある。

## エラーらしく見えても、今回の原因とは確定しない記録

- 27 B データの `header valid=0`（例：5940–5943 行）は、同じデータの fast advertisement parse が成功している。異なる形式での試行なので、この行だけを破損広告とは扱わない。
- `authorization=0`（5763 行など）だけで権限拒否とは判定しない。実際に広告検出・接続要求は進んでいる。
- `Connection to sharingd became invalid` と CoreBluetooth XPC invalidation は反復するが、sharingd の他ログは続く。これだけでは sharingd のクラッシュ、または AirQuick が原因と確定しない。
- 冒頭の診断ファイルは `ExcUserFault_diagnosticd`。AirQuick のクラッシュやカーネルパニックの証拠とは扱わない。

## 次の記録では、送信と受信を分ける

1. **導入物を特定する。** package version だけでなく deb の SHA-256、可能なら実際に配置された Core / tweak の SHA-256、脱獄方式と rootless / rootful を確認する。現在のローカル deb の SHA-256 は `3d1dd89309db7aa7a9b2dcbd37b05787d6b568a3bc291d87b141047a912ef472` だが、報告端末の導入物との一致は未確認。
2. **受信試験を単独で記録する。** プロセス起動・初期化からのログ、Everyone の値と型、sharingd への注入・bridge の状態、受信クラスと selector の存在・型、広告開始、Android 側からの検出を確認する。PIN と受信結果、またはタイムアウトまで取得する。
3. **送信試験を単独で記録する。** Android の機種・OS・Quick Share / Google Play 開発者サービスのバージョンを添え、受信待機画面を開いた時点から iPhone の接続結果まで、両端で記録する。現在の約 16 秒より長く、SDK のタイムアウト完了後まで必要。
4. **実体の差を確認してから修正する。** Bluetooth 接続準備の失敗と UI の互換性を別々に追跡する。iOS 16 の実 class / selector / symbol が異なる場合は、その差に合わせて既存の対応経路を直す。検査条件を単に外す対応はしない。

## 入力と調査方法

- 原本：`1-airquick-full.log`
- 原本 SHA-256：`f2c7513bd5429c873675792dea22068bf853979b6009d444867790bfcf790ca7`
- 2,336,936 B、16,282 行。ログ表記 Nov 1 01:08:55–01:09:11（タイムゾーンの明記なし）。
- AirQuick 診断行と Bluetooth 接続イベントを抽出し、接続対象・接続ハンドルと時間順を照合。現在の `Sources/AirQuickTweak`、`vendor/google-nearby/patches/nearby-cumulative.patch` と、その生成先 `.build/nearby-sdk-product` を参照した。
- 生ログや端末識別子はリポジトリ内に複製していない。製品コード・deb は変更せず、ビルド・実機操作も行っていない。

未確認：対象端末の導入バイナリ、Bluetooth 切断の根本原因、受信経路、iOS 16.7.9 の実 ABI。今回の調査は修正済み・互換性確認済みを意味しない。
