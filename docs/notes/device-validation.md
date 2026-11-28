# 実機検証：51 B の双方向転送は成功、完全置換は未達

## 08:15 JST：現行 453cd 版による 4 MiB 往復

package SHA-256：`453cd1eb2c96d6a50ad770a60bc9ed37991538fa9fd3e98da8e9ad945dd56c0d`。iOS arm64e build と package 検査を通過し、08:09 に導入。共有するのは生成した検証用バイナリ `airquick-4m-20261031.bin` のみで、**4,194,304 bytes / SHA-256 `2b07811057df887086f06a67edc6ebf911de8b6741156e7a2eb1416a4b8b1b2e`**。Android Documents UI で選択後、GMS の選択ファイル欄を展開して実際のファイル名を確認した。

| 向き | 純正 UI / PIN | 新規保存の検証 |
|---|---|---|
| Android → iPhone | Android PIN 4038 と純正 AirDrop 受信 banner の同じ PIN・ファイル名を照合し、「受け入れる」 | iCloud Downloads `/var/mobile/Library/Mobile Documents/com~apple~CloudDocs/Downloads/airquick-4m-20261031.bin`。転送前は不存在、inode 9460688、mtime 08:10:58.317283642、4,194,304 B と SHA 一致。Android「送信しました」 |
| iPhone → Android | Files の当該ファイルを長押し共有→純正 AirDrop 専用画面→Xiaomi 14。両端 PIN 9279 を照合して Android で承認 | `/sdcard/Download/Quick Share/airquick-4m-20261031.bin`。inode 1791、mtime 08:12:37.942993151、4,194,304 B と SHA 一致。iPhone「送信済み」、Android「受信しました」 |

根拠：`research/evidence/android-4m-selected-filename-20261031.txt`、`research/evidence/4m-incoming-diagnostic-retry-20261031.txt`、`research/evidence/4m-inbound-native-pin-4038-ocr-20261031.txt`、`research/evidence/4m-inbound-iphone-digest-20261031.txt`、`research/evidence/4m-inbound-android-sent-20261031.txt`、`research/evidence/4m-native-final-send-pin-20261031.txt`、`research/evidence/4m-native-return-android-digest-20261031.txt`、`research/evidence/4m-native-sent-ocr-20261031.txt`、`research/evidence/4m-native-return-android-ui-20261031.txt`。実画像は `.build/icli-4m-diag-pin.png` と `.build/icli-4m-native-sent.png`。

### 同じ専用画面で取消・拒否・再試行

08:11:59 に host item request / providers=1 を一度取得。再タップで cancelled、同じ画面で再選択して PIN 9105 の転送を Android で拒否、さらに再選択して PIN 9279 を承認した。3 回の send start に対して item request は 1 回であり、コピーを転送ごとに作り直す cache の再使用を確認した。`research/evidence/session-cache-cancel-reject-send-trace-20261031.txt`、`research/evidence/4m-native-cancel-result-20261031.txt`、`research/evidence/4m-native-retry-after-cancel-pin-20261031.txt`、`research/evidence/4m-native-reject-result-20261031.txt`。最初の取消は PIN 表示取得前に行ったため、当該 PIN の照合成功とは数えない。

さらに同じ画面で PIN 4047 の承認待ちまで進み、純正の「完了」で閉じると Android は「転送をキャンセルしました」。native dismissal、terminal cancelled、browser cancel / ready=0 を記録した。`research/evidence/4m-native-close-pending-20261031.txt`、`research/evidence/4m-native-close-result-20261031.txt`、`research/evidence/4m-native-close-cancel-trace-20261031.txt`。4 MiB の途中進捗の表示を採取したものではなく、全エラーや通信断を網羅しない。

### 未解決の初回失敗と削除・再導入

cadc 版の最初の 4 MiB 試行（PIN 2792）は 08:06:40 に承認前の NearbyError で終了し、保存していない。`research/evidence/session-cache-4m-inbound-trace-20261031.txt`。後続版で診断を追加したが、次の PIN 4038 は成功したため元のエラー理由は再現できていない。サイズ上限や診断変更を原因・解決と断定しない。

08:14 に実際の `dpkg -r` と daemon 再起動を実行。package 未登録、tweak / plist / Core の消失、sharingd PID 2641 の再生成、12 秒の観測で AirQuick log 0 件、受信済み 4 MiB の SHA 保持を確認した。最初の状態照会は zsh の変数展開構文で失敗したため、`dpkg -s` と個別ファイル検査で再確認した。08:15 に同じ package を再導入、sharingd PID 2668、autoload plist を確認。`research/evidence/actual-uninstall-and-restart-20261031.txt`、`research/evidence/uninstalled-no-airquick-logs-20261031.txt`、`research/evidence/reinstall-after-restoration-test-20261031.txt`。Apple 端末相手の標準 AirDrop 実転送を再確認したものではない。


## 08:00 JST：専用画面・受信置換を含む現行版

現行導入 package SHA-256 は `cadc6451fcb7baf80a6e9e26c0708280ce7c96f92f3ba037a0533f8c04b96d51`。既定 modern=1 の build が通過し、08:00:39 に sharingd と AirDrop を cold restart。sharingd PID 2496 で受信置換 installed=1、application-service start suppressed、Classroom server init / activate、Everyone による receive mode enabled=1 を確認した。根拠：`research/evidence/session-cache-native-receiver-start-20261031.txt`。この startup 観測だけで全 native listener の不存在を証明したとは扱わない。

### 直前の 5b31 版での追加実機試験

- 07:53:55、専用 AirDrop の Xiaomi 14 を選択し、Android に PIN 2701 と 1 file / 51 B を確認。07:53:57 に純正の候補を再タップし、Core cancelled と Android「転送をキャンセルしました」を確認した。`research/evidence/modern-dedicated-cancel-proof-20261031.txt` と `research/evidence/modern-dedicated-cancel-android-20261031.txt`。
- 同じ画面での直後の試行は未承認で失敗した。07:55:12 の terminal state=4 / cancelled=0 は拒否を意味せず、根本原因は未確定。現行版は host の既存 item-data task に合わせ、provider request と結果を session 内で共有するよう変更したが、実機での改善確認は別途必要。
- Done で閉じて専用画面を開き直した試行では PIN 6105 を Android に確認。07:57:18 に Android の「承認しない」を明示的に操作し、Android「転送が拒否されました」、iPhone の純正候補「失敗」を確認。`research/evidence/modern-dedicated-reject-android-20261031.txt`、`research/evidence/modern-dedicated-reject-result-ocr-20261031.txt`、`.build/icli-native-reject-result.png`。
- Android の当該ファイル prefix の保存先には 05:46 と 06:38 の既存ファイルだけがあり、取消・拒否による新規保存は観測しなかった。`research/evidence/modern-cancel-reject-no-new-files-20261031.txt`。
- 07:59 の health 確認では uptime 3:02、新しい panic report は見つからず、最新は 04:56。これは長時間安定性や原因解決の証明ではない。`research/evidence/modern-after-bidir-cancel-health-20261031.txt`。


## 最新状態：07:51 JST、専用画面送信と受信を確認

実機には実験的な `AIRQUICK_MODERN=1` 版 `.deb`（SHA-256 `5b31eb091b15d550f1f9ecf7cf97d173d18325ac8933e13506732ea8c6d536a4`）を導入し、自動読み込みを有効にして限定試験を行った。従来の共有シート候補だけでなく、**純正の専用 AirDrop 画面から Android への送信**も成功した。PIN 9959 を照合し、Android に保存された 51 B の SHA-256 は `7005f7154254555ff7ea408149f3e0ad44f0249ef5e4293b5b796e109c7abcea`。純正画面の「送信済み」も観測した（`.build/icli-native-sent.png`、`research/evidence/modern-native-sent-ocr-20261031.txt`、`research/evidence/modern-native-sent-android-digests-20261031.txt`）。待機中には PIN を候補名に付けて表示し、完了表示を 3 秒保持する実装を含む。スクリーンショットは表示の証拠であり、保持時間の独立測定ではない。

**Android → iPhone の受信も同じ版で成功**した。native receiver の置換が `installed=1`、元の application-service 起動が抑止された状態で、両端末の PIN 6128 を照合し、07:51:03 に純正バナーの「受け入れる」を `icli` で操作した。Android は「送信しました」と表示し、iPhone の iCloud Drive Downloads に保存された `airquick-android-20261031 (1).txt` は 51 B、上記 SHA-256 と一致した。送信元選択では予定していた新規 fixture ではなく、既存の同一内容のテストファイルが選ばれていたため、新規 fixture の受信成功とは扱わない。証拠：`research/evidence/native-receiver-replacement-first-live-20261031.txt`、`research/evidence/native-receiver-inbound-android-sent-20261031.txt`、`research/evidence/native-receiver-inbound-files-20261031.txt`、`.build/icli-rx-final-pin.png`。

Quick Share の受信は「すべての人」で試験し、Contacts Only の認証は未対応。native receiver の抑止は実験的で、純正 Apple AirDrop の受信にも影響する。04:56 の watchdog panic の原因・再発防止と長時間安定性は未検証。次の候補版は modern 既定有効、receiver の installed gate、管理対象の古い／不明な候補に対する純正送信抑止を含めてビルド中であり、**SHA・導入・実機結果は未確定**。上記の実績は導入済み `5b31…` 版のみに対応する。

## 以下：05:36〜06:45 の過去の試験記録

以下の未接続、自動読み込み無効、未検証などの記述は、それぞれの試験時点の状態であり、上記の最新状態ではない。

2026-10-31 JST、iPhone 12 mini / iOS 17.0 と Xiaomi 14 / Android 16 の標準 Quick Share の間で、同じテストファイルを往復転送した。iPhone の受信は純正 AirDrop 確認画面、送信は純正「ファイル」の共有シートの候補行を使用。操作は SSH の既存 `icli` 0.11.0 と Android の UI 自動化で行い、この試験では Frida と自作 UIKit / IOHID driver を使っていない。

この時点では専用 AirDrop 画面は未接続で、成功した実機版には送信の進捗・状態表示の誤りが残っていた。完全置換や実用版の完成を示す結果ではない。

## 同じ内容の 51 B が両方向で一致した

ファイル名：`airquick-android-20261031.txt`

```text
サイズ：51 bytes
SHA-256：7005f7154254555ff7ea408149f3e0ad44f0249ef5e4293b5b796e109c7abcea
```

| 対象 | 実ファイルのパス | サイズ・ハッシュの証拠 |
|---|---|---|
| Android 原本 | `/sdcard/Download/airquick-android-20261031.txt` | `research/evidence/android-source-51b-digest-20261031.txt` |
| iPhone 受信・返送元 | `/var/mobile/Library/Mobile Documents/com~apple~CloudDocs/Downloads/airquick-android-20261031.txt` | `research/evidence/ios-received-android-digest-20261031.txt`、`research/evidence/ios-received-size-and-open-help-20261031.txt` |
| Android 返送受信 | `/sdcard/Download/Quick Share/airquick-android-20261031.txt` | `research/evidence/android-received-return-51b-digest-20261031.txt`、`research/evidence/android-received-51b-digest.txt` |

iPhone 側の最初の `stat -f` は GNU stat の引数と合わず失敗した。その後 `wc -c` で受信側も 51 B と直接測定し、SHA-256 を再確認した。失敗したコマンドをサイズ測定の証拠には使わない。保存先は native が返した iCloud Drive Downloads であり、このテストファイルは iCloud 同期の対象になり得る。既存ファイルや同期設定は変更していない。

### Android → iPhone：PIN 1243、純正受信確認から保存

1. Android で 51 B 原本を標準 Quick Share から送信した。
2. iPhone に、Xiaomi 14、PIN 1243、検証ファイル名、「辞退」「受け入れる」を持つ純正 AirDrop banner が表示された。
3. Android PIN と照合し、05:36:20 に `icli screen tap 270 152` を 1 回実行した。座標は直前の 375×812 の実画面で確認した当該ボタンの位置で、汎用の再利用値ではない。
4. banner が受諾後の表示へ変わり、Android の標準 UI は「送信しました」になった。iPhone の実ファイルを検索し、内容・サイズ・ハッシュを照合した。

`icli ui tree` はこの banner では背後の Settings の AX 要素を返したため、banner を AX から操作したとは扱わない。スクリーンショットを見て `screen tap` を使った。

証拠：`research/evidence/icli-receive-1243.txt`、`.build/icli-receive-1243.jpg`、`research/evidence/icli-accept-1243.txt`、`.build/icli-accepted-1243.jpg`、`research/evidence/android-sent-51b-ui.txt`。cold 起動のログ `research/evidence/icli-cold-start-syslog-20261031.txt` では、同一 PID 1268 の server init / activate → receive enabled → consent → native create → ask が記録された。server 不在の競合仮説は、この一例では実証されなかった。

### iPhone → Android：PIN 2567、純正 Files 共有シートから返送

同じ受信ファイルを Files の「最近使った項目」で確認し、長押し →「共有」→ Xiaomi 14 の純正 AirDrop 候補行を選択した。iPhone の候補名 `Xiaomi 14 · 2567` と Android の PIN 2567、1 ファイル 51 B を照合して Android で 1 回受諾。標準 UI に「受信しました」が表示され、Quick Share フォルダに保存された 51 B の実ファイルが一致した。

通常のファイルタップはこの端末の既定関連付けで別アプリを開いたため、そのエラーを閉じ、Files の長押し共有を使った。既定関連付けや他アプリの設定は変更していない。

証拠：`research/evidence/icli-file-cell-before-share.json`、`research/evidence/icli-file-context-menu-20261031.txt`、`research/evidence/icli-ios-share-51b-20261031.txt`、`research/evidence/icli-ios-return-retry-pin-20261031.txt`、`research/evidence/android-received-51b-digest.txt`。

## 未承認・失敗の試行は成功と区別する

- PIN 8735：Android がエラーへ遷移。iPhone の受信 banner / AirDropUI process は確認されず、受諾操作もしていない。原因は未特定。
- PIN 3910：Android の確認画面でファイル名が非表示だったため照合の返答を待ち、その間にタイムアウト。受諾していない。次の 2567 では送信元ファイルを iPhone 側で確認済みとして、PIN とファイル数・サイズの一致で進めた。
- 障害前の PIN 8102 / 0405 は受信確認の表示までの試行で、保存成功の証拠ではない。
- 以前の 38 B iPhone → Android 送信も保存している。SHA-256 は `390356129fdc32dc20fd0f019ef7712492cbe6cb5bf5262e2e0413e6fb68e6ad`。旧記録は `research/evidence/ios-source-digest.txt` / `research/evidence/android-received-ios-digest.txt`。

## データ成功後に UI の問題を発見し、ソースを修正した

双方向 51 B の成功版は `.deb` SHA-256 `5e078e9b13d910adb1bc98c2c851b27d29df7934816215da966dc5c7ba6e5d09`。ただし、送信成功後の iPhone 候補に AX 値 `1%` と小さな進捗リングが残った（`research/evidence/icli-ios-return-finished-20261031.txt`、`.build/icli-ios-return-finished.jpg`）。

iOS 17 の静的解析では、共有シートは progress を 100 で割り、入力 state は Waiting=3/11、Sending=7、Sent=9、Failed=10、Declined=4 と分かった。従来の 0–1 進捗と仮の状態値は誤りだったため、ソースで百分率変換・有限値チェック・状態対応を修正した。また、純正の再タップ取消は controller ではなく `SFAirDropNode.cancelSend` を呼ぶため、`SDShareSheetSession cancelAirDropForNode:` で自身の転送 ID だけを取り消す経路を追加した。

取消には送信ごとの ID と atomic cancelled token を使い、登録前の取消、controller 無効化後の取消、古い ID / token が新しい転送に及ぶ競合をホストで検証した。PIN も表示名ではなく device ID に結び付け、同名の別端末に表示しないよう修正した。これらはホストで検証してビルドしたが、修正版の実機表示・取消は未確認。[ビルド記録](build-test.md) で、保存成功版・後続ビルド・実機導入状態を区別する。

## 当時：専用 AirDrop 画面は未接続

共有シート候補行とは異なり、専用画面は `AirDropDiscoveryViewController` → DeviceDiscoveryUI の Swift / Network 経路を使う。既存の legacy `SFAirDropBrowser` hook は、この画面では呼ばれていない。

descriptor `applicationService("airdrop")`、service UUID、選択を受け取る同期関数、共有アイテム request の静的経路は特定したが、製品コードへは接続していない。単独 Bonjour C→Swift fixture の成功や、application-service fixture のコンパイル成功は、専用画面の候補表示・選択・転送の証拠ではない。根拠は [modern-discovery.md](modern-discovery.md) と [native-integration.md](native-integration.md) を参照。

## 試験後の復元と残タスク

05:55〜05:57 に共有シートを閉じ、iPhone の受信範囲 Contacts Only を確認。`AirQuick.plist` を `.disabled` に退避して sharingd を再起動し、ホーム操作を実行した。パッケージは残っている。記録：`research/evidence/icli-phase-restore-20261031.txt`、`research/evidence/icli-final-restore-20261031.txt`。

Android は Quick Share 可視性「誰にも許可しない」、Bluetooth OFF、充電中スリープ抑止 0 に復元した。51 B 原本・返送と 38 B 旧受信は保持。開発者設定 Bluetooth page scan の操作前値は未取得で、画面遷移中のタップで変化した可能性を記録し、推測では反転していない。[Android 記録](android.md) を参照。

04:56 の watchdog kernel panic の原因・再発防止は未確認。今回の限定試験では新しい panic ファイルを観測していないが、長期安定性を保証しない。専用画面への接続、修正後の状態・進捗・取消表示、拒否・切断・大容量・複数ファイル・写真の取扱いは引き続き未検証。

`research/evidence/` と `.build/` は実機固有情報を含み得るため Git 追跡対象外。今回の 1 テキストファイルの往復だけで、全形式や常用の動作を一般化しない。

## 06:25〜06:45：UI 修正版の再試験

### 同じパッケージでの双方向成功

実機導入した `.deb` は SHA-256 `0de1d256c0875112368705b401db67cc7e4b6169dc1aeeaff47f00db748b4f8e`。これは初回 51 B 往復の `5e078e…` と異なる。送信元は既知の検証用テキストのみで、サイズは各 51 B、共通 SHA-256 は `7005f7154254555ff7ea408149f3e0ad44f0249ef5e4293b5b796e109c7abcea`。

| 向き | 純正 UI / PIN | 新規保存先と確認 |
|---|---|---|
| iPhone → Android | Files の共有シート候補 `Xiaomi 14 · 9617`。Android の同じ PIN と 1 file / 51 B を照合して承認 | `/sdcard/Download/Quick Share/airquick-android-20261031 (1).txt`。51 B / 上記 SHA。mtime 06:38:38.922995302 JST、inode 53898。旧 05:46 のファイル・inode 39128 と別。Android「受信しました」、iPhone AX `候補, , 100%` |
| Android → iPhone | 純正 AirDrop バナーに Xiaomi 14、PIN 7104、新規ファイル名を確認し、同じ Android PIN と照合。375×812 の現在の画像の「受け入れる」を `icli screen tap 270 152` で操作 | `/var/mobile/Library/Mobile Documents/com~apple~CloudDocs/Downloads/airquick-android-ui-fix-20261031.txt`。51 B / 上記 SHA。Android 標準 Quick Share「送信しました」 |

証拠：`research/evidence/icli-pin-first-attempt-20261031.txt`、`icli-pin-fixed-final-ui-20261031.txt`、`android-pin-fixed-new-file-20261031.txt`、`android-received-51b-retest-digest.txt`、`icli-latest-7104-banner-ocr-20261031.txt`、`icli-latest-7104-accepted-digest-20261031.txt`、`android-sent-ui-fix-51b.txt`。バナーのローカル画像は `.build/icli-latest-7104.png`。ローカル OCR は端末画像の照合補助で、Android の PIN と実ファイルのハッシュ検証の代わりにはしていない。

51 B は短時間で完了するため、大きいファイルの途中進捗の滑らかさや再開を実証しない。100% は旧版の 1% 残留が解消した観測である。**06:45 当時は専用 AirDrop 画面が別経路で未接続だった。**

### PIN 非表示の切り分けと取消

- `3f08a2…` と診断版 `0d5796589882dea4a35d37fd04e5b9bafd29ba33f2c1f4029a4836a5a11ef071` では、Android の承認待ちに対し iPhone の表示は「待機中」のまま PIN が出なかった。`connecting` / `waiting` は tracked=1 / active=1 と記録。PIN 未照合のまま承認しなかった。
- native の連続 Waiting 抑止を特定し、接続中の state 3 を省いて PIN 反映後を最初の Waiting とした `0de1d…` で PIN 表示と転送が成功した。同一 Core の 5e / 3f 比較、静的根拠と mock は `build-test.md` / `native-integration.md` を参照。
- **取消成功は直前の `0d5796…` 版**。06:35:56 に純正候補を選び、06:35:59 に再タップ。`outgoing native node cancel first=1` → `event state=cancelled tracked=1 active=1`。Android 標準画面は「転送をキャンセルしました」、Android 側の承認・拒否操作なし。`research/evidence/icli-native-cancel-trace-20261031.txt` と `android` 担当の観測。最終 0de 版でこの取消を再試験したものではない。
- PIN 7114 / 0989 の試行は未承認のまま Android がエラーへ移行。拒否操作は行われておらず、拒否試験の成功として数えない。送信完了・内容一致とも別の試行である。

### 後片付けと未検証範囲

06:44 に Contacts Only を確認し、AirQuick.plist を `.disabled` へ戻して sharingd を再起動。実機 dylib / Core の SHA は当該 0de `.deb` の展開物と一致した。`research/evidence/icli-final-ui-fix-health-20261031.txt`、`ui-fix-binary-digests-20261031.txt`。独立 fixture の専用ディレクトリ `/var/jb/usr/local/libexec/AirQuickFixture/` と今回作った端末内一時画像・ログは削除し、受信検証ファイルは保持した（`research/evidence/ui-fix-owned-fixture-cleanup-20261031.txt`）。iCloud 同期の設定は変更していない。

新たな panic report は当該時点の一覧では見つからず、uptime は 1:48。これは watchdog 障害の原因解決や長時間安定性の証明ではない。当時は実ピッカー、拒否、通信切断、大容量・複数種データ、再起動後と他 OS が未検証だった。実ピッカーの後続結果は冒頭を参照。

Android も試験後に可視性「誰にも許可しない」、Bluetooth OFF (`STATE_OFF` / `bluetooth_on=0`)、充電中スリープ抑止 0 (`mStayOn=false`) へ復元した。`docs/notes/android.md` の末尾と復元証拠を参照。page scan の元の値は未取得のため、推測で反転していない。

### 08:19 JST：試験後の状態

08:16 の確認では uptime 3:20、最新の panic report は従来の 04:56 のまま。端末内の独立 fixture と既知の一時ファイル 39 件はローカルへ SHA 確認付きで保存後に削除した。受信済みファイルと trustcache は変更していない。`research/evidence/final-native-phase-health-and-owned-temp-inventory-20261031.txt`、`research/evidence/owned-final-device-cleanup-20261031.txt`。Android は非公開・Bluetooth OFF に復元後、利用者が許可した充電中の画面維持のみ 15 に再設定し、通常の wake / dismiss-keyguard API 後に showing=false / secure=false / Awake を確認した。iPhone は Contacts Only、AirQuick 自動読み込み有効。
