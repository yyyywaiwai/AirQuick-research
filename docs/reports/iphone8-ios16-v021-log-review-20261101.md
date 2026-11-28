# iPhone 8 / iOS 16.7.9：診断0.2.1のログ解析

今回のログでは、受信が止まる直接の分岐を確認した。純正の確認画面を作るために必要なクラスが見つからず、AirQuick自身が画面の生成前に受信を拒否している。クラスを取得できない理由と、送信側の不具合の根本原因は未確定。

## 入力と整合性

- 原本：`1-airquick-AJMK2q.jsonl`
- SHA-256：`d6577b482f9cb3e4e9aef3b9db6d11b3edb1e33c3eeebe4197364de6cb9a5ea2`
- 82,275 B、392行。全行のJSON解析と、保存件数389件の内訳（diagnostic 323、BLE 63、Bluetooth 1、AirQuick 2）が一致することをassertで確認した。残り3行は開始・終了・共有状態。
- 記録期間：2026-11-01 07:29:33–07:30:02 UTC、16:29:33–16:30:02 JST。時刻は収集サービスが保存した時刻であり、スレッド間の厳密な発生順を保証するものではない。
- 終了理由は`requested`、共有状態は`stopped`。今回の記録に収集上限・書込失敗による終了はない。ただし、全イベントを欠落なく収集したという意味ではない。
- 環境：`iPhone10,1`、iOS `16.7.9` / `20H348`、arm64、rootless配置あり。AirQuick `0.1.0`、Diagnostics `0.2.1`。旧ID `dev.airquick` は未導入。

Core / tweakはsharingdとAirDropの両プロセスで`loaded=true`。ディスクSHAは以下のとおりで、保存済みの共通版deb（`3d1dd893…`）の記録と一致する。

| ファイル | SHA-256 |
| --- | --- |
| AirQuick.dylib | `4507cbe7eabd95811a7a2ed95fd918ddc6b36e1a41047721d97b01b464d66ebc` |
| AirQuickCore | `468e70bae19eaf405eeaeb91ced6fe156287f76d6e321a0cfe0d65896ca52ff5` |

照合先は`.build/multios-ui/common-artifact.json`。全8件のimage観測が一致した。`.build/multios-ui/common-source-manifest.sha256`の55ファイルも現在のファイルと一致した。これらはディスク上の照合であり、実行中メモリの検査ではない。

## 受信：確認画面の生成前にAirQuickが拒否

受信設定は`Everyone`、同期済み、bridgeあり（91・245行）。sharingd PID 8406で次の2回を記録している。

| JST | ログ行 | 同一プロセス内の転送トークン | 記録 |
| --- | --- | --- | --- |
| 16:29:50 | 246–248 | t3 | incoming consent → classPresent=0 / metadataValid=0 → cancelled |
| 16:29:56 | 315–317 | t4 | incoming consent → classPresent=0 / metadataValid=0 → cancelled |

各回のconsentとcancelledは同じ`localToken`で結び付く。`receive consent`行そのものにはトークンがないが、両回ともその間に同じ失敗判定が記録されている。

`Sources/AirQuickTweak/AQReceiving.mm:227–242`は次の順に処理する。

1. `NSClassFromString(@"CRKConcreteSharingAirDropTransfer")`でクラスを取得する。
2. `valid = cls && ...`でクラスの存在とメタデータを検査する。
3. `classPresent`と`metadataValid`をログへ出す。
4. `valid`がfalseなら`respondToTransfer:accept:NO destination:nil`を呼び、処理を終える。

今回の`classPresent=0`だけでこの拒否分岐に入る。**`metadataValid=0`は、送信物のファイル名・PIN・メタデータが不正だったという証拠ではない。** クラスがない時点で条件評価が止まるためである。純正UIを生成する246行には進まない。

consent時の追加観測でも、`CRKConcreteSharingAirDropTransfer present=false`（266・335行）、`receiver_api available=false missing=6`（260・329行）、`ClassroomKit loaded=false`（249・318行）を確認した。一方、`ClassKit`はロードされている。この2つのframework名は区別する。

前回の0.2.0では受信UIの互換性が有力候補だった。今回は拒否時の判定値が残り、ユーザーが確認画面で拒否したのではなく、AirQuickが確認画面の生成前に拒否する箇所まで特定できた。ただし、該当クラスがOS上に存在しないのか、ロードされていないのか、名称・APIが異なるのかは、このログだけでは確定しない。

## 送信・探索：接続後のL2CAP処理も失敗

AirDrop PID 8455では16:29:36 JSTに`cb_connect ok=1 code=0`の後、`l2cap_open ok=0`、`l2cap_cache usable=0`を記録している（93–95行）。少なくともこの試行では、CoreBluetooth接続後のL2CAPチャネルを開く処理が失敗している。エラー理由・相手との対応は保存されていないため、受信側のクラス不在と同一原因にはしない。

その後も広告の解析や`pcp valid=1`は記録されるが、Coreが通知した候補数は3回とも0（109・134・171行）。広告解析への到達は候補表示・送信開始・ファイル転送成功とは別である。`gatt_parse ok=0`や`header valid=0`は別形式の解析結果と併存しており、全広告の破損とは解釈しない。

今回、AirDrop側には環境・バイナリ・frameworkの観測がある一方、capability / class / method / symbolの観測は0件。診断連番も159から290へ飛んでいる。この欠落の理由は未特定で、観測がないことをAPI不在の証拠にはしない。

sharingd側では`nw_endpoint_set_device_name`と`nw_endpoint_set_device_model`の不在、および`controller_send`の条件不成立を記録している。ただし、別プロセスであるAirDrop側の初期化失敗原因を、それだけで確定しない。前回ログにあった送信UI初期化失敗の解明は残る。

## 次に調べる箇所

1. iOS 16.7.9上で、受信クラスの実体とロード条件、純正確認UIが使うメソッド・型を確認する。修正でもユーザーの受信同意と入力検証を維持する。
2. 送信側はAirDropプロセスのruntime観測の欠落を切り分け、UI連携とL2CAP失敗を別々に調べる。sharingd側の観測だけで送信側の修正を決めない。

今回はログ解析と本報告書の追加のみ。製品・診断コード、deb、実機状態は変更していない。新しいビルド、送受信再試験、長時間安定性の検証は実施していない。受信クラスの存在チェックを外すだけでは、未確認APIの呼び出しにつながるため修正にならない。
