> この文書には当時の仮説・計画が含まれます。最新の実機結果は [実機検証](device-validation.md) を参照してください。

## 2026-10-31 07:51 JST の実機結果

## 08:13 JST：provider cache の実機再使用

453cd 版で同じ専用画面の 4 MiB ファイルを、取消→拒否→承認・送信完了と操作した。host item request は一度、各 transfer の send start は三度で、別 loader による再読み込みと Android の保存 SHA 一致を確認した。さらに「完了」で閉じた承認待ちを取消し、Android 側の取消と browser 停止を確認した。根拠は `research/evidence/session-cache-cancel-reject-send-trace-20261031.txt` と `research/evidence/4m-native-close-cancel-trace-20261031.txt`。旧版の同一画面再試行失敗の唯一の原因を確定したものではない。

受信の `NearbyError` 診断は固定 whitelist と段階 enum のみ出す。任意の error description、ファイル名、PIN、payload ID はログへ埋め込まない。未知の関連文字列は固定コードへ正規化し、実 bridge を使う host fixture で秘密文字列の非出力を確認した。


## 08:00 JST：統合後の追加修正

`AQNativeReceiverReplacementInstalled()` は全 hook の成功後にのみ YES となり、modern mode の受信 lifecycle はこの成功を確認してから QS を開始する。preflight／途中失敗では QS を開始しない。旧 stock 経路では管理済み inactive controller と AirDrop 内の unknown legacy node の送信を止め、未管理 controller は透過とした。全 private API の送信禁止を実装したものではない。

専用画面の host item-data request は session 内の一件を共有し、検証済み provider を同じ表示セッションで再利用する。staging と loader は各転送で新規に作成する。画面終了で cache と request epoch を無効化し、15 秒 timeout 後の旧 callback を新しい要求へ流用しない。host の cancel→retry、並行選択、非表示、遅延 callback の試験は通過。実機上の旧版の再試行失敗と、その原因・改善の実証は別に扱う。

Core 入口は空配列、remote host の file URL、複数 remote URL、file と Web URL の混在、HTTP(S) 以外の非 file URL を接続前に拒否する。manager の直接呼出と introduction 前でも同じ形状を確認し、非 file 要素を黙って省く処理をエラーへ変更した。modern loader 自体は引き続きローカル通常ファイルのみで、Web URL / arbitrary text の対応を追加したものではない。


`AIRQUICK_MODERN=1` の独立した実験版を実機へ導入し、純正の専用 AirDrop 画面の候補選択から Android へ 51 B のファイルを送信した。直前版の PIN 4917 と現行 `.deb` SHA-256 `5b31eb091b15d550f1f9ecf7cf97d173d18325ac8933e13506732ea8c6d536a4` の PIN 9959 の試験があり、現行版では純正画面の「送信済み」を確認した（`.build/icli-native-sent.png`、`research/evidence/modern-native-sent-ocr-20261031.txt`）。Android 側の別名ファイル `(1)` は 51 B、元ファイルと SHA-256 `7005f7154254555ff7ea408149f3e0ad44f0249ef5e4293b5b796e109c7abcea` が一致した（`research/evidence/modern-native-sent-android-digests-20261031.txt`）。送信 event は `research/evidence/modern-completion-device-trace-20261031.txt`、直前版は `research/evidence/modern-direct-accept-trace-20261031.txt` を参照。

現行版では sharingd の native receiver 置き換え hook `installed=1` と application-service start の抑止を観測した（`research/evidence/native-receiver-replacement-first-live-20261031.txt`）。現行版でも PIN 6128 を Android と純正 iPhone 受信画面で照合し、07:51:03 に `icli` で受諾した。iPhone に別名保存されたファイルは 51 B、SHA-256 `7005f7154254555ff7ea408149f3e0ad44f0249ef5e4293b5b796e109c7abcea` で一致し、Android 側は「送信しました」を表示した（`.build/icli-rx-final-pin.png`、`research/evidence/native-receiver-inbound-files-20261031.txt`、`research/evidence/native-receiver-inbound-android-sent-20261031.txt`）。ただし Android の Documents UI で選択された送信元は、予定した新規 fixture ではなく既存の 51 B 試験ファイルだった。新規 fixture での受信は未確認。受信公開は Everyone のみで、Contacts Only の Quick Share 連絡先認証は未実装。modern 機能は Makefile の既定値では無効で、明示的に `AIRQUICK_MODERN=1` を指定して試験した。自動読み込みは限定試験のため現在有効。

標準 AirDrop の受信経路を抑止する実験であるため、標準動作へ戻す際はアンインストール後に sharingd と AirDrop を再起動し、それぞれの再生成と動作を確認する。trustcache 全体を消去しない。panic の原因・再発防止、拒否・取消・切断を含む網羅動作と長時間安定性は未確認。以下の旧記録は当時の仮説・状態を示す。

# iOS 17 ネイティブ AirDrop UI 統合調査

## 結論と根拠の範囲

端末の Safari と sharingd の **実行時クラス・型情報／逆アセンブルの保存結果**に基づく候補であり、以下の注入・送受信はまだ実証していない。`research/evidence/native-selectors.jsonl` は空である。`research/evidence/share-ui.jsonl` は Safari の画面階層に `scene::SharingUI` のホストがあることを示すが、その中の描画主体・メソッド実行は示さない。sharingd 内にクラスがロードされていることも、当該 UI 経路でインスタンスが動作した証拠ではない。次の 2 経路を実機で区別してから最小フックを選ぶ。

1. 共有シートの候補行：`SDShareSheetAirDropController`（sharingd のクラス一覧）。
2. 専用 AirDrop 画面：`SFAirDropBrowser` → `SFAirDropActivityViewController` の候補（後者も sharingd クラス一覧上に存在）。Safari の実行時メタデータで browser/node の署名は観測済みだが、この UI の実行主体は未確認。

Quick Share の通信、発見・転送 ID 管理、受信処理を sharingd にまとめる案は IPC が少なく実装が小さい。ただし shared framework 読み込み、プロセス権限、ネットワーク、sandbox と daemon 再起動後の再登録を確認するまで前提にしない。`NSNotificationCenter.defaultCenter` はプロセス内であり、Safari や SharingUI に渡る IPC ではない。

## 候補 1: 共有シートの discovery と送信

`research/evidence/sharingd-classes.json` に存在するセレクタ：

- `SDShareSheetAirDropController`: `initWithSessionID:queue:`, `activateWithBundleID:`, `invalidate`, `availableNodes`, `setAvailableNodes:`, `availableNodesChangedHandler`, `setAvailableNodesChangedHandler:`, `send:to:itemPreviewData:requestSource:`, `cancelCurrentSend`, `transferUpdateChangedHandler`, `setTransferUpdateChangedHandler:`。
- `DaemoniOSLibrary.ShareSheetAirDropNode`: `init`, `setNodeIdentifier:`, `setEndpointUUID:`, `setDisplayName:`, `setRealName:`, `setModel:`, `setDisabled:`, `setSuggestion:`, `setContactIdentifier:`, `setTransportBundleID:` 等。
- `SDShareSheetAirDropTransferUpdate`: `initWithSessionID:realName:`, `setState:`, `setProgress:`。

`research/evidence/controller-metadata.jsonl` により、`send:to:itemPreviewData:requestSource:` は `v48@0:8@16@24@32@40`、`setAvailableNodes:` は `v24@0:8@16`、両 handler setter は `v24@0:8@?16`、`setState:` は `v24@0:8q16`、`setProgress:` は `v24@0:8d16` と確認。block 内引数、キュー、state の意味は実機トレースが必要。適当な `objc_msgSend` 宣言や推測 enum で呼ばない。

実装仮説：切り替えが Quick Share の間だけ controller の有効期間に `AQNearbyBridge.startDiscovery` を開始し、`AQDevicesChanged` の完全なデバイス一覧から安定した node を管理する。各 Quick Share ID と NSUUID、表示名を対応付け、追加・削除ごとに controller の観測済み通知経路を使って候補配列を更新する。差分配列と block の引数がわかるまでは `setAvailableNodes:` が通知するかも未確定。切り替え OFF、`invalidate` 時に探索を停止し、共有シート消滅後の callback と古い node を破棄する。AirDrop を残すか置き換えるかは明示切り替えに従い、通常 AirDrop の配列と参照寿命を壊さない。

選択イベントの `send:to:itemPreviewData:requestSource:` を確認し、対象 node のみ元処理を横取りし、通常 node は必ず原処理へ渡す。`items` の実体と sandbox extension／provider の有効期間を追跡し、URL が読める期間に処理する。読めない／URL 以外のものは成功扱いしない。`AQNearbyBridge.sendToDevice:urls:identifier:` には **Quick Share の device ID、読める file URL 配列、固有の transfer ID** を渡す。node UUID／session ID／transfer ID を混同しない。画面キャンセルは該当 transfer ID を `cancelTransfer:` に渡し、接続中も転送中も二重完了しないようにする。

`AQTransferChanged` の outgoing 値は現行 Swift ソース上 `connecting`, `waiting`（PIN 付き）, `sending`（`progress` 任意）, `finished`（1.0）, `failed`（error）, `cancelled`。`SDShareSheetAirDropTransferUpdate` に変換する**値と通知手順は未解明**。本物の AirDrop で接続・承認待ち・進行・完了・拒否・キャンセル・切断を各々トレースし、state 数値、progress 単位、sessionID / realName の一致条件、handler のシグネチャを確定する。見た目だけ完了にしない。PIN 確認の表示先も未確定で、認証情報を隠して自動承認しない。

## 候補 2: 専用 AirDrop 画面

`research/evidence/safari-metadata.jsonl` で `SFAirDropBrowser` の `people` (`@16@0:8`)、`batchDelegate` (`@16@0:8`)、`start` / `stop` (`v16@0:8`)、`setBatchDelegate:` (`v24@0:8@16`) を取得。`research/evidence/native-disassembly.jsonl` に `SFAirDropBrowserBatchDelegate -browserDidUpdatePeople:` (`v24@0:8@16`)。`safari-selectors.jsonl` の `updateDiscoveredPeople` は SFNode を `nodeWithSFNode:` で node 化し、UUID 作成・差分計算・複数の delegate callback（`browserDidUpdatePeople:` を含む）を呼ぶ命令列を示す。

`SFAirDropNode` の `init`, `setDisplayName:`, `setRealName:`, `setNodeIdentifier:`, `setEndpointUUID:`, `setModel:`, `setUnknown:`, `setDisabled:` が存在。`nodeIdentifier` / `endpointUUID` ivar は `NSUUID`。送信候補メソッドは `startSendForBundleID:sessionID:items:description:previewImage:fromShareSheet:` = `v60@0:8@16@24@32@40^{CGImage=}48B56`、取り消しは `cancelSend` = `v16@0:8`。`handleOperationCallback:event:withResults:` = `v40@0:8^{__SFOperation=}16q24@32` だがイベント値や payload の意味は未検証。

仮説として偽 node を `people` の更新経路に含め、上記の送信入口で Quick Share node だけ置換できる。ただし `init` のみの node に裏の SFNode がない場合の UI、同値性、nil 安全性は未知。`_people` を直接書くと差分処理や複数 delegate と不整合になるため、安定 node／削除処理も含め実際の呼出順と UI 更新を追ってから実装する。専用画面が別プロセスなら sharingd 側だけでは届かない可能性がある。

## 受信 UI と実ファイル

`sharingd-classes.json` には `SDAirDropTransferManager` の `askEventForRecordID:withResults:`, `progressEventForRecordID:withResults:`, `cancelEventForRecordID:withResults:`, `errorEventForRecordID:withResults:`, `finishedEventForRecordID:withResults:`, `notifyObserversOfUpdatedTransfer:`, `transferUserResponseUpdated:` と、`DaemoniOSLibrary.AirDropUISessionClient` の `acceptWasRequestedForTransferIdentifier:`, `cancellationWasRequestedForTransferIdentifier:`, `closeWasRequestedForTransferIdentifier:` がある。これらの存在は、合成イベントが実際に受信画面に到達することも、応答に結び付くことも証明しない。

受信経路の計画：`AQTransferChanged` の incoming `consent`（ID、PIN、deviceName、files の name/size/mimeType）を、実 AirDrop の ask 実測と同じ transfer record と情報に変換して既存 UI の承認・拒否を出す。対応する承認／拒否だけ `respondToTransfer:accept:destination:`、中止は `cancelTransfer:` に返し、PIN を利用者が照合できることも確認する。入力情報は未信頼として名前、サイズ、保存先、ディスク容量を検証し、受信終了前のファイルを公開しない。完了通知後は現行 `urls` と実ファイルを native の完了経路に渡し、受信元と結果を対応付ける。`AQNearbyBridge` の確認時点では incoming の consent と finished/failed しか公開しておらず、転送中の aggregate progress と拒否／取消の明示的状態通知はなかった。並行変更があるため現行ソースを確認する。`InboundNearbyConnection.swift` は各ファイルの `Progress` を更新しているが、UI へ渡す仕組みが必要。

`research/evidence/constants.jsonl` で読み出せた値は `SessionID`, `Files`, `FileName`, `Items`, `SenderID`, `SenderComputerName`, `TotalBytes`, `BytesCopied`, `Error`, `DestinationURL`。キーの存在は必須フィールド、期待型、enum を示さない。`send-keys.jsonl` は `TransferUpdated`, `TransferProgress`, `SessionID` を解決したが、残り 2 キーと state 数値は未確定。`send-status.jsonl` の送信側逆アセンブルは内部 `NSNotificationCenter` に４要素の dictionary を post していることを示すだけで、これを UI に直接 post すれば動作する証拠はない。

## 次の実機確認と完了条件

1. 実 AirDrop でどのプロセス・インスタンス・queue の controller と UI が動くか、selector、引数型、発見・選択・停止の順序を観測する。対象外のプロセスへ注入しない。
2. 送信側の callback と画面 state を記録し、node ID と session／transfer ID の対応を明らかにする。OS 17.0 の型・値を検証してからフックする。
3. 受信の ask → 承認／拒否 → progress → 完了／エラー → open と取消を実測し、必要な情報・通知経路・応答ルートを確定する。
4. 切り替え ON/OFF と画面を閉じた後の発見停止、デバイス消失、キャンセル競合、daemon 再起動、AirDrop 復帰を確認する。
5. Android 標準 Quick Share と双方向に、実ファイルの中身・サイズ・SHA-256、拒否・取消・切断を検証する。発見だけ、UI だけ、コンパイルだけでは完了ではない。

## 追加の静的命令列（2026-10-31）

`research/evidence/receive-probe.jsonl` には sharingd で取得したメソッド型および命令列を記録した。`askEventForRecordID:withResults:` は `SFAirDropTransfer` を生成し、情報更新・handler 選択・KVO 登録の後、分岐により state 1 の設定や handler 不在エラーになる。`progressEventForRecordID:withResults:` は条件付きで state 2、`finishedEventForRecordID:withResults:` は state 4、cancel は state 3/failure 1、error は state 9/failure 1 に到達する。これらは命令列からの分岐限定の値であり、Quick Share 向けに実際に利用できると実証した値ではない。

`transferUserResponseUpdated:` は response 0〜3 を jump table により振り分け、accepting / canceling delegate に到達する経路を含むが、対応する response 値は未確定。Quick Share の ID だけを区別し、元の AirDrop delegate への誤配送を防ぐ設計が必要。ask は永続スナップショットも作成するため、実機への合成テストでは失敗時 cleanup や daemon 復帰を考慮する。`SFAirDropTransferMetaData.initWithInformation:` が存在するが、必須キー・型は未解明。

追加調査の `receive-fields.js` で未確認ポインタを ObjC オブジェクトとして評価した際に Frida 接続が閉じた。結果 `receive-fields.jsonl` は部分的で、sharingd 再起動・影響は未確認。スクリプトから不明ポインタのオブジェクト評価を削除したが、修正版は未実行。

### AirDrop baseline 試行

Mac の Finder で `.build/airdrop-baseline/airquick-baseline.txt`（33 bytes、SHA-256 `25838e8a12f19825d5f8dc6ff026211334af51b977bb7dba18d2db83f494ffd9`）を AirDrop 候補一覧の「yyyywaiwaiのiPhone」へ送信した。Finder は「送信済み」を表示したが、その名前と対象 USB iPhone との対応、受信ファイルの実物やハッシュは確認していない。`receive-trace.jsonl` には trace-ready のみで ask / response は記録されなかった。これだけではメソッドが呼ばれないことも、受信画面の仕様も判断できない。受動トレースのプロセスは終了した。

`receive-jumptable.jsonl` の `transferUserResponseUpdated:` のジャンプテーブルおよび前述の逆アセンブルを照合すると、response 1 は accepting delegate に、2 は canceling delegate に到達する。0 と 3 は別経路を通る。これは静的解析であり、実ユーザー操作での対応は未確認。`receive-fields-safe.jsonl` は命令・型情報の追加取得であり、辞書の必須入力やネイティブ画面の動作を示していない。

### CRK 受信候補と試作

`research/evidence/receive-crk-object.jsonl` は、架空パスの URL から `CRKConcreteSharingAirDropTransfer` が `AutoAccept = 0`, `HideProgress = 0`, `BundleID`, `SenderCompositeName`, `ItemsDescription`, `Files`（`FileName`, `FileType`）を作ることを記録する。constructor は classroom manager を activate するため、辞書取得だけでも XPC 接続を伴う。試行では転送状態の更新は呼ばず、最後に invalidate した。

`receive-classroom-state.jsonl` と `receive-classroom-disasm.jsonl` の静的照合では、`updateTransferWithIdentifier:withState:information:completionHandler:` の入力 1 は ask、2 は progress、3 は cancel、4 は error、5 は finished の各内部イベントに分岐する。completion 呼出時には BOOL、destination、error の順にレジスタを渡す命令がある。`receive-update-symbols.jsonl` は `Items`, `Error`, `TotalBytes`, `BytesCopied` の定数シンボルを特定した。

`Sources/AirQuickTweak/AQReceiving.mm` はこの経路の**未実機検証の試作**。`AQStartReceiving()` は呼出側から明示的に呼ばれるまで動かない。AutoAccept を無効とし、native ID の一致した受諾と destination の双方を待ってから Quick Share 側に承諾を返す。PIN は sender と description に含めるが、どちらが受信画面に表示されるか、受諾時に十分確認できるかは未確認。ホスト mock の入出力検証とビルドの成功は、native UI が表示されることや Android との転送成功を証明しない。

### 受信公開設定との連動

`Sources/AirQuickTweak/AQLifecycle.mm` は sharingd にロードされた後、CFPreferences の `com.apple.sharingd` ドメインを同期し、`DiscoverableMode` をメインキューで約 2 秒ごとに読み、値が `Everyone` かつ bridge クラスが存在するときのみ Quick Share の受信を開始する。`Off`、`Contacts Only`、設定欠落・破損では停止する。連絡先の本人確認を実装していないため `Contacts Only` では公開しない。純正 UI の自動期限切れがこの plist に反映されれば次の読み取りで停止するが、設定変更・期限切れの実機検証は未実施。直接ファイル読み取りは sandbox 内で nil を返したため廃止した。CFPreferences のドメインが対象 sharingd から読めるかも未確認。これは純正 AirDrop の設定を読み取るだけであり、新しい切替 UI は追加しない。mock テストは 3 モードと欠落、重複・クラス不在による開始停止の挙動を検証した。

### 現行ソースの不変条件とローカルテスト

- `AQLifecycle.mm` の constructor は `sharingd` 以外のプロセスでタイマーを開始しない。モード変更は同一メインキューで適用し、設定がない場合も公開しない。
- `AQReceiving.mm` は native ID 照合済みの利用者承諾と native destination が揃うまで Quick Share 側を承諾しない。CRK は `AutoAccept=NO` で構築する。
- ファイル名・数値の妥当性を確認する。受諾前の progress は反映せず、finished は承諾後かつ予定数と同じ file URL の場合だけ成功扱いにする。不正な完了は相手への拒否・取消と native error とする。
- user rejection は classroom cancel、その他の失敗は classroom error として扱う。無効化後の native 表示残存と、送信相手との切断動作は実機未確認。
- これらはソースとホスト mock の性質であり、インストールされた package に最新変更が含まれるかは package を別途確認する。

ローカル mock の実行（macOS、プロジェクトルート）：

```sh
clang++ -std=c++17 -DAQ_RECEIVING_TEST -fobjc-arc -fblocks -framework Foundation Sources/AirQuickTweak/AQReceiving.mm tests/AQReceiving/main.mm -o /tmp/airquick-receiving-test && /tmp/airquick-receiving-test
clang++ -std=c++17 -fobjc-arc -fblocks -framework Foundation tests/AQLifecycle/main.mm -o /tmp/airquick-lifecycle-test && /tmp/airquick-lifecycle-test
```

### 同一プロセスの classroom server への切り替え

実機で CRK クライアントの ask がサーバーに到達せず、純正受信 UI の起動も確認できなかったため、受信試作は `SDAirDropClassroomTransferManager` の init / activate 時に対象 server を捕捉し、同 manager の `dispatchQueue` 上で update を直接呼ぶよう変更した。CRK は転送 ID と情報辞書の生成に使用する。server の accept / cancel は元実装を実行したうえで AQ 自身の native ID のみに橋渡しし、通常の AirDrop の経路は変更しない。server が捕捉できない場合は転送を中止する。コードの native UI・実機転送は未確認である。

変更後の受信 mock は `AQ_RECEIVING_TEST` が必要。

```sh
clang++ -std=c++17 -DAQ_RECEIVING_TEST -fobjc-arc -fblocks -framework Foundation Sources/AirQuickTweak/AQReceiving.mm tests/AQReceiving/main.mm -o /tmp/airquick-receiving-test && /tmp/airquick-receiving-test
```

### AskRequest の必須情報

`receive-askrequest-keys.jsonl` と `receive-askrequest-callmap.jsonl` の静的照合で、modern `SFAirDropReceive.AskRequest` は `BundleID` を型付き必須値として読むことを確認した。Files の個々の `FileName` と `FileType` も必須であり、CRK の架空 URL による辞書生成でこの 2 値を確認済み。実際の送信元 BundleID は不明だが、ファイル受信先として端末で存在を確認した `com.apple.DocumentsApp` を CRK の `bundleID` に設定した。`sourceBundleID` は指定しない。この設定による実機 UI、Files への import および自動オープンは未確認であり、Photos への自動取り込みには対応していない。

### BundleID 修正後の実機観測

`receive-handler-parse-trace-bundle.jsonl` には、Android 側の送信に伴う ask parser 呼び出しと、parser 終了時の Swift error register `x21 = 0` が記録された。呼び出し側の静的 error 分岐との照合では parser が正常に戻ったと推定される。`native-receive-8102-ui.jsonl` は `AirDropUI.SecureWindow` と `AirDropUI.AirDropPlatter` の存在を記録しており、純正 UI プロセスの起動を示す。画面上で PIN や承認ボタンを利用できたことを、この記録だけからは主張できない。

同一試行の `android-to-ios-bundlefix-events.jsonl` には 51 バイトのファイルに対する consent イベントの後、`Transfer interrupted` の failed が記録された。`native-receive-8102-accept.jsonl` の `acceptedAction: false` はその操作試行で受諾アクションが成立しなかったことを示す。受信完了、保存ファイル、内容と SHA-256 の一致は未確認である。

### 受信拒否原因の診断

受信の中断・拒否経路を区別するため、AQUpdate のエラーと destination 不正、AirQuick 自身の native accept / cancel に限り診断ログを追加した。転送 UUID、状態、結果、error domain/code、destination のクラス名、cancel reason のみを出し、ファイル名・PIN・URL は記録しない。ホスト mock で update 失敗および destination 不在が拒否に至ることを確認した。原因特定には対象端末での次の操作とログの照合が必要。

### callback 直接テストのキュー調査

`native-accept-guarded.jsonl` で現行 iOS 17.0 `sharingd` の `AirDropUISessionClient.acceptWasRequestedForTransferIdentifier:` を executable range 内の image offset `0x3686a8` と確認し、`/usr/libexec/sharingd` の取得コピー（SHA-256 `c4c0bc87ef12e3cb416416020e9f69af6cfca9da3873859d329771080fcc6b43`、UUID `F75B938A-B135-337C-A4FF-A462EB25D096`）をオフライン解析した。selector は内部 helper を通じ delegate の callback を同期呼出しするため、内部で指定 queue へ切り替わるとは見なせない。`native-accept-ivar-layout.jsonl` と `native-accept-queue-layout.jsonl` では、queue の ivar offset が 8 であり、観測時の client 1 個の queue が `OS_dispatch_queue_serial` の isa に一致した。

`research/probes/frida/accept-native-callback.js` はテスト専用で、初期値のままでは実行を拒否する。実行者が同一試行の純正 banner の目視証拠、core/native ID、PIN、51 bytes のファイル名、client/queue pointer を設定した場合に限り、実行時の一致と期限を検査し、当該 serial queue で callback を一度呼ぶ。callback の直接呼出しは実際の UI ボタン操作の証明にはならない。筆者はこの callback を実行していない。

## iOS 17 専用画面：選択から送信までの境界（オフライン、2026-10-31）

対象は実機から取得済みの `.build/native/AirDrop`（SHA-256 `87635fff0e1e2f91de16c7eae17706c40bf0f82b78ac21e21607afa60af5f663`）と同じ iOS 17.0 21A329 の DeviceSupport 内 Sharing／ShareSheet。アドレスはバイナリの unslid 仮想アドレス。`xcrun llvm-objdump --macho --disassemble` と `xcrun dyld_info -fixups` の静的照合であり、実行時の呼出順・queue・引数値を実測したものではない。LLVM の一部 ObjC message コメントはセレクターを誤認するため、selector reference の fixup と `otool -oV` を優先した。

1. 選択された UUID は Swift picker の `endpoint(for: Foundation.UUID) -> Network.NWEndpoint?`（AirDrop の auth GOT `0x10003c0a0`、呼出 `0x1000125b8`）に渡される。存在する endpoint の分岐 `0x100012908` 以降は `0x10002d07c` を 2 回、`0x10002d0e8` を 1 回呼ぶ。各 helper はそれぞれ `nw_endpoint_get_device_name`、`nw_endpoint_get_contact_id` を使う。`0x1000243d8–0x1000243f0` は `SFShareSheetRecipient initWithRealName:displayName:formattedHandles:contactIdentifier:` を呼ぶ。ここに UUID は渡されない。contact ID を独自マーキングする案は、連絡先分類や個人情報照会に影響する可能性があり未検証。
2. `0x1000129d8–0x1000129f4` で delegate の `airDropViewServiceWillStartTransferToRecipient:` を呼んだ**後**も `0x100012a98` 以降の処理、`0x100012d40–0x100012d4c` の picker `decorate(_:with:)`（auth GOT `0x10003c098`）、`0x100012dec–0x100012e40` の Swift オブジェクト／タスク作成が続く。通知 selector は戻り値を判断しないため、その hook だけでネイティブ送信を止められる根拠はない。通知自体を削るとホストへの通知契約も損なう。
3. `0x100023c80–0x100023cb8` は `AirDropExtensionActivity` を構築し `itemDataRequest` を取得、`0x100023d94–0x100023dac` は delegate に `airDropViewServiceRequestingSharedItemsWithDataRequest:completionHandler:` を渡し、Swift continuation で応答を待つ。navigation controller の ObjC forwarding 側にも同 selector の呼出 `0x100029240–0x100029250` がある。完了 block の ObjC 引数は `UISUIActivityExtensionItemData *` のため、**元の completion に同じ値を一度だけ転送する観測 hook** は候補となるが、対象選択との相関、キャッシュ・先行取得、block 型・呼出キューは未確認。item data を横取りして nil を返すと本来の共有や別選択も壊し得るため採用しない。
4. 別の async 処理 `0x100018294–0x1000182dc` は `extensionItems` を取得し `NSExtensionItem` 群へ変換、`0x100018328–0x1000183a0` は各 item の `attachments` を読み `NSItemProvider` 群へ変換する（selector ref `0x100042808` → `attachments`）。`0x1000185a8` の失敗ログは extension item data または送信元 bundle ID がない場合を示す。provider は即座に読める file URL 配列とは限らず、security scope／非同期ロード／temporary URL の寿命を維持する必要がある。`AirDropExtensionActivity._activateSecurityScopedResourcesForExtensionItems:` の存在は scope を保持済みである証明にはならない。
5. Swift の最終送信は chained fixup auth GOT `0x10003c250`、async function pointer `0x10003cd80` の `SFAirDropClient.send(_: [Foundation.URL], to: Foundation.UUID, itemPreviewData: Foundation.Data?, requestSource: String?, onlyExchange: Bool) async throws -> SFXPCProgressTask<...>`。`0x100019564–0x100019610` はこの async function pointer の task frame を確保し、`0x10002dd10` へ tail branch する。これは selected UUID と URL 配列を一つの実送信 API に渡す強い静的証拠だが Swift async ABI であり ObjC message hook ではない。`cancelTransfer` も async Swift API（auth GOT `0x10003c240`）。

**現時点の結論：** ObjC の recipient 通知と item-data completion は受動的な診断地点で、対象 UUID の一意な対応とネイティブ送信抑止を同時に満たす ObjC gateway はまだ特定できていない。`SFAirDropNode.startSend...` と旧 `AirDropBrowserViewController` の selector は現行専用画面の実体である証拠がない。`SFAirDropClient.send` の Swift async hook／XPC reply の偽装、既存 item-data completion を nil に差し替える処置は、task continuation・PAC・元の AirDrop・併行送信を壊す可能性があり根拠不足。最小実装の判断には、停止境界・UUID と対象の相関・有効な項目の寿命・キャンセル・失敗／進捗通知を合わせた独立 fixture が必要。実機は panic 後のため、この分析で再起動、注入、送信、デバイスアクセスは行っていない。

### UUID ごとの同期選択ゲート候補と ABI fixture

`0x100011960–0x100011964` は選択 UUID の値領域を x0、`AirDropDiscoveryViewController` を x20 に置き `0x100012058` を呼ぶ。同関数は prologue `0x10001207c` で x0 を保存し、`0x10001236c` で x20 を保存して、その UUID による転送管理辞書の照会、picker の `endpoint(for:)`、recipient 通知、表示デコレーション、送信 task 構築へ進む。戻り値は呼出元で使われない。`0x100016d18–0x100016d20` に同関数への別の呼出もあり、その発火条件は未確定である。したがって関数入口は UUID を用いた分岐の**候補**だが、この関数が全送信経路を網羅することは示されていない。

`research/probes/abi/modern-selection-abi.sh` は端末を使わず、現在の iOS SDK で Swift の `NSObject` extension `UUID` 引数と Objective-C の `__attribute__((swiftcall))`／`swift_context` fixture を arm64e 向けにコンパイルする。生成 IR では Swift が `swiftcc ... (ptr noalias, ptr swiftself)`、ObjC が `swiftcc ... (ptr, ptr swiftself)`。生成アセンブリの replacement は x0 を保存し、x20 の context を受け取り、元処理への分岐で x0 と x20 を復元する。これは**使用中のコンパイラによるコンパイル結果だけ**で、当該 iOS 17 実機の private 関数 prototype、UUID のメモリ layout、ownership、actor、PAC、branch target 同定、引数以外の状態を保証しない。iOS 17 用の完全に同じコンパイラ・SDK でもない。

最小案は、版と実行バイナリを厳密に識別したうえで同期入口に Swift calling convention に一致する replacement を設け、保持された対象 UUID のみ元関数を呼ばず、他の UUID は元関数にそのまま渡すこと。ただし対象値の 16-byte 表現、両 callsite、エントリ命令および hook PAC を独立に検証し、他の AirDrop 経路・一時的な候補変更で誤判定しないことが前提。UIDevice を用いた試験は行っていない。既知 Quick Share の処理を単に return するだけでは共有アイテムの取得、native UI の状態更新、host callback、PIN、progress、cancel、再選択の処理は実装されない。特に `existingItemDataTask` は `0x100019e54–0x100019e60` で確認され、非 nil なら既存 Swift task を retain し、nil なら `0x100019edc–0x100019fa0` で task を構築して保持する。選択時に ObjC の item-data request completion が必ず新たに呼ばれるとは限らない。元の request の completion を観測し既存 item data の可用性・寿命を検証するか、正しい host request と同期させることが必要で、現段階では有効な URL を取得できる最小 hook を断定できない。

アイテムの明示 request 再利用候補について、`0x100023c80–0x100023cb8` は `AirDropExtensionActivity` を new、`setMaxPreviews:3`、`itemDataRequest` を順に呼ぶ。`AirDropExtensionActivity -itemDataRequest`（`0x10000ddd8–0x10000de24`）は `ss_activityTypeToReportToHost`、`ss_activitySpecificExtensionItemDataRequestInfo` を読み、`+[UISUIActivityExtensionItemDataRequest requestForActivity:activityType:activitySpecificMetadata:]` で request を作る（selector refs の fixup を照合）。navigation controller の `airDropViewServiceRequestingSharedItemsWithDataRequest:completionHandler:` は `0x100029240–0x100029250` で host に転送する。これはネイティブと同じ request を組み立てる候補であるが、入口で実際に navigation controller や host が生きていること、二重 request、completion の queue と寿命、file provider のアクセス延長および XPC sandbox extension は未検証。host に準備がなければ nil・failure を扱い、実機で成功したと扱わない。

### hardened 診断版の cold-start 実機一例（2026-10-31）

`research/evidence/icli-cold-start-syslog-20261031.txt` の sharingd PID 1268 では、05:34:49 JST に受信 hook の class が存在、05:34:50 に server init を捕捉、05:34:51 に server activate と受信 mode 有効化、05:35:43 に consent・CRK クラス／metadata 有効・native 生成成功・server／queue 存在の順に観測された。少なくともこの cold-start 試行では server 未捕捉による即時 cancel は起きていない。先行 PIN 8735 試行の失敗原因はログが不足し未確定であり、この一例をもって cold-start 全体の再現性を保証するものではない。

親担当が純正 banner 上の PIN 1243 と Android を照合し、`icli` 画面タップで受諾した後、Android は送信済みと表示した（`research/evidence/icli-accept-1243.txt`, `research/evidence/android-sent-51b-ui.txt`）。`research/evidence/android-source-51b-digest-20261031.txt` と `research/evidence/ios-received-android-digest-20261031.txt` の SHA-256 は双方 `7005f7154254555ff7ea408149f3e0ad44f0249ef5e4293b5b796e109c7abcea`、iPhone 側には受信ファイルの内容が記録されている。Android 原本は 51 bytes。iPhone 側の `stat` はエラーとなっており受信側サイズの独立測定は未記録。iPhone の保存先は iCloud Drive の Downloads であり、同期され得る。受信済みファイルを削除・移動していない。

静的依存の確認では対象 sharingd（UUID `F75B938A-B135-337C-A4FF-A462EB25D096`）は ClassroomKit を `LC_LOAD_DYLIB` で直接参照し、同 framework は `CRKConcreteSharingAirDropTransfer` class symbol を含む。過去 probe の実験的 CRK 生成などは状態を変え得るが、今回の成功には Frida を用いていない。さらに多数試行、拒否・cancel・切断・有効期限、長時間負荷の検証は残る。

## 共有シートの進捗単位と取消経路（iOS 17、オフライン）

`.build/native/sharingd` と iOS 17.0 21A329 DeviceSupport の ShareSheet.framework を静的に解析。アドレスは unslid。`SDShareSheetAirDropTransferUpdate` の state と、画面へ渡す `SFAirDropTransferChange` の state は**別の値域**。

- sharingd `SDShareSheetSlotManager -handleAirDropTransferUpdated:` `0x100153b94–0x100153c08` は update の sessionID / realName / state / progress を読み、`sendAirDropUpdateForSessionWithID:realName:status:progress:` へそのまま渡す（selector ref を fixup で照合）。入力 state は `3` または `11` が Waiting、`7` が Sending、`9` が Sent、`10` が Failed、`4` が Declined、`15` が Converting。`0x1001541e4–0x100154210` の `state - 4` を基点に、jump table `0x100154628` の符号付き 32-bit offset を `0x100154208` に加え、各 `*_TEXT` と出力 state を確認した。入力 5、6、8 は上記の状態分岐ではなく空表示の共通経路に落ちる。state 0–2 等を未確認の意味で命名しない。
- `SFAirDropTransferChange` への変換は Waiting → 2、Sending → 3、Sent → 4、Declined → 5、Failed → 6（`0x100153e98`、`0x1001544bc`、`0x1001543fc`、`0x1001542f0`、`0x1001545a0`）。これは source update 側の値ではない。進捗 double は `0x10015412c` で変換なしで init に渡る。
- ShareSheet `-[UIActivityContentViewController _configureAirDropCell:withChange:]` の `0x1a3721c0c–0x1a3721c28` は `change.progress` を **100.0 で除算**してセル `setProgress:animated:` に渡す。Core の 0..1 を入力すると画面は 0..1% である。送信中は有限かつ 0..1 の core 進捗を clamp し 100 倍して渡し、finished は 100 が必要。NaN と無限値を clamp の前に拒否する。ShareSheet の `0x1a3742758–0x1a37427a4` は change.state 2 の開始通知と 4 の成功終了通知を明示する。
- 通常の共有候補を再タップすると `SDShareSheetSlotManager -_handleSelectedNode:session:` `0x10015d8e8–0x10015d910` は session の `cancelAirDropForNode:` を呼ぶ。`SDShareSheetSession -cancelAirDropForNode:` `0x10014fe94–0x10014fed0` は `SFAirDropNode` なら node の `cancelSend`、その他なら controller の `cancelCurrentSend`。Quick Share 候補を SFAirDropNode として渡している現在の経路では controller hook の AQCancel を経由しない。純正 node は QS の送信 operation を持たないため QS 独自の取り消し処理が必要。node の QS identity と該当 controller/session を明確に紐付け、通常 node は必ず元実装に渡す。
- 同じ再タップ分岐は cancellation 後の `0x10015ddb0–0x10015de3c` で `SFAirDropTransferChange initWithProxyIdentifier:progress:displayName:status:state:` に progress 0、status nil、**output state 5** を渡し `notifySession:withAirDropTransferChange:`、`setFiredImpactHaptic:NO`、`setTransferActive:NO`、`setLastTransferEvent:4` を行う。よってこの特定の純正 UI 再タップ経路では、QS 側から重ねて Waiting update を出す必要はない。ただし UI を通らない取消・無効化時にはこの分岐が走ると断定できない。`SDShareSheetAirDropTransferUpdate` 側の cancellation enum とそれらの UI cleanup は別途検証する。

### 選択ゲート・item data の未有効化 fixture

`Sources/AirQuickTweak/AQModernSelection.mm` は明示呼出し専用で constructor を持たない。実行イメージの path、arm64e、Mach-O UUID `D8D4C48B-7D0D-37C8-9CF2-6DF8553FE610`、executable `__TEXT` 範囲、および `0x12058` の先頭 32 bytes を照合する。同期 entry の `swiftcall` replacement は discovery の同期 snapshot が認識する UUID を消費し、消失済み tombstone も純正送信に渡さない。未登録 UUID は trampoline に渡す。handler は選択元のスレッドで同期実行される。対応の有効性は実送信時にも検査が必要。

`AQModernRequestItemData` は main thread 上で `navigationController` の該当 selector の signature を検査し、実装が存在するときだけネイティブと同じ activity／request を作成して completion を最大 1 回 main queue に配送する。正しい navigation ownership、二重 request の許容、実際の completion 引数・返答保証は未確認。provider 取り込み、security scope、時間切れ・破棄、転送本体、純正 UI の進捗・取消は未実装。成功の返値は request の呼出しを示すのみで、アイテム取得・転送の成功を示さない。

host mock `tests/tweak/AQModernSelectionTests.mm` で identity／tombstone／未知 UUID、イメージ guard、request selector と completion の一回性を検査し、iOS 17 arm64e 向けに source の compile-only を行った。ホスト試験は実機 Swift ABI、Foundation.UUID layout、arm64e pointer authentication、両 callsite の意味、MSHookFunction の動作を検証しない。特に hook が変更を適用したのに trampoline を返さない場合、未知 UUID も元処理に戻せず fail-closed となり、通常の AirDrop を損なう可能性がある。trampoline 公開と競合する実装の停止・ロックの安全性も未確認。必要な送信・UI 経路および hook の検証がすべて完了するまで install を呼ばず、discovery の selection-ready を NO に保つ。

## 専用画面の sharingd XPC 境界の追加調査（オフライン、2026-10-31）

対象は `.build/native/sharingd`（SHA-256 `c4c0bc87ef12e3cb416416020e9f69af6cfca9da3873859d329771080fcc6b43`）と、DeviceSupport の iOS 17.0 21A329 `Sharing.framework/Sharing`（`e2d4d4733061b2ae97f7ac355250b0b56029aa8e013cda0ed46eb109cfa4b6ad`）。`SharingXPCServices.framework/SharingXPCServices`（`8ab134b75a0028145d07b173514732e1a4698277aded97703bef74e559f806fa`）は手元のイメージでは `__text` が 0 bytes、バージョン symbol のみで実装根拠に使えない。端末アクセス・実行時フック・送信は行っていない。

### Objective-C XPC 入口

`research/evidence/sharingd-classes.json` は sharingd 内に `_TtGCC7Sharing13SFXPCListener16ClientConnectionC16DaemoniOSLibrary16SDAirDropService__` と、次の ObjC selector があることを記録している。

```objc
- (void)invoke:(SFXPCInvocation *)invocation
 parametersData:(NSData *)parameters
 parametersAsyncSequenceContainer:(id)sequences
 parametersBlocksContainer:(id)blocks
           sync:(BOOL)sync
     completion:(void (^)(NSData *, id, id, id))completion;
```

`Sharing` の `__INSTANCE_METHODS__TtCC7Sharing13SFXPCListener16ClientConnection`（`0x1d9676498`）の該当 entry は selector と encoding `v60@0:8@16@24@32@40B48@?52` を指す。同イメージの詳細 encoding は 2 container がそれぞれ `_SFXPCAsyncSequenceContainerProtocol` と `_SFXPCBlockContainerProtocol`、completion が `(NSData *, _SFXPCAsyncSequenceContainerProtocol *, _SFXPCBlockContainerProtocol *, _SFXPCError *)` であることを示す。詳細 encoding と method entry の対応は型列の照合であり、実行中の argument／selector dispatch は未実測。entry の IMP は `0x1a73b049c`、`0x1a73b0570` で Swift helper `0x1a73ae240` に引数を渡す。イメージは shared-cache 抽出版のため、表示アドレスは unslid 値。

`SFAirDropInvocationsSend` と `Sharing.SFAirDropInvocations.Cancel` は `SFXPCInvocation` 派生 class として同イメージにある。したがって invocation class と service listener を限定した ObjC 観測点は候補になる。ただしこの selector は複数 invocation の共通入口であり、Send であることだけでは Quick Share 対象であることを識別できない。通常 AirDrop や他 invocation は元実装に引数・completion を変更せず渡す必要がある。初期化や構築を行う根拠にはならない。

### Send / Cancel と progress の型

`__swift5_assocty` の Send conformance record `0x1a745ee20` は `Parameters` → typeref `0x1a74502c6`（`SFAirDropSend.Request`）、`Response` → `0x1a74509f4`（`SFXPCProgressTask<SFAirDropSend.Transfer, SFAirDropSend.Transfer>`）を示す。隣の Cancel record `0x1a745ee40` は Parameters が `SFAirDrop.TransferIdentifier`、Response が `VoidResponse`。 同 TransferIdentifier の field descriptor `0x1a745d7b4` の唯一の `id` は Foundation.UUID（typeref `0x1a744d42e`）で、Send.Request の id もこの型。送信時に endpoint UUID → QS device ID だけでなく transfer UUID → 同一 progress task／QS 転送 ID の対応が必要。これは型の関連付けであり、この XPC 呼出のバイト列を ObjC の `NSDictionary` として読み書きできるという証明ではない。

`__swift5_fieldmd` の Request descriptor `0x1a745c4f0` と CodingKeys `0x1a745c56c` は `id`, `type`, `urls`, `endpointID`, `urlsPromise`, `urlsMetadata`, `itemPreviewData`, `itemDescription`, `requestSource` を列挙する。`SFSecurityScopedURL` descriptor `0x1a745b3a4` は `url`, `sandboxToken`。sharingd の import でも `Request.endpointID`, `urls`, `urlsPromise` の getter と `SFXPCBlock<VoidParameters, [SFSecurityScopedURL]>` を確認できる。よって直接 URL 配列がない場合や security token の寿命を無視して `NSURL` を取り出せるとは仮定しない。

`SFXPCProgressTask` の descriptor `0x1a745de08` と CodingKeys は `initialValue`, `sequence`, `finalValueBlock`。`SFXPCAsyncSequence` と `SFXPCBlock` の CodingKeys はいずれも `uuid` を含む。`SFAirDropSend.Transfer` は `id`, `startDate`, `state`, `sendRequest`, `bundleIdentifier`, `receiverName` を持ち、state metadata には `created`, `waitingForAskResponse`, `transferring`, `completedSuccessfully`, `transferFailed` 等がある。sharingd の `0x10035a358` と `0x10035a8c8` は `SFProgressTask<Transfer, Transfer>.xpc` getter を呼ぶ。そのため、完了 block に結果を一回返すだけでは、sequence・finalValueBlock・キャンセルと一貫した native progress を再現したことにならない。

Swift reflection と元の sharingd class inventory には JSONEncoder と `_JSONKeyedEncodingContainer` が見られ、進捗などの符号化に JSON が使われる可能性がある。ただし **Send の parametersData が JSON／plist／他形式のどれか、この記録だけでは未確認**。CodingKeys の存在だけを根拠に JSON と決め打ちしない。生の共有データ、sandbox token、PIN、個人情報をログへ出さない。

### 内部送信経路と検証境界

sharingd の `0x10035a150–0x10035a188` および `0x10035a6bc–0x10035a6f4` は client identity の bundle identifier などを渡して `0x1002984e4` に分岐する。後続の `0x10029876c` は `SFAirDropSend.Request.endpointID` getter を呼ぶ。近傍の `0x10035a4a8` は `SFAirDropInvocations.Send` metadata accessor、`0x10035a554` は `_AnySFXPCAsyncInvocableProtocol.invoke` に分岐する。これは Request と progress task を使う内部 Swift async 経路を示すが、各分岐の所有権、全入出力の位置・actor・PAC・error continuation、別送信経路との区別は未確定。ObjC send selector の発見ではなく、Swift 関数を直接呼ぶ・差し替える根拠にはしない。

Quick Share の端末 ID → UI UUID を両プロセスで同じ決定的写像にする案は、同じ観測対象を照合するための仮説にすぎない。現在の core は Bonjour service 名から **4-byte endpoint ID** を取り出して device dictionary の key に使うため、衝突、再広告での ID 変化、双方の discovery snapshot 差が残る。UUID は相手の真正性を保証せず、PIN 照合や ID の消失／再利用時の状態管理を代替しない。通常端末と衝突しない namespace と Quick Share の登録済み ID 照合、両プロセス間の lifecycle 検証が必要。

将来の受動的検証は、該当 listener 上の Send／Cancel と invocation の型、データの形式識別、長さ、非機密な schema と相関 ID、completion の回数・queue、sequence の登録／解除を最小限観測し、元呼出と引数を変更しないことから始める。実際の内容や token は記録しない。対象 UUID だけの確実な分岐、security scope、既存 native progress と cancellation を同時に満たせるまでは、送信先を書き換えたり XPC 応答を合成したりしない。

### NSItemProvider ファイル表現の独立 helper（未接続）

`AQModernProviderFiles` は provider の先頭登録 type に対する file representation のみ逐次要求し、各 callback 中に security scope を試し、source を `O_NOFOLLOW` で開いて `fstat` で通常ファイルと確認したうえで、専用 0700 directory と 0600 file にコピーする。callback の一時 URL を後から読まず、複数 item が全て揃うまで部分的な成功を返さない。重複・遅延 callback は採用せず、error／cancel で取得済みコピーを破棄する。成功後は caller が helper を保持し、送信 terminal 後に cleanup する。ホスト fixture は二つの同名ファイルの区別、元ファイル消失後のコピー、取消、遅延 callback、symlink／directory の拒否、途中失敗時 cleanup を確認する。

この helper は製品送信に接続していない。先頭 type の file representation が利用できない provider は失敗し、URL やテキストの意味を変換する機能はない。provider が callback を返さない場合の timeout、コピー容量制限、callback スレッドでの大ファイルコピーによる遅延、process 強制終了後の一時ファイル、実機の sandbox extension・security scope は未検証／未解決。iOS 17 arm64e compile と host mock の成功は現行画面から本当に item data を取得し QS 転送が完了する証拠にならない。caller は選択対象の消失、取消と item 取得、送信 ID を一つの lifetime に結び、native UI と進捗／失敗／PIN を正しく更新する必要がある。

### 共有シートの連続 Waiting 抑止と PIN 更新（静的解析・host mock）

`SDShareSheetSlotManager -sendAirDropUpdateForSessionWithID:realName:status:progress:` は `0x100153d74–0x100153e14` で前回 state が 3 または 11、今回 state も 3 または 11 の場合、`0x100154164` の cleanup に分岐し `SFAirDropTransferChange` を発行しない。従来の connecting → 3、waiting → 3 では後者が抑止され、PIN 付き名前が native transfer change に反映されない有力な原因となる。通常経路の `0x100153d60` は transferNodes に保持された対象の `displayNameForLocale:` を読み、`0x10015413c–0x100154150` で displayName と status を transfer change に渡す。

現行 tweak は connecting と PIN なし waiting では native update を送らず、PIN を記録・候補に反映した後で最初の Waiting（3）を送る。両処理は同一 controller queue に順番に投入する。host mock に連続 Waiting 抑止を再現し、最初の PIN 付き Waiting、同名別機器への非表示、terminal state を確認した。実際の transferNodes と候補 node の object 同一性、実機表示・承認・送信完了はこの静的解析と mock だけでは証明しない。

### PIN 修正後の実機結果（2026-10-31）

直前の「静的解析・host mock」は当時の検証範囲を示す。その後、`3f08a2…` 版では Android が承認待ちでも iPhone に PIN が表示されないことを確認し、連続 Waiting の抑止に対応した `0de1d256c0875112368705b401db67cc7e4b6169dc1aeeaff47f00db748b4f8e` 版では PIN 9617 の照合後、51 B の送信、保存ファイルの SHA-256 一致、共有シートの 100% 表示を実機で確認した。受信側も同じ版で 51 B とハッシュ一致を確認した。手順と試行ごとの制限は [実機検証](device-validation.md#同じパッケージでの双方向成功) を参照。この結果は下記の専用画面用 decoration が実際の UI に接続された証拠ではない。

### 専用画面 decoration の独立 enum fixture（iOS 17.0 21A329）

独立プロセス用 `tests/modern-discovery/decoration_device_fixture.mm` は、読み込まれた DeviceDiscoveryUI の Mach-O UUID `CFD4228B-6460-33AB-8EEB-722DA1B8ACCA` と必要な symbol を確認し、Swift enum metadata と value witness を使って状態を生成する。`waiting(nil)`、`sending(0.25, nil)`、`sent(nil)`、`cancelled(nil)`、`failed("", nil)` について、tag の読み戻し、payload の project と値の比較、再 inject、destroy を検査する。`failed` の空 Swift String は `0` / `0xe000000000000000` の 2 word を用いた限定的な試験であり、一般の NSString → Swift String 変換は対象外。

署名済み arm64e fixture を対象端末の独立プロセスで実行し、2026-10-31 06:38:04 JST に全 5 case が PASS、終了コード 0 だった（実機ログ（`research/evidence/modern-decoration-device-enum-20261031.txt`））。実行バイナリの SHA-256 は `ace74fe7b40427beffa91cd6207e6c501620133b803e57072adadd2b5e417f52`、CDHash は `410ec83a72509fbca2a3788b46110bd4f191577e`。試験は native picker の取得・hook や `decorate` の呼出を行わず、別プロセスを debugged にする操作も行っていない。

この結果は、**当該機種・OS で試験した case の enum payload と、使用した PAC／value witness／破棄の一連の操作が成立した**ことを示す。実ピッカーの UUID 引数、picker の生存期間、thread／actor 契約、実 UI 表示、PIN、進捗値の意味・単位、送信・取消、他の case や OS の互換性は検証していない。特に純正専用画面は `SFAirDrop.Progress.percent` の値を変換せず `sending` に渡す静的所見があるが、値域は未確定で、共有シート側の 0〜100 と同一視できない。空の失敗文字列で UI が何を表示するかも未確認。fixture は製品への接続・有効化を意味しない。

#### 専用画面の進捗値域の追加静的根拠

Sharing image の Swift reflection では、`SFAirDrop.Progress` の `transferring` payload は `filesCopied: Int`, `totalBytes: Int?`, `bytesCopied: Int`, `timeRemainingInSeconds: Int`（typeref `0x1a74515b0`、enum descriptor `0x1a74565cc`、field descriptor `0x1a745d0c4`）。同 image の `0x1a735fadc–0x1a735fb34` には、この enum の tag／payload 配置と戻り ABI に一致する関数があり、tag 0 で totalBytes があるとき `x20+0x18` と `x20+0x08` の整数を Double に変換し **bytesCopied / totalBytes** を倍率なしで返す（`0x1a735fb04–0x1a735fb18`）。tag 1 は `1.0` を返す（`0x1a735faf0–0x1a735faf8`）。一方 AirDrop 側は `SFAirDrop.Progress.percent` getter の戻りをそのまま `.sending` に渡す（`0x10001bd48–0x10001bd7c`）。これらは専用画面の値が 0〜1 の比率である強い静的根拠。ただし DeviceSupport の抽出 Sharing image には export trie がなく、前記関数を getter symbol に直接名前解決したわけではない。実 UI での表示は未確認。
