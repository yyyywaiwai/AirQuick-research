# Android Quick Share 受信準備（progress-circle）

2026-11-03 JST、USB 接続、Xiaomi 23127PN0CG。端末操作は adb のみ。

開始時は画面 Awake、Bluetooth ON (`bluetooth_on=1`)、Wi-Fi ON・保存済み AP に 5220 MHz で接続済み、充電中画面維持 `stay_on_while_plugged_in=15`。Quick Share 設定の恒久的な可視性は「誰にも許可しない」。Bluetooth、Wi-Fi、画面維持設定は変更していない。

adb で Quick Share 設定を起動し、受信を押した。通常 `input tap` は終了コード 0 でも画面が遷移せず、`input touchscreen swipe 318 675 318 675 150` の長さのある接触で「受信する準備ができました」「一時的にすべてのユーザーに公開されます」を確認。画像と UI は `.build/progress-circle/android-ready.png` / `android-ready-ui.xml`。Quick Share が前面にある間のみの一時公開であり、待機が維持されているかは転送開始直前に再確認する。対象のファイル名と PIN が両端で照合できるまで承認しない。

入力調査中 `adb logcat -c` を実行したため、その時点までの Android logcat リングバッファが消去された。ファイルや設定はこの操作では変更していない。

## 48 B 送信試験

PIN 5866 は Android で PIN・48 B・送信元を確認したが、Android にファイル名は表示されず、送信元選択の照合を待つ間に「ファイルを転送できません」となった。PIN 1873 の再送も照合開始時には同じ失敗表示で、どちらも承認していない。

親担当が iPhone で自作 `airquick-progress-circle-20261103.txt` の共有選択を確認し、PIN・件数・サイズ・送信元を照合して Android で承認する方式を指定。一回限りの adb 監視スクリプトの自己検査後、PIN 5132・1 件 48 B・iPhone-12mini が Android UI と一致したときだけ 250 ms swipe を 1 回送出。Android UI「受信しました」を確認。開始前の名前一致ファイルはなく、受信した `/sdcard/Download/Quick Share/airquick-progress-circle-20261103.txt` は 48 B、SHA-256 `70b98a6c25e6178b7f3c8eed6b784050f0b902138c049140bdf121d98dbdab48`。親側原本との一致は別途照合する。Android 側証拠は `.build/progress-circle/android-auto-consent-ui.xml`、`android-after5132.xml` / `.png`、`android-48-digest.txt`。

## 512 MiB 送信試験

親側でこの iPhone 内の自作 `airquick-progress-circle-512m-20261103.bin`（536,870,912 B）を選択。Android では同名の事前ファイルがないことを確認。一回限りの自己検査付き adb 監視で、iPhone 側から通知された PIN 4619・送信元 iPhone-12mini・1 件・Android UI の丸め表示 537 MB を照合して 250 ms swipe を 1 回送出。「受信しています…」から「受信しました」へ遷移。保存先は `/sdcard/Download/Quick Share/airquick-progress-circle-512m-20261103.bin`、536,870,912 B・SHA-256 `abbcbdbcf1ce7019a665ae5c9cafc247e8d99bf41d2bc9a050b16d551fa9f89c` で親側原本の通知値と一致。Android の確認 UI と結果は `.build/progress-circle/android-512-auto-consent-ui.xml`、`android-512-after.xml` / `.png`、`android-512-digest.txt`。

## 512 MiB の送信側キャンセル

再送前に先行完了ファイルが inode 46099・536,870,912 B・同じ SHA-256 であることを記録。PIN 5678・iPhone-12mini・1 件 537 MB が一致し、自己検査付き one-shot 監視から承認を 1 回送出。親担当が iPhone からキャンセルした後、Android UI は「転送をキャンセルしました」。同名パターンの完成ファイルは事前の inode 46099 一つだけでサイズ・SHA が不変。`.build/progress-circle/android-cancel-consent-ui.xml`、`android-cancel-after.xml` / `.png`、`android-cancel-before.txt` / `android-cancel-after-files.txt`。監視スクリプトは前試行と同じ出力先を再利用したため PIN 4619 の承認 XML は 5678 で上書きされており、4619 の記録は当時の読み取り結果と上記受信完了結果に基づく。

## Android 最終復元

試験用 512 MiB は inode 46099・536,870,912 B・原本 SHA 一致を削除直前に再確認して削除した。48 B は試験前に同名不在、試験中に作成されたこと、48 B・SHA `70b98a6c25e6178b7f3c8eed6b784050f0b902138c049140bdf121d98dbdab48`・16:42 mtime を再確認し、親担当の指示に従って削除した。削除前 inode は 58091 だが、初回受信時の inode は採取していない。対象名の完成ファイルが残っていないことを確認し、他の既存ファイルには触れていない。証跡 `.build/progress-circle/android-cleanup-512.txt`、`android-cleanup-48.txt`、`android-cleanup-remaining.txt`。

Quick Share 受信画面を閉じ、設定画面で恒久可視性「誰にも許可しない」を確認してホームに戻った。Bluetooth ON、Wi-Fi ON・元の AP に 5220 MHz で接続、充電中画面維持 15 は開始時と同じ。`.build/progress-circle/android-final-visibility.xml` / `.png`、`android-final-state.txt`。一回監視の両プロセスは終了済み、今回の expected JSON は内容照合後削除済み。`.build/progress-circle/android-final-monitor-processes.txt`。
