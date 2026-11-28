# iPhone 8 / iOS 16.7.9 診断ログの解析

提供されたPC不要版のログを、導入ファイル・保存済みソース情報・現在の実装と照合した。**探索・広告取得と受信同意要求までは進んでいる一方、送信UI連携の初期化失敗が記録されている。受信側は純正確認UIの互換性が有力な問題候補で、完了は観測されていない。**

## 入力と導入物

- 原本：`1-airquick-ZHNSAM.jsonl`
- SHA-256：`52f0750f10e47e465f1f4a663b44a65410cca51ed6b6717bf892e9ff46d3bde1`
- 107,677 B、565行。JSONの解析失敗なし。562イベントと開始・終了・共有状態を記録。
- 記録期間：2026-11-01 00:51:20–00:52:40 UTC（09:51:20–09:52:40 JST）。時刻はloggerで保存した時刻で、スレッド間の厳密な発生順を示すものではない。
- 環境：`iPhone10,1`、iOS `16.7.9` / `20H348`、arm64、rootless配置あり。
- AirQuick `0.1.0`、Diagnostics `0.2.0`。旧ID `dev.airquick` は未導入。
- CoreのディスクSHA：`468e70bae19eaf405eeaeb91ced6fe156287f76d6e321a0cfe0d65896ca52ff5`
- tweakのディスクSHA：`4507cbe7eabd95811a7a2ed95fd918ddc6b36e1a41047721d97b01b464d66ebc`

上記2ファイルは、`research/evidence/uuid-subject-verified-20261031.json` に記録した共通版（deb SHA `3d1dd893…`）と一致した。保存済み `.build/multios-ui/common-source-manifest.sha256` に含まれる製品ソース44ファイルも、現在のファイルと44件すべて一致した。ディスクのハッシュであって、実行中メモリそのものの検査ではない。

## 送信UI連携の初期化は実際に失敗している

AirDropプロセス内で以下を3回記録している（176–178、299–301、350–352行）。

```text
node send gate installed=1
selection route=subject enabled=0
controller send gate preflight failed
```

`AQModernIntegration.mm:317–343` の `enabled=0` は、portable UI初期化全体の戻り値である。UIViewControllerの型検査、Combine hook、Network側の検査・導入等を含むため、UUID通知そのものの不存在とは断定しない。一方、当該UI連携が有効にならなかったことは記録から確認できる。

controller側のpreflight失敗は別経路で、`Tweak.mm:356–365` はこの判定後にconstructorからreturnする。node側gate導入成功とは両立する。他のlegacy経路を含む送信全体が必ず停止したことまでは、この3行だけで確定しない。

AirDropプロセスは5つのPIDで記録されるが、そのプロセスの診断スナップショットは0件。クラス・型・symbolのスナップショットはsharingd側だけである。sharingd側の情報をそのままAirDrop側の存在判定に使わない。PID変更だけでクラッシュとも断定しない。

## 無線は一律に停止しているわけではない

| UTC時刻 | 行 | 到達した段階 |
| --- | --- | --- |
| 00:51:42–43 | 199–214 | header / bloom一致、L2CAP応答、`l2cap_fetch ok=1 timeout=0`、cache利用可、116 Bの広告解析、GATT / PCP hash一致 |
| 00:51:53–54 | 307–349 | 接続試行中にBluetoothエラー・再試行を記録。その後にCoreBluetooth接続、L2CAP open、広告取得、hash一致を記録 |
| 00:51:56–57 | 368–382 | CoreBluetooth接続、L2CAP open、広告取得、hash一致を再び記録 |

これは広告取得・認識の成功であり、ファイル転送成功ではない。前回の短いログに比べて、接続後の処理まで確認できた。

`4803` / `762` とready前切断は今回も記録される（321–338行など）。ただし取得成功も並行して存在し、相手・接続IDは保存していないため、これらを全試行の失敗原因と断定しない。数値を公開Bluetoothエラーへ読み替えることもしない。

## 受信はEveryone広告と同意要求まで到達している

- 231–239行：`receive mode enabled=1`、GATTサービス追加成功、広告開始成功。
- 298行以降：設定snapshotが `Everyone`、同期成功。初期の `other` だけを見て設定不備とは判断しない。
- 383–384行（00:52:06 UTC）：`incoming consent` と `incoming cancelled`。
- 444–445行（00:52:12 UTC）：同じく `incoming consent` と `incoming cancelled`。

該当Coreのコードでは、`consent` は受信同意要求まで到達したことを示す通知である。画面表示やユーザー承認、ファイル保存完了の証拠ではない。転送IDを保存していないため、各2件を同一転送と厳密に結び付けることや、キャンセル主体の特定はしていない。

### 受信確認UIで必要なメソッドが取得されていない

`CRKConcreteSharingAirDropTransfer` は、7回のsnapshotでownerが `unavailable` で、必要なinitializer・`identifier`・`manager`・`transferInfoDictionary`・`invalidate` の型と引数数が出ていない（例：11–16行）。診断実装はメソッドが取れた場合、引数数を必ず保存するため、各snapshot時点ではこれらを取得できなかったと判断できる。

現在の `AQReceiving.mm:221–248` はこのクラスを必須にしており、クラスなし等でmetadata検査が不成立なら受信を拒否する。クラス・メソッドが使えていない状態は、今回の即時キャンセルを説明する**有力な互換性問題候補**である。ただしクラスの未ロードとOS上の不存在は区別する必要があり、同意要求が発生した時点の判定値も保存されていないため、唯一の原因とは断定しない。

一方、`SDAirDropClassroomTransferManager` のinit / activate / accept / cancelはownerが `AirQuick.dylib` で、型も取得できている（17–22行）。したがって受信側が一切注入されていない状態とは違う。実際のmanagerインスタンス捕捉・completion・確認UI表示は未証明。

## 診断側の欠落も見つかった

`present` / `loaded` / `statSucceeded` / `bridgePresent` 等が欠けている。`@(pointer != NULL)` のような比較結果はJSONの数値0/1になる一方、FilterはCFBooleanのtrue/falseだけを許可するため、保存段階で落としていた。ホストでproducer→Filterの往復を実行し、数値1の`present`が消えることを再現した。**欠落した判定値をfalseと解釈しない。**

また、既存の保存対象には `receive consent` の `classPresent` / `metadataValid`、native UI生成・manager状態等の数値判定が含まれていない。このため今回の受信キャンセルが、クラス不在・metadata不正・UI生成失敗・ユーザー操作のどれだったかの断定が残っている。

この不備は診断用実装側のものであり、報告者のログ取得操作の誤りではない。

## 修正・検証の優先箇所

1. 送信UI初期化の失敗箇所を、型検査・Combine・Networkの各段階に分ける。実際のiOS 16側APIに合わせ、既存legacy経路も含めて候補表示と選択を検証する。
2. 受信確認に必要なクラスとメソッドの利用可否・ロード条件を確認し、iOS 16の実体に合わせる。検査を外して未確認のABIを呼ぶ修正はしない。
3. 診断のBoolean往復と保存対象を修正する。ID・PIN・名前を残さずに、受信拒否分岐の数値・固定理由、送信初期化の失敗段階を保存する。短命のAirDropプロセスでも軽量snapshotが残る開始時刻にする。

今回は提供ログの解析と報告書作成のみ。製品コード・診断deb・実機状態は変更していない。送受信完了、受信UI表示、キャンセル主体、送信UIの個別失敗条件は未確認。
