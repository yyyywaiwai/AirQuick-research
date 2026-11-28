# iOS 15〜27の静的互換性調査と修正候補

## 結論

iOS 15.0・16.7.9・18.0・26.1・27.0の配布バイナリを調べ、受信確認UI・候補表示・選択・共有データ要求の経路を現実装と比較した。15／16で判明したAPI差とロード不足を修正し、最新ソースのホスト回帰テスト、arm64／arm64eビルド、パッケージ検査を完了した。

**今回の成果は静的解析とホスト試験を通した修正候補であり、各OSでの実機送受信成功を示すものではない。** 以前のiOS 17.0実機試験は先行版の記録として区別する。新しいボタンや切替画面は追加していない。

## 調べたOSと経路

| OS / build | 入力端末 / CPU | 静的に確認した主な点 | 修正 |
| --- | --- | --- | --- |
| 15.0 / 19A346 | iPhone10,1 / arm64 | 純正画面はlegacy browserと旧5引数のnode送信を使用。新CRK転送クラスは全2,352 cache imageの検索で見つからず、旧Info＋client managerによる受信を使用 | 5引数送信、旧受信API、任意プロパティのguardを追加 |
| 16.7.9 / 20H348 | iPhone10,1 / arm64 | 純正画面はlegacy browserと6引数node送信を使用。ClassroomKit内には現CRKクラスと同じ型があるが、提供ログのsharingdでは未ロード | 必要時ロードとABI検査、任意プロパティのguardを追加 |
| 18.0 / 22A3354 | iPhone13,1 / arm64e | 通常タップの空provider配列→UUID Subject、共有項目要求、受信managerのABI・state・生成／activateを確認 | 18専用の追加修正を要する差なし |
| 26.1 / 23B85 | iPhone17,3 / arm64e | 通常タップ→UUID Subject→型付きconsumer、共有項目要求、受信managerのABI・state・辞書キーを確認 | 26専用の追加修正を要する差なし |
| 27.0 / 24A437 release | iPhone17,3 / arm64e | 実AirDropのactivity生成→preview上限→itemDataRequest→navigation→host proxy、UUID consumer、受信API・stateを確認 | 27専用の追加修正を要する差なし |

18／26／27ではNetworkの必須19関数とCombineのsendが存在し、通常候補選択に必要な型・呼び出し経路を確認した。15はNetwork必須19関数中12関数、16は2関数が見つからず、両バージョンでは既存legacy経路を利用する。欠けた関数を推測で代用するmodern移植は行っていない。

27の主根拠には正式版24A437を使用した。以前の27.0 beta／27.2 Development buildの証拠は別資料として保持し、正式版の結論に混ぜていない。26は26.1の代表構成であり、26系の全minorバージョンを調べたという意味ではない。

## 製品の変更

### 受信

- 現CRKクラスが既にロードされていれば従来経路を維持する。見つからない場合だけ固定のClassroomKitをロードし、クラスを再取得して必要な戻り値・引数型を確認する。
- 現CRKクラスがロード後も存在しない場合だけ、型を確認した旧`CRKAirDropTransferInfo`と`SFAirDropClassroomTransferManager`を使う小さなlegacy転送オブジェクトを選ぶ。現クラスが存在してABI不適合の場合は、legacyへ迂回せず拒否する。
- legacyではUUIDと`FileName`／`FileType`辞書を生成する。UTType APIは呼び出し前に型を確認し、不明・空・動的なUTIは`public.data`とする。
- client managerのdelegate設定・activate・保持・終端invalidateを維持する。client側通知ではbridgeへ二重に応答しない。
- `AutoAccept:NO`、PIN表示、ユーザー承諾と保存先応答の両方を待つ条件、入力検証、取消／publication調停は維持した。

### 送信と共通検査

- node送信の5引数版と6引数版は、それぞれ正しいIMP／original型で呼ぶ。両者をcastして呼び回さない。共有するのは既存Quick Share処理のみで、Appleの未所有nodeは対応する純正originalへ戻す。
- iOS 15／16にない`setEndpointUUID:`は、存在する場合だけ呼ぶ。必須の`nodeIdentifier`は従来どおり設定する。
- 戻り値・object／block引数の型検査を共有化し、診断の能力判定も5／6引数と旧受信経路に合わせた。診断の型検査自体はframeworkロードや転送操作を実行しない。

## 検証結果

- `AIRQUICK_HOST_ONLY=1 scripts/test.sh`の最新ソース全suiteがexit 0。旧／新送信、setter有無、modern有効／無効、既存Core／P2P／provider／選択／cache回帰テストを含む。
- 新受信fixtureで、旧API選択・型不一致拒否・未知UTI・client保持／解放・承認／拒否／完了・初期化失敗・不正辞書の後始末を確認。URLの空files、UTI呼出なし、保存先待ち、完了Itemsも確認した。
- 既存クラスのロード省略、ロード失敗後の再試行、ロード後のクラス不在、現クラスのABI不適合拒否も確認した。
- 独立レビューと対象テストの再実行で、変更起因の修正必須バグは見つからなかった。
- 最終tweakをarm64／arm64eで再ビルドし、debの配置・依存ライセンス・注入先filter・CPUを検査した。Core／tweakの全4 sliceが最低iOS 15.0であることを確認した。
- Coreソース25ファイルは先行検証版のmanifestと一致し、変更していない。再ビルドを省略して検証済みCoreを再利用し、deb内の署名後Coreも先行iOS 17実機検証版とbyte-identicalであることを確認した。

## 修正候補deb

- ファイル：`.build/ios-compat/packages/com.yyyywaiwai.airquick_0.1.0_iphoneos-arm64.deb`
- SHA-256：`7d2d333682c9cced657c2d83c548445e035c18106841bac3e7cb4f34ec073342`
- Package ID／version：`com.yyyywaiwai.airquick`／`0.1.0`
- Package architecture：`iphoneos-arm64`、収録Mach-O：arm64＋arm64e、最低OS：15.0。

先行実機検証版の`packages/com.yyyywaiwai.airquick_0.1.0_iphoneos-arm64.deb`（SHA `3d1dd893…`）は上書きしていない。同じversion表記なので、候補の区別にはパスとSHAを使う。実機導入・サービス再起動・公開アップロードは行っていない。診断ソースの能力判定は更新したが、今回新しいDiagnostics debの配布は行っていない。

## 残る検証とリスク

- 対象は表の代表build／端末／CPU。全OS minorバージョン・機種・共有形式・drag/drop・同時転送・長期安定性を網羅した試験ではない。
- 静的な型・呼び出し関係とhost fixtureは、実機でのロード順・hook導入・PAC／Swift ABI・server捕捉・候補描画・ユーザー承諾・保存・実送受信を保証しない。
- iOS 15のclient activateは非同期。既存共通経路で直接serverへstateを送るため、XPC接続と実受信確認UIの順序は実機での確認が残る。時間待ちで隠す変更は入れていない。
- 提供ログのL2CAP open失敗は根本原因未確定で、今回のAPI互換性修正により解消したとは扱わない。
- 先行iOS 17.0実機試験は別候補の記録。今回の候補ではSimulator・実機試験を行っていない。

## 証拠

- ハッシュ付き総合記録（`research/evidence/ios15-27-static-compatibility-20261101.json`）
- 15.0の静的調査（`.build/ios15-static/analysis/FINDINGS.md`）／受信実装・検証記録（`.build/ios15-static/RECEIVER-IMPLEMENTATION.md`）
- 16.7.9の送信経路（`.build/ios16-static/sender/FINDINGS.md`）／受信クラス（`.build/ios16-static/receiver/ClassroomKit-static-summary.json`）／server型（`.build/ios16-static/receiver/sharingd-manager-metadata.json`）
- 18.0（`.build/ios18-static/FINDINGS.md`）／26.1（`.build/ios26-static/FINDINGS.md`）／27.0正式版（`.build/ios27-static/27.0-release/FINDINGS.md`）
- 最新host全suite（`.build/ios15-static/analysis/final-host-suite.log`）／最終build（`.build/ios-compat/build-final.log`）／最終package検査（`.build/ios-compat/package-check-final.log`）
