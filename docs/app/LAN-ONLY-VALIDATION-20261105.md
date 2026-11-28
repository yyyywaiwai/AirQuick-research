# AirQuickApp：同一 LAN 専用版の実装と検証（2026-11-05）

> **履歴:** これは 0.1.2（build 3）の記録です。次の BLE・LAN・AP 対応版は実機未検証です。[新バージョンの状況](BLE-LAN-AP-VALIDATION-20261106.md) を参照してください。

## 状態

AirQuickApp 0.1.2（build 3）は、同じローカルネットワーク内での通信に限定する実装へ変更しました。iOS の deployment target は 16.0 のままです。同一 LAN 上の iPad Air M2 と Xiaomi 14 で相互発見し、各方向 1 回の 16 MiB ファイル転送と SHA-256 一致を確認しました。以前のバージョンの結果は [先行検証](VALIDATION.md) と [旧 AP 対応の記録](HOTSPOT-VALIDATION-20261104.md) に残していますが、このバージョンの成功を示すものではありません。

## 変更内容

アプリの広告・探索・接続に指定する Nearby の媒体を Wi-Fi LAN のみに変更しました。SDK が通知する対応媒体も `WIFI_LAN` のみにし、帯域切り替え（BWU）の開始や提案を拒否します。Network.framework の `includePeerToPeer` を `false` に設定し、Hotspot の実装は接続しない stub に置き換えました。既存の脱獄 tweak の媒体設定は変更していません。

この制限は通信媒体の選択です。同じ IP サブネットに属することを検証する追加 ACL は設けていません。今回の同一 LAN 条件では相互発見できました。両方向の試験で帯域切り替え提案は観測されておらず、提案を拒否した後の通信継続は実機で確認できていません。両端末を同じ LAN に接続しても、マルチキャストや端末間通信をルーターが遮断している場合は発見できません。

Hotspot Configuration entitlement と NetworkExtension への依存を削除しました。一方、SDK は Bluetooth のオブジェクトを初期化するため、Bluetooth の用途説明は残しています。用途説明にはその初期化と、発見・転送が LAN 限定であることを記載しています。Bluetooth の初期化そのものがなくなったという意味ではありません。

既存の UI、履歴、ファイル操作、音声、転送中の自動ロック抑止は維持しています。LAN 外の接続と Wi-Fi Aware は対象外です。

## ホスト検証

| 項目 | 結果 | 確認範囲 |
|---|---|---|
| アプリ・tweak の媒体設定 | PASS | アプリは Wi-Fi LAN のみ、tweak の従来設定は維持 |
| SDK の LAN 制限 | PASS | 対応媒体、BWU 拒否、peer-to-peer 設定のテスト |
| SDK の準備・移行 | PASS | overlay の移行、整合性検査、rollback の fixture テスト |
| ビルドフラグ監査の fixture | PASS | 必要なフラグの有無をテスト |
| Swift Transport / Downloads、Sound、WakeLock | PASS | 各ホストテスト |
| Kotlin `jvmTest` | PASS | 6 件、失敗なし |
| Core adapter | PASS | アプリ・tweak 両条件のホストテスト |

これらはホスト上のテストであり、実端末での発見や転送の証拠ではありません。

## ビルドと成果物

開発署名付きの汎用 iOS 向けビルドは成功し、`codesign --verify --deep --strict` は PASS しました。ビルドフラグ監査は C/C++/ObjC の response file 14 件と Swift importer 2 件で PASS しました。成果物の監査では Bundle ID、バージョン、最低 OS が一致し、署名に Hotspot／Aware entitlement は含まれていませんでした。3 個の Mach-O に、PrivateFrameworks、NetworkExtension、WiFiAware へのリンクは検出されませんでした。これはすべての private API の不在を保証するものではありません。

- 開発署名 IPA：`.build/airquick-app/AirQuickApp-0.1.2-lan-development.ipa`（27,351,673 B）
- IPA SHA-256：`fcbf6d3e765c4da5c0d450c3e914e3e87a58c75c96f7d9f48d6d50ac055a3c02`
- `AirQuickApp.debug.dylib` SHA-256：`917023538a0968d266291f8cca025a96f1395f3db85a7666dedbaf80a9d5b400`

このビルドを実機へ上書きインストールして起動しました。

## 実機検証（2026-11-05）

既存アプリを上書きして 0.1.2（build 3）を導入した iPad Air M2（iPadOS 27.0.1）と Xiaomi 14 を使用しました。両端末が同じ SSID と IPv4 サブネットに接続していることを確認しています。相互に相手を発見し、各方向とも PIN の一致を確認して受信側で承認しました。

| 方向 | 合成ファイル | 試行 | 受信サイズ | 送信元・受信実体の SHA-256 |
|---|---|---:|---:|---|
| iPad → Android | `AirQuick-LAN-20261105-ipad-16MiB.bin` | 1 回 | 16,777,216 B | `b339461b89d9a2031b895e54090438f0370e13351800feefd4ad469fbceca117` で一致 |
| Android → iPad | `AirQuick-LAN-20261105-android-16MiB.bin` | 1 回 | 16,777,216 B | `f635a33f683eb4c071f952bb020458e6f138cd1d78db68419486cd65b145d69e` で一致 |

受信ファイルをそれぞれ回収し、送信元と受信実体のサイズとハッシュを再計算して照合しました。独立したログ監査でも、両方向の接続が `WIFI_LAN` として登録され、暗号化されたことを確認しました。iPad → Android では、Android はすでに `WIFI_LAN` で接続しているため切り替えを無視しました。両方向とも切り替え提案そのものは観測されておらず、拒否処理の実機実証ではありません。これは同一 LAN 上の各 1 回の結果です。

試験後、iPad は同じ Wi-Fi と IP を維持し、画面に表示された Wi-Fi のスイッチ値と VPN のオン状態も変わりませんでした。Android の IPv4 アドレスも変わっていません。ネットワーク設定は変更していません。既存 7 文書のパスとサイズは維持され、新規ファイルが 3 件追加されたことを確認しました。既存文書すべての内容ハッシュは照合していません。取得していた長時間ログは停止しました。アプリの再起動後も、受信ファイルがダウンロード履歴に表示されることを確認しました。iPad はダウンロード画面、Android はホーム画面に戻し、検証ファイルは保持しています。

## 未確認事項

- より大きなファイルや長時間の転送、異なるネットワーク・端末条件での安定性：未検証。
- 帯域切り替え提案の受信・拒否後の接続継続：今回の試験では提案を観測していません。
- iOS 16 実機での動作：未確認。
