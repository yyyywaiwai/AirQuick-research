# iPhone 8 / iOS 16.7.9：受け入れ後の受信停止を調査

**続報：** 0.1.8を導入した追加ログでは、保存開始前の承認待ちで止まっていた。前回再現した保存後の競合とは別の経路だったため、[承認通知の修正候補0.1.9](iphone8-consent-log-fix-20261103.md)を作成した。以下は0.1.8作成時の調査・検証記録として残す。

報告された受信タイムアウトを修正するため、添付ログと受信処理を調べた。保存検証の完了より先に相手が切断すると受信結果を破棄する競合をホストで再現し、修正候補を作成した。**今回の端末で起きたタイムアウトと、この競合が同じ原因かは未確定。iPhone 8での再試験が必要。**

## 添付ログで分かったこと

原本は `airquick-7V6ct3.jsonl`。SHA-256は `1fe0caebf1e8ba0f881dd69003da59d2156ae842c5e8db3eb1f36130c2d15643`。170行すべてをJSONとして解析し、保存された167イベントの内訳も照合した（diagnostic 161、AirQuick 5、Bluetooth 1）。

- 環境はiPhone10,1 / iOS 16.7.9 / 20H348、AirQuick 0.1.6、Diagnostics 0.2.1。
- 記録期間は2026-11-03 17:25:15–17:26:23 JST。17:26:19の163行目にincoming failedがある。
- Everyone、Coreとtweakのロード、ClassroomKitのロード、受信APIの必要な型を確認した。以前のClassroomKit未ロードとは別の状態。
- 164–168行目のstate 4 / success 1は、転送失敗を純正UIへ通知して後始末した記録。受信成功ではない。
- 記録範囲には承認・受信進捗・通信側の失敗理由がない。転送開始が記録より前だった可能性があり、該当行がないことを未到達の証拠にはしない。

利用者からの追加情報は「候補は表示される」「iPhoneで受け入れた後、送信／受信中のままタイムアウトする」。受信確認APIの不一致を示す証拠は見つからなかった。

## 保存検証中の切断をホストで再現

修正前の処理で、次の順序をテスト用の待機処理で再現した。

1. ユーザーの承認と保存許可の登録が完了する。
2. FILEのデータとSDKのpayload successが届く。
3. 背景キューで実行する保存検証だけを保留する。
4. 相手のdisconnected通知を配送する。
5. 保存検証の保留を解除する。

修正前は4でfailedを通知し、5の結果を破棄した。SDKも切断時に保存ポリシーを失効させ、公開前のファイルを削除する。そのため、Swift側だけで切断後のリセットを遅らせても修正は完結しない。

再現用fixtureと結果は `.build/receive-race-audit/` に保存した。これは競合の再現であり、報告端末の実行経路を再現した証拠ではない。

## 修正の範囲

AirQuick 0.1.8候補では受信SDKの保存ポリシーを、元の接続世代専用のローカルオブジェクトでも保持する。相手が通常切断した後も、すでに受信したデータの保存・inode／サイズ検証・全件公開を完了できるようにする。切断済みの接続で新しいネットワーク入力を許可する変更ではない。

Swift側は、全登録payloadのSDK successが届いた受信に限り、残る保存・検証を最大60秒待つ。全件を公開する判断に進んだ後は、途中取消で一部だけが残ることを避けるため、公開処理の完了を待つ。未完了の転送は従来どおり失敗させる。取消・期限切れ・保存失敗では世代を無効にし、遅れて届く完了通知からの公開を防ぐ。明示的な取消、SDKのリセットや終了、保持オブジェクトの解放でもポリシーを失効させる。ファイル削除などの後始末は背景で行い、主スレッドでディスクI/Oを待たない。

Diagnostics 0.2.2では、以前捨てていたLAN受信の固定エラーカテゴリを保存する。AirQuick 0.1.8のP2P段階・失敗位置も数値だけで残す。端末名、PIN、元の転送ID、ファイル名、保存先、任意のエラー文は追加しない。

## 検証と再試験

| 検証 | 結果 |
| --- | --- |
| `AIRQUICK_HOST_ONLY=1 ./scripts/test.sh` | 全ホストsuite PASS。Simulatorは明示的に省略。診断のPython 11件中、過去添付ファイルがない2件はskip |
| 追加した切断順序の7ケース | FILE／text／URLの保存完了待ち、取消、期限切れ、保存失敗、未完payloadの拒否をPASS |
| 実SDKの受信fixture | 34モードPASS。切断後のFILE／BYTES保存、取消、Reset、未完了、旧epochを含む |
| 実Objective-C保持オブジェクトと保存ポリシー | one-shot取得、SDK success必須、公開IDの検査、解放時の後始末をPASS |
| SDK Swiftのepoch bridge | PASS |
| `scripts/build-package.sh` | Coreのarm64／arm64e clean build、ビルドフラグ監査、tweak・helper・deb検査をPASS |
| `scripts/build-diagnostics.sh` | Diagnostics 0.2.2の両CPUビルド・deb検査をPASS |
| 固定SDKの独立再構築 | upstream commitと累積patchから再構築し、全6,080ファイルとsymlinkのmanifest照合をPASS |

本体候補は `.build/iphone8-receive-20261103/packages/com.yyyywaiwai.airquick_0.1.8_iphoneos-arm64.deb`、SHA-256は `905c85c45a20a84e44674b3bcb2a0a96ff655e7931b4e87ed387a07691347787`。

Diagnosticsは `packages/com.yyyywaiwai.airquick.diagnostics_0.2.2_iphoneos-arm64.deb`、SHA-256は `69b1f72199b79b942b37d988a335dc88aa6029da7a8016569b3d5acd7c701b55`。記録・共有用アプリもこのdebに含む。

本体deb内のtweakのSHA-256は `aea6312b029aa293d103003bbc12eb8dd0b7ce17c6b6ca024ce29e9d18103a1a`、Coreは `6b4df69b33238331e0a7d86231c17c09132fc7c44ad2364c721b592ba2704769`。ディスク上のファイル照合用で、実行中メモリの検査ではない。ビルド・ホスト回帰ログとソースのハッシュ一覧は `.build/iphone8-receive-20261103/`、SDK回帰ログは `.build/iphone8-finalization-sdk/` にある。

独立再構築の途中で、既存の製品ソースとmanifestにあるWi-Fi待機の23行が、以前の累積patchから欠けている点も見つかった。この部分は既存の製品ソースを変えずにpatchへ補完し、再構築結果を一致させた。

報告端末では、転送していない状態で本体とDiagnosticsを更新し、sharingd / AirDropの再起動を反映する。「AirQuick診断」で記録を始めてから、Androidで小さなファイルを1件送り、iPhoneで受け入れる。成功時は保存ファイルを確認し、再発時はタイムアウトまで記録して「停止して共有」でJSONLを取得する。

## 限界と調査方法

iOS 16.7.9の保存済みsharingd / ClassroomKitのメソッド型と逆アセンブル結果を、現在の受信実装と照合した。受諾selector、state 1–5、completionの型、保存先ディレクトリの同期作成は現実装と整合した。

ホストのfixtureとコンパイルは、iPhone 8の無線・純正UI・実保存・長時間安定性の検証とは別。保存後の競合とは別に、Wi-Fiへの切り替えやpayload転送自体で停止している可能性も残る。公開判断前の待機は期限と世代検査で打ち切るが、ディスクI/O自体が停滞すると後始末が遅れる。公開判断後の全件公開処理には別の期限を設けておらず、この処理が停滞すると最終通知も待ち続ける。
