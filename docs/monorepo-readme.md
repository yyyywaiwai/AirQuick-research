# AirQuick

## 未脱獄 iOS アプリ（AirQuickApp）

Compose Multiplatform / Material 3 Expressive の独立アプリです。Bundle ID は `com.yyyywaiwai.AirQuickApp`、deployment target は iOS 16.0 です。0.1.3（build 4）では BLE 探索を復活させ、LAN の通信を優先して、接続できない場合に Android の転送用 AP を利用する構成を実装しました。iPad Air M2 と Xiaomi 14 で、同一 LAN と Android の転送用 AP の両経路について、各方向 1 回ずつ 16 MiB のファイル転送と受信 SHA-256 一致を確認しました。大容量・長時間の転送と iOS 16 実機は未検証です。以前の LAN 専用版 0.1.2（build 3）の 16 MiB 双方向転送・SHA-256 一致は先行バージョンの記録です。

[実装・ビルド手順](app/monorepo-app-readme.md) / [BLE・LAN・AP 対応の検証状況](app/BLE-LAN-AP-VALIDATION-20261106.md) / [同一 LAN 専用版の検証](app/LAN-ONLY-VALIDATION-20261105.md) / [実機検証・未確認項目](app/VALIDATION.md) / [旧 AP 対応の記録](app/HOTSPOT-VALIDATION-20261104.md)

純正 AirDrop 画面で、Apple 端末への AirDrop と Android 端末への Quick Share を併用する実験プロジェクトです。対象は rootless 脱獄環境で、`sharingd` と `AirDrop` に tweak を読み込みます。AirDrop の共有画面に新しいボタンや切替画面は追加しません。

**実験段階です。** 通信、保存先、純正 UI の状態、端末の安定性には未解決の点があります。導入前にデータをバックアップし、実験を中止できるよう復元手順を確認してください。

送受信不具合の報告用に、別パッケージの **AirQuick Diagnostics 0.2.5** で iOS 側の環境・注入状態・private API の型・Bluetooth 接続経過・転送の進捗率を1本のログにまとめられます。同梱の「AirQuick診断」アプリで記録・停止・共有でき、PCは不要です。[導入・取得・削除手順](https://github.com/yyyywaiwai/AirQuickTweak/blob/main/diagnostics/README.md)。本体の通信処理は変更しません。

## 0.1.15：iOS 15 で LAN 外の Android が見つからない問題を修正

iPhone 6s（iOS 15.8.8）では、AirDrop 拡張内で動く Nearby の Bluetooth 権限が拒否状態になり、共通 LAN がないときに必要な BLE スキャンが開始されていませんでした。AirQuick 0.1.15（rootless deb） は、iOS 15 に限り、インストール時に AirDrop 拡張の Bluetooth 権限レコードが存在しない場合だけ、そのレコードを追加します。既存の権限設定は上書きせず、本パッケージが追加したレコードは、内容が変わっていなければ削除時または 0.1.14 以前へのダウングレード時に取り消します。iOS 16 以降の権限データは変更しません。

実機では、Android 側の Wi-Fi をオン・アクセスポイント未接続にして共通 LAN をなくした状態で、更新後の iPhone 6s の AirDrop 画面に Nothing Phone (2) が表示され、BLE スキャンの受信ログも記録されました。同じ条件で 6s から URL を送信し、Android 側で承認すると「受信しました」、iPhone 側で「送信済み」となりました。承認しないまま待った試行では Android 側の確認待ちが約 30 秒でタイムアウトしました。

独立アプリの AirQuickApp は iOS 16.0 以降が対象で、iPhone 6s は動作対象外です。今回の権限修正は iOS 15 の純正 AirDrop 拡張に限られ、AirQuickApp の Bluetooth 権限や通信処理は変更しません。

## 0.1.14：古い通信ライブラリが同梱される問題を修正

11月20日の3本のログでは、両端末の表示は `0.1.13-1+debug` でしたが、ディスク上の `AirQuickCore` のSHA-256はすべて `7d8116c171d451084f17a28cc04159bd3de79b43bffcb1a4d032fcebbd57214a` でした。これは手元の同名deb・旧 `0.1.12-3+debug` のCoreと一致し、正式版 `0.1.13` のCoreとは異なります。したがって、これらは下記の探索・Windows互換性修正を含むCoreでの試験結果ではありません。

- **LAN外の探索：** iPhone 8ではBLE広告の取得に成功した例がある一方、L2CAPでの広告取得が23回タイムアウトしました。iPhone 6sでは候補数の変化と受信完了を記録しましたが、BLEイベントは0件でした。候補数から相手の機種や同一LANの有無は区別できません。診断の10分上限で停止した2本とも末尾まで保存されています。
- **LAN内のWindows宛て：** iPhone 6sの送信は相手の承認後に100%となり、相手の終了を待つ段階で約59秒後に失敗しました。100%は送信側の値で、Windows側で保存された証拠ではありません。

AirQuick 0.1.14（rootless deb） は報告時のdebug版から上書き更新できます。Coreのバイナリだけでなく、本体バージョン・Swiftソース・SDK入力がビルド時と一致しない場合もパッケージ作成を止めます。このdebから取り出した署名済みCoreのSHA-256は `96708aa77d70b0a5aa9e983381f111372611b8e704cc3ef37d4b00a278706910` です。

転送が終わってから、試験する両方のiPhoneを更新してください。再発したときは、AirQuick Diagnostics 0.2.5 で共有画面を開く前から記録し、試した方向と時刻、Windows宛てならファイルが実際に保存されたかを添えてください。

## 0.1.13：LAN外のiPhone間探索と送信の修正

AirQuick導入済みiPhone同士が共通LANの外で見つからないという報告を受け、次を修正しました。

- **Apple端末間の探索・接続：** NearbyのWi-Fi LAN用Bonjourブラウザ・リスナー・接続にもpeer-to-peerを有効にし、共通APなしのApple端末間経路を利用する構成にしました。独立アプリ側のAWDL無効化方針は変更していません。
- **BLE広告取得：** L2CAPで広告を取得できなければGATTへ戻します。GATTの空読み出しは成功扱いにせず、再試行の対象にします。空または無関係なservice dataやUUIDの順番によって、Apple形式のlocal name広告が隠れる問題も修正しました。
- **送信中の探索：** 広告取得用のL2CAP／GATTに別のcentralとそのcentralが所有するperipheralを使用します。探索が転送用peripheralのdelegateや接続を置き換えないようにし、期限後のcallbackも破棄します。既存の独立アプリ用分離処理は共有SDKへ統合しました。
- **探索開始失敗：** 受信・探索が要求されている間は開始失敗後に再試行します。停止済み・古い世代の結果からは再開しません。Diagnostics 0.2.5は開始結果の数値を保存します。
- **Windows向け：** 取り込み済みの添付ID／payload ID対応と、UTF-8ファイル名・ルート相対フォルダの正規化を修正版に含めます。text／URLの添付ID回帰試験も追加しました。
- **更新時の競合：** 旧`dev.airquick`との`Conflicts`／`Replaces`を復元し、同じ導入先に新旧パッケージが併存しないようにしました。

### 修正版パッケージ

- AirQuick 0.1.13 — rootless、最低iOS 15.0、arm64／arm64e。
- AirQuick Diagnostics 0.2.5 — 探索・広告開始結果の追加診断。

更新時は`sharingd`と`AirDrop`が終了するため、進行中の共有が終わってから導入してください。実機の受信済みファイルと公開設定は変更しません。今回の版を端末へ導入した実績・実機での双方向転送・Windows側の保存内容は未確認です。

### 報告ログで確認できたこと

11月8日収録のiPhone 8（iOS 16.7.12）ログでは、L2CAP広告取得42回のうちopen失敗40回、open後の広告取得失敗2回で、利用可能な広告は0回でした。GATTへ戻らない分岐がこれと整合します。送信1件は31.8%まで進んだ後に終端記録がなく、別の試行は接続直後に失敗しています。その後の別プロセスの送信は100%と完了phaseまで進んでおり、全試行が失敗したわけではありません。相手OS・実際の媒体はこのログだけでは区別できません。

iPhone 6s（iOS 15.8.5）のログは候補0件で、BLEの探索・開始結果・転送イベントがありません。6s固有の原因は未確定で、今回の開始再試行と追加診断を含む版で再試験する必要があります。Windows宛ての試行もログ上で特定できないため、既存の互換性修正を含めた実機再試験を残しています。原本JSONLはリポジトリに追加していません。

ホスト全suite、製品ソースの広告取得・デコード回帰、独立アプリ用overlayの適用・整合性・rollback試験、固定upstreamからのSDK再構築を確認しました。旧ソースではL2CAP失敗後のGATT切替試験が失敗し、修正後は通過しています。無線・保存結果の実機確認とは分けて扱います。暗号化、受信承認、受信前gate、保存先検査は維持しています。

**0.1.12・端末アイコンの共通化：** Quick Share 候補のアイコン生成を OS バージョンで分けず、共通処理にまとめました。iOS 17 以降の専用画面にも、15/16 と同じ白丸・青い画面の端末アイコンを渡します。iPhone 12 mini / iOS 17.0 へ導入し、表示・PIN 一致・取消を確認しました。専用画面では純正のメタデータ表示を使うため、合成候補は「人」の区画に表示されます。[実装・検証範囲](reports/device-icon-unification-20261103.md)

**0.1.11・終盤の進捗とLAN外の誤切断の修正候補：** データ転送が成功しても最後の80〜90%表示が残る場合があったため、成功した分を進捗へ反映するよう修正しました。相手の終了通知や受信側の保存・公開を待つ処理は維持します。別の送信操作が拒否されたとき、その失敗通知で進行中の転送用Wi-Fi接続まで閉じる不具合も修正しました。添付ログの受信2件はともに完了しており、実際の速度低下の原因は判別できません。実機での解消確認はこれからです。[ログ解析・修正・配布物](reports/lan-outside-stability-fix-20261103.md)

**0.1.10・iOS 15の受信を実機確認：** iPhone 6s / iOS 15.8.8では、本体の更新後も古い受信処理が`sharingd`に残り、受け入れ操作が通信へ反映されていませんでした。更新時に`sharingd`と`AirDrop`を終了し、次の起動で新版を読み込むよう修正しました。0.1.10を実機へ導入し、1 MiBファイルの双方向転送・保存・SHA-256一致を確認しました。更新は進行中の共有を中断するため、転送終了後に行ってください。[原因・実機検証・配布物](reports/ios15-receive-upgrade-fix-20261103.md)

**0.1.9受信承認の修正候補：** 0.1.8の追加ログでは保存前の承認待ちで停止していたため、ClassroomのXPC接続に依存せず、通常の受信delegateからもAirQuick所有の承認・取消を取得するよう修正しました。両経路の重複通知と純正AirDropの転送IDを保護しています。[追加ログ・変更・再試験手順](reports/iphone8-consent-log-fix-20261103.md)。報告されたiPhone 8 / iOS 16.7.9での解消確認はこれからです。

**0.1.8受信修正候補：** 受け入れ後、保存検証中の相手切断によって受信結果を破棄する競合を修正しました。Diagnostics 0.2.2ではP2Pの停止位置も保存します。候補は `.build/iphone8-receive-20261103/packages/com.yyyywaiwai.airquick_0.1.8_iphoneos-arm64.deb` です。ホスト回帰・SDK回帰・両CPUビルド・パッケージ検査はPASSですが、追加のiPhone 8 / iOS 16.7.9実機ログでは保存前の承認待ちでの失敗が残りました。続報は上の0.1.9を参照してください。[0.1.8作成時の根拠・成果物・検証](reports/iphone8-receive-finalization-fix-20261103.md)

## パッケージ ID

**2026-11-03・0.1.7 の進捗表示：** Quick Share の送信状態を純正 AirDrop の進捗表示につなぐ経路を追加しました。iPhone 12 mini / iOS 17.0 → Android の 512 MiB 送信で純正の青い進捗円と保存先の SHA-256 一致を確認しました。途中取消後は同じ画面から Mac への純正 AirDrop も確認しています。iOS 15 / 16 の旧画面では `NSProgress`、iOS 17.0 の確認済み image では純正 picker の decoration、調査対象の iOS 18 / 27 では Swift helper を遅延ロードし、image の組が一致した場合に描画します。対応する経路を利用できない modern 画面では候補名の状態表示に戻ります。独自の円やボタンは追加しません。他 OS の実機表示は未確認です。試験用ファイルは照合後に削除し、試験前後の iPhone の AirDrop 公開設定はともに Everyone でした。[試験条件・結果・後始末](reports/progress-circle-integration-20261103.md)

**2026-11-03・0.1.5 の 5 GHz 優先と復帰修正：** 転送用 AP の参加可能チャンネルを 5 GHz 優先で通知し、一時ソケット消失後も Wi-Fi ヘルパーを自動復旧します。共通 LAN なし（Android だけ既存 5 GHz AP 接続、iPhone は AP 未接続）で 745 MB を 3 回連続転送し、43〜70 MB/秒、全ファイルの SHA-256 一致を確認しました。[実装・試験条件・制約](reports/5ghz-priority-validation-20261103.md)。以下は先行版の記録です。

**2026-11-02・0.1.3 の探索修正：** Android が通知する周波数を iPhone の Wi-Fi 探索に渡し、相手のチャンネルを先に探索します。AP の起動待ちは同じ AP のまま再探索し、全体を 15 秒の期限に収めます。切り替え後の旧 BLE 経路の EOF と、古いストリームの終了通知が次の接続を閉じる競合も修正しました。[実装・実機試験・制約](reports/wifi-discovery-fix-20261102.md)。以下の 0.1.2 は途中版の記録です。

**2026-11-02・0.1.2 の高速 Wi-Fi 切り替え：** 共通 LAN がないときも、BLE から Android が作る転送専用 Wi-Fi に自動で切り替える経路を追加しました。初期接続の一度だけの再試行、失敗・キャンセル後の要求解放、スキャンの再開、切り替え中のファイル競合とタイムアウトも修正しています。iPhone 12 mini / iOS 17.0 → Xiaomi 14 で、Android を AP 未接続にしたまま 745 MB を約 59 秒・55 秒で完走し、両方の SHA-256 一致を確認しました。同じ共有画面・同じ AirDrop プロセスでの再送です。電波条件によって転送専用 AP を発見できずタイムアウトする試行は残っており、失敗後は再選択できます。[実装・検証結果・制約](reports/direct-wifi-upgrade-20261102.md)。以下の 0.1.0 / 0.1.1 の通信方式や配布物は先行版の記録です。

**2026-11-02 の追加修正：** 約 700 MB の途中失敗は、Wi-Fi SDK の一時データが溜まって AirDrop 拡張のメモリ上限を超える問題でした。チャンクごとに解放するよう修正し、報告の 745 MB IPA を iPhone 12 mini → Xiaomi 14 で 2 回完走し、SHA-256 一致と同じ共有画面からの再送を確認しました。[原因・回帰・再送検証](reports/large-transfer-memory-fix-20261102.md)。

**2026-11-02 の大容量転送修正：** 日本語名による承認直後のクラッシュと、Wi-Fi フレームを BLE として読む不具合を修正しました。BLE / Wi-Fi LAN の初期接続を許可し、共有項目の準備中表示を分けています。共通 LAN で 64 MiB の双方向保存・SHA-256 一致を確認しました。この時点では共通 LAN なしの高速 Wi-Fi 切替は未完了でした。0.1.2 の結果は上記を参照してください。[原因・試験結果・残る制約](reports/large-transfer-wifi-fix-20261102.md)。以下の配布物・「最新候補」の説明は、それぞれ記載した先行版の記録です。

Debian パッケージ ID は **`com.yyyywaiwai.airquick`** です。

先行して実機検証した 0.1.0 の deb は UUID 通知共通版です。SHA-256 は `3d1dd89309db7aa7a9b2dcbd37b05787d6b568a3bc291d87b141047a912ef472` です。Core / tweak は最低 iOS 15.0、arm64 / arm64e を収録し、rootless の `Architecture: iphoneos-arm64` を維持します。

**0.1.1修正候補：** iPhone 8の追加報告を受け、合成候補に必要なnative backingと、SDKの切断先・delegate後始末・空disconnectを修正しました。host全suite、Coreを含む両CPU clean build、package検査はPASSです。候補は `.build/reported-issues-20261101/packages/com.yyyywaiwai.airquick_0.1.1_iphoneos-arm64.deb`、SHA-256は `e82ca88bc565e931ebe3b479a545d09137c8128d78fd8b11ac8bb9fe74acdbb0` です。[Filebin](https://filebin.net/airquick-011-e2602fc9c51d40d5a46c2b02/com.yyyywaiwai.airquick_0.1.1_iphoneos-arm64.deb)／[根拠・検証・再試験手順](reports/iphone8-selection-multipeer-fix-20261101.md)。実機送受信は未検証で、更新後はrespringだけでなくsharingdを含む関連プロセスの再起動が必要です。

**先行0.1.0静的解析候補：** 15.0／16.7.9／18.0／26.1／27.0正式版を調査し、15の旧送受信API、16のClassroomKit未ロード、任意プロパティの差を修正しました。候補は `.build/ios-compat/packages/com.yyyywaiwai.airquick_0.1.0_iphoneos-arm64.deb`、SHA-256は `7d2d333682c9cced657c2d83c548445e035c18106841bac3e7cb4f34ec073342` です。上の実機検証版は上書きしていません。同じversion表記のためパスとSHAで区別してください。[当時のOS別の根拠・変更・残るリスク](reports/ios15-27-static-compatibility-20261101.md)

先行 0.1.0 の送信先選択は Combine の UUID 通知に一本化し、固定位置の選択関数と当時の私有 Swift enum 描画を削除しました。通知型、純正 navigation の共有項目要求の署名、Network endpoint/result の往復を検査します。当時は PIN / 進捗 / 完了を候補名に表示していました。0.1.7 の進捗表示については上記を参照してください。

この共通版を iPhone 12 mini / iOS 17.0 に導入し、Android との双方向と、同じ候補画面からの iPhone → Mac を各 51 B・新規保存・SHA-256 一致で確認しました。実ログで UUID 通知経路の使用も確認しています。[実機検証](reports/uuid-subject-validation-20261031.md) / ハッシュ付きデータ（`research/evidence/uuid-subject-verified-20261031.json`）

**iOS 15はiPhone 6s / 15.8.8で、0.1.10の純正画面と1 MiBファイルの双方向転送を確認しました。16 / 18 / 26 / 27とiPhone 8の実機送受信は未検証です。** 同じ通知を使うことだけで全 OS の私有 API 互換性を保証しません。以下の先行候補の試験は現在の deb の実績とは分けて扱います。

## 検証状況

先行 `6a8129…` は iPhone 12 mini / iOS 17.0 (21A329) と Google Mobile Services 搭載 Xiaomi 14 の限定試験です。Quick Share の転送は、Android が **AP 接続中**と **Wi-Fi ON・AP 未接続**の両条件で、それぞれ 51 B ファイルの双方向を確認しました。いずれも受信先の新規ファイルと SHA-256 が送信元に一致しています。[端末名変更・転送の詳細](reports/device-rename-validation-20261031.md)

| 条件 | Android → iPhone | iPhone → Android |
| --- | --- | --- |
| Android の Wi-Fi が AP 接続中 | PIN 4711、51 B 保存・SHA-256 一致 | PIN 9568、51 B 保存・SHA-256 一致 |
| Android の Wi-Fi ON・AP 未接続 | PIN 8649、51 B 保存・SHA-256 一致 | PIN 4401、51 B 保存・SHA-256 一致 |

AP 未接続の試行は前後とも Android `wlan0` の IPv4 アドレス・ルートが 0 件でした。共通 AP がない条件でもこの 51 B は転送できましたが、すべての無線環境や大きなファイルでの動作を示すものではありません。

端末名を `iPhone 12mini` から `AirQuick Rename Test` に変更すると、Android の候補表示は `AirQuick-Rename-Test` に更新されました。その名前で送信を開始し、Android 側の承認前に iPhone の名前を元に戻しても送信は完了しました。導入後からこれらの試験中、`sharingd` PID 7481 は変わっていません。名前は `iPhone 12mini` に戻しています。純正 UI は維持し、新しいボタンは追加していません。

名前の取得には Foundation のキャッシュ済み `hostName` ではなく Darwin の `gethostname` を使用します。Everyone の既存監視で約 2 秒ごとに変化を確認し、転送中の要求情報は固定したまま、アイドル時に広告を非同期で停止・再開します。停止失敗時は再試行します。表示名は UTF-8 の文字境界を保って最大 113 バイトに収め、空または取得失敗時は `AirQuick` を使用します。Unicode 名の実機変更は未検証です。

**先行 0.1.0 の通信方式の制約（0.1.2 では変更）:** 当時の Quick Share は Nearby の許可媒体を BLE のみに限定しています。AP 接続時に Wi-Fi LAN が選択され、PIN 前の UKEY2 交換で EOF / 8012 が発生した試行を避けるための回避策です。Wi-Fi LAN 経路の EOF の根本原因を修正したわけではありません。Apple AirDrop の通信方式まで BLE のみに変更するものではありません。

**Apple 端末との共存:** 最新 `6a8129…` では Mac の候補表示は確認しましたが、Apple / Mac とのファイル実転送は再試験していません。下記の 4 方向成功は先行 `3e53…` の結果であり、最新 deb の Apple 実転送の証拠とは分けて扱います。

**未検証・残る制約:** 最新候補の別の共有形式、大きなファイル・速度、同時転送、候補の消失・復帰、共存時の拒否・取消、別の機種・OS・ネットワーク、長時間安定性、再脱獄後の動作は未検証です。全 metadata・provider が取得できない場合も実機確認はありません。過去の混在・並行試行の失敗や、繰り返し daemon を再起動した後の純正青色 UI 残留は原因未特定です。先行 `3e53…` の通常の逐次操作では青色残留は再現しませんでしたが、全条件で解消したとは限りません。

### 試験後に確認した状態

iPhone の名前は `iPhone 12mini` に戻しました。AirDrop の受信設定は最後の確認時に「すべての人」で、純正の 10 分間の期限付き設定です。Android は Bluetooth・Wi-Fi とも ON、AP に接続し、保存済み AP の自動接続を ON に戻しました。Quick Share の公開範囲は「誰にも共有しない」で、受信画面を終了しています。充電中の画面維持設定 `15` は利用者の許可により保持し、Bluetooth page scan は変更していません（元の値は不明）。

試験用の遠隔 staging・helper・watch と USB proxy は終了・削除し、試験用の 51 B 受信ファイルは保持しました。試験で追加した 4 件の CDHash は trustcache に残っており、全体の消去は行っていません。最終確認の PID は `sharingd` 7481、`AirDropUI` 7506、`AirDrop` 7556 です。最終状態・検証データ（`research/evidence/device-rename-verified-20261031.json`）

2026-10-31 04:56 JST に実機の watchdog kernel panic を確認しています。最終確認時、新たな panic-full はこの記録より後には見つかりませんでしたが、長期安定性の証明ではありません。原因は未特定で、AirQuick や試験手順の関与は否定できません。再発防止と長時間の安定性は未確認です。[障害記録](reports/panic-20261031.md) / [受信側の監査](notes/panic-receive-audit.md)

### 過去の共存・専用版との区別

先行共存候補 `3e53ab5839a795c266c9afdcbd6565ade2c2db5ccd3a0045e2f6ef2eca10fb7d` では、純正画面に Mac と Android を同時表示し、Mac ↔ iPhone / Android ↔ iPhone の 4 方向でそれぞれ 51 B の新規ファイルと SHA-256 一致を確認しました。同じ候補画面で QS → Apple、Apple → QS の両順序、および純正完了バナーを上スワイプで消去した後の QS 受信も確認しています。QS → Apple 試験中に `sharingd` の PID が変わった理由は未特定です。別の Apple 送信 → QS 送信 → QS 受信の逐次試行では、`sharingd`・`AirDrop`・`AirDropUI` の PID は変わらず、手動サービス再起動はありませんでした。純正バナーの残留とスワイプによる消去は AirQuick 無効時にも観測しています。[共存検証](reports/coexistence-validation-20261031.md)

さらに前の共存候補 `0dc6…` では QS 送信直後に Mac を選んだ初回が「待機中」のままで、画面を開き直した再試行が成功しました。`3e53…` では候補画面の項目取得の再利用修正後に両順序を確認しましたが、旧試行の根本原因は確定していません。

以前の Quick Share 専用版は標準 AirDrop の候補や受信経路を抑止する方針でした。その版の LAN 転送、共有形式、取消や中断を最新候補の実績とはみなしません。[共有形式](reports/semantic-share-validation-20261031.md) / [切断・再試行](reports/disconnect-validation-20261031.md) / [P2P 調査](reports/p2p-transport-investigation-20261031.md)

## 使い方と制約

- **Apple 端末との AirDrop:** いつもの純正 AirDrop 画面から相手を選択します。共通 UUID 版では iPhone → Mac を確認しました。逆方向は先行 `3e53…` での記録と区別します。
- **iPhone → Android:** Android で標準 Quick Share の受信画面を開き、iPhone の共有画面から純正 AirDrop 画面の Android 候補を選択します。表示された 4 桁の PIN と共有内容を照合し、Android 側で承認します。
- **Android → iPhone:** iPhone の純正 AirDrop 設定を「すべての人（10分間のみ）」にし、Android の標準 Quick Share で対象 iPhone を選択します。PIN と内容を照合し、iPhone の純正受信確認で承認します。

Quick Share の受信公開は AirDrop 設定が「すべての人」のときに限ります。「連絡先のみ」での Quick Share 受信は実装対象外です。Apple 端末同士の純正 AirDrop における公開・受信の挙動は、OS の設定や両端末の状態に従います。

### Quick Share の端末名を変更する

「設定」→「AirQuick」→ **Quick Share device name** に、Quick Share で使う名前を入力します。純正 AirDrop とシステムの端末名は変更しません。空欄にすると従来の端末名に戻ります。

名前は前後の空白を除いて UTF-8 で100バイト以内です。制御文字を含む名前や上限を超える名前は使用せず、従来の端末名を使います。受信公開中の名前変更は既存の監視処理で反映し、転送中は完了後まで広告名の更新を待ちます。App版の名前設定とは別に保存します。

iPhone 12 mini / iOS 17.0 で、設定の保存、Quick Share の実広告名の更新、Xiaomi 14 の純正 Quick Share での別名表示、Mac の純正 AirDrop での本名表示、設定・Sileo のライトアイコン表示を確認しました。[実機の確認範囲と設定ページの修正](reports/tweak-device-name-icons-validation-20261107.md)。

### Everyone の10分制限を無効にする（0.1.6）

PreferenceLoader を依存に追加しました。「設定」→「AirQuick」→ **Disable 10min restrictions** で切り替えます。既定は OFF です。

- **ON:** AirDrop の「すべての人」を選ぶと、10分後の自動解除を抑止します。Apple AirDrop と Quick Share の両方に関わる受信公開設定です。スイッチを ON にするだけでは「すべての人」に変更しません。
- **手動変更:** 「受信しない」「連絡先のみ」への切り替えはそのまま反映します。受信時の承認も維持します。
- **OFF:** 元の Everyone 選択時刻を基準に、純正の期限監視を再開します。すでに10分経過していれば「連絡先のみ」に戻ります。

設定変更は既存の非同期設定監視で読み込み、通常は再起動せず反映します。設定読み込みが失敗・タイムアウトした場合は純正の期限処理に戻します。必要な私有メソッドの型が一致しない OS では hook を登録しません。純正 AirDrop 設定の「10分間のみ」という表示は変更しません。

**ON の間は、手動で公開範囲を変えるまで近くの端末から発見され続けます。** iPhone 12 mini / iOS 17.0 では、設定ページの表示、11分超の Everyone 維持、期限超過後の Quick Share 51 B 受信と SHA-256 一致、sharingd 再起動後の維持、OFF 時の純正期限復帰を確認しました。他機種・他 OS・長時間利用は未検証です。[実機検証](reports/everyone-timeout-device-validation-20261103.md) / [実装根拠](reports/everyone-timeout-option-20261103.md)。

最新候補の Quick Share 実機転送確認は各方向 51 B のファイルです。旧 Quick Share 専用版で確認した URL、テキスト、写真、複数ファイル、大きなファイルや取消の結果を、この共存候補での確認済み形式とはみなしません。動画、連絡先、Live Photo、フォルダ、異なる共有形式の混在、ほかのアプリの provider は未検証です。送信側のファイル staging は合計 4 GiB、空き容量の確保 64 MiB、provider の timeout 30 秒を条件とします。Quick Share のテキスト・URL は UTF-8 で最大 4 MiB です。

受信時は純正 AirDrop が返したディレクトリを使用し、有効な保存先が得られない場合は受信を拒否します。Quick Share 受信ファイルは同意・登録済み ID とサイズを検査して保存します。ローカルの保存先ディレクトリとそのパスが転送中に差し替わらないことが前提です。

## ビルド

必要なものは macOS、Xcode と iPhoneOS SDK、XcodeGen、Theos、`ldid`、`dpkg-deb`、Swift Package Manager の依存関係を取得できる環境です。Theos の既定パスは `$HOME/theos` です。別の場所にある場合は `THEOS` を設定してください。

ビルド対象は rootless (`iphoneos-arm64`)、arm64 / arm64e、最低 iOS 15.0 です。先行版の共通 UUID 選択経路は **iPhone 12 mini / iOS 17.0 (21A329)** で実機検証しています。選択経路は固定関数位置を使わず、型と API の能力を検査します。0.1.7 の純正進捗表示は別の経路で、対応する image UUID や API の検査を行います。他の構成の機能動作は未確認です。

```sh
./scripts/build-package.sh
```

スクリプトは固定した Google Nearby ソースとパッチを検証・準備し、XcodeGen、SwiftPM 依存関係の解決と検査、framework・tweak のビルド、`.deb` の内容検査を行います。`build-modern-progress.sh` は Swift helper のコンパイルに型宣言用 stub を使いますが、stub の実装はパッケージにリンクしません。パッケージ検査では両 helper の収録と arm64 / arm64e を確認します。Nearby の取得・固定方法は [vendor/google-nearby/README.md](https://github.com/yyyywaiwai/AirQuickCore/blob/main/vendor/google-nearby/README.md) を参照してください。`AIRQUICK_MODERN=1` が既定です。`AIRQUICK_MODERN=0` は比較用ビルド設定であり、実行中の切替機能ではありません。

Theos のビルドには、`PATH` に `gmake` があればそれを優先し、なければ `make` を使います。`AQ_MAKE` で明示的に指定することもできます。このホストでは GNU Make 4.4.1 の `gmake` でパッケージを作成しました。標準の GNU Make 3.81 では過去にインクリメンタルビルドが停止しており、今回の変更後は再試験していません。

生成されたパッケージのパスは通常 `.theos/last_package` に記録されます。内容の再検査と SHA-256 の確認には、次を実行します。

```sh
./scripts/check-package.sh "$(cat .theos/last_package)"
shasum -a 256 "$(cat .theos/last_package)"
```

ビルドの成功やハッシュの表示だけで、上記の実機試験版と同じ内容・動作であるとは判断できません。`AQ_THEOS_DATA_DIR` を変更した場合、`last_package` はその指定先に記録されます。

## 導入と復元

パッケージは `/var/jb/Library` に framework と tweak を配置し、Substrate 互換のフック実装を必要とします。以下は USB 経由の SSH 例です。`TARGET` は対象 iPhone の UDID に置き換えます。ホスト鍵を確認し、認証情報はスクリプトやリポジトリに保存しないでください。

```sh
iproxy --source 127.0.0.1 --udid TARGET 2222:22  # 別ターミナルで起動
./scripts/install.sh "$(cat .theos/last_package)"
```

パッケージ ID は `com.yyyywaiwai.airquick` です。旧 `dev.airquick` 版は `Conflicts` / `Replaces` により導入時に置き換えられます。パッケージ ID の変更自体では Framework の Bundle ID を変更していません。最新候補には上記の端末名・通信媒体の変更が含まれます。

接続先は `SSH_HOST`、`SSH_PORT`、`SSH_USER` で変更できます。既定値は `127.0.0.1`、`2222`、`root` です。導入スクリプトはパッケージを検査して `dpkg -i` を実行します。0.1.10以降のパッケージは設定処理の最後に`sharingd`と`AirDrop`を終了し、次の起動で新版を読み込みます。SpringBoardや端末全体は再起動しません。**進行中の共有は中断するため、転送終了後に導入してください。** 旧版を導入する場合や手動で読み直す場合は、次を実行します。

```sh
ssh -p 2222 root@127.0.0.1 '{ killall AirDrop 2>/dev/null || true; }; killall sharingd'
```

アンインストールして純正動作を確認する場合も、転送終了後に実施します。

```sh
./scripts/uninstall.sh
ssh -p 2222 root@127.0.0.1 '{ killall AirDrop 2>/dev/null || true; }; killall sharingd'
```

削除スクリプトは新旧両 ID の `dpkg -r com.yyyywaiwai.airquick dev.airquick` と、無効化時の `AirQuick.plist.disabled` の削除を行います。受信ファイルは削除しません。再起動後に `sharingd` が再生成されたこと、純正 AirDrop の送受信、必要な受信設定をそれぞれ確認してください。設定は必要に応じて純正設定画面で戻します。試験で追加した CDHash が残る場合は記録し、trustcache 全体の消去は行いません。

旧 ID のパッケージへ戻す場合は、先に `./scripts/uninstall.sh` で新 ID 版を削除し、`./scripts/install.sh --legacy .build/rollback/airquick-3b77842.deb` のように保存版を明示して導入します。旧版の通信条件・機能は当時の検証記録を参照してください。通常のパッケージ検査では旧 ID を受け付けません。

## テスト

```sh
# ホスト試験のみ
AIRQUICK_HOST_ONLY=1 ./scripts/test.sh

# ホスト試験と Simulator XCTest
./scripts/test.sh
```

0.1.7 のホスト全 suite は PASS しました。Simulator XCTest は実施していません。iPhone 12 mini / iOS 17.0 での送信、純正円、取消、Mac への純正 AirDrop は[実機検証](reports/progress-circle-integration-20261103.md)を参照してください。

0.1.6 の Everyone オプションは、ホスト全 suite、arm64 / arm64e の tweak ビルド、設定と依存関係を含むパッケージ検査を PASS しました。Core は未変更の0.1.5バイナリを再利用しています。iPhone 12 mini / iOS 17.0 への導入と実機試験も完了しました。Simulator XCTest は実施していません。[ローカル検証](reports/everyone-timeout-option-20261103.md) / [実機の確認範囲](reports/everyone-timeout-device-validation-20261103.md)。

先行 `6a8129…` のビルド provenance 検査と、パッケージ ID fixture を含むホスト全 suite は PASS でした。ホスト試験は `AIRQUICK_HOST_ONLY=1` で実行したため、Simulator XCTest の成功は含みません。[先行版の検証記録](reports/device-rename-validation-20261031.md)

Simulator を自動選択できない場合は `SIMULATOR_DESTINATION` を指定します。SDK の受信・epoch・bridge に対する個別 host fixture は [tests/p2p-sdk/README.md](https://github.com/yyyywaiwai/AirQuickCore/blob/main/tests/p2p-sdk/README.md) にあります。ホストや Simulator の結果は実機の radio、純正 UI、転送、安定性の検証とは別です。

## 依存コードとライセンス

NearDrop のコードを移植しています。NearDrop、Google Nearby、生成プロトコルコード、SwiftProtobuf、SwiftECC、BigInt、ASN1 などのライセンスは [THIRD_PARTY_NOTICES.md](https://github.com/yyyywaiwai/AirQuickCore/blob/main/THIRD_PARTY_NOTICES.md) とパッケージ内の `/var/jb/usr/share/doc/com.yyyywaiwai.airquick/` を参照してください。
