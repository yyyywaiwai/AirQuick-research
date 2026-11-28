# iOS 15.0 / 16.7.9 の AirDrop 進捗 UI 静的調査

## 対象・確認範囲

既存取得済み Apple 復元 IPSW の成果物を再利用した。対象は iPhone10,1、arm64、iOS 15.0 (19A346) と iOS 16.7.9 (20H348)。コンパイル済みアプリを実行せず、dyld cache 内 image の Objective-C metadata と ARM64 命令を `ipsw 3.1.734` で調べた。下記のアドレスは unslid virtual address であり file offset ではない。

| 入力 | 15.0 | 16.7.9 |
|---|---|---|
| Apple CDN IPSW SHA-256（先行取得のカタログ値） | `22873ac04a3395050968ac836aa84921842d2f1db2ef8eecfa37f4eac5f5d0de` | `025afa9daa17f9ad344eff78e33447de3059b8d12a52cd302ef6e04209bd5e0d` |
| AirDrop.appex 実行体 SHA-256 | `da5e9e4b5e94e02769c3a8b3db5e7ab9fe83a59ec7a04d4999490ab3c0fcef7c` | `8011e112d89966632fc9a88a2ff4b9fdd0e0bdc4098f6326a6c610ebbca61af8` |
| dyld 主ファイル SHA-256 | `fe52a6afb048d1ba01a6cfb49da2e5044c6249b1b7ec5d062377ff54dfc9ee4b` | `e2d17b5d189ce8cbbd87b6acbac05668a07b188043991d46e7f668993e0eb59a` |
| 抽出された解析用 SharingUI SHA-256（15（`.build/progress-circle-static15-16/ios15-extract/SharingUI`）／16（`.build/progress-circle-static15-16/ios16-extract/SharingUI`）） | `a08f903b19f36e2f6caf2b180024b98d47201c60cb7af82084612fbf8cbb0a34` | `3526e4766d3de6f3b1150fa084859c146a206b98422bdfab0efbbce7e59fff24` |

キャッシュは複数の subcache から構成され、上記の dyld SHA は主ファイルのみ。SharingUI は `--slide --objc` で加工した解析用 export であり、独立した実行可能 framework とはみなさない。両 IPSW の Apple CDN URL と product/build は既存 `.build/ios15-static/firmware.json`、`.build/ios16-static/firmware.json` に記録されている。IPSW 自体は既存成果物の再利用により今回再ハッシュしていない。実行体の出所と取得処理については既存 `.build/ios15-static/analysis/FINDINGS.md`、`.build/ios16-static/sender/FINDINGS.md` を参照。

Apple CDN の IPSW から range 取得した `iphone13-manifest/19A346__iPhone13,1/BuildManifest.plist` 自体にも ProductVersion `15.0`、ProductBuildVersion `19A346`、SupportedProductTypes `iPhone13,1`、board `d52gap` がある。manifest SHA-256 は `518112980c76cb4b0f076c359a1aa3020a6358adf4ec2a3984f2c80bcf184447`。

iPhone13,1 15.0 の完全 IPSW も Apple CDN から取得した。保存先 `~/Library/Caches/AirQuick/Firmware/iPhone13,1_15.0_19A346_Restore.ipsw`、6,561,946,548 bytes、実測 SHA-1 `b9dd42f6f425fba88f62ec759aec00173781af30`、SHA-256 `d67050aed1263406b9c89505b60c812992ce3781e67b0f4ba0e6b42a59d66d49`。両方とも以下のカタログと一致。取得 IPSW 自体にある BuildManifest の SHA-256 は上記 range 取得物と一致し、`iphone13_1-15-ipsw-info.txt` は iPhone 12 mini / A14 / 19A346 を示す。この IPSW の arm64e framework は今回解析していない。

iPhone10,1 16.7.9 の完全 IPSW は `~/Library/Caches/AirQuick/Firmware/iPhone_4.7_P3_16.7.9_20H348_Restore.ipsw` に保存した。6,035,408,259 bytes、実測 SHA-1 `d8a5f31f3107691e266471ad40e9c1f64cc266f0`、SHA-256 `025afa9daa17f9ad344eff78e33447de3059b8d12a52cd302ef6e04209bd5e0d` ともカタログ一致。BuildManifest SHA-256 は `762ff9f7dd70e14f984a933598bc3bd4d7a0a9e5879da7e7dfd7650192c95f85` であり、Apple CDN から先に range 取得した同ファイルに一致。ProductVersion 16.7.9、ProductBuildVersion 20H348、SupportedProductTypes は iPhone10,1 / iPhone10,4（`iphone10_1-16-ipsw-info.txt`）。両 IPSW は Library/Caches 内であり、システム整理で消える可能性がある。

ipsw.me の iPhone13,1 カタログの 2026-11-03 取得結果（`iphone13_1-catalog.json`）では 15.0 / 19A346 の Apple CDN URL と SHA-1 `b9dd42f6f425fba88f62ec759aec00173781af30` がある一方、16.7.9 の該当項目はない。これは同カタログでの限定された結果であり、他機種・他 minor 版への一般化ではない。

## 確認できた専用 AirDrop 画面の経路

1. `AirDropBrowserViewController subscribeToProgresses`（15: `0x1000084c8`、16: `0x1000073b4`）は sendingAppBundleID と sessionID から `+[NSProgress sf_publishingKeyForApp:sessionID:]` で購読 category を作り、`_addSubscriberForCategory:usingPublishingHandler:` を呼ぶ。15 の ivar は `_sendingAppBundleID` +0x78、`_sessionID` +0x60、`_progressToken` +0xa8。
2. iOS 16 の購読 block `0x100007474` は `sf_personRealName` を取り、`sf_initiator` を 1、特定の magic head 起点で 2 に設定し、`subscribedProgress:forPersonWithRealName:` に渡す。後者 `0x1000076a4` は辞書に記録し、visible cell の `person.realName` と比較して一致する cell の `setProgress:` を呼ぶ。15 にも同名メソッド `0x1000088d0` と同じ照合・setter 呼出しの命令がある。表示名が重複する相手をこの実名照合だけで一意にできるとは限らない。
3. 15/16 の `SFPersonCollectionViewCell` は metadata 上 `NSProgress *progress` と `SFCircleProgressView *circleProgressView` を保持。`setProgress:`（15 `0x1d0270f6c`、16 `0x1edf39454`）の命令は旧 object の observer 除去、新 object の保持、observer 登録、初回 KVO 呼出しを示す。
4. `handleKVOUpdateForProgress:keyPath:`（15 `0x1d0273c10`、16 `0x1edf3b52c`）は `userInfo.sendState` と `fractionCompleted` を区別。fractionCompleted 分岐は NSProgress の `fractionCompleted` を読み、実際の `SFCircleProgressView setProgress:animated:completion:` に渡す（15 `0x1d0273cf0`〜`0x1d0273d40`、16 `0x1edf3b5e0`〜`0x1edf3b61c`）。これらは文字列だけでなく命令の値フローを確認した結果。

### Progress category と状態

両 SharingUI の `NSProgress (SFAirDropTransferProgressAdditions)` metadata は、`sf_initWithAppBundle:sessionID:andPersonRealName:`、`sf_publishingKeyForApp:sessionID:`、`setSf_transferState:` を定義する。両版の初期化・setter を逆アセンブルした。category は文字列 `"%@.%@"` で bundle ID と session ID を結合し、初期化時の userInfo に `NSProgressCategoryKey`、`sendState`、`bundleID`、`sessionID`、`personRealName` を格納する。初期 sendState は 0、completedUnitCount は -1、totalUnitCount は 0、cancellable は真。`setSf_transferState:` の引数は metadata 上 `long long` で、数値を userInfo の `sendState` に設定する。

15 の `sf_transferStateAsString:` のジャンプ表と 16 の文字列ポインタ配列、および両版の cell 状態分岐を復元した。各列は別物であり、sharingd 受信 state や別 OS の enum と混同しない。

| NSProgress sendState | 表示用の状態名 | cellState | 追加動作 |
|---:|---|---:|---|
| 0 | Initialized | 2 | start delegate |
| 1 | Converting | 1 | — |
| 2 | Waiting | 2 | — |
| 3 | Started | 3 | — |
| 4 | Canceled | 5 | 円を 0 に戻し terminate delegate |
| 5 | Failed | 6 | 円を 0 に戻し terminate delegate |
| 6 | Finished | 4 | finish delegate |

表の 15 cell switch は `0x1d0273f00` の 32-bit 相対表、16 は `0x1edf4bb9c` の byte 表を保存した `ios15-switch.bin`（`.build/progress-circle-static15-16/ios15-switch.bin`） / `ios16-switch.bin`（`.build/progress-circle-static15-16/ios16-switch.bin`） から算出。15 の状態名 switch は `0x1d0282aa0`（保存した表（`.build/progress-circle-static15-16/ios15-state-name-switch.bin`））、16 は `0x20d6d4688` の 6 個の CFString ポインタ列を参照。状態名は内部 string 関数の戻り値であり、ローカライズされた UI 文言とは限らない。

### 純正 sender の publish

iOS 15 sharingd の `SDAirDropClient startPublishingProgress` (`0x10009429c`) と 16 の同関数 (`0x1000693cc`) は、必要な bundleID / sessionID / personID を使い同 initializer を呼び、totalUnitCount を 100 にして cancellationHandler を設定し、`_publish` を呼ぶ。Foundation の `NSProgress _publish` / `_unpublish` は両版でそれぞれ `publish` / `unpublish` への分岐。AirDrop.appex 16 の `unpublishedProgressForPersonWithRealName:` (`0x100007878`) は state 4〜6 の場合に最終状態を格納してから progress 辞書と visible cell の progress を外す。これは実装の設計根拠だが、今回の合成 publisher が OS の購読者へ正しく届くことを検証したものではない。

SharingUI の別クラス `SFAirDropActivityViewController` も両版で同じ NSProgress 購読と実名照合→cell setter を持つ。各関数の命令は `ios*-_SFAirDropActivityViewController_*.txt`。

## ShareSheet 本体は別の経路

15 の `UIActivityContentViewController updateProgress:withTopText:bottomText:forNodeWithIdentifier:shouldPulse:animated:` (`0x19263ebc8`) は、progress を NSNumber にし、対象の UUIDString をキーとして `_identifierToProgress` に保存し、該当 cell へ `setProgress:animated:` を呼ぶ（`0x19263efd0`）。`UIAirDropGroupActivityCell` の `_circleProgressView` は `SFCircleProgressView` ではなく `_UIAirDropProgressView` である。

16 の同 cell は `setProgress:animated:` (`0x19e8b6274`) で値を保持して CATransaction 後の block を作り、`_updateProgress:animated:` (`0x19e8b6394`) はその circle view に値を渡す（`0x19e8b643c`）。15 と同じ `UIActivityContentViewController updateProgress:...` 実装は 16 の ShareSheet 限定 symbol 検索では見つからなかった。これは全プロセス・全 image に同等経路が存在しないことを意味しない。

## 実装上の未解決点

- これらは代表 build に限る静的結果。Quick Share の転送イベントを上記購読機構へ公開する実際のクロスプロセス公開・購読、クロスプロセス挙動、取消 handler と所有権、publisher の保持・破棄は検証していない。特に `sf_init...` の存在だけでは publish 成功を保証しない。
- AirDrop.appex の NSProgress 経路と ShareSheet の UUID 経路は別。片方への進捗反映をもう一方の成功とみなせない。cell の再利用、競合名、遅延 callback、同時転送、純正 AirDrop への混線・後始末について実機検証が必要。
- 列挙値を出力側の別 state enum にそのまま流用しない。表示切替の順序や失敗・キャンセルの意味は実機で照合が必要。
- iPhone10,1 の arm64 キャッシュを解析した結果であり、iPhone13,1 の arm64e 実機での動作を示すものではない。

抽出された SharingUI の解析用 Mach-O と switch 表バイトは git 管理外の成果物ディレクトリ（`.build/progress-circle-static15-16`） に保存。生の ObjC metadata と関数別逆アセンブルはこのディレクトリの `ios15-*` / `ios16-*` を参照。`ios*-SharingUI-verbose.txt` は元の cache から直接出した metadata、`ios*-cell-*` は対応する cell 関数、`ios*-progress-*` は NSProgress category、`ios*-airdrop-*` は appex 関数の結果。
