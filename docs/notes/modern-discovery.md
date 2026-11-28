# iOS 17 の専用 AirDrop 画面：探索モデル調査

## 最新状況（2026-10-31 06:38 JST）

- 04:56 の端末再起動は、保存された panic-full レポート（`research/evidence/panic-20261031/panic-full-2026-10-31-045625.000.ips`） により **kernel watchdog panic** と確認された。watchdogd の 90 秒無応答が報告されているが、fixture・hook との因果関係や無応答の根本原因は特定されていない。04 時台の操作停止記述は当時の判断であり、現在も停止中という意味ではない。
- 06:31 の独立 process fixture は private application-service endpoint と result を C で生成し、別々の endpoint/result TXT を付けて Swift `NWBrowser.Result` の added に渡した。弱参照による create-reference release の確認も PASS（fixture 出力（`research/evidence/modern-app-endpoint-ownership-sh-20261031.txt`）、[fixture source](https://github.com/yyyywaiwai/AirQuickTweak/blob/main/tests/modern-discovery/app_endpoint_main.swift)）。実 AirDrop 画面への表示、remove/change、長期寿命は未検証。
- 06:38 の独立 fixture は実機の `_DDEndpointDecoration` metadata / PAC / VWT を用いた waiting、sending、sent、cancelled、空の failed の構築・破棄を PASS（fixture 出力（`research/evidence/modern-decoration-device-enum-20261031.txt`）、[fixture source](https://github.com/yyyywaiwai/AirQuickTweak/blob/main/tests/modern-discovery/decoration_device_fixture.mm)）。live picker の `decorate` 呼出し、文字列付き PIN／failed、UI の値域・取消は未検証。
- 現在の `AQNearbyBridge` は各 process に独立した singleton で、探索の共有所有者数を `discoveryUsers` 整数で管理する。以下の単一 `discovering` bool に関する指摘は変更前の履歴。modern discovery は selection-ready が既定 NO で coordinator 未接続、専用画面の送受信は未検証。

## 要点

- 実機の担当者による観測では、選択した専用 AirDrop 画面は `AirDrop.AirDropDiscoveryViewController` → SwiftUI `DeviceDiscoveryUI._DDDeviceBrowserView` で、`SFAirDropBrowser` 実体は 0 件。旧 `AQBrowser` フックがこの画面の探索を更新するという根拠はない。これらは当該セッションの観測で、全画面・全 OS の断定ではない。
- **公開 `DeviceDiscoveryExtension` のイベントを報告しても専用 AirDrop 画面に現れることは実証されていない。** Apple が記述する経路はアプリの extension からシステムへメディア受信機を報告し `AVRoutePickerView` に表示するものである。[DDDiscoveryExtension](https://developer.apple.com/documentation/DeviceDiscoveryExtension/DDDiscoveryExtension)、[DDDeviceEvent](https://developer.apple.com/documentation/devicediscoveryextension/dddeviceevent)。以下の型が似ていても、AirDrop picker との接続を仮定しない。

## 参照した iOS 17.0 (21A329) 実体

`~/Library/Developer/Xcode/iOS DeviceSupport/iPhone13,1 17.0 (21A329)/Symbols/System/Library/` 以下。抽出済みシンボルイメージの静的解析であり、端末上の動作自体の証明ではない。

- `PrivateFrameworks/DeviceDiscoveryUI.framework/DeviceDiscoveryUI` SHA-256 `d4ded22d4556dd4f1a5329e7099885f3e056e8e1281f922d6e4a8f326cd342b6`。
- `Frameworks/DeviceDiscoveryExtension.framework/DeviceDiscoveryExtension` SHA-256 `62103e4850c48306f8e7fb055b1d465f642b81938ac0259130239d8a59e25a02`。
- `PrivateFrameworks/DeviceAccess.framework/DeviceAccess` SHA-256 `c3c603293145018375ba4e3daef569cc32dea7b572295e447ae93583ba86bdc3`。
- 型宣言・公開 availability は Xcode の現行 iPhoneOS 27.1 SDK `System/Library/Frameworks/DeviceDiscoveryExtension.framework/Headers/{DDDevice,DDEvent,DDExtension}.h` を参照。現行ヘッダのみで 17 の挙動を断定しない。iOS 17 バイナリ上の該当 selector の存在を `xcrun nm` で照合した。

## DDDevice / DDDiscoverySession の署名と数値

現行 SDK ヘッダと 17.0 実体で存在を確認できる公開 Objective-C API：

```objc
- (instancetype)initWithDisplayName:(NSString *)displayName
                           category:(DDDeviceCategory)category
                       protocolType:(UTType *)protocolType
                         identifier:(NSString *)identifier; // DDDevice
- (instancetype)initWithEventType:(DDEventType)type device:(DDDevice *)device; // DDDeviceEvent
- (void)reportEvent:(DDDeviceEvent *)event; // DDDiscoverySession
```

`DDDevice` は `displayName`、`identifier`、`category`、`networkEndpoint`、`protocolType`、`state`、`txtRecordData` などの getter / setter が 17.0 実体にある。`supportsGrouping` も同様。公開ヘッダで `init` は unavailable。`displayImageName` は iOS 18 以降なので 17 向けに使わない。セッターの存在は AirDrop 表示への反映を意味しない。

現行 SDK ヘッダでは `DDEventType` の unknown/found/lost/changed は `0/40/41/42`、`DDDeviceState` の invalid/activating/activated/authorized/invalidating は `0/10/20/25/30`。17.0 の `DDEventTypeToString` は `0, 40, 41, 42`、`DDDeviceStateToString` は `0, 10, 20, 25, 30` にそれぞれ分岐する。数値範囲の照合であり、画面の選択イベントや transfer 状態であるという意味ではない。category は現行 SDK の 0〜5 が旧来の speaker/TV/computer、6 の AccessorySetup は 17.0 の `DDDeviceCategoryToString` では範囲外。OS バージョンをまたぐ API 保証ではない。

17.0 実体には内部 `-[DDDevice createDADevice]` と `-[DDDeviceEvent createDADeviceEvent]` があり、`DeviceAccess` の `DADevice` / `DADeviceEvent` を参照する。`DADevice` に `identifier`, `name`, `networkEndpoint`, `state`, `endpoints` 等の getter / setter があるが、名前と selector の存在だけでは引数型や AirDrop 連携は確定しない。`DDDiscoverySession.reportEvent:` は保持済み handler の存在時に block を呼ぶ命令列であり、任意に作った session に report すれば UI に届くことを意味しない。

## AirDrop 側の別モデルと未解決箇所

別担当者の実機報告：`DeviceDiscoveryUI.DeviceBrowser` の Swift metadata に `_endpoints`, `_endpointMetadatas`, `airDropClient`, `browser`。同じ報告で `_DDDevicePickerViewController_iOS` の `decorate(_:with:)`（UUID + `_DDEndpointDecoration`）、`endpoints`（`Combine.PassthroughSubject<UUID, Error>`）、`NWBrowser.Descriptor`, `NWParameters`, `Sharing.SFAirDropClient` を受ける initializer の Swift シンボルを確認。これらは **Swift ABI** であり Objective-C selector に置き換えられない。手元の共有キャッシュ抽出イメージは当該 Swift public symbol を `nm` に表示せず、実機報告のシンボル名・呼出結果を独立再検証していない。

17.0 `DeviceDiscoveryUI` の文字列には `Endpoint is missing id. Skipping`, `Endpoint is missing txt record. Skipping`, `Receive endpoint with unknown device relationship. Dropping`、relationship 別の device name / contact ID / model 不足に関する診断がある。バイナリへの文字列存在は、どの入力でどの画面がこの分岐に到達するかまでは証明しないが、単なる名前付き偽 endpoint を入れるだけでは候補にできないおそれを示す。

**未解決**：AirDrop 画面での endpoints 発見・変換・差分通知と選択の正確な Swift 型・ABI・queue、受理される endpoint metadata の作成条件、選択後のアイテムと送信経路、画面破棄後の解除。まず実機上の既存 picker と本物 endpoint の生成・選択コールを受動的に対応付け、Quick Share の追加・消失・選択を狭い範囲で検証する。`DDDevice`、`DADevice`、private Swift storage に直接書き込む設計は未実証。選択・実転送・中止・通常 AirDrop の維持はこの調査では未検証。

## 実装に向けた追加静的調査（2026-10-31）

### 型付き getter のコンパイル試験

`research/evidence/dedicated-airdrop-modern-symbols.jsonl` の DeviceDiscoveryUI 側を全件デマングルすると、picker に次の export がある（存在は当該実機の export 列挙、振る舞いは未観測）。

```swift
// private framework から推定されたシグネチャ。公開 SDK 宣言ではない。
var endpoints: Combine.PassthroughSubject<Foundation.UUID, any Error> { get }
func decorate(_ id: UUID, with: _DDEndpointDecoration)
init(_ descriptor: Network.NWBrowser.Descriptor,
     parameters: Network.NWParameters, airDropClient: Sharing.SFAirDropClient)
```

`_DDEndpointDecoration` は `none(String?)`, `waiting(String?)`, `sent(String?)`, `declined(String?)`, `cancelled(String?)`, `failed(String, String?)`, `sending(Double?, String?)`, `request(String, String, Action, Action?, () -> (), String?)` の case 記号がある。`Action` は `init(_: String, operation: (Any?) async throws -> ())`。引数名・queue・enum レイアウト・操作の意味はシンボルからは確定しない。

`research/probes/abi/modern-picker-abi-probe.sh` は、`NSObject` extension の `@_silgen_name` で正確な getter シンボルを宣言し、Xcode 27.1 SDK で iOS 17 arm64e 向けにアセンブリを生成して `self=x20` と直接分岐命令を assert する。2026-10-31 の実行は PASS。これは**コンパイル時の呼出規約の部分確認のみ**で、iOS 17 実体の getter ABI、メモリ管理、リンク、コード署名、PAC、スレッド、実行結果は検証していない。`NSObject` という受信型で真のインスタンス以外を渡せば危険。Swift 型の同名 module stub では型の dynamic cast に picker の型 metadata accessor が必要で、共有された runtime export リストには当該 accessor がなく、利用できるか別途要確認。

**さらに、この getter は現在表示中の画面で使えると確認されていない。** `dedicated-airdrop-actual.jsonl` で実在が確認されたのは `AirDrop.AirDropDiscoveryViewController` と直下の `_UIHostingView<_DDDeviceBrowserView>`。`_DDDevicePickerViewController_iOS` はクラスとシンボルの列挙だけであり、そのインスタンスがこの画面にある証拠ではない。getter の `PassthroughSubject` への sink は選択の追加観測候補であり、既存の native subscriber の送信を抑止するものではない。Quick Share ID だけを元処理から分岐させる手段が別途必要。

### endpoint 供給の障害と次の確認

- 現行公開 Network SDK の `NWBrowser.Result` は `endpoint`、`interfaces`、`metadata` が read-only で公開 initializer がない。公開 `NWBrowser.Descriptor` には `.bonjourWithTXTRecord` と `.applicationService` があるが、Android の `_FC9F5ED42C8A._tcp` の Bonjour result を AirDrop の model に直接混ぜられることは示さない。`Sources/AirQuickCore/NearbyConnectionManager.swift` は Quick Share 用に前者で発見する。
- 17.0 Network binary（SHA-256 `25d1c176490bba657293c71710d932989917a2b36f82abb36839c90cef365edf`）には private export `nw_browse_result_create`、`nw_browse_result_set_txt_record_object`、`nw_endpoint_set_device_id`、`nw_endpoint_set_device_name`、`nw_endpoint_set_device_model`、`nw_endpoint_set_contact_id`、`nw_endpoint_create_application_service` がある。export 名は存在の証拠に限り、引数・所有権・実機 UI の対応は示さない。少なくとも `nw_endpoint_set_device_name` の命令列は内部 endpoint type 6 を条件にする（`0x188600e40–0x188600e50`）；通常の Bonjour endpoint に任意適用できるとは言えない。
- DeviceDiscoveryUI 17.0 binary の `0x223bbfbd4` に radare2 が同一 function として識別した領域があり、文字列参照 `0x223bc0264`（id 欠落）、`0x223bc050c`（TXT 欠落）、`0x223bc13b4`（relationship 不明）、`0x223bc1b30`（classroom の name 欠落）などを含む。静的参照と診断文だけでは実際の型、TXT の key/value、relationship 値・条件順序を確定できない。
- `Sharing.SFAirDropClient` は 17.0 `Sharing.framework/Sharing` に型がある（SHA-256 `e2d4d4733061b2ae97f7ac355250b0b56029aa8e013cda0ed46eb109cfa4b6ad`）。元画面の client 取得・initializer・接続、endpoint metadata の取得可否は未解明。新規 client を憶測で作るより、元画面が所有する model / client とその queue を実測して使う方が小さいが、アクセス手段も未確認。

### 検証順と中止条件

1. 現画面に picker インスタンスが実在するか、実在しなければ `DeviceBrowser` の発見更新入口とタップ後の Swift closure を特定する。購読の UUID と native の transfer 開始・共有アイテム取得・画面破棄を同一セッションで対応付ける。
2. 実 AirDrop endpoint とその browse result から ID、型、TXT、relationship、表示名を読み取り、失敗条件を一つずつ検証する。使うなら private C の完全な型・所有権・mutable 制約を実体と呼出元で確認する。ネットワークへの偽の AirDrop advertisement や実 recipient への誤送信は行わない。
3. 当時案は Quick Share 用 UUID ↔ device ID を UI 有効期間中で一意に管理し消失・停止時に消すことだった。現設計は誤った native 送信へ落とさないよう process 生存中 tombstone を保持する。対象 UUID のタップ**前に**既存 AirDrop の送信開始を抑止できる位置で分岐し、通常 UUID は元経路へ。共有アイテムの取得・PIN・失敗・取消・進捗の対応と、アプリ側受信/送信実体を個別に実証する。

現時点では実装可能な一連の注入・選択フックは確定していない。型が揃わない Swift storage への直接書込み、未検証の enum の組立て、picker 追加購読だけを選択横取りとして使うことはしない。

既存 `safari-classes.json` と `sharingd-classes.json` には `Sharing.SFAirDropClient` の `-init` が列挙されるが、その initializer が必要な Swift 初期状態・XPC 接続を確立する証拠はない。Sharing binary に `sharedConnection` selector はあるが、どの class の接続か・AirDrop client に関係するか不明。bootstrap の代用として呼ばない。

## C Network browse gateway の候補（2026-10-31）

### 実体で確認できた部分

公開 `Network.framework/Headers/browser.h`：`nw_browser_browse_results_changed_handler_t` は `void (^)(nw_browse_result_t old_result, nw_browse_result_t new_result, bool batch_complete)`。handler と callback queue は start 前に設定し、`batch_complete` は batch の最後を示す。add/remove は null の old/new を `nw_browse_result_get_changes` で解釈する。キャンセルは非同期で cancelled state が最後。これらは現行 SDK の公開契約である。

17.0 Network の Swift symbol と命令列（上記 Network binary の hash）に次を確認した：

- `NWBrowser.browseResultsChangedHandler.setter` の `0x1883563b4` は `_nw_browser_set_browse_results_changed_handler` に直接 `bl`。これにより、このバージョンの Swift browser が C handler を設置することは静的に確認できる。直接分岐なので、他 module の import symbol 差し替えだけではこの call site を捕捉できない。function entry を変更するなら arm64e/PAC・対象 OS・hook の影響範囲に関する検証が必要。
- closure `0x188356400` は old と new を `NWBrowser.Result.init(nw:)`（`0x1883541fc`）に渡し、Result initializer は `nw_browse_result_copy_endpoint`、`nw_browse_result_enumerate_interfaces`、`nw_browse_result_copy_txt_record_object` を使う。したがって正しく構成された C result を純正 callback に渡す経路は**静的に有望**だが、関数の存在は合成 result の受理や UI 更新を証明しない。
- `nw_browse_result_create`（`0x1883f0324`）は x0 の endpoint を格納して interface を調べる。interface があれば結果側に移し、渡した endpoint 側を `nw_endpoint_set_interface(endpoint, NULL)` で変更する命令がある。既存 Quick Share result の endpoint をそのまま渡すと副作用を起こし得るため、使う場合は独立した endpoint と所有権を検証する。`nw_browse_result_set_txt_record_object` は x0=result, x1=TXT object を保持し、immutable flag がある場合は変更しない（`0x1883f0c90–0x1883f0ca0`）。これらは private API の推定であって宣言や実行結果ではない。
- `nw_endpoint_set_device_id` の第 2 引数は `strdup` される C 文字列であり UUID バイト列ではない（`0x188251538–0x18825154c`）。`nw_endpoint_set_device_name`、`_model`、`_contact_id` の第 2 引数も C 文字列として複製し、endpoint type 6 以外では設定を実行しない。`nw_endpoint_set_service_identifier` の第 2 引数は 16 バイトを直接コピーする（`0x188600388–0x18860039c`）。`nw_endpoint_create_application_service` は名前と非 null の 16 バイト service UUID を受けると推測できる（`strlen`、初期化後に `ldr q0, [x23]`）が、完全な型宣言・ownership・各 ID の画面上の意味は未確認。device ID と service UUID を混同しない。
- `NWEndpoint.deviceID` の Swift getter/setter は `String?`。これは UUID 形式に必ず変換されることを意味しない。専用画面が必要とする ID の形式、TXT key/value、relationship の算出方法と許可値はまだ未判明。Sharing の `DeviceRelationship` と `FetchEndpointMetadata` 型名だけではその値や仕組みを確定できない。

### 実装経路の評価

候補は native AirDrop browser の作成・handler・queue・開始・停止を実際に識別し、その handler を保持したまま同 queue で Quick Share 分の old/new C result を差分注入する方法。通常 AirDrop の変更を元 handler に欠落なく転送し、QS の安定 ID・old result・batch_complete・消失・閉画面・cancelled の寿命を守る必要がある。Quick Share の browser の結果は別の `_FC9F5ED42C8A._tcp` サービスであり、それをそのまま AirDrop endpoint に見せられる証拠はない。

現在の観測では当該画面の native browser descriptor や callback の登録順、実際の queue は不明。read-only 担当者の報告では AirDrop プロセスが終了しており、画面再表示時の受動取得が必要。現段階で安全な生成条件が未確定のため製品実装は行っていない。

送信分岐は別問題。`AirDropNavigationController.airDropViewServiceWillStartTransferToRecipient:` という ObjC selector が存在するが、呼出時点・処理抑止力は未検証。iOS 17 の `SFShareSheetRecipient` は `realName`, `displayName`, `formattedHandles`, `contactIdentifier` を持ち、endpoint UUID getter を確認できていない。名前だけによる Quick Share 判別は衝突し得る。選択対象の UUID が渡される実送信開始の手前を特定し、対象だけを分岐させた後、共有アイテムや cancel/progress が正しく流れることが必要である。

この逆アセンブルから推測できる C 呼出の最小形（**ヘッダで照合した正式宣言ではなく、return/nullability/所有権が未確定**）：

```c
// nw_browse_result_t candidate_create(nw_endpoint_t endpoint);
// void candidate_set_txt(nw_browse_result_t result, nw_txt_record_t txt);
// void candidate_set_device_id(nw_endpoint_t endpoint, const char *id);
// void candidate_set_device_name(nw_endpoint_t endpoint, const char *name);
// void candidate_set_device_model(nw_endpoint_t endpoint, const char *model);
// void candidate_set_contact_id(nw_endpoint_t endpoint, const char *contact);
// void candidate_set_service_identifier(nw_endpoint_t endpoint, const uint8_t id[16]);
// nw_endpoint_t candidate_create_application_service(const char *name, const uint8_t id[16]);
```

署名を利用可能な API と誤認しないよう、これらをコンパイル・リンク・実行していない。とくに `service_identifier` の 16 バイトが UI の選択 UUID と同値なのか、デバイス ID はどの書式か、relationship をどこから取得するかは未証明である。

### 単独プロセスの iOS 17 実機 fixture：PASS

`tests/modern-discovery/` の arm64e executable を作り、iPhone13,1 / iOS 17.0 (21A329) の単独 headless process で実行した。binary SHA-256 `2ea886f52f58ba89cb3635746232c9b9c4fb3a1df0efd866932d01ca73c288b0`、出力 `research/evidence/modern-c-browse-fixture.txt`。端末上の試験 executable は終了後削除した。

1. プロセス内の `nw_browser_set_browse_results_changed_handler` を ElleKit `MSHookFunction` で hook。自前の `_aqfixture._tcp` browse descriptor だけで C handler を保持し、元の setter に handler を渡す。その後に別の自前 `_aqother._tcp` browser を開始しても保持先が置き換わらず、fixture の追加イベントが届いた。
2. 公開 Swift `NWBrowser` が ready になった同じ callback queue 上で、独立した Bonjour endpoint を生成し、`nw_endpoint_set_device_id` の文字列を C getter で確認。private `nw_browse_result_create` を用いて新しい result を作り、その result の endpoint から同一 device ID を読み戻す。
3. 公開 `nw_txt_record_create_dictionary` と `nw_txt_record_set_key` で `aqprobe=ok` を作り、private setter で result に保持させる。捕捉した本来の handler に `(NULL, result, true)` を渡すと、実際の Swift handler が service endpoint（name、type、domain）、同じ TXT、該当 result の `.added` を受け取って PASS。

これは iOS 17.0 の当該機器での C→Swift **added 経路**の実測であり、AirDrop 画面、application-service endpoint、表示に必要な TXT・relationship、remove/change、実送信のいずれも証明しない。Bonjour endpoint は type 6 ではないので name/model/contact setter は実行していない。private C 宣言の完全な所有権や他 OS への ABI 互換性も未確定。

## 専用 AirDrop 画面の実体と識別子（オフライン静的解析）

実機から read-only で取得した `.build/native/AirDrop`（非公開、SHA-256 `87635fff0e1e2f91de16c7eae17706c40bf0f82b78ac21e21607afa60af5f663`、iOS 17.0 21A329）を `xcrun llvm-objdump` と `dyld_info -fixups` で照合した。以下は命令列と chained-fixup の解析であり、新しい UI 操作や runtime trace ではない。

- `AirDropDiscoveryViewController.init(hostAppBundleID:)` は `0x100010244–0x10001024c` で `nw_browse_descriptor_create_application_service("airdrop")` を呼び、Swift descriptor に変換する。`_FC9F5ED42C8A._tcp` Bonjour の browser とは別の descriptor。
- 同 initializer `0x100010200–0x10001023c` は `NWParameters.airDropClientBrowserParameters(domain: "com.apple.airdrop", type: "AirDropNetworkAgent", bundleID: hostAppBundleID)`、`0x1000101ac–0x1000101e4` は `SFAirDropClient(identifier: .shareSheet)` を構築。`0x1000102a0–0x1000102e4` は descriptor、parameters、client から `_DDDevicePickerViewController_iOS` を作成し controller の `browserViewController` に格納する。個別の runtime 呼出・queue は未観測。
- 前節の picker 実体に関する記述を補足すると、クラスの存在だけでなく当該 controller initializer に picker を生成する経路がある。観測済みの `_UIHostingView<_DDDeviceBrowserView>` と矛盾しない。ただし画面上の実際の instance・タイミングは静的結果だけで確定しない。
- chained-fixup は `endpoint(for: UUID) -> NWEndpoint?` と picker type metadata accessor も import している。以前の runtime export の列挙はフィルタ済みであり、それらの不在を示すものではなかった。endpoint(for:) の呼出 `0x1000125b8` と endpoints getter の呼出 `0x1000111d0` を確認。
- `NWEndpoint.endpointUUID()` (`0x10002970c`) は endpoint の C 実体を取得し、`nw_endpoint_get_service_identifier(endpoint, 16-byte output)` に渡し、16 bytes で `Foundation.UUID.init(uuid:)` する。17.0 Network の getter は type 6 の service identifier を出力先にコピーする。これはこの関数の選択 UUID に関する直接の静的証拠で、`deviceID` C string とは別物。
- result の TXT と endpoint の TXT は別保管。`nw_browse_result_set_txt_record_object` が対象とするのは result、`nw_endpoint_set_txt_record` (`0x18849e638–0x18849e640`) は endpoint の slot。公開されていない Swift `NWEndpoint.txtRecord` getter (`0x1883631e4`) は `nw_endpoint_copy_txt_record` を使う。上記 PASS fixture は result 側のみを設定しており、AirDrop の「endpoint missing txt」判定の通過を示さない。この UI が実際にどちらの getter を使うかは未解決。

### relationship の限定的な復元

17.0 `Sharing.framework` の Swift reflection field metadata では `SFAirDrop.TXTRecord` は `deviceRelationship: SFAirDrop.DeviceRelationship`、後者の case 名は `sameAccount`, `contact`, `stranger`, `classroom`。`0x1a73d3814` の関数は `deviceRelationship` キーの値を読み、符号付き 10 進整数に変換し、0〜3 を byte として保存、読取失敗または範囲外なら byte 2 を保存する（`0x1a73d3aa8–0x1a73d3b44`）。該当関数が NWTXTRecord から呼ばれる経路はまだ検証していない。

DeviceDiscoveryUI `0x223bc0920–0x223bc0948` は Sharing の定数値 **2** と比較して `nw_endpoint_get_device_name` を呼び、値が欠けると `0x223bc176c` の `Stranger endpoint is missing device name` 診断に到達する。よって `deviceRelationship=2` と application-service endpoint の name を備えた候補は具体的な次の fixture 仮説だが、画面描画・選択・他の必須情報を満たすことは未実証。実際の AirDrop recipient と混同せず、独立 fixture でのみ検証する。

## 次段階の設計レビュー（04 時台の履歴：当時は端末操作を停止）

当時は panic の診断ログと原因が未確認だったため、復旧・調査中の操作と注入を停止していた。その後 kernel watchdog panic と判明したが、fixture や hook との因果関係は未確定。以下の記述は当時のソースと保存済み結果によるレビューであり、現在の状態は冒頭を参照。

### 最小の候補と完了条件

1. 既存の `tests/modern-discovery/` をもとに、まず **オフラインの mock** で candidate endpoint の組立てと add/change/remove、ID 対応、キャンセル・閉画面後の無効化を検証する。iOS 実体は動かさない。各 device ID と UI 用 16-byte service UUID は別に保持し、同一 device の更新は同じ UUID を使う。名前は一意識別子にしない。
2. 端末の安定性と原因調査が完了した後で、次の独立 headless fixture に限って application-service endpoint / service UUID・name と **endpoint 側** TXT `deviceRelationship=2` を検証する。現行 fixture の実証範囲は Bonjour endpoint・result 側 TXT・added 一回だけ。private creator / setter の正確な署名・ownership と Swift 側の読み戻しを確認し、既存 endpoint の interface を書き換えない。端末での実行時期は別途判断する。
3. その後に初めて、本物の AirDrop browser を受動的に識別して queue・lifecycle・コール順を記録する。descriptor `.applicationService("airdrop")` だけでは同じ process の他の同名 browser と picker を区別できない。picker と native browser の所有関係、複数 instance、画面終了・再表示・キャンセルを実証したうえでのみ検討する。
4. **選択横取りは探索と別のゲート**。UUID 対応のある Quick Share の選択だけ純正の AirDrop 送信開始より前で処理し、他の選択や元の callback を誤配送しない経路を特定する。`SFShareSheetRecipient` の表示名は UUID ではなく、通知 selector の抑止は送信処理の抑止を保証しない。非ファイル item、共有データの寿命、PIN の確認、拒否・進捗・取消を扱えなければ成功扱いしない。

### 未確定 ABI、キューと寿命

- 当時未確定だった private C `nw_browse_result_create`、`nw_browse_result_set_txt_record_object`、`nw_endpoint_create_application_service`、`nw_endpoint_set_txt_record` および device/name/model setter は、実体の命令列または部分 fixture からの推定。完全な prototype、nullability、変更後の immutable 条件、arm64e の関数ポインタ認証の全組合せは検証されていない。後の application endpoint と browse result の +1 ownership の fixture 結果は冒頭参照。短命 fixture の成功は leak や製品の長期寿命を検証しない。
- Swift `NWBrowser` から public C handler 登録への直接分岐を確認したが、fixture は自分の process の hook と既知 serial queue のみ。実 AirDrop process の queue 取得、ready 前後・待機・cancelled の順序、hook の reentrancy、動的ライブラリ解放、停止後に保留された callback の挙動は不明。main queue に戻すだけで安全と決めない。UI 側 state は元の callback と同一の直列実行順序を保ち、停止世代に属する非同期作業を破棄する必要がある。
- 元 handler の block は適切に copy/retain し、解除・再登録・null handler・cancelled・dealloc に対応する。result の old/new と `batch_complete` は native の期待に合わせる。retain cycle や複数 browser 間の handler 上書きは許容しない。現行 fixture は一度だけ合成追加し process 終了するため、これらの cleanup を検証していない。
- `_DDDevicePickerViewController_iOS` と `SFAirDropClient.send` の export は Swift ABI / async ABI、`_DDEndpointDecoration` は private enum。既存の compile-only getter 試験だけで actor・queue・enum layout・async 送信を安全に呼べることにはならない。C result の bridge はこれらの直接呼出を回避する候補だが、選択 intercept や native 進捗表示は未解決のまま。
- `MSHookFunction` は entry hook で、fixture では意図した process 内で動作した。共有キャッシュ上のコード・arm64e/PAC・別 hook との相互作用と耐久性は未検証。descriptor 確認前でも setter 自体には hook が及ぶため、process guard や、未対応 OS・識別失敗時の素通しが必要。

### 当時のソースへの影響（04 時台、現在は冒頭を参照）

- `AQNearbyBridge.shared`、探索の `discovering` フラグ、`AQDevicesChanged` 通知は各 process 内にある。sharingd の結果を AirDrop extension に通知だけで渡せるわけではない。該当 process の bridge の起動・sandbox・通信権限・停止をそれぞれ確認する。
- `AQBrowser.mm` と `Tweak.mm` はそれぞれ独立に「最初の controller で start、最後で stop」するが、同一 process 内に両経路が同時に現れる場合、共有 `AQNearbyBridge` の単一 `discovering` bool は消費者を数えない。一方の stop がもう一方の探索を止め得る。別 process なら各 singleton は独立。実際の同時存在は未確認であり、modern 統合時には探索 ownership を一元化してテストする。
- `NearbyConnectionManager.startDeviceDiscovery()` の result handler は `.added` と `.removed` のみを扱い `.changed` を無視している。既存 device の広告名や metadata の変更を modern UI に反映できるかをテストし、必要な範囲だけ直す。`AQNearbyBridge` の通知は main queue、native browser の callback queue は未確定であり、snapshot の引渡しと終了競合を整理する。
- 旧 `AQBrowser.mm` は `SFAirDropBrowser`、`Tweak.mm` は `SDShareSheetAirDropController` の独立した経路。modern AirDrop 実画面では前者の instance が観測されず、安易な両立や機能停止の影響を推測しない。AirDrop の表示・他の share-sheet 経路を残すかどうかも含め、利用者が意図した置換範囲で切り替え・元処理の扱いを検証する。

## 次段階：専用画面の接続計画（2026-10-31、未有効化）

現在のモジュールを接続する候補は以下。候補を表示する前に全ゲートを満たし、通常 AirDrop と QS tombstone を混同しない。これらは計画であり、専用画面での送受信の成功を示さない。

1. `AirDrop.AirDropDiscoveryViewController` の `childViewControllers` を main thread で走査し、`NSClassFromString(@"DeviceDiscoveryUI._DDDevicePickerViewController_iOS")` の `isKindOfClass:` に一致する **唯一の child** を取得する。AirDrop 21A329 の `0x100010608–0x10001061c` は `browserViewController` を `addChildViewController:` に、`0x100010678–0x100010688` は同じ子を `didMoveToParentViewController:` に渡す。Swift field の offset を読む必要はない。class 不在、0 個、複数、親不一致、画面切離しは接続しない。`AQModernDecorate` 自身も対象 picker class、main queue、DeviceDiscoveryUI image UUID、各シンボルと VWT を検査するが、実 picker に対する動作は未検証。
2. 独立 coordinator は画面ごとに弱い controller、適切に保持した live picker、QS UUID、copy した device ID、一意 transfer ID、provider loader、phase／generation を main queue で管理する。`AQModernInstallSelectionGate(handler)` の 0x12058・image UUID・命令列 guard 成功、未知 UUID が元関数に届く保証、`AQInstallModernDiscovery()` 成功、picker・request・decorator・cancel の各前提が揃うまで `AQModernDiscoverySetSelectionReady(NO)`。すべて揃った後にのみ YES。install 中の trampoline 公開失敗・競合や PAC は別途実動作を検証する必要がある。
3. handler は呼出元スレッドで同期的に `AQModernLookupUUID` の結果を受ける。NO は元 AirDrop、YES + nil は期限切れとみなし、native 送信へ戻さない。YES + device ID は値を copy して main へ配送し、controller 世代・picker・device availability を再検査する。同一 UUID の有効 QS 転送に再度選択イベントが届くことが実機で示された場合に限り、それを当該 transfer の取消へ対応させる。純正側の ongoing transfer 辞書に QS のエントリを作っていないため、純正の再タップ取消動作がそのまま働くと仮定しない。
4. `AQModernRequestItemData(controller, completion)` で既存 host request を行い、`AQModernProvidersFromItemData` → `AQModernProviderFiles` で全 provider の file representation を保持する。item data の実型・正しい navigation owner、host request の二重実行、security scope を実測する。loader を転送終了まで保持し、未対応 item／nil response／timeout／cancel／失敗ではファイルを破棄して失敗表示し送信しない。現 helper の先頭登録 type 制限・空応答 timeout・capacity 上限は実装前に解決する。
5. main queue で `AQNearbyBridge.shared sendToDevice:urls:identifier:` を一回実行し、`AQTransferChanged` の outgoing と transfer ID の両方が一致する event だけを処理する。connecting、waiting（PIN）、sending（progress）、finished、failed、cancelled を phase と世代で照合し、terminal は一回だけ。終端・取消・画面終了時は対応する bridge `cancelTransfer:` を必要時に一度呼び、遅延 item callback や別転送 event を破棄し、loader を cleanup する。誤った ID の cancel は bridge の受信側にも影響し得るため、登録済み outgoing に限定する。
6. 既存 `AQModernDecorate(picker, uuid, state, progress)` は Waiting／Sending／Sent／Cancelled のみで、PIN の文字列と Failed は扱えない。完了前に `waiting(String?)` の PIN と `failed(String, String?)` を、Swift 文字列の構築・所有権・VWT destroy を含めた型付き helper と実機 fixture で検証する。空の失敗 enum の実機 fixture PASS は、PIN や失敗文字列を live picker に表示できる証明ではない。Sending の値域 0..1 も現時点では未検証。表示に失敗したら転送成功扱いにせず、ready を有効化しない。
7. `AirDropDiscoveryViewController -viewDidDisappear:` は ObjC entry `0x100013e44`、共通 helper `0x1000132a8` は super 呼出と native cleanup を実行する。これは QS 取消の発火点候補だが、一時的な被覆と実際の終了・remote host の破棄を区別する証拠はない。元の実装を必ず呼び、同画面の dismiss・close・一時被覆・再表示と `isBeingDismissed`／navigation parent／`view.window`／child の変化を区別できた場合のみ、当該 coordinator の未完了転送を終了する。これが確定するまでは QS 送信を有効化しない。

### Frida・追加 UI を使わない段階的実機検証案

- 明示的 test build のみで受動的な main-thread lifecycle 診断を有効にし、純正画面を一度開いて `viewDidAppear:`（`0x100013258`）時の controller クラス、child のクラス数・一意性、親・window の有無、および通常 close／再表示／一時被覆における `viewDidDisappear:` を記録する。実行時の通知と元 lifecycle を変更せず、ファイル・PIN・UUID の内容はログに残さない。対象 instance が一意でなければ停止する。
- 候補合成・転送を無効にしたまま、実 picker と dummy UUID に対して、独立 fixture で enum/VWT の検査に続き `AQModernDecorate` の waiting/sending/sent/cancelled を一つずつ試す。failed と PIN は該当 helper を実装し単独 fixture を通した後に試す。dummy UUID の decoration が候補不在時に no-op かを先に検証し、実候補に誤って送らない。UI 反映と progress の値域、終了後に保持しないことを確認できなければ停止。該当 image UUID 以外は呼ばない。
- 他の条件を満たすまでは合成候補を公開しない。準備できたら単一端末の QS 候補のみを公開し、既存の純正セルを押して gate が QS UUID を同期消費し、最初の一回だけ item request と provider copy が起きることを検証する。初回は送信を開始せずに処理を閉じ、再タップが同じ gate に届くこと、閉画面で pending callback が破棄されることを調べる。別端末・通常 AirDrop と消失 tombstone も含める。
- UI・cancel・PIN と lifecycle が揃った後、所有者が既存の画面で両端の PIN を照合して承認する少量ファイルの送信を一度行い、progress／terminal とサイズ・ハッシュを照合する。別試行で再タップ、画面終了、対象消失、無効 provider、ネットワーク切断を確認する。いずれも追加ボタンを設けず、手順の前提を満たせなくなったら候補の公開を停止する。
