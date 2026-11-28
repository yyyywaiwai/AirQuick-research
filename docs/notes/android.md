# Android Quick Share 実機調査

調査日: 2026-10-31。対象は USB 接続の Xiaomi 23127PN0CG (`houji_global`)、Android 16 / API 36、HyperOS 3.0 (`OS3.0.302.0.WNCMIXM`)。Google Play 開発者サービスは 26.32.34。`adb devices -l` で `device` として接続を確認した。

## 初期状態と制約

- 初期状態は Wi-Fi 接続済み、Bluetooth オフ、画面 Dozing。`adb shell cmd bluetooth_manager enable` を実行し `STATE_ON` を確認したが、画面は Dozing のままで受信準備完了ではない。テスト後は Bluetooth を元のオフへ戻す。
- `adb shell am start -a com.google.android.gms.nearby.sharing.QUICK_SETTINGS` は Activity 起動を報告したが、端末はロック状態で設定画面は確認できていない。
- `adb shell input keyevent KEYCODE_WAKEUP` は `INJECT_EVENTS` の `SecurityException` で失敗した。端末側でロック解除と、必要なら Xiaomi の開発者向けオプション「USB デバッグ（セキュリティ設定）」を確認する。設定名・原因は実機で未検証。
- Android 側 Quick Share のネイティブ受信・送信、転送、承認、拒否、キャンセル、切断は未検証。

## 公式仕様と実験手順

[Google の Quick Share ヘルプ](https://support.google.com/android/answer/15728591?hl=en) によれば、両端の Bluetooth をオンにし、他者から受信する端末をロック解除する。Quick Share の「受信」画面を開いている間は近くの全員から検出され、受信時に承認または拒否する。「全員に 10 分間」は期限後に以前の設定へ戻る。テスト後は受信画面を終了する。

[Google の Pixel ヘルプ](https://support.google.com/pixelphone/answer/9286773?hl=en) は、AirDrop と互換の Quick Share 端末に一部 Xiaomi 機種を含めているが、この実機の互換性は記載だけでは判定できない。AirDrop 互換が利用できた場合と、Quick Share のプロトコルを使う場合は区別して検証する。

## Android → iPhone 用テストファイル

個人情報を含まない固定内容のテキストファイルを用意し、Android のダウンロードフォルダにコピーした。まだ送信していない。

- ローカル: `research/probes/fixtures/airquick-android-20261031.txt`
- Android: `/sdcard/Download/airquick-android-20261031.txt`
- サイズ: 51 バイト
- SHA-256: `7005f7154254555ff7ea408149f3e0ad44f0249ef5e4293b5b796e109c7abcea`（Mac 上の原本と Android 上のコピーで一致。iPhone 受信は未実施）
- 後片付けは上記のテストファイルのみを対象にする。

## 実機操作の追記

- 端末ロック解除後、通常の `adb shell input` は引き続き `INJECT_EVENTS` 例外になったが、`agent-device` の Android 操作は成功した。USB デバッグで adb 接続できることと、shell からの入力注入権限は別である。
- 設定の当初の可視性は「誰にも許可しない」。切り替え試行時に、端末の連絡先を Google に送信する同意ダイアログが出たため「使用しない」を選択し、同意していない。結果、設定が「自分のデバイス」になったため、実験終了時に初期設定へ戻す必要がある。
- 標準 Quick Share の「受信」画面を開いたところ、「Xiaomi 14」「一時的にすべてのユーザーに公開されます」と表示された。受信画面を開いている間の一時公開と恒久的な可視性設定は別である。
- テスト中の画面スリープを防ぐため `adb shell svc power stayon true` を設定。初期値 `stay_on_while_plugged_in=0`、変更後 `15`、`mStayOn=true`。テスト後 `adb shell svc power stayon false` で初期値へ戻す。充電状態は AC powered、電池 16%。
- 準備後、長時間の一時公開を避けるため受信画面を終了し、「共有を許可するユーザー」が初期値の「誰にも許可しない」に戻ったことを UI で確認。Bluetooth は `STATE_OFF`、`stay_on_while_plugged_in` は `0` に復元した。テストファイルは残置。

## iPhone → Android 実転送

2026-10-31、iPhone ネイティブ共有シートで Android を選択した後、Android 標準 Quick Share に受信承認画面と 4 桁 PIN が表示された。親側で iPhone core のハンドシェイク PIN との一致を確認してから Android で承認した。Android の Quick Share には「受信しました」と表示され、`/sdcard/Download/Quick Share/airquick-ios-20261031.txt` に実ファイルが保存された。

- 送信元および受信先: 38 バイト、SHA-256 `390356129fdc32dc20fd0f019ef7712492cbe6cb5bf5262e2e0413e6fb68e6ad`（iPhone 側確認値と一致）。
- PIN は Android 画面と iPhone 側 core ログで照合した。iPhone ネイティブ UI 上の PIN 表示は別途未検証。
- Android → iPhone は別途試行中。Android 側の標準 Quick Share で 51 バイトのテストファイルを選択したが、まだ送信していない。

## Android → iPhone 初回試行

Android 標準 Quick Share の送信画面から 51 バイトのテストファイルを選択し、iPhone の Bonjour 名と大文字小文字を除き一致する唯一の候補を選択。Android に PIN と待機状態が表示され、iPhone 側は受信要求を検出した。しかし iPhone 側の保存先権限エラーでネイティブ承認前に失敗し、Android 側もエラーを表示した。ファイル受信成功とは扱わない。再試行待ち。

再試行では Android 側に PIN が表示され、iPhone 側の受信要求 PIN と一致したが、親側の確認では承認待機中の暗号化制御フレーム処理エラーで失敗。待機をキャンセルしようとしたタップは前セッション終了後だったため、意図せず追加の送信要求を発生させた。追加要求は承認されず Android 側でエラー終了。転送成功・ファイル保存はいずれも未確認。

## 最終復元と保留

2026-10-31、試験を中断し送信画面を終了。Quick Share 設定が「誰にも許可しない」であることを UI で再確認、Bluetooth は `STATE_OFF`・`bluetooth_on=0`、`stay_on_while_plugged_in=0`・`mStayOn=false` を確認した。Android に残したテストファイルは 51 B (`7005f7154254555ff7ea408149f3e0ad44f0249ef5e4293b5b796e109c7abcea`) と、iPhone から受信した 38 B (`390356129fdc32dc20fd0f019ef7712492cbe6cb5bf5262e2e0413e6fb68e6ad`) の 2 件。後者の実機検証結果は `research/evidence/android-received-ios-digest.txt` に記録。

Android → iPhone は複数回 PIN 一致まで進み、iPhone 側のネイティブ承認表示が確認された試行もあるが、Android 側では最後まで成功表示を確認していない。最後の試行は Android の承認待機終了後に探索画面へ戻った。保存・一致を確認できていないため双方向転送成功とはしない。iPhone の接続・開発サービス復旧後に再検証が必要。

## 追加実機試行と Android 操作上の注意

- 復帰後の Android は USB 接続、Bluetooth ON、充電中スリープ抑止を設定し、既存 51 B ファイルの SHA-256 を再確認した。標準 Quick Share 送信画面で iPhone 候補を選択し、PIN を表示したが、待機後 Android 側は「エラーが発生し…」に遷移。成功または拒否は確認していない。
- 05:26:40 JST、Quick Share のスクリーンショットを根拠に送信画面へのタップを試みたが、実際の前面アプリが開発者向けオプションに変わっており、agent-device は `press coordinate tap left com.google.android.gms and foregrounded com.android.settings` と記録した。直後のスクリーンショットでは「Enable Bluetooth page scan」はオン。タップ前の開発者画面の状態を取得しておらず、この操作で設定が変化したかは判定できない。`settings list global` に該当するページスキャン設定キーは見つからず、推測で反転していない。以後は直前に実際の前面 Activity とスクリーンショットを再確認して操作した。

## Android → iPhone 成功（追加試行）

Android 標準 Quick Share で既存 51 バイトファイルと指定 iPhone を選択。Android に PIN 1243 が表示され、親側で iPhone 純正 AirDrop 受信バナーの同じ PIN・送信元・ファイル名を確認し、純正「受け入れる」を操作。Android 標準 Quick Share はチェックマークと「送信しました」を表示し、個人情報を含まない AX 行を `research/evidence/android-sent-51b-ui.txt` に保存した。iPhone 側の保存ファイルについて親側が 51 バイト・SHA-256 `7005f7154254555ff7ea408149f3e0ad44f0249ef5e4293b5b796e109c7abcea` を確認、Android 送信元と一致した。

## 51 B の iPhone → Android 再送

iPhone 純正共有シートから先の 51 B ファイルを共有。最初の要求は PIN・サイズを確認したが、送信元ファイル名の照合を待つ間に未承認のまま失敗し、成功扱いにしていない。次の要求は iPhone 側と Android 側の PIN 2567 および Android 側の「1 個のファイル（51 B）」が一致したため、Android の「承認する」を 1 回タップ。Android UI で「受信しました」を確認し、`/sdcard/Download/Quick Share/airquick-android-20261031.txt` は 51 B、SHA-256 `7005f7154254555ff7ea408149f3e0ad44f0249ef5e4293b5b796e109c7abcea` で iPhone の送信元と一致。証拠は `research/evidence/android-received-51b-digest.txt`。

## 追加試験後の復元

送受信画面を閉じ、Quick Share の可視性「誰にも許可しない」を UI で確認した。Bluetooth は `STATE_OFF` / `bluetooth_on=0`、`stay_on_while_plugged_in=0` / `mStayOn=false` に戻した。51 B 原本と 51 B 返送ファイルの SHA-256 はともに `7005f7154254555ff7ea408149f3e0ad44f0249ef5e4293b5b796e109c7abcea`、以前の 38 B 受信ファイルは `390356129fdc32dc20fd0f019ef7712492cbe6cb5bf5262e2e0413e6fb68e6ad` と再確認し、3 件とも保持した。Bluetooth page scan の操作前値は不明で、推測で反転する変更は行っていない。その他の開発者向け設定も復元目的で変更していない。

## 追加の取消・再送検証

- 06:35 台、iPhone 共有先を再タップして取消した試行では、Android に 51 B の「転送をキャンセルしました」と表示。Android 側では承認・拒否を押していない。サニタイズした AX 証拠は `research/evidence/android-cancel-ui.txt`。
- 新パッケージの送信試行のうち、PIN 待機後に Android で「ファイルを転送できません」と表示されたものは、Android で未承認・未拒否の失敗として扱う。
- 06:38 台の試行では、iPhone と Android の PIN 9617・51 B が一致して Android で承認した後、「受信しました」を確認。新たに `airquick-android-20261031 (1).txt` が作られ、51 B、mtime 06:38:38.922995302 JST、inode 53898、SHA-256 `7005f7154254555ff7ea408149f3e0ad44f0249ef5e4293b5b796e109c7abcea`。事前の同名ファイル（05:46、inode 39128）とは別。証拠は `research/evidence/android-received-51b-retest-digest.txt`。

## 同一パッケージの双方向再検証と復元

Android 送信の新規サンプル `airquick-android-ui-fix-20261031.txt` は 51 B、SHA-256 `7005f7154254555ff7ea408149f3e0ad44f0249ef5e4293b5b796e109c7abcea`。PIN 7104 を親側に通知し、iPhone 純正受信バナーの PIN・ファイル名を確認後に親側が承認。Android 標準 Quick Share は「送信しました」と表示し、AX・元ファイルの証拠を `research/evidence/android-sent-ui-fix-51b.txt` に保存した。親側は iPhone に同名ファイル 51 B・同じ SHA-256 を確認した。

試験後、送信画面を終了、Quick Share 可視性「誰にも許可しない」、Bluetooth `STATE_OFF` / `bluetooth_on=0`、`stay_on_while_plugged_in=0` / `mStayOn=false` を確認。Bluetooth page scan は変更前値不明のため推測で変更していない。テストファイルは証拠として保持。

## 4 MiB 試験後の Android 復元

2026-10-31 08:15 JST に Quick Share 受信画面を終了し、可視性「誰にも許可しない」を新しい AX で確認。Bluetooth `STATE_OFF` / `bluetooth_on=0`、`stay_on_while_plugged_in=0` / `mStayOn=false` に復元した。今回用意した `/sdcard/Download/airquick-4m-20261031.bin` は 4,194,304 B、SHA-256 `2b07811057df887086f06a67edc6ebf911de8b6741156e7a2eb1416a4b8b1b2e` と再確認し保持。復元証拠は `research/evidence/android-native-4m-final-restore-20261031.txt`。Bluetooth page scan は元値不明のため触れていない。その他のテスト原本・受信済みファイルも削除していない。

### 08:18 JST：継続試験用の画面維持

初期状態への復元確認後、利用者が許可した充電中の画面維持のみ `stay_on_while_plugged_in=15` に再設定した。goal が継続中なので、ロック解除の再依頼を避けるためである。Quick Share は非公開、Bluetooth は OFF のまま。最終的に不要になれば `adb shell settings put global stay_on_while_plugged_in 0` で初期値に戻す。根拠：`research/evidence/android-continued-test-screen-awake-20261031.txt`。

### 利用者による page scan 元値の確認

利用者から「元の値は不明」と回答があったため、Enable Bluetooth page scan の元の値は未確定のままとする。推測による再切替は行わない。Bluetooth 本体の ON/OFF と、この開発者設定の値は区別して記録する。

### 09:32 JST：共有形式試験後の状態

最新版 `8d2cc…` で PNG 単体・PNG とテキストの 2 件を iPhone へ送信し、URL の受信と iPhone 側の辞退応答も確認した。詳細は [共有形式の実機検証](../reports/semantic-share-validation-20261031.md)。試験後は Quick Share「誰にも許可しない」、Bluetooth OFF、充電中の画面維持 15 を確認した。画面維持はユーザーが許可した継続試験用の設定で、page scan は推測で変更していない。試験ファイルを保持した。状態記録は `research/evidence/semantic-final-services-restore-20261031.txt`。

### agent-device の参照と入力結果の扱い

2026-10-31 の radio 試験では、`agent-device snapshot --raw` の参照番号と通常の対話用 snapshot の参照番号が一致しなかった。raw の `e95` を操作対象に使うと意図と異なるノードが対象となり、目的の画面遷移は起きなかった。一方、直前に取得した通常 snapshot の `@e65` で受信グループを選択した操作は成功した。以後、操作には直前の通常 snapshot で取得した参照のみを使い、raw snapshot は状態の証拠としてのみ扱う。

同じ試験では raw の `adb shell input` コマンドが終了コード 0 を返しても画面遷移が起きなかった。終了コードだけでは操作成功を意味せず、遷移しなかった原因も未確定である。過去に別の入力試行で例外が出た事実を、この試験の原因の証拠とは扱わない。
