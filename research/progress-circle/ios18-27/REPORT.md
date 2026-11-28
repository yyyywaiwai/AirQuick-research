# iOS 18 / 27 AirDrop 進捗UIの静的調査

調査日時: 2026-11-03 JST。対象は iOS 18.0 / 22A3354 / iPhone13,1、iOS 27.0 release / 24A437 / iPhone17,3 の各 arm64e 配布物。実機操作・描画・Quick Share 送受信・private Swift ABI の実行確認は行っていない。両バージョンの全機種・全minor版の検証ではない。

## 取得元と対象の同定

`catalog-ios18.json`、`catalog-ios27.json` は 2026-11-03 に取得した ipsw.me の device feed。両方とも Apple CDN の IPSW URL を指す。27.0 / 24A437 は feed に release date 2026-09-14 と記載があり、27.0 beta は使用していない。

|対象|Apple CDN URL|feed のサイズ|feed の SHA-256（配布側情報）|
|---|---|---:|---|
|18.0 / 22A3354 / iPhone13,1|[IPSW](https://updates.cdn-apple.com/2024FallFCS/fullrestores/062-77939/55C38C64-4845-44DB-BFF5-CE167CB40632/iPhone13,1_18.0_22A3354_Restore.ipsw)|8,423,702,542|`287286c2e42a429bf95aa0040f7fa7d63f70ece8325e4356e6b4a0e7f1753983`|
|27.0 / 24A437 / iPhone17,3|[IPSW](https://updates.cdn-apple.com/2026FallFCS/5130b3f9-3b4e-469a-b60e-93f6b310cdd9/iPhone17,3_27.0_24A437_Restore.ipsw)|12,343,936,954|`ea847c3c19b612488c5cb9b80a88b8682ccc9b09b33ad3fd54c7d6fb81d0624d`|

既存資料 `../../.build/ios18-static/FINDINGS.md`、`../../.build/ios27-static/27.0-release/FINDINGS.md` に記録された remote extract の SystemVersion / IPSW metadata と arm64e dyld cache を再利用。元調査は IPSW 全体の本文 hash を確認していない。今回フルアーカイブを `~/Library/Caches/AirQuick/IPSW/` に取得。18は全量SHA-256がfeed値と一致し、実IPSW内BuildManifestも18.0 / 22A3354 / iPhone13,1と一致（`ios18-full-sha256.txt`, `ios18-full-manifest.txt`）。27も全量SHA-256がfeed値と一致し、実IPSW内BuildManifestが27.0 / 24A437 / iPhone17,3と一致（`full-ipsw-sha256.txt`, `ios27-full-manifest.txt`）。`download-ios18-aria.log` / `download-ios27-aria.log` は両ファイルの正常終了を示し、`full-ipsw-sha256.txt` の再計算値は双方のfeed値・ファイルサイズと一致。

cache UUID は 18 `4ACD7650-BED2-3AA7-A946-93AB96AAC663`、27 `9416075F-D579-30BC-A976-2B2B9A39270E`。`ipsw` 3.1.734 で cache 内 Swift / ObjC metadata、extract 後 Mach-O の export trie、メソッドの命令列を確認。抽出イメージは cross-image reference を含み独立実行を保証しない。`analyzed-binaries-sha256.txt` は今回読んだ抽出バイナリを再計算した hash であり、IPSW 全体 hash ではない。

## modern SwiftUI 経路

### metadata と export trie

18 の `../../.build/ios18-static/sender-audit/DeviceDiscoveryUI-full.txt` と 27 の `ios27-discovery-extracted-info.txt` はいずれも次の同一 mangled export を含む。

```text
$s17DeviceDiscoveryUI07AirDropB4ViewV8decorate_4withy10Foundation4UUIDV_AA17_DDNodeDecorationVtF
```

型は `AirDropDiscoveryView.decorate(_: UUID, with: _DDNodeDecoration)`。build 内の unslid 仮想アドレスは 18 `0x2473d97e4`、27 `0x2491dec38`。命令列 `ios18-decorate.disasm.txt` / `ios27-decorate.disasm.txt` は Swift self の先頭参照をロードし、別内部関数へ渡す wrapper を示す。絶対アドレスを実行時に固定で使う根拠ではない。

両版の Swift metadata の `_DDNodeDecoration.Kind` は以下の case を持つ（順序は numeric ABI tag の証明ではない）。

```text
waiting(cancel: () -> Void)
failed(String)
transferring(isSending: Bool, progress: Double?, itemsDescription: String,
             totalBytes: Int?, bytesCopied: Int, timeRemainingInSeconds: Int,
             cancel: () -> Void)
askRequest(viewModel: _DDNodeAskRequestDecorationViewModel)
request(title: String, prompt: String, primary: Action, secondary: Action?, cancel: () -> Void)
declined, cancelled, sent
```

`_DDNodeDecoration` のフィールドは `kind`, `SwiftUI.Image preview`, `Sharing.SFAirDrop.TransferIdentifier transferID`。18 の constructor export は `0x2473f2204`、27 は `0x2491baeac`。Kind の `transferring` に対応する `...mFWC` は enum case descriptor として出現しており、その値を直接実行可能なコンストラクタとみなさない。

18の `AirDropDiscoveryView` の先頭メンバは `DeviceBrowserViewModel browser`、27 は `DiscoveryViewModel viewModel`。名前とフィールドは同一ではなく、内部構造・VWT・PAC・ownership・async / actor / self の取り出し方の互換性はこの metadata から確定しない。iOS 17で調べた `_DDEndpointDecoration.sending(Double?, String?)` と `_DDDevicePickerViewController_iOS.decorate` の実機fixtureを、そのまま18 / 27へ適用する根拠はない。両版に同一名の modern entry があることと安定した呼出ABIは別問題。

27の元cacheに直接実行した `ipsw dyld macho --symbols` の出力は export trie を表示しなかった。framework の正しい image path は `/System/Library/Frameworks/DeviceDiscoveryUI.framework/DeviceDiscoveryUI` であり、同cacheから `ipsw dyld extract --objc` で抽出した後、`ipsw macho info --symbols --swift` により trie を確認した。27抽出バイナリ SHA-256 `47c6c74e070d32ffe447d91ba661021b09043e75e81b3daba2e6fc66fbb7a71d`、18抽出バイナリ SHA-256 `645b7abcf74abfe724a8dd5ad46ccd99b498da2a91e57d299a81b4d6edf946bd`。

18では export `AirDropDiscoveryView.handleTransferUpdates(transferUpdates: SFXPCProgressTask<SFAirDropSend.Update, ...>, endpointUUID: UUID)` が存在。27でも同じ mangled symbol が trie に存在するが、外部から安全に注入可能な publisher/async 生成・破棄方法は確認していない。両 Sharing metadata に `SFAirDrop.Progress.transferring(filesCopied: Int, totalBytes: Int?, bytesCopied: Int, timeRemainingInSeconds: Int)` が存在。これらは型構造の証拠であって progress Double の数値域や UI 更新条件の確証ではない。

## legacy UICollectionView 経路: KVO → circle

18 / 27 の SharingUI metadata に `SFPersonCollectionViewCell` の `NSProgress *progress` と `SFCircleProgressView *circleProgressView` が存在。18 の `ios18-person-progress-kvo.disasm.txt` の `0x21a2190e4–0x21a219120` は `fractionCompleted` の key-path 比較、`NSProgress.fractionCompleted`、circle の `setProgress:animated:completion:` 呼出しを直接示す。27 の対応範囲は `ios27-person-progress-kvo.disasm.txt` の `0x1c7ed2990–0x1c7ed29d4`。27 の indirect selector stub 名は本cache dumpで表示されず、対応は27メソッド名と参照先の変数・レジスタ・18相当命令との比較からの推定であり、27でselector名を独立復元したと断定しない。

`userInfo.sendState` 分岐に関しては、18 jump table バイトを `ios18-kvo-jumptable.hex.txt` に16進表記で保持（実バイトは `.build/progress-circle-static18-27/ios18-kvo-jumptable.bin` に保存）し、ベース `0x21a21909c` と signed little-endian 32-bit offset から復元。27 は `ios27-person-progress-kvo.disasm.txt` の比較分岐から直接確認。両版とも次の **数値→cellState** が確認できる。

|sendState|cellState|追加の観測|
|---:|---:|---|
|0|2|開始 delegate 呼出し|
|1|1|—|
|2|2|—|
|3|3|—|
|4|5|ringを0へ戻す、終了 delegate 呼出し|
|5|6|ringを0へ戻す、終了 delegate 呼出し|
|6|4|完了 delegate 呼出し|

cellState の人間向け名称や送信の実状態を numeric 値だけから断定しない。`SFCircleProgressLayer.drawInContext:` の両版命令列は `ios18-circle-draw.disasm.txt` / `ios27-circle-draw.disasm.txt`。これはlegacy viewの存在と進捗接続を示すが、modern SwiftUI候補の表示がこの UIView を使用する証拠ではない。

## 統合上の留意点・未検証

- 18/27 の modern 側に native decoration と transfer update の型は存在する。ただし安全に値を構築し実 view の self を取得する手段、送受信イベントとの binding、numeric progress の単位、cancel closure、lifecycle、同時転送、actor/queue は未検証。
- legacyの `NSProgress` 値と描画の接続は命令列で確認したが、ユーザーが開く画面が常に legacy とは限らない。進捗文字列と実リング描画を混同しない。
- 18/27 の端末で tweak 実ロードや表示、実転送、受信キャンセル、成功・失敗後の後始末は確認していない。

## 追調査: modern self と compiler 生成 ABI の実行可能性

両版の `AirDropDiscoveryViewController` の Swift class metadata は stored value `airDropDiscoveryView` を保持する。18 AirDrop `0x100012340–0x10001234c` と27 `0x10000f0a4–0x10000f0b0` は controller に runtime field offset を加算し、そのフィールドのアドレスを Swift self `x20` として `endpoints` getter へ渡す。27 `0x100012b1c–0x100012b44` は同じ field self を保持し、`0x1000132bc` で `addPendingDecoration(for:with:)` へ渡す。18も `0x1000146f4–0x100014700`、`0x100014f28` で対応する。field offset の格納アドレス・実数値を固定ABIとしない。viewのcopyや参照中はcontrollerの寿命・メインスレッドを維持する必要があり、実機での妥当性確認が必要。

18 native `0x100014e90–0x100014f28`／27 native `0x100013228–0x1000132bc` は waiting case の descriptor と authenticated VWT を経由し、`Image(systemName: "doc.fill")`、`TransferIdentifier`、`_DDNodeDecoration.init`、`addPendingDecoration` の順に使用する。`preview` は Optional ではなく `SwiftUI.Image` 必須。両版の AirDrop 実行ファイルは `Sharing.SFAirDrop.TransferIdentifier.init(UUID)` の `$s7Sharing9SFAirDropO18TransferIdentifierVyAE10Foundation4UUIDVcfC` を参照する。

両 version の `_DDNodeView` Body 型 metadata には `Circle`／`_TrimmedShape`／`StrokeShapeView` と animation 等があり、modern UI に円弧を描画する型が存在する。これは実機で synthetic node に期待した進捗が表示されることの証明ではない。

`addPendingDecoration` と `decorate` は同一関数ではない。前者は18 `0x2473d97c0`→`0x2473b5f38`、27 `0x2491dea20`→`0x24921cc84`、後者は先述の別関数に進む。18 `ios18-decorate-impl.disasm.txt` は2回の Combine.Published access と UUID・transfer ID の使用を示す。`DecorationIdentifier` は endpoint UUID と pending／started(transferID) を識別する metadata を持つ（27では `state`／`nodeIdentifier` と改名）。どの順序とどの終端処理が synthetic transfer に適するかはこの静的記録だけから確定しない。

### コンパイルのみの実験

`abi-fixture/Sharing.swift` と `abi-fixture/DeviceDiscoveryUI.swift` は、観測した型名・型シグネチャだけを再現した**架空モジュール**。実 framework のコードではなく `fatalError()` を含む。`-enable-library-evolution` 付きで module を生成し、別の `abi-fixture/Probe.swift` を `arm64e-apple-ios18.0` にコンパイルした。`.build/progress-circle-static18-27/abi-fixture/Probe.o` の未解決 Swift symbol 6個は18／27の実 DeviceDiscoveryUI export trie と完全一致し、Sharing TransferIdentifier の metadata／UUID initializer は両版の native AirDrop references に存在する。`Probe.sil` は enum payload・runtime case descriptor／VWT、`@in Kind`、`@owned Image`、`@in TransferIdentifier` の constructor と、view self copy／destroy をコンパイラが生成することを示す。

この実験は ABI の**名前と compiler が生成する呼出形式の一致**に留まり、iOS実 frameworkにロード／リンク／実行したものではない。stub object 自体を本番に含めてはならない。追加 case、Swift compiler の進化や platform version 間の ABI、actor isolation、controller ivarの検証、weak linking／欠落symbolの回避、実機での VWT・closure ownership と再入、UUIDごとの同時転送、描画／cancel／終端処理は未検証。特に probe の空 cancel closure はコンパイルfixtureに過ぎず、利用者の転送取消を実装していない。

`field-reflection-host.swift` は host の Swift `NSObject` subclass で `class_copyIvarList` と `ivar_getOffset` が Swift stored fields を列挙し、UUID struct field の type encoding が nil になり得ることを確認した。ホスト上の限定的な例であって、AirDrop class や各iOS上の挙動の保証ではない。

### 試作 adapter（実機未検証）

後続の依頼で `Sources/AirQuickModernProgress/` に独立した Swift bridge、`scripts/build-modern-progress.sh` と `tests/modern-progress18/` を追加した。`AQModernRenderNative18` は main-thread、controller実クラス名、唯一の対象ivar、Swift metadataからのサイズと alignment／instance bounds、main AirDrop と DeviceDiscoveryUI の image UUID の**組**、callbackの登録を検査する。登録は `AQModernSetCancelNative18`、callbackは C 関数ポインタ `(controller, uuid)`。再登録・解除時は古い token を無効化する。`AQModernForgetNative18(controller)` は解放前・画面離脱時の token 無効化用。transfer identifier に synthetic endpoint UUID を用いて同一 endpoint の再描画を同じ started key に集約し、弱参照と生成毎 token で古い取消 closure の実行を防ぐ。18/27 の実 framework でその動作は未検証。

実 LC_ID_DYLIB は18が `/System/Library/PrivateFrameworks/DeviceDiscoveryUI.framework/DeviceDiscoveryUI`、27が `/System/Library/Frameworks/DeviceDiscoveryUI.framework/DeviceDiscoveryUI` と異なるため、それぞれ別の fat dylib を生成する。Sharing は両版 `/System/Library/PrivateFrameworks/Sharing.framework/Sharing`。buildで作成する stub modules はコンパイル専用で、helper dylibにstub実装をリンクしない。helperは `ios18/AirQuickModernProgress.dylib` と `ios27/AirQuickModernProgress.dylib`、各 arm64／arm64e、`LC_BUILD_VERSION` iOS 15.0、独自 LC_ID_DYLIB は `/usr/lib/AirQuickModernProgress18.dylib`／`/usr/lib/AirQuickModernProgress27.dylib`。ただしUUID allowlist は今回調べた2つの arm64e image pair だけであり、arm64 buildの存在は動作対応を意味しない。`otool` で両sliceの install-name を確認済み。

host concrete mock は waiting、0.25／0.75、送信完了、failed、cancelled、invalid type/state/NaN/range、main-thread以外の更新拒否、別スレッドcancelのmain配送、終端／forget後の stale closure拒否を検証した（`adapter-host-test.log`）。4つの slice／helperに含まれる private references 12個は18と27の実 export trie と照合済み（`adapter-abi-check.log`）。link時、Xcode 27.2 clangは `using sysroot for macOS 27.2` と `OS dylibs should not add rpaths` の警告を出したが、各Mach-Oの platform=2（iOS）／minOS=15.0、想定のframework install-nameを確認した。runtime compatibilityまで証明するものではない。

制約: helperのframework依存はstrongで、読み込む前に呼出側がOSと全必須symbolを検査し、正しいinstall-nameの版を選ぶ必要がある。現在の state 用整数は既存 enum の waiting=0 / sending=1 / sent=2 / cancelled=3 / failed=4 / preparing=5。failure／debugはNSStringまたはnil（debug は18/27 Kindに対応フィールドがないため表示しない）。進捗0〜1の妥当性を検査するが、実機表示・中断の反映や terminal 後の decoration 表示／削除、実UIから取得するivarとVC寿命、Swift type metadata／actorなどの実行検証は残る。

### 調査用バイナリの保管場所

Apple framework 抽出 Mach-O と Swift compiler 出力は Git 対象外の `.build/progress-circle-static18-27/` に移動し、元ファイルは削除していない。元の抽出ログにある旧pathは取得時の記録。移動後のhashは `relocated-artifacts-sha256.txt`。Swift sourceとSIL・逆アセンブル・metadataなどのテキスト証拠はこの調査フォルダに保持。
