# 共通 Wi-Fi がない場合の Nearby 接続調査

## v12b：同一 helper 版の双方向 51 B 実機試験

独立 helper v12b で、iPhone の `en0` に IP がない条件のまま、Android 標準 Quick Share との 51 B 転送を両方向で確認した。双方の SHA-256 は `7005f7154254555ff7ea408149f3e0ad44f0249ef5e4293b5b796e109c7abcea` で、保存した自前の証拠ファイルとの比較でも一致した。

- **Android → iPhone**：PIN 3091 を照合し FILE を受諾。新規 Documents ファイルは inode 9469508、mtime `1793413658275229052`、51 B / 上記 SHA。先行 v11 のファイルが不変だったことも確認した（`research/evidence/p2p-v12b-inbound-documents-after-20261031.json`）。v12b では introduction 前の phase 2 に accept response が実際に到着し、その後にファイル受諾と `receiver_disconnect_request` が記録された（`research/evidence/p2p-v12b-inbound-transfer-live-20261031.txt`）。Android の最初の「送信しました」観測は受諾開始の約 2.33 秒後で、手動停止を要しなかった（`research/evidence/p2p-v12b-sender-completion-timing-20261031.json`）。先行 v11 の成功は introduction が先で、この分岐の実証ではない。
- **iPhone → Android**：PIN 6550 を照合し、Phone 送信完了・Android 受信完了を確認。Quick Share の新規 `(3).txt` は 51 B、mtime `1793413806`、上記 SHA。今回はサブフォルダを含む送信前の一覧で不在を確認した（`research/evidence/p2p-v12b-outbound-files-before-20261031.txt`、`research/evidence/p2p-v12b-outbound-files-after-20261031.txt`）。

上記は独立 helper による限定試験であり、純正 AirDrop UI やバックグラウンド自動接続への製品統合ではない。host 17 件 PASS の SDK 受信前 gate も未統合。v12b helper の登録 bundle / data container は実験後に削除した（`research/evidence/p2p-v12b-helper-uninstall-20261031.txt`）。その後の製品 `3b778…` の試験と端末設定の復元は [最新の記録](peer-completion-validation-20261031.md) を参照。

## v9 / v10：一時 helper による逆方向の実機送信

v9 の実機診断では version 2 header の入力 23 B / デコード後 17 B、PSM 非ゼロ、extended=1、slots=5 を記録した。iPhone の `en0` に IP はなかった（`research/evidence/p2p-v9-header-fields-live-20261031.txt`）。

続く v10 は L2CAP 経由の advertisement 取得を実装し、open=1、framed reply=1、command=21、fetch=1、timeout=0、cache=1、PCP hash 一致を記録。helper に Xiaomi 14 が表示された（`research/evidence/p2p-v10-l2cap-discovery-live-20261031.txt`）。iPhone → Android に 51 B を送り、PIN 8490 を照合して Android の標準画面で承認。Phone は送信完了、Android は「受信しました」と表示し、Quick Share の `airquick-android-ui-fix-20261031 (2).txt` の mtime `1793413045`、サイズ、SHA-256 `7005f7154254555ff7ea408149f3e0ad44f0249ef5e4293b5b796e109c7abcea` が、所有する証拠ファイルと一致した。前後の `en0` に IP はなかった。`research/evidence/p2p-v10-outbound-51-result-20261031.json`。送信前一覧は Download 直下だけで Quick Share サブディレクトリを含まないため、当該 `(2)` が送信前に存在しなかったとは証明できない。両端 UI、mtime、サイズ・hash と保存した自前ファイルの比較を根拠とする。

同じ v10 の Android → iPhone は PIN 1427 で NC 接続承認後、`sharing_control` で失敗。phase 0 type 3 → phase 1 type 4 → introduction を待つ phase 2 で type 2 response が到着し、FILE 受諾には至らず Documents は前後とも空だった（`research/evidence/p2p-v10-inbound-transfer-live-20261031.txt`）。先行 v4 の受信成功を v10 の成功と読み替えない。その後の v11 / v12b の結果は上記を参照。

いずれも独立 helper の結果であり、純正 UI・バックグラウンド自動接続・SDK の受信前 write gate は製品に未統合。無共通 LAN での製品としての双方向転送は未完了。

iPhone 内の自前 QA 一時ファイル 77 件は、この時点でローカルへのバックアップと SHA 一致の確認後に削除した（`research/evidence/owned-qa-tmp-cleanup-20261031.jsonl`）。後続の helper 試験と後片付けは最新記録を優先する。

## 一時 helper v4：Android → iPhone の実機結果

一時的な独立アプリで、iPhone の Wi-Fi OFF / `en0` に IP アドレスなし、Bluetooth ON の条件を転送前後に確認した。Android 標準 Quick Share が `AQ-BLE-12mini-Test` を発見し、Nearby Connections の接続を許可後、両端の PIN 8544 を照合してファイルを受諾。Android は「送信しました」と表示し、iPhone が受信した FILE payload は 51 B、SHA-256 `7005f7154254555ff7ea408149f3e0ad44f0249ef5e4293b5b796e109c7abcea` で元ファイルと一致した。独立 helper の実績であり、純正 AirDrop UI に P2P を統合した結果ではない。この v4 では iPhone → Android は未検証だった。後続 v10 の結果は上記を参照。

証拠：`research/evidence/p2p-iphone-wifi-off-20261031.json`、`research/evidence/p2p-after-success-no-wifi-20261031.json`、`research/evidence/p2p-bytesfix-ble-live-trace-20261031.txt`、`research/evidence/p2p-bytesfix-transfer-live-trace-20261031.txt`、`research/evidence/p2p-bytesfix-container-identity-locator-20261031.jsonl`。BLE ログには Core Bluetooth `state=5`、`authorization=0`、scan 開始・advertising 成功を記録しているが、認可値の意味や通信媒体の詳細はこの記録だけで断定しない。

v4 の IPA SHA-256 は `421756997d73beb5999e178d013a2ae4a1a22e89e928927eb4f50e2d0ec9b0b1`。受信物は MCM で特定した実 container の `Documents` にあり、inode 9467260、mtime `1793409954997021419`。実 container が `icli` 登録情報の container とは異なり、`ldid` 既定の CodeDirectoryIdentifier が executable 名になったための差として調査した。v4 時点では CFBundleID と揃えた署名は未検証で、後続 v6 で揃えて署名・導入した。

先行 v2 の PIN 9067 試行は `sharing_control` で失敗。v4 診断では受諾後の type 7 progress を無視して FILE を受信した一方、`BYTES file_match=1` は観測されていないため、旧失敗の原因を断定できない。正常切断後に helper が誤って「disconnected」失敗表示へ上書きする問題も残る。後続 v6 候補は当時導入したが、その時点では未起動だった。

## 逆方向 v8 の実機診断

v8 の実機ログ 213 件では、要求 UUID は FEF3・16 B。最初の filtered service discovery は 0 件、その後に一度だけ行った unfiltered discovery は 6 件で、FEF3 および要求 UUID に一致する service は 0 件だった（`research/evidence/p2p-v8-unfiltered-gatt-live-20261031.txt`）。後続 callback に現れた count=6 は unfiltered 結果が cache に残った可能性があるため、filtered discovery が新たに 6 件を返したとは断定しない。

Android の受信画面を閉じ Bluetooth を OFF にした 20 秒では対象 header / GATT を観測せず、受信待機・Bluetooth ON の 20 秒では 109 件のイベントが再現した（`research/evidence/p2p-v8-android-bt-off-discovery-20261031.txt`、`research/evidence/p2p-v8-android-bt-on-discovery-20261031.txt`）。これは相関であり、広告の送信元の identity を証明しない。Android の global GATT handle table は 5 services で FEF3 を含まなかったが、これも広告 owner と当該 CB peer の同一性を示すものではない（`research/evidence/p2p-v8-android-gatt-handles-filtered-20261031.json`）。この v8 の逆方向転送は未到達。後続 v9 / v10 の結果は上記を参照。

## 逆方向 v7 の診断と、一時的な後片付け

v7 の iPhone → Android 試行では、iPhone は Wi-Fi OFF、Android は受信待機、Bluetooth scan が有効だった。303 件の診断イベントで FEF3 の version 2 header と bloom 一致、GATT 接続成功を観測したが、Core Bluetooth の **filtered service discovery callback はエラーなしでも 0 件**、`service_matches=0`、discovery error 2 となり、逆方向の転送には至らなかった。`research/evidence/p2p-reverse-gatt-diag-live-20261031.txt`。原因や Android 側のサービスの有無は、この観測だけでは確定しない。

一度だけ unfiltered discovery を行う v8 診断候補の unsigned SHA-256 は `6d701d62e57595395c9d5eb7bb97320d87169658b97dd886d16729c7ad765637`。当時は未実機検証だった。その後の v8 診断は上記を参照。製品統合や双方向成功を示すものではない。

v7 試験後の後片付け時点で、一時 prototype app の登録 bundle / data container は `icli uninstall --force` で削除。旧 CodeDirectoryIdentifier 不一致でできた別の自分の container も、metadata identifier・作成時刻・自前 51 B の hash を確認して削除した。受信物の証拠は `.build/nearby-p2p-prototype/proof/received-ble-51-pin8544.txt` に保管。自分で追加した trustcache の hash は残し、全体消去は行っていない。`research/evidence/p2p-phase-helper-uninstall-20261031.json`、`research/evidence/p2p-final-phone-restore-and-owned-container-cleanup-20261031.txt`。

同じ後片付け時点で iPhone Wi-Fi ON / `en0` IPv4 `192.168.64.85`、受信設定 Contacts Only を確認（`research/evidence/p2p-final-health-network-20261031.json`）。Android は Wi-Fi ON・Bluetooth OFF、充電中の画面維持 15。page scan の元値は不明。これらは後続 v8 試験開始前の記録であり、現在状態とは限らない。

## v6 候補と FILE 受信境界の静的調査

先行 v6 候補は CodeDirectoryIdentifier を bundle ID と一致させて署名・導入した。以後の v7 逆方向試行は上記のとおり転送未到達。P2P SDK は製品 tweak に未統合。

Google Nearby `b49afe28273ecccb7f6810006acca92a7858e142` のソース監査では、Nearby Connections の接続受諾は Sharing のファイル受諾とは別。FILE の最初の payload 処理は [ファイル生成](https://github.com/google/nearby/blob/b49afe28273ecccb7f6810006acca92a7858e142/connections/implementation/internal_payload_factory.cc#L434-L495)を行ってから [受信 callback を配送](https://github.com/google/nearby/blob/b49afe28273ecccb7f6810006acca92a7858e142/connections/implementation/payload_manager.cc#L1205-L1289)するため、Swift callback 内の事後拒否だけでは事前の作成・書込みを防ぐ保証にならない。公開 save-path 設定だけでも受諾済み ID・サイズの allowlist や安全な排他的 open を代用できない。これは静的所見であり、実機 exploit は未検証。

検討中の CoreP2PIngress は、FILE 作成前の同期 gate、ユーザー承認済み payload ID・期待サイズ・信頼済み保存先の照合、所有ファイルのみの cleanup を目指す。各 chunk の offset・サイズ・generation と endpoint の対応も必要で、接続・BYTES control・ユーザー承認を混同しない。現時点の **point-to-point / 同時に単一 endpoint** を前提として設計し、その制約を強制・試験する必要がある。複数 endpoint 対応や別 endpoint の同 ID 干渉は対応済みと扱わない。これは保護設計・調査であって、製品実装や安全性の実証ではない。

## FILE 受信前 gate：実 SDK copy による host 実験

認可 registry → 実 SDK factory → 所有 FD → callback の接続候補は、コピーした Nearby SDK を使う host テスト 17 / 17 件に成功し、独立再実行も exit 0（`.build/p2p-ingress-root-rerun-20261031.log`、`.build/p2p-ingress-gate-docs/README.md`）。未登録 FILE、サイズ・ID 不一致、既存ファイル／symlink、取消などの各 fixture を含む。これは **one-shot の単一 endpoint / 単一 FILE 限定**で、Swift bridge・実機・製品には未接続。同意の取得、再接続、複数ファイル、path identity、crash 後回復、quota、BYTES phase・累積制限などは別途必要。host PASS を製品の安全性保証としない。

## 対象と現状

利用者の指定は、iPhone と Android が同じ Wi-Fi に接続していなくても自動的に接続し、転送できること。受信公開は Everyone のみでよく、Contacts Only の認証は対象外。既存の同一 Wi-Fi LAN 上での双方向転送は、この自動接続の成功を意味しない。

以下は Google の公開 Nearby ソース **`b49afe28273ecccb7f6810006acca92a7858e142`** と取得済み iOS 17.0 21A329 の `sharingd` の静的調査であり、それ自体は Android 標準 Quick Share / GMS との一般的な相互運用や BLE-only 転送を実証するものではない。独立 helper で観測した一方向の実機結果は上記に記す。Google の公開実装が対象端末の非公開 GMS 実装と一致する保証もない。prototype は実装中で、製品への接続・実機結果は未完了。

## 公開ソースで分かる条件

- **識別と strategy**：公開 Sharing は service ID `NearbySharing`、`P2P_POINT_TO_POINT`、fast advertisement UUID `0000fef3-0000-1000-8000-00805f9b34fb` を使用する（[Sharing の定数](https://github.com/google/nearby/blob/b49afe28273ecccb7f6810006acca92a7858e142/sharing/nearby_connections_manager_impl.cc#L56-L65)）。regular BLE の service ID hash は SHA-256 の先頭 3 B で、`NearbySharing` では `fc9f5e`（[生成](https://github.com/google/nearby/blob/b49afe28273ecccb7f6810006acca92a7858e142/connections/implementation/mediums/ble.cc#L175-L192)、[SHA-256](https://github.com/google/nearby/blob/b49afe28273ecccb7f6810006acca92a7858e142/connections/implementation/mediums/ble/ble_utils.cc#L82-L84)、[長さ](https://github.com/google/nearby/blob/b49afe28273ecccb7f6810006acca92a7858e142/connections/implementation/mediums/ble/ble_advertisement.h#L63-L64)）。SDK 接続の成功だけで Quick Share のアプリ層互換は証明できない。
- **認証**：UKEY2 の raw verification token は 32 B、Nearby Connections の表示用 token はその別表現の 5 文字。Sharing の 4 桁 PIN は raw token から導くもので、5 文字を raw token の代わりにはできない（[32 B と 5 文字](https://github.com/google/nearby/blob/b49afe28273ecccb7f6810006acca92a7858e142/connections/implementation/encryption_runner.cc#L38-L66)、[Sharing の 4 桁変換](https://github.com/google/nearby/blob/b49afe28273ecccb7f6810006acca92a7858e142/sharing/share_session.cc#L195-L207)）。媒体の接続承認とファイル受領のユーザー同意は別に扱い、token や payload をログへ出さない。
- **発見と広告**：公開 Sharing は短い endpoint info で FEF3 fast、それ以外で regular を選び、discovery に FEF3 を指定する（[広告](https://github.com/google/nearby/blob/b49afe28273ecccb7f6810006acca92a7858e142/sharing/nearby_connections_manager_impl.cc#L232-L241)、[発見](https://github.com/google/nearby/blob/b49afe28273ecccb7f6810006acca92a7858e142/sharing/nearby_connections_manager_impl.cc#L306-L315)）。一方 Swift adapter の既定変換では fast UUID が設定されず、空の場合 fast 広告を無視する経路がある（[adapter](https://github.com/google/nearby/blob/b49afe28273ecccb7f6810006acca92a7858e142/connections/swift/NearbyCoreAdapter/Sources/GNCDiscoveryOptions%2BCppConversions.mm#L26-L37)、[判定](https://github.com/google/nearby/blob/b49afe28273ecccb7f6810006acca92a7858e142/connections/implementation/p2p_cluster_pcp_handler.cc#L638-L643)）。regular は GATT を使う経路があり、Android が iOS の広告と完全な GATT データを解釈できるかは未検証（[BLE 実装](https://github.com/google/nearby/blob/b49afe28273ecccb7f6810006acca92a7858e142/connections/implementation/mediums/ble.cc#L1495-L1563)）。
- **ペイロードと帯域**：Sharing は frame と file を別 payload として ID で関連付ける。異なる payload の受信順序は保証されない（[Sharing 送信](https://github.com/google/nearby/blob/b49afe28273ecccb7f6810006acca92a7858e142/sharing/outgoing_share_session.cc#L287-L307)、[Google のデータ交換仕様](https://developers.google.com/nearby/connections/swift/exchange-data)）。公開 Sharing は帯域自動 upgrade を無効にしており、SDK の既定と混同しない（[Sharing 設定](https://github.com/google/nearby/blob/b49afe28273ecccb7f6810006acca92a7858e142/sharing/nearby_connections_manager_impl.cc#L197-L201)、[Swift adapter 既定](https://github.com/google/nearby/blob/b49afe28273ecccb7f6810006acca92a7858e142/connections/swift/NearbyCoreAdapter/Sources/GNCAdvertisingOptions.mm#L21-L28)）。

## iOS の媒体・権限の制約

Google の Apple platform factory は BLE と hotspot client を提供する一方、Bluetooth Classic と Wi-Fi Direct の実装を返さない（[factory](https://github.com/google/nearby/blob/b49afe28273ecccb7f6810006acca92a7858e142/internal/platform/implementation/apple/platform.mm#L182-L220)）。iOS 側の hotspot は host ではなく、相手から取得した設定への **client 参加**である（[hotspot の役割](https://github.com/google/nearby/blob/b49afe28273ecccb7f6810006acca92a7858e142/internal/platform/implementation/apple/wifi_hotspot.h#L125-L129)、[参加実装](https://github.com/google/nearby/blob/b49afe28273ecccb7f6810006acca92a7858e142/internal/platform/implementation/apple/Mediums/Hotspot/GNCHotspotMedium.m#L80-L149)）。このため無共通 LAN で両方向に利用できるかは、相手の hotspot host、参加権限、切替後の通信を個別に検証する必要がある。

通常 app 向けの Google の [iOS セットアップ](https://developers.google.com/nearby/connections/swift/get-started) は Bluetooth・ローカルネットワークの利用説明と、hotspot 利用時の位置情報・必要 entitlement を案内する。Apple の [HotspotConfiguration entitlement](https://developer.apple.com/documentation/bundleresources/entitlements/com.apple.developer.networking.hotspotconfiguration) と [NEHotspotConfigurationManager](https://developer.apple.com/documentation/networkextension/nehotspotconfigurationmanager) の承認条件、[joinOnce の foreground 制限](https://developer.apple.com/documentation/networkextension/nehotspotconfiguration/joinonce)、[Core Bluetooth のバックグラウンド制約](https://developer.apple.com/library/archive/documentation/NetworkingInternetWeb/Conceptual/CoreBluetooth_concepts/CoreBluetoothBackgroundProcessingForIOSApps/PerformingTasksWhileYourAppIsInTheBackground.html) も考慮が必要。ネットワークが切り替わり得るため、利用者の承認と元の状態の復元を検証する。

取得済み `sharingd` の静的 entitlement には private Bluetooth 関連キーがあるが、公開 `HotspotConfiguration`、`wifi-info`、`multicast` は見当たらなかった。通常 app 用の契約を daemon にそのまま当てはめることも、private entitlement を hotspot API の利用可能性の証明とすることもできない。実行主体・foreground 状態・権限・承認 UI を実測する必要がある。

## 段階的な検証項目

1. 双方が同じ Wi-Fi を使用しない条件で、Android 標準 Quick Share と iOS の BLE 発見・広告を両方向で確認する。FEF3 fast と名前付き regular GATT、foreground / background、権限拒否を分けて記録する。
2. raw token 由来の PIN の一致、純正画面での受諾・拒否を確認し、接続自体とユーザー同意を区別する。機密 token、SSID、パスワード、転送内容はログに残さない。
3. 実機間で小さなファイルを双方向転送し、受信物のサイズと SHA-256 を照合する。BLE-only の成功、hotspot 参加・転送の成功、速度・中断・取消・元のネットワークへの復元を個別に確認する。

独立 helper v12b の 51 B 双方向転送を確認したが、純正 UI 統合、切断や復元は未検証。無共通 LAN での製品としての双方向自動接続・転送を完了扱いにしない。

## 独立 prototype の実機起動結果

一時的な `helper0.ipa` は container 化された user app として署名・登録されたが、実機起動時に protobuf `MessageLite` の vtable 関連処理で `EXC_BAD_ACCESS` / SIGSEGV が発生し、Bluetooth の許可前に終了した。クラッシュ記録は pointer authentication failure の可能性を示すが、原因は確定していない。証拠：`research/evidence/p2p-prototype-install-20261031.txt`、`research/evidence/p2p-prototype-launch-crash-summary-20261031.txt`。

これは独立アプリのクラッシュであり、共有 tweak のクラッシュや 04:56 の kernel panic が再発した証拠ではない。後続 v12b の限定的な双方向 51 B 成功は冒頭を参照。初回クラッシュと後続成功の因果関係は断定しない。他の条件での GMS 互換性、長時間安定性、純正 UI 統合は引き続き未確認。
