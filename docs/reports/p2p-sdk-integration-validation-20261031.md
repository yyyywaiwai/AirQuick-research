# P2P SDK 統合候補の検証（2026-10-31）

## 完全 SDK graph と host 試験

Google Nearby の固定版ソースを使用し、C++／Objective-C++ 全体に `AQ_INGRESS_GATE_EXPERIMENT=1` を適用した clean SDK graph を iOS と macOS 向けにビルドした。Swift importer も含めていずれも成功した。ここでの graph-ready capability は **false** であり、実機で有効化された機能を示すものではない。ログ：iOS（`.build/p2p-sdk-full-ios.log`）、macOS（`.build/p2p-sdk-full-macos.log`）。

固定した `connections` の識別 hash は `0a67…`。これは `connections` 範囲だけの識別子であり、SDK 全ソースの hash と混同しない。別途、パッケージング時に SDK 全ソースのビルド前後の manifest を照合した（前（`.build/p2p-full-source-pre.sha256`）、iOS 後（`.build/p2p-full-source-post-ios.sha256`））。

完全 macOS graph の object を基にした C++ host 回帰テストは、epoch／control の 4 ケースと受信の 28 ケースが PASS した（epoch／control（`research/evidence/p2p-fullgraph-epoch-control-host-20261031.log`）、受信（`research/evidence/p2p-fullgraph-receive-host-20261031.log`））。再利用可能な fixture、依存先と環境変数は [tests/p2p-sdk/README.md](https://github.com/yyyywaiwai/AirQuickCore/blob/main/tests/p2p-sdk/README.md) を参照。

加えて、mock や無線を使わない実 SDK の Swift → Objective-C → C++ smoke で、未知 endpoint が default-deny となることを確認した（ログ（`.build/tests-p2p-full-sdk-default-deny-root-20261031.log`））。これは実接続後の callback、受信保存、無線転送の検証ではない。

## source bootstrap と依存関係

固定 SDK archive と変更候補・protobuf の PAC patch を適用した bootstrap について、6,080 ファイルの内容が作業ツリーと一致した。archive の `export-ignore` により除外された protobuf の 26 ファイルはビルド入力ではない（照合 manifest（`.build/p2p-bootstrap-verify.sha256`）、除外一覧（`.build/p2p-bootstrap-missing-files.txt`））。patch は現在 .build 内の候補（`.build/p2p-sdk-patches-candidate`） であり、製品 vendor への採用を意味しない。

Swift の依存 6 件はそれぞれ固定した HEAD と照合済み。内訳はローカル 4 件と既存 remote cache 2 件であり、6 件すべてを remote から新規 resolver で取得した検証ではない。

## Full Core 候補

| 候補 | 状態 | Core SHA-256 | build 証拠 |
|---|---|---|---|
| archive / graph-ready false | unsigned build PASS | `bca124b1465ebda1e7277039d6d520345d2a1be1eeda1d01d347d774b1f073e4` | ログ（`.build/p2p-product-archive-build.log`） |
| graph-ready 1 | unsigned build PASS | `67271e025c57cdeeef912ced0aedfafc82775be73948fc95fbd67e606b40957d` | ログ（`.build/p2p-product-ready-build.log`） |

Core 側の Swift 条件 `AIRQUICK_P2P_TRANSPORT`、`AIRQUICK_P2P_SDK_GATE`、`AIRQUICK_P2P_EPOCH_OPERATIONS`、`AIRQUICK_P2P_PUBLISH_ACK` と C／C++ gate、graph-ready の組合せを確認した。両成果物の build 成功は署名済み package や端末への導入成功を意味しない。

## 実機との境界

上記の build 記録時点では、新しい SDK 統合候補の端末導入と P2P 転送は未実施だった。**後続試験で Android → iPhone の純正受信 UI による 51 B 受信を確認**した。候補適用後は以前の `3b778…` 系 Core／tweak に復元している。実ログ取得の失敗を含む条件と残る検証項目は [純正受信 UI の実機検証](p2p-native-transfer-validation-20261031.md) を参照。

独立 helper の転送試験および native process 内の無線較正は別の証拠であり、後続の本候補試験と区別する（[P2P transport 調査](p2p-transport-investigation-20261031.md)、[native process の無線較正](p2p-native-radio-validation-20261031.md)）。`.build` 以下のログや patch はローカル作業成果物で、恒久的な配布物ではない。
