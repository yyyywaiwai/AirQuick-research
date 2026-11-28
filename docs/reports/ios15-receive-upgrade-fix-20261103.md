# iPhone 6s / iOS 15.8.8：更新後に古い受信処理が残る問題を修正

iOS 15で送信だけ成功するという報告を調べるため、接続済みのiPhone 6sでAndroidからの受信を再現した。

ディスク上は0.1.9でも、起動中の`sharingd`は古い受信処理を使っていた。最新版を読み直すと受信が成功したため、0.1.10ではパッケージ更新時に関連プロセスを終了する。**修正版を実機に導入し、1 MiBファイルの双方向転送とSHA-256一致を確認した。** 更新は転送終了後に行う。

## ディスクの版と起動中の処理が一致していなかった

対象はiPhone 6s（iPhone8,1）、iOS 15.8.8 / 19H422、arm64、rootless環境。相手はXiaomi 14の標準Quick Share。開始時のAirQuickは0.1.9、Diagnosticsは0.2.1だった。

2026-11-03の以下の時刻はJST。生ログは`.build/ios15-receive-20261103/`、要約JSONは`research/evidence/ios15-receive-verified-20261103.json`にローカル保存した。どちらもGit管理対象外で、リポジトリには含めていない。

| 時刻 | 観測 |
| --- | --- |
| 21:31:57 | 43 Bファイルの受信要求。クラスと入力検証、native転送生成、保存先準備のcompletionは成功 |
| 21:32 | 純正確認画面の「受け入れる」で画面は閉じたが、Androidは待機を継続。新規ファイルはなかった |
| 21:32:57 | 同じ転送が失敗し、native転送を解放 |
| 21:33:36–37 | `sharingd`を再起動。PIDは3041から4641へ変わり、通常受信delegateの`fallbackInstalled=1`を記録 |
| 21:34:27–41 | 同じ43 Bファイルを再送。承認後にphase 4→5→7へ進み、新規保存・SHA-256一致を確認 |

再起動前の`receive queue-entry`には、0.1.9で追加した`accepted`などのフィールドがなかった。再起動後は追加フィールドと承認callbackが記録された。ディスク上のtweakとCoreのSHA-256は、どちらも0.1.9の配布物に一致していた。**パッケージ版とディスクのハッシュだけでは、起動中のコードが最新版か判断できない。** 実行中メモリのバイト単位の照合はしていない。

従来の本体`postinst`はWi-Fi helperだけを起動し直し、`sharingd`と`AirDrop`を終了していなかった。Diagnosticsを更新すると両プロセスは終了するが、本体だけを更新した場合は古い処理が残る。受信の承認通知を補う0.1.9の修正が、今回の初回試行では読み込まれていなかったと判断した。

## 0.1.10は更新時に関連プロセスへ新版を読み込ませる

`layout/DEBIAN/postinst`の`configure`処理で、helperの準備に成功した後、`killall -TERM sharingd AirDrop`を実行する。プロセスが存在しない場合も設定処理を完了する。SpringBoard、端末全体、受信設定、受信済みファイルは変更しない。

通信処理、承認条件、保存先検証、送信画面のコードは変更していない。最新版の受信処理を読み直すことで解消したため、APIの追加や時間待ちは入れなかった。

新しい`tests/packaging/test-postinst.py`では、helper準備後の実行順を確認する。`configure`以外では実行せず、helper準備の失敗時にも実行しない。プロセス不在時の終了コードも模擬した。

## 修正版の導入だけで切り替わり、双方向の保存内容も一致した

0.1.10の導入で`sharingd`はPID 4641から4741へ切り替わった。残っていた`AirDrop`のPID 3983 / 3991も終了した。手動の`killall`やrespringは追加していない。SpringBoardのPID 3969は試験前後で同じだった。

| 試験 | 結果 |
| --- | --- |
| 0.1.9を読み直した後のAndroid → iPhone、43 B | 純正確認画面で承認し、NotesのInboxに新規保存。SHA-256一致 |
| 0.1.10のAndroid → iPhone、1,048,576 B | 両画面のPINを照合し、純正確認画面の「ファイルで開く」を選択。FilesのInboxに新規保存。SHA-256一致 |
| 0.1.10のiPhone → Android、1,048,576 B | 自作fixtureを純正AirDrop画面のXiaomi候補から送信。AndroidのQuick Shareフォルダに新規保存。SHA-256一致 |
| `AIRQUICK_HOST_ONLY=1 ./scripts/test.sh` | 全ホストsuite PASS。過去の添付がない診断テスト2件はskip。Simulatorは省略 |
| パッケージ検査 | arm64 / arm64e、収録物、依存関係の検査をPASS |

43 BのSHA-256は`c53a3021479d6370dcecf0c641c9ef5f3b2b5193dfa096ef763d4788fdd62288`。1 MiBは`fbbab289f7f94b25736c58be46a994c441fd02552cc6022352e3d86d2fab7c83`。送受信の表示だけでなく、保存先ファイルのサイズとハッシュを照合した。

## 配布物と導入上の注意

- パッケージ：AirQuick 0.1.10
- SHA-256：`2d7dc64a74cdfa99abc036184dfdf0ef72948115996f551de8675f0c7703adde`
- Package ID：`com.yyyywaiwai.airquick`、Architecture：`iphoneos-arm64`

0.1.9の検証済みdebから、versionと`postinst`だけを更新して再パッケージ化した。生成時に所有者をrootへ統一した。実行コードのソースは0.1.9のmanifestと照合し、全データファイルが元のdebと同じ内容であることも検査した。コンパイルと再署名は省略した。

初回の作業用debはホストのUIDで再パッケージ化したため、実機のlaunchdがhelperのplistを拒否し、設定処理が失敗した。そのdebは配布物として残さず、root所有で作り直して再導入した。最終状態は`install ok installed`、helperは起動中、plistはroot:wheel / 0644だった。

更新は進行中の共有を中断する。受信済みの利用者ファイルは削除しない。0.1.9へ戻す場合は保存した旧debを導入し、転送していない状態で`sharingd`と`AirDrop`を手動で終了して読み直す。

## 確認した範囲と残る制約

今回確認したのはiPhone 6s / iOS 15.8.8の単一ファイル転送。ほかのiOS 15 minor版、iPhone 8 / iOS 16、複数ファイル、大容量、途中取消、長時間安定性は実機で再試験していない。純正Apple端末の候補表示は確認したが、Apple AirDropの実転送は試していない。

iOS 15の送信画面は「待機中…」を表示し、今回の観測ではPINは表示されなかった。送信試験では操作直後に届いた既知のiPhone名と1 MiBの要求をAndroidで確認して承認した。受信試験では両画面のPINを照合している。この送信側PIN表示の改善は今回の変更に含めていない。

## 方法と試験後の状態

USB経由のSSHと端末上の`icli`で画面とログを取得した。AndroidはADBで標準Quick Shareの画面を操作した。転送対象はこの試験で作成した43 Bテキストと1 MiBバイナリだけ。Fridaや追加の診断パッケージは導入していない。

試験用ファイルはハッシュ照合後に削除した。iPhoneは0.1.10を導入したまま、AirDropの公開設定は試験前と同じEveryone、Diagnosticsは0.2.1のままとした。新たなsharingd / AirDrop / SpringBoardのクラッシュレポートは直近の一覧では見つからなかった。これは長時間安定性の確認を意味しない。
