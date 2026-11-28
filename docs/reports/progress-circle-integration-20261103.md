# AirDrop 純正進捗表示の統合（0.1.7）

2026-11-03 時点の実装・調査記録です。Quick Share の送信状態を純正 AirDrop 画面の進捗表示につなぎます。独自の円やボタンは追加しません。対応外の modern UI の場合や、必要な API を取得できない場合は、従来の候補名による状態表示を使用します。静的解析やホスト fixture の結果は、実機の表示・転送を示すものではありません。

## 実装

| 経路 | 接続方法と条件 | 根拠と制約 |
|---|---|---|
| 旧 AirDrop 画面 | `AQBrowser` が対象転送の `NSProgress` を publish し、進捗と終端状態を更新する。bundle ID・session ID・相手の実名を用い、実名が競合する場合は publish しない。 | iOS 15 / 16 の静的解析で購読、KVO、円への更新を確認。OS 間・プロセス間の publish、取消、終端表示は実機での確認が必要。 |
| iOS 17 の専用画面 | DeviceDiscoveryUI の確認済み image UUID に一致する場合、対象 controller の一意な child picker に `_DDEndpointDecoration` を渡す。進捗は 0〜1。 | enum の metadata / value witness / PAC は既存の独立実機 fixture で検査済み。iPhone 12 mini / iOS 17.0 で純正 picker の進捗円を確認。 |
| iOS 18 / 27 の modern 画面 | framework の path に応じた Swift helper を遅延ロードし、`AirDropDiscoveryView` と `_DDNodeDecoration` を使う。描画前に AirDrop 実行体と DeviceDiscoveryUI の image UUID の組、controller と field を検査する。 | 下記の二つの組に限定。ホストの resilient Swift mock と静的解析は、対象 OS での描画や ABI の実行保証ではない。 |

18 / 27 helper の image UUID 組は次のとおりです。名称は調査対象 build を示し、同じメジャーバージョンの全 build に対応するという意味ではありません。

| 調査対象 | AirDrop 実行体 | DeviceDiscoveryUI |
|---|---|---|
| iOS 18.0 / 22A3354 | `22376F1B-431F-3345-87D1-8983F65F5026` | `76FB17E1-32C6-39D2-BF02-24EDD4E363A7` |
| iOS 27.0 / 24A437 | `A1E42FCB-5A6E-3AD6-8EB7-05480848B7B9` | `2152E9CC-040E-3DED-BF01-BB738F6AAB4E` |

PIN は引き続き対象候補に表示し、相手側と照合します。進捗が 100% になったことと、転送完了イベントや相手側での保存確認は別です。

## ビルドと試験の範囲

試験したパッケージは `.build/progress-circle/packages/com.yyyywaiwai.airquick_0.1.7_iphoneos-arm64.deb`、SHA-256 は `6e9c5e6565751e98dfc6982530aba081a1185e3d98f574a108f4f76772f7f45d` です。導入後、Core、tweak、Wi-Fi helper、18 / 27 の進捗 helper の計 5 ファイルは候補内のハッシュと一致しました（`.build/progress-circle/installed17.sha256`）。試験では計 9 slice の CDHash を追加しています。同じ出力パスが再ビルドで更新される場合があるため、試験したファイルの SHA-256 を記録します。

`scripts/build-package.sh` は `scripts/build-modern-progress.sh` を呼びます。後者は `Sharing` と `DeviceDiscoveryUI` の型宣言用 stub から Swift module を生成して helper をコンパイルし、実際の framework を参照する dylib を作成します。stub の実装自体はリンクしません。パッケージ検査は iOS 18 / 27 用 helper の収録と arm64 / arm64e slice を確認します。helper の収録・ビルド成功は private ABI の実機互換性を示しません。

| 確認項目 | 記録 |
|---|---|
| 17 decoration の host Swift mock / enum fixture | 実行済み。状態、進捗、UUID、picker の条件などを検査。実機 UI の描画ではない。 |
| 18 / 27 helper の host resilient Swift mock | 実行済み。実 OS の private framework や UI ではない。 |
| 15 / 16 旧画面の NSProgress fixture | host mock。cross-process の配送と実機 UI は別途確認が必要。 |
| 0.1.7 の iPhone 12 mini / iOS 17.0 実機送信・進捗表示 | 48 B と 512 MiB の Android 向け送信、512 MiB の純正進捗円、途中取消、同じ画面からの Mac 宛て純正 AirDrop を確認。詳細は下記。 |
| 15 / 16 / 18 / 27 の実機表示・送受信 | 未確認。 |

試験コマンドは `tests/modern-discovery/test-decoration.sh`、`tests/modern-progress18/test.sh`、`tests/tweak/test-browser-progress.sh` です。最終ホスト全 suite は PASS（`.build/progress-circle/host-suite-final.log`）、Simulator XCTest は未実施です。

## iPhone 12 mini / iOS 17.0 の実機試験

対象は iPhone 12 mini / iOS 17.0 (21A329)、Android の Quick Share、Mac の純正 AirDrop です。新しい `AirDrop` PID 13537 と `sharingd` PID 13487 は一連の試験中に維持され、48 B・512 MiB・取消・Mac 送信の間にサービスの再起動はありませんでした。

| 試行 | 結果 |
|---|---|
| iPhone → Android、48 B、PIN 5132 | 保存を確認。SHA-256 `70b98a6c25e6178b7f3c8eed6b784050f0b902138c049140bdf121d98dbdab48`。 |
| iPhone → Android、512 MiB（536,870,912 B）、PIN 4619 | 純正の青い進捗円と「送信済み」を確認。送信元と Android 保存先の SHA-256 は `abbcbdbcf1ce7019a665ae5c9cafc247e8d99bf41d2bc9a050b16d551fa9f89c` で一致。 |
| 同じ 512 MiB の送信を途中取消、PIN 5678 | 進捗 0.12097 付近で取消を要求し、最後の観測値は 0.16076。Android に「転送をキャンセルしました」と表示。先行成功分の inode 46099 と SHA-256 は変わらず、新しい完了ファイルは確認されなかった。 |
| 同じ純正候補画面から iPhone → Mac、512 MiB | Mac の `~/Downloads/airquick-progress-circle-512m-20261103.bin`、inode 128827344 に保存され、送信元と SHA-256 が一致。候補の accessibility 表示も「MBP2026-M5Pro, 送信済み」。 |

512 MiB 送信時の純正円は `.build/progress-circle/large-frames/04-1793692003970518000.jpg`、`12-1793692011810037000.jpg`、`20-1793692020019883000.jpg`、`28-1793692028426297000.jpg` に、送信済みは `32-1793692032623152000.jpg` に記録しています。`.build/progress-circle/native17-large-trace.jsonl` には native Swift `decorate` の進捗サンプル 253 件、範囲 0.000122〜0.4786 が記録されています。採取上限が 256 件のため全転送の trace ではありません。後半は画面記録と保存ファイルのハッシュで確認しました。取消後の一覧は `.build/progress-circle/android-cancel-after-files.txt`、Mac 候補の表示は `.build/progress-circle/native-mac-result.json` にあります。

先行する PIN 5866 / 1873 の試行は承認されず、30 秒の待機期限が切れ、受信ファイルはありませんでした。全試行が初回から成功した結果ではありません。新しい panic / crash は確認されず、直近の resource event は以前の 12:59 のものでした。長期安定性を示す結果ではありません。

導入時に `install.sh` がリモート zsh の読み取り専用変数 `status` を使っていた問題があり、この変数を `result` に変更しました。Bash / zsh の mock fixture と、修正後の実機への再導入の終了コード 0 を確認しています。

### 試験後の状態

- iPhone 上の試験用原本 2 件と Mac 上の試験用受信ファイル 1 件は、サイズと SHA-256 を照合して削除しました。Mac 側は削除前に inode 128827344 も確認しています（`.build/progress-circle/fixture-cleanup.json`）。
- Android の試験用受信ファイル 48 B / 512 MiB も削除し、対象名の完了ファイルが残っていないことを確認しました。512 MiB は削除前に inode 46099 を確認しました。48 B は受信前に同名ファイルがなく、サイズ・SHA-256・mtime を照合しましたが、初回受信時の inode は未記録です。削除直前の inode は 58091 でした（`.build/progress-circle/android-cleanup-48.txt` / `android-cleanup-512.txt`）。
- Android は Quick Share を「誰にも許可しない」にし、ホームに戻しました。Bluetooth / Wi-Fi は ON、元の 5220 MHz AP に接続、充電中の画面維持値 15 は変更していません。一回限りの監視処理は終了し、試験用の照合 JSON は削除済みです。
- iPhone の `DiscoverableMode` は試験前後とも `Everyone` でした。ユーザーの 10 分制限スイッチは変更していません（`.build/progress-circle/ios-sharing-before.plist` / `ios-sharing-after.plist`）。この状態が永久に続くことを示すものではありません。
- Android の入力調査中、既存の logcat リングバッファを誤って消去しました。この操作自体ではファイルや設定は変更していません。[Android 側の記録](../../research/progress-circle/android-adb.md)

最終 package audit は導入された 5 ファイルのハッシュ一致、計 9 slice と最低 iOS 15.0 を確認しました（`.build/progress-circle/product-completion-audit.json`）。試験で追加した CDHash が残る点は、全体の trustcache を消去せず記録しています。

## IPSW の調査対象

| 対象 | 入力の確認状況 |
|---|---|
| iOS 15.0 / 19A346 | iPhone13,1 の full IPSW は SHA-1 / SHA-256 をカタログ値と照合済み。SHA-256 `d67050aed1263406b9c89505b60c812992ce3781e67b0f4ba0e6b42a59d66d49`。15 / 16 の UI 解析には別途、iPhone10,1 の arm64 成果物を使用。 |
| iOS 16.7.9 / 20H348 | iPhone10,1 の full IPSW SHA-256 `025afa9daa17f9ad344eff78e33447de3059b8d12a52cd302ef6e04209bd5e0d` がカタログ値と一致。既存抽出物でも静的解析。 |
| iOS 18.0 / 22A3354 | iPhone13,1 の full IPSW SHA-256 `287286c2e42a429bf95aa0040f7fa7d63f70ece8325e4356e6b4a0e7f1753983` が取得元の値と一致。 |
| iOS 27.0 / 24A437 | iPhone17,3 の full IPSW SHA-256 `ea847c3c19b612488c5cb9b80a88b8682ccc9b09b33ad3fd54c7d6fb81d0624d` が取得元の値と一致。既存抽出物でも静的解析。 |

4 件の full IPSW は最終監査でも SHA-256 と BuildManifest を照合しました（`.build/progress-circle/firmware-completion-audit.json`）。Apple の抽出 Mach-O と静的バイナリは Git 対象外の `.build/progress-circle-static15-16/` と `.build/progress-circle-static18-27/` に保存しています。full IPSW の照合、抽出バイナリの静的解析、実機試験は別の確認です。取得・解析の詳細と、それぞれに残る制約は [iOS 15 / 16 の調査](../../research/progress-circle/ios15-16/REPORT.md)、[iOS 18 / 27 の調査](../../research/progress-circle/ios18-27/REPORT.md)、[iOS 17 の既存 enum fixture](../notes/native-integration.md#専用画面-decoration-の独立-enum-fixtureios-170-21a329) を参照してください。
