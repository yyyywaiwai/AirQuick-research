# iOS 実機の UI 自動化：調査と現行方針

2026-10-31 にホスト上のツール・コード・署名プロファイルを調査した。このオフライン調査では実機の起動、インストール、接続、デバッガ attach、アクセシビリティ設定の変更は行っていない。watchdog 障害の原因は未確定。

## 現行方針：SSH 経由の `icli`

ユーザーから「Team はないため SSH の `icli` を使う」と指定があった。XCTest の署名・プロビジョニング準備は中止し、実機側の既存 `icli` を使う方針とする。担当者が読み取り専用で確認したバージョンは `0.11.0`、パッケージ識別子は `com.icli.icli`。

確認済みの help には `screen shot` / `screen info`、`ui tree` / `ui at` / `ui tap` / `ui wait`、`app frontmost` / `app launch` がある。実機では screen shot、AX tree、ui tap と wait により Settings → 一般 → AirDrop →「すべての人」を操作し、選択状態と設定値を確認した（`research/evidence/icli-enable-receiving-20261031.txt`、`research/evidence/icli-hardened-status-20261031.txt`）。

後続試験では PIN 1243 の純正 AirDrop banner を screenshot で取得し、Android と照合して `screen tap` で受諾、保存まで成功した。banner 表示中の `ui tree` は背後の Settings を返したため、AX 要素から受諾できたとは扱わない。使用した座標はその試行の画面から取得した値であり、古い座標を次の試行に再利用しない。`screen ocr` は当該試行で `OCR screenshot failed` となり、照合には使わなかった。

返送では Files の既知 51 B ファイルを AX で特定し、現在のセル位置を確認して `screen long-press` → 純正「共有」→ Xiaomi 14 候補を操作した。`ui tree` で iPhone の PIN 2567 を確認し、Android 側で照合・受諾してサイズ・SHA-256 が一致した。[実機検証](device-validation.md) を参照。実機への接続と操作は各端末の担当者に分けて行った。

操作前に最新の画面と対象情報を照合し、受諾ボタン・送信元・PIN を識別できる場合に限り、確認した CLI 仕様に従って操作する。操作結果は別途画面と転送状態で検証し、失敗やタイムアウトを成功とみなさない。詳細や実機結果は担当者の検証後に追記する。

過去に試した Frida / IOHID の自作 driver は実機から削除済みで、今後は使用しない。以下の XCTest、AX audit、Frida 関連は当時の調査・監査記録であり、現行の操作手順ではない。

## XCTest / agent-device（過去の調査）

`agent-device` の iOS 実機操作は、XCTest runner の署名・実機への配置・起動を必要とする。既存実装は SpringBoard の alert / sheet や操作可能な要素を XCTest 経由で検索する。ただし今回の AirDrop 受信画面が alert、sheet、または前面アプリの AX ツリーとして見えるかは未検証。runner を起動できてもボタンの検出や操作成功は保証されない。

ローカルの iOS provisioning profile 17 件と、既存の物理 iOS 向け runner キャッシュ 5 組に埋め込まれた profile を確認した。開発証明書と一致する期限内の wildcard profile は存在するが、対象 iPhone の UDID はどれにも含まれていなかった。通常署名の runner を現状の profile で対象端末にインストールできるとは判断できない。Apple Developer アカウントの登録・更新は行っていない。

**署名時の注意：** インストール済み `agent-device` は実機向け runner の自動ビルド時に `-allowProvisioningUpdates` を付ける。Xcode はこの指定によって Apple Developer 側の profile、App ID、証明書の作成・更新を行い得る。アカウント変更を避ける間は、既定の自動ビルドを実行しない。

外部で署名済みの `.xctestrun` を使う案も調べたが、ユーザー指定によりこの準備は中止した。Accessibility Inspector は Mac の Xcode に同梱されているが、今回の受信画面での動作は未検証。

## AX audit サービス（過去の調査）

インストール済み `pymobiledevice3` 9.36.1 は、Apple の `axAuditDaemon` 開発者サービスに DTX で接続する `developer accessibility` を含む。ライブラリ上では `iter_elements()` が前面アプリの要素を列挙し、`perform_press(element)` が要素の Activate を要求する。XCTest アプリのビルドを必要としない候補だが、これは文書化された XCTest 画面操作ではなく、Apple の開発者サービス／非公開プロトコルを使う。iOS 17 では DeveloperDiskImage と RSD/tunnel も必要で、実機に対する接続や注入・設定変更は行っていない。

`iter_elements()` は監視を有効化して inspector focus を順に移動するため、単純な静的読み取りではない。また、ライブラリの説明では `perform_press` は対象プロセスの `task_for_pid-allow` に依存し、AirDrop のシステム UI が条件を満たすかは不明。`perform_press` は応答を待たないため、呼び出し完了は押下成功の証拠にならない。ホスト上の mock では、構築される要素データの `PlatformElementValue_v1` の配置が受信側 deserializer と整合しない可能性も見つかったが、実サービスの契約・実機での成否は未確認。現時点で実装変更や実機利用はしない。

## Frida ヘルパーのタイムアウト監査（過去の調査）

`research/probes/frida/runtime.py` と `scripts/ios-ui-probe.py` はデバイス探索に限り timeout を指定するが、attach・`script.load()`・同期 RPC に時間制限がない。`finally` の detach も呼び出しが戻った後にしか実行されない。さらに試験用 UIKit helper は main queue への同期 dispatch を使うため、呼び出し側が待ち続ける可能性がある。

仮に将来これらを別の実験で扱う場合、ホスト側の独立 subprocess と wall-clock timeout で待機を打ち切り、失敗時は結果不明として自動再試行しない設計が必要。ただしホスト側のプロセス終了だけでは実機側の callback 完了、Frida の detach、UI プロセスの正常性を保証しない。この監査だけで watchdog 障害の原因は分からず、Frida・private UIKit / IOHID 試験の再開判断にも使っていない。

### 06:44 の受信再試験

新規検証ファイルの純正 AirDrop バナーに、Xiaomi 14・PIN 7104・`airquick-android-ui-fix-20261031.txt` を確認した。現在の 375×812 キャプチャの「受け入れる」（270,152）を `icli screen tap` で操作し、iCloud Drive Downloads への 51 B 保存・SHA 一致と Android「送信しました」を確認した。AX tree は当該バナーを返さなかったため、過去の座標を根拠なく再使用せず、その時点の画像と PIN を照合した。

`icli screen shot` は出力拡張子を `.png` にしても今回 JPEG を返した。キャプチャによって画面の一部が黒く見えることがあり、原因は未確定。バナーの画像確認では、ホストで PNG へ変換したコピーとローカル Apple Vision OCR も照合に使った。OCR が空の画像で PIN を推定して承認する操作はしていない。診断用 OCR は `.build/ocr.swift` に限定し、製品へ追加していない。
