# 745 MB 転送中のメモリ上限終了を修正

## 原因

iPhone 12 mini / iOS 17.0 と Xiaomi 14 で、報告に使われた 745,115,946 B の IPA を再試験した。ファイルの内容には手を加えていない。

修正前は約 228 MB の受信後に TCP が reset された。iOS の RunningBoard / SpringBoard ログは送信元 AirDrop 拡張 PID 9863 の終了理由を `domain:jetsam(1) code:per-process-limit(7)` と記録していた。ファイル全体の読み込みやインターネット中継ではなく、SDK の Wi-Fi LAN ストリームで作る一時 Objective-C オブジェクトが、長時間動く SDK worker の autorelease pool に溜まる問題だった。

拡張が終了すると共有元との接続も失われ、残った共有画面から項目を再要求しても返答されない状態を確認した。途中失敗と、その後の再送不能を同じメモリ上限終了で説明できる。

## 変更

- 固定 SDK の `internal/platform/implementation/apple/wifi_lan.mm` の `WifiLanInputStream::Read` / `WifiLanOutputStream::Write` にチャンク単位の `@autoreleasepool` を追加した。
- C++ の返却データを構築してから一時オブジェクトを解放する。暗号化、承認、epoch 検証、切断時のエラー処理は変更していない。
- cumulative patch、source manifest、固定 SHA を更新した。パッチから当該ファイルを再構成して製品ソースと一致することを検査した。
- メモリ回帰、途中切断後の Core 再送、部分進捗後の UI 失敗・再選択・古い callback の無視を回帰試験に追加した。

## ホスト検証

実 `GNCNWFrameworkSocket` と製品 Read/Write、mock NW connection を使用し、SDK と同じく一つの長寿命 worker 内で実行した。各反復をテスト側の pool で包んで問題を隠してはいない。

| 検査 | 結果 |
| --- | --- |
| 修正前、750 MiB 送信 | footprint が約 751.7 MiB 増加 |
| 修正後、同じ 750 MiB | 約 0.64 MiB 増加 |
| 新規回帰、768 MiB 送信 | 約 0.53 MiB 増加。上限 32 MiB の assert を満たす |
| 受信 2 copy mode | バイナリ一致、メモリ上限、EOF・切断エラーが PASS |
| 同じ新規回帰を upstream 未修正版で実行 | メモリ上限 assert で失敗し、検出力を確認 |
| host 全 suite | PASS（Simulator は未実行） |
| 追加 Core 途中切断・再送 fixture | PASS |
| 追加 UI 途中失敗・再送 fixture | PASS |
| arm64 / arm64e clean build・package 検査 | PASS |

## 実機検証

修正版を USB 接続中の iPhone に上書きし、インストール後の Core / tweak SHA が生成物と一致することを確認した。

- 初回：PIN 0075、Wi-Fi LAN / UKEY2 暗号化接続。
- 01:00:34.579 → 01:02:36.838 JST、約 122.3 秒で 745,115,946 B を完走した。
- Android の「受信しました」と iPhone の `finished` の両方を確認した。
- 元ファイルと保存ファイルの SHA-256 はともに `c6da96a7921c7c700e3ded480aca75be6f86bddad665629148c8584b0ed62594`。
- そのまま同じ共有画面で受信を拒否した後、一度の初期接続失敗も確認した。次の選択は PIN 0210 まで到達したが、こちらの操作が遅れ、承認待ち timeout になった。その後も共有画面の開き直しやプロセス再起動をせず PIN 8290 で再送を開始した。PIN 8290 の再送は 01:07:53.140 → 01:09:48.144 JST、約 115.0 秒で完了し、2 件目の保存ファイルもサイズ・SHA-256 が一致した。初回から再送完了まで AirDrop 拡張は同じ PID 10025 で動作していた。元ファイルの SHA も試験後に変わっていない。

### 生成物

- 候補：`.build/large-retry/packages/com.yyyywaiwai.airquick_0.1.1_iphoneos-arm64.deb`。先行版と同じ version のため SHA で区別する。
- deb SHA-256：`ed01501df16f8439c05a030f462d921ae261770729bb3fde596643ed4beb0bc0`。
- インストール済み Core SHA-256：`7f45ae2dc09eb947f65efcecdb8dd339bcdf8a7da8eac0d622adf3ae7836c9ca`。
- ローカル証跡：`.build/large-retry/result.json`、`repro-system.log`、`android-live.log`、`host-tests-final.log`、`memory-regression.log`。

## 後片付け

再現試験で自分が作ったクラッシュ時の staging コピーだけを SHA 照合後に削除した。元の IPA と Android に保存された 2 件は保持した。完了後にテスト用の共有画面を閉じ、Android の一時受信画面を終了した。Wi-Fi / Bluetooth の設定は変更していない。

## 残る制約

同じ LAN の Wi-Fi 経路で検証している。共通 LAN なしの高速 Wi-Fi 切替は引き続き未完了で、LAN 内でも初期媒体の選択・BLE 接続が失敗する場合がある。今回のメモリ修正はこの別の問題を解消するものではない。Bluetooth の大容量完走、他機種、他 OS の実機動作は未検証。既存の staging 上限 4 GiB と provider timeout 30 秒も変更していない。
