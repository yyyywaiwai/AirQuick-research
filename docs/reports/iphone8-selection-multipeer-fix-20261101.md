# 0.1.1候補：選択時終了・複数候補・受信の再調査

## 入力と確認条件

- ログ：`airquick-iaBLGF.jsonl`、937行、194,359 B、SHA-256 `68e83139032dbbc572591b289559cf05450bea12b83ba077e8a499a732b288dd`。
- 動画：`RPReplay_Final1793524405.mov`、18.135秒、480×854。原本のサイズ・SHAは`.build/reported-issues-20261101/input-summary.json`に保存。
- 報告端末はiPhone 8／iOS 16.7.9。利用者回答は「更新後はrespring」「Android Everyoneの2台」「片方ずつなら両方とも候補に出る」。
- ログは18:09〜18:10 JST、動画の時計は18:13。動画上の3回の画面終了とログのPID交代を、同一操作として同期させてはいない。動画ではAirDrop画面から元の写真共有シートへ戻り、PIN・進捗・完了は見えない。

## 選択時終了：純正nodeの内部前提を満たしていなかった

先行候補は`SFAirDropNode`へUUIDや表示名を設定したが、内部の`node`（SFNode）を設定していなかった。iOS 16の純正選択処理は送信フックの前に候補を`NSMutableSet`へ追加し、純正`-hash`は内部nodeを無条件で`CFHash`へ渡す。同バージョンの`CFHash(NULL)`はtrapする。純正`isEqual:`でも、内部nodeがない合成候補同士を等しいと扱い得る。

これは具体的な実装不備であり、従来のNSObject hash/equalityを使うhost mockでは再現していなかった。今回の動画の終了原因への帰属には、対応するcrash reportがないが、欠陥経路自体を修正した。

### 修正

- 新しい共有factory `AQNativeNode.mm`で正規のSFNodeを作成し、legacy browserとcontrollerの両生成箇所で使用する。
- `SFNodeCreate`／`SFNodeGetTypeID`、getter／setterの型、生成結果のCF型・保持を確認する。失敗した候補は公開せず、予約したUUIDも返却する。
- SFNodeの内部名は作成時UUIDに固定し、表示用の名前は従来のpeer名を維持する。既存candidate instanceは再利用し、rename／再公開でbackingやhashを変更しない。
- 所有権はCreate→retaining setter→CFRelease。純正のhash/equality全体のhookや、専用subclass・kind・URLの捏造は行っていない。
- 15.0／16.7.9／17.0／18.0／26.1／27.0正式版の実バイナリで、C関数のABI、初回type登録、setterの保持、hash/equalityの前提を確認した。これは実機でのAPI実行ではない。

## Android2台：SDKの切断先・後始末にも独立した不備

添付ログのbridge公開件数は`0→1→0→1`、別AirDropプロセスで`1`。この収録範囲では、bridgeが2台を公開してUIが1台へ減らした記録はない。一方、上記のnative equality不備は2候補の同一視を起こし得るため修正した。

SDK側では再利用clientの切断closureが初回openの`remotePeripheral`を保持し、callback引数を無視していた。これをcallbackの`peripheral`を使う形へ修正した。さらに、clientのdisconnectでnil代入後の変数へdelegate解除を送っていた不備と、空・連続disconnectがnilを中央managerへ渡す経路も最小修正した。

累積patchと固定source manifestを更新し、旧treeの検証拒否、pinned commitからのoffline再生成、再検証を実施。strategy・worker数・single-client設計は変更していない。これらが今回の同時2台問題の直接原因だったという帰属は、実機確認が残る。

## 受信：今回のログでは新しいプロセスへの反映が未確認

受信3回は同意要求後にclass解決不成立で拒否され、ClassroomKitも未ロードだった。`sharingd` PIDは前回と同じ8406。ディスク上のtweak SHAは先行修正候補と一致するが、診断は`hashSource=disk`なので、実行中mappingの更新を証明しない。

利用者の更新操作がrespringのみだったことも踏まえ、旧受信プロセスが残っていた可能性が高い。現在の受信ABI・パスを緩める根拠はなく、受信UI・クラス解決の処理は変更していない。共通SDKの切断処理は上記のとおり更新した。次はsharingdを含めて再起動し、新しいプロセスで確認する。受信成功を修正済みとは扱わない。

## 試験と製品

- 新native factoryの正常／API不在／型不一致／alloc失敗／保持失敗、純正相当のNULL hash失敗、同名2候補のNSSet挿入、rename／reorder／消失と純正共存を確認。
- factoryの最適化＋AddressSanitizer fixture、iOS 15 targetのarm64／arm64e compileがPASS。
- adapter→bridgeで異名・同名2台の公開snapshot `1→2→1→2→2→0`を確認。実無線探索の試験ではない。
- 製品SDKの実open／disconnectメソッドを原文抽出してcompileし、B/A/Bの正しい切断先、元delegate解除、他peer維持、空・重複disconnectを検査。各旧コードは期待どおり失敗、最終コードはPASS。
- 最終ソースのhost全suiteを単独実行してPASS。Coreを含めarm64／arm64eをclean buildし、SDK graph flags／Swift importer flags／固定ソース、deb配置・CPU・ライセンスと全4 sliceの最低iOS 15.0を確認した。
- 今回はSDKを修正したためCoreも再ビルドしており、先行版とbyte-identicalではない。

修正候補は **0.1.1**。SHA-256：

```text
e82ca88bc565e931ebe3b479a545d09137c8128d78fd8b11ac8bb9fe74acdbb0
```

[Filebinのdeb](https://filebin.net/airquick-011-e2602fc9c51d40d5a46c2b02/com.yyyywaiwai.airquick_0.1.1_iphoneos-arm64.deb)は再ダウンロードしてSHA一致を確認。サービス表示の保存期限は2026-11-08 18:53 JST。過去の0.1.0候補は保持している。

## 再試験

1. 0.1.1へ更新する。
2. 転送中のものがない状態で、**respringだけではなくsharingdを含む関連プロセスを再起動**する。利用中の脱獄環境のユーザースペース再起動などを使う。
3. Android2台をEveryoneの受信待機にし、候補画面を閉じずに2台表示と選択後の挙動を確認する。続けて逆方向の受信を試す。
4. まだ失敗する場合は、同じ再現操作に対応する新しいログと録画を採る。

実機・Simulatorの導入／送受信は未実施。選択後の画面保持、2台同時発見、受信、single-clientの遅延callback／channel寿命の全競合は未検証である。

## 詳細資料

- `.build/reported-issues-20261101/input-summary.json`：入力識別と利用者回答。
- 同`selection-static/FINDINGS.md`、`selection-native/ABI-AND-IMPLEMENTATION.md`：選択前のtrap／equalityと各OSの実体。
- 同`l2cap-disconnect-fix/`、`l2cap-disconnect-cleanup-fix/`、`l2cap-disconnect-idempotence-fix/`：各red／greenと再生成記録。
- 同`host-final.log`、`build-final.log`、`package-check-final.log`、`artifact.json`：最終検証。
- `research/evidence/reported-selection-multipeer-filebin-20261101.json`：配布・再ダウンロード検証。
