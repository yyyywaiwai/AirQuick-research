# UUID 通知への一本化と iPhone 12 mini 実機試験（2026-10-31）

## 結論

送信先選択を Combine の `PassthroughSubject<UUID, Error>.send` 通知へ一本化した。iOS 17.0 用の実行ファイル UUID・関数位置 `0x12058`・先頭命令を照合して選択を横取りする実装と、私有 Swift enum を手動構築する描画実装を製品から削除した。OS 17.0 への分岐や、build `21A329` に限定する探索ガードもない。

**同じ共通経路を使う候補 `3d1dd893…` を iPhone 12 mini / iOS 17.0 (21A329) に導入し、Android との双方向と、同じ純正候補画面からの Mac への送信を確認した。** 新規保存物はいずれも 51 B、SHA-256 `7005f7154254555ff7ea408149f3e0ad44f0249ef5e4293b5b796e109c7abcea`。

## 共通経路

- Swift 側で通知元が実際に `PassthroughSubject<UUID, Error>` であることを検査してから UUID の値を読む。他の型では値バッファを読まず、元の通知へ戻す。
- 既知の Quick Share 用 UUID だけを振り分ける。Apple 端末などの未所有 UUID は元の Combine 処理へ渡す。消失済み・曖昧な UUID を純正送信へ流さない。
- 特定の picker クラス名ではなく、表示中の純正 navigation のトップ画面と、共有項目要求メソッドの引数型で対象を選ぶ。
- Network の application-service endpoint / browse result が UUID を維持して往復できることを確認してから探索フックを有効にする。必要なシンボル・共有項目要求の型が一致しない環境では有効化しない。
- 共有データ取得、読み込み上限、同意、取消、保存先・ペイロード検査は既存処理を使う。UIKit の新ボタンや画面は追加しない。
- PIN、進捗、送信済みは純正候補の名前欄に表示する。Apple の私有 `_DDEndpointDecoration` を呼び出す経路ではなく、旧版の専用進捗リングと同じ描画を保証するものではない。

製品から削除したもの：`AQModernSelection.mm` の固定位置選択部分、`AQModernDecoration.mm`、それらを対象とした旧単体テスト。過去の独立 fixture / 調査ログは履歴として残す。

## 実機結果

候補 deb：`packages/com.yyyywaiwai.airquick_0.1.0_iphoneos-arm64.deb`、SHA-256 `3d1dd89309db7aa7a9b2dcbd37b05787d6b568a3bc291d87b141047a912ef472`。導入後の Core / tweak のハッシュはビルドした候補と一致した。

| 操作 | 確認 |
| --- | --- |
| Android → iPhone | PIN 2139 を照合し、純正受信確認で承諾。`airquick-ble-51-20261031 11.txt`、inode 9489666、51 B、SHA-256 一致 |
| iPhone → Android | 同じ受信ファイルを純正 AirDrop 画面で選択。PIN 9723 を照合して承認。Android 新規 inode 48237、51 B、SHA-256 一致 |
| 同じ画面から iPhone → Mac | Android 送信完了後、そのまま Mac を選択。純正の送信済み表示と、Mac Downloads の新規 inode 125587036、51 B、SHA-256 一致 |

iPhone の実ログに `selection route=subject consumed=1 main=1`、共有データ取得、送信開始、finished が記録されており、固定位置経路へ戻して成功した試験ではない。Android は Wi-Fi ON・AP 接続状態で、Quick Share は引き続き BLE のみを許可。試験中の PID は sharingd 7803 / AirDropUI 7824 / AirDrop 7875 を維持し、初回導入以降の手動サービス再起動はない。

初回の Android 受信画面への操作では画面遷移が成立せず、iPhone に候補が出なかった。実スクリーンショットで Android が設定ルートに残っていることを確認し、受信画面を開いた後に候補表示と上記送信が成功した。iPhone 側の修正やサービス再起動による再試行ではない。

## ホスト検査と他 OS の根拠

- host 全 suite PASS（Simulator は未実行）。汎用 Combine send を実際に呼ぶ ABI fixture は、未所有 UUID の通過、所有 UUID の振り分け、1 B の非 UUID データの通過を確認した。
- coordinator、共有項目 cache、native browse result、provider、P2P、パッケージ fixture は PASS。
- Core / tweak の arm64 / arm64e、全 4 slice の最低 OS 15.0 を確認。Nearby 固定ツリーと SwiftPM 6 pin を再確認した。
- ローカル iOS 27 build 24A5390f の共有キャッシュ静的解析では、`endpointsSubject: Combine.PassthroughSubject<Foundation.UUID, Swift.Error>`、Combine send の export、application-service の `deviceRelationship` 解析文字列が存在した。これは実行試験ではない。

**共通通知が存在し、17.0 で動いたことは、15 / 16 / 18 / 26 / 27 の私有共有 API がすべて同じことの証明ではない。** これらの OS と iPhone 8 の実機ロード・純正 UI・送受信は未検証。Mac → iPhone、共通 AP なし、大容量・速度・長期安定性も今回の候補では未再試験で、先行版の実績と分ける。

## 試験後と復元

iPhone 名は `iPhone 12mini` のまま、受信設定は開始時の Contacts Only へ復元。Android の非公開設定へ戻り受信画面を終了、Bluetooth / Wi-Fi ON・AP 接続を維持した。試験用 staging / helper / watch と USB proxy を削除・停止し、pending lease はない。新しい 2 CDHash は trustcache に残し、全体消去は行っていない。新しい panic-full は既知の 04:56:25 より後に見つかっていないが、長期安定性の証明ではない。

直前の配布 deb は `.build/multios-ui/previous-ios15-arm64.deb` に保持。アンインストールには README の `scripts/uninstall.sh` 手順を使う。転送終了後に共有プロセスを再起動し純正動作を確認する。旧候補へ戻す場合は保存 deb を明示して `scripts/install.sh` で導入し、対応する Core と tweak を必ず一緒に戻す。

ハッシュ付き検証データ（`research/evidence/uuid-subject-verified-20261031.json`）。詳細ログ・スクリーンショットは `.build/multios-ui/` にあり、個人情報を含みうるため公開用データとは分けている。
