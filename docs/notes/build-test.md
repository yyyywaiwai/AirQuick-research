# ビルド・テストと実機証拠

## 2026-10-31 Package ID 変更

`com.yyyywaiwai.airquick` に変更し、検証済み旧 `3e53…` の payload を使って新 ID の deb を生成した。Core／tweak と他の payload の内容・mode は、文書配置の変更と THIRD_PARTY_NOTICES の配置先記載を除き一致。新 SHA-256 は `be07d1ab73b5e7cac710914e0833912ff72f57cd73f350c230621bb5f9e49c9b`。実 Mach-O の arm64e 検査・新旧 ID の fixture 検査・一時 dpkg root での旧→新置換を確認した。端末への再導入と新 ID での送受信再試験は未実施。詳細（`research/evidence/package-id-rename-20261031.json`）

以下の共存試験は旧 ID `dev.airquick` の実測履歴であり、パッケージ ID 変更後の実機導入を示さない。


## 2026-10-31 最終：AirDrop / Quick Share 共存版

- 導入・昇格した package SHA-256: `3e53ab5839a795c266c9afdcbd6565ade2c2db5ccd3a0045e2f6ef2eca10fb7d`。`packages/dev.airquick_0.1.0_iphoneos-arm64.deb` に配置した。Core は通常 SDK 統合 build の `1fae847d…` を source / 依存 / manifest 照合のうえ再利用し、tweak は freeze 後に独立 Theos 出力先で作り直した。最終全 source / SDK / 6 pin / package 監査: `.build/p2p-coexist-cache-final-audit.log`。
- `AIRQUICK_HOST_ONLY=1 ./scripts/test.sh` は root 再実行で **exit 0**。新 session itemData cache fixture を含む。ログと hash: host suite 記録（`research/evidence/coexist-cache-host-suite-20261031.json`）。Simulator は明示 skip で、実機結果とは分ける。
- 同じ package の純正 UI・4 方向・AP 未接続 Quick Share 双方向・両送信順序を確認。[共存検証](../reports/coexistence-validation-20261031.md)。通常の banner swipe 後の送信→受信継続では 3 プロセスの PID が一致し、手動再起動はなかった。継続試験（`research/evidence/coexist-continuity-verified-20261031.json`）
- 接続点: 未所有 Apple UUID は元の Swift selection 関数へ渡し、QS UUID のみ Nearby bridge に送る。native browser の結果に synthetic QS 候補を統合する。受信は Everyone 設定を bridge に反映し、CRK / Classroom の既存 native 受信確認・保存先応答を使う。Apple 受信 listener は抑止しない。
- 共有項目の一回性を診断し、同じ可視 navigation session だけで元 `UISUIActivityExtensionItemData` を再利用する。request の activity UUID のみ正規化して secure archive を比較し、他フィールドが不一致の場合は QS 側を失敗させる。純正-only の要求は透過する。旧 session の callback、要求 timeout、失敗 QS 後の native 経路は host fixture で検証した。異なる provider / metadata / nil 終端の実機網羅は未確認。
- アンインストールは先行診断候補 d0df で payload 不在・受信物保持・純正 Mac 新規転送を確認した。最新 3e53 でも filter 無効の純正対照を行い、Mac の新規受信と hash 一致を確認した。3e53 自体の再アンインストールは行っていない。
- 純正のみでも完了チェックマーク banner は 1 分以上残り、上スワイプで消えた。混在・並行試行後の青い残留 UI は原因未解明だが、最終の通常逐次試行では再現しなかった。対照（`research/evidence/coexist-baseline-progress-compare-20261031.json`）
- 最終端末状態: iPhone 導入物（`research/evidence/coexist-final-installed-state-20261031.json`） / Mac・Android 復元（`research/evidence/coexist-final-host-android-state-20261031.json`）。再起動・再脱獄、長時間、全形式、同時転送の成功はこの結果に含まない。


## P2P 統合中の host 試験と radio 較正

`scripts/test.sh` に、P2P bridge・実 protobuf session・SDK mock adapter・radio probe と、実 Lifecycle → Swift Bridge → AQReceiving の結合 fixture を追加した。Simulator 環境を変更せず host 項目だけ再現する場合は `AIRQUICK_HOST_ONLY=1 ./scripts/test.sh` を使う。これらの mock / host 試験は、実 SDK 全層の runtime や端末の転送成功を代替しない。

初回拡張 runner（`.build/tests-p2p-native-radio-host-20261031.log`）は adapter まで PASS した後、radio test の mock 計測が更新後の signature と一致せず exit 1。計測を修正し、再実行 `.build/tests-p2p-integrated-host-final-20261031.log` は全 host 項目が PASS・exit 0。Lifecycle 結合 fixture は両 modern 設定で PASS。runner 中に変更された adapter と fixture は、freeze 後に単体を再実行して PASS・source hash 不変を確認した（`.build/tests-p2p-adapter-frozen-root-20261031.log`）。照合記録（`research/evidence/p2p-host-validation-20261031.json`） に対象 hash と範囲を残す。`tests/p2p-sdk` の実 SDK fixture・全 graph build・Simulator・実機 P2P は、この host runner の成功範囲に含まない。

一時 radio Core は arm64e ビルドに成功（`.build/p2p-core-build.log`）。接続拒否のみの probe によって、共通 AP なしで `sharingd` の広告と AirDrop 拡張の SDK 発見 callback を実測し、その後、元の Core を復元した。[較正と復元の詳細](../reports/p2p-native-radio-validation-20261031.md) を参照。P2P 製品構成の SDK 全体ビルド・リンク・導入・純正 UI 転送は、この較正とは別に検証を要する。

## 現行 3b778… の build と host 試験

`scripts/build-package.sh` の iOS 17 / arm64e build、package 検査は成功（`.build/build-peer-completion-20261031.log`）。`scripts/test.sh` の Simulator 前までの全 host 項目を同順で実行し、exit 0 を確認（`.build/tests-peer-completion-host-20261031.log`）。決定的状態試験と実 Network.framework loopback で、local write のみ非完了・正常 FIN・早期 FIN・error・cancel・timeout・terminal 重複防止を検証した。Simulator は環境不整合を避けて今回は起動していない。導入バイナリと package の一致、実機送受信は [修正版の記録](../reports/peer-completion-validation-20261031.md) を参照。

## 5cdd… full runner の終了状況（履歴）

`.build/tests-latest-5cdd-full-20261031.log` では host の各試験が PASS した後、Simulator 一覧取得の `simctl list available` が約 2 分以上停止。実行者が自分の simctl PID 70778 を TERM し、空の出力に続く JSON parse error で runner は exit 1 となった。host のテスト失敗を示すものではない。最新 Simulator XCTest の再実行は未確認で、過去版の成功とは区別する。

以下の版・導入状態は各時刻における履歴。

## 08:15 JST：実機 4 MiB 成功版 453cd

現行 package SHA-256 `453cd1eb2c96d6a50ad770a60bc9ed37991538fa9fd3e98da8e9ad945dd56c0d`。`.build/build-incoming-diagnostic-20261031.log` は iOS arm64e build / package 検査が成功。tweak SHA は `bcfe7e672cdb1cdc1d7177ede0fddf654a309e143653adf525210a486ec3bb2e`、Core SHA は `1def0e6377f30399c851bd4b01197096aac8c1e8b2d508dfea3f0a285913ccb5`。同 package を 4 MiB 往復・再試行試験後に削除・再導入した。直前 cadc との差は受信 error の固定コード診断で、プロトコル挙動の変更ではない。

`.build/tests-incoming-diagnostic-20261031.log` と `tests/core/test-outgoing-shapes.sh` で、実 bridge の不正入力拒否および診断文字列の redaction が PASS。C++ / provider / lifecycle / selection / coordinator は直前の `.build/tests-all-host-final-20261031.log` が exit 0 で、以降に当該ロジックの変更はない。Simulator のバージョン不一致は未解消で、現行 XCTest は実行できていない。


## 08:00 JST：default modern と現行 candidate

現行 `.deb` SHA-256 は `cadc6451fcb7baf80a6e9e26c0708280ce7c96f92f3ba037a0533f8c04b96d51`。`.build/build-modern-session-cache-20261031.log` は iOS arm64e build と package 検査が成功し、08:00:39 に導入した。実機 tweak SHA `bcfe7e672cdb1cdc1d7177ede0fddf654a309e143653adf525210a486ec3bb2e`、Core SHA `1e61b16025590e744385bb7c537c322b8b0025c822c1be9a32c7eb6b19c7059a` は `.theos` stage と一致する。`research/evidence/install-modern-session-cache-20261031.txt`、`research/evidence/session-cache-host-binary-digests-20261031.txt`。

Makefile の既定は `AIRQUICK_MODERN=1`。受信置換 installed gate、inactive／unknown の stock 選択抑止、session provider cache、Core 送信形状の検証を含む。host 全体は `.build/tests-all-host-final-20261031.log` が exit 0。coordinator は cancel 後の再試行・並行 waiter・15 秒 timeout と旧 callback の破棄を含む。`tests/core/test-outgoing-shapes.sh` は実 bridge と mock manager を使って不正入力が接続へ進まないことを検証する。

最新 full runner は `.build/tests-final-default-modern-20261031.log` が exit 70。CoreSimulator service 1174.9.2 と要求 1174.21.0 が一致せず、Simulator destination が見つからなかった。進捗のない自身の `xcodebuild -runFirstLaunch` だけを 3 分後に終了し、共用 Simulator service の再起動は行っていない。その後の XCTest 追加分は未実行。07:08 の 5 件成功を現行ソース全体の成功と読み替えない。


## 最新状態：07:51 JST の実機試験

実験的な `AIRQUICK_MODERN=1` 版 `.deb`（SHA-256 `5b31eb091b15d550f1f9ecf7cf97d173d18325ac8933e13506732ea8c6d536a4`）を実機に導入し、自動読み込みを有効にして試験した。純正の専用 AirDrop 画面から Android への 51 B 送信で PIN 9959 を照合し、Android 保存ファイルの SHA-256 `7005f7154254555ff7ea408149f3e0ad44f0249ef5e4293b5b796e109c7abcea` と純正画面の「送信済み」を確認した。候補名への PIN 表示と、完了表示を 3 秒保持する実装を含む。画面に「送信済み」が現れたことと、保持時間を独立測定したことは区別する。証拠：`research/evidence/modern-native-sent-ocr-20261031.txt`、`research/evidence/modern-native-sent-android-digests-20261031.txt`、`.build/icli-native-sent.png`。

同じ版で native receiver 置換 `installed=1` と元の application-service 起動抑止を確認し、Android → iPhone 受信も成功した。両端末の PIN 6128 を照合して 07:51:03 に純正バナーで受諾し、iPhone の保存ファイルは 51 B / 同じ SHA-256 だった。選択された送信元は予定の新規 fixture ではなく、既存の検証ファイルだった。証拠：`research/evidence/native-receiver-replacement-first-live-20261031.txt`、`research/evidence/native-receiver-inbound-android-sent-20261031.txt`、`research/evidence/native-receiver-inbound-files-20261031.txt`、`.build/icli-rx-final-pin.png`。詳細と制約は [実機検証](device-validation.md) を参照。

次の候補版は `AIRQUICK_MODERN=1` を既定とし、native RX installed gate と管理対象の古い／不明な候補への純正送信抑止を加えてビルド中。**新たな SHA・導入・実機試験結果は未確定**で、上記 `5b31…` の成功を候補版の結果とみなさない。Contacts Only 認証、panic の原因・再発防止、長時間安定性は未検証。以下の自動読み込み無効・未接続などの記述は、各見出しに記した過去時点の記録である。

## 自動テスト

macOS で次を実行する。XcodeGen、Xcode と利用可能な iOS Simulator、Swift Package Manager の依存取得環境が必要。

```sh
./scripts/test.sh
```

既定では利用可能な iOS 17 Simulator を選ぶ。別の Simulator を使う場合は `SIMULATOR_DESTINATION='platform=iOS Simulator,id=SIMULATOR_UDID' ./scripts/test.sh` のように指定する。Theos のパスは `THEOS` 環境変数で変更できる（既定は `$HOME/theos`）。ホスト上で browser、送信ノード、block、受信ライフサイクル、受信ブリッジの mock と、endpoint / payload buffer の Swift assert を実行した後、別の DerivedData (`.build/test-simulator`) で CoreSecurity の XCTest を実行する。これらはネイティブ画面や Android との実転送を検証するものではない。

`./scripts/build-package.sh` は iOS 17.0・arm64e を全 Swift Package に指定する。iOS 17.0 の `sharingd` は arm64e であり、arm64 の framework はアーキテクチャ不一致により読み込めなかった。`scripts/check-package.sh` は framework と dylib の arm64e slice、`sharingd` / `AirDrop` のフィルタ、主要ファイルを確認する。現在のホストでは Theos の `dsymutil` が待機したため、リリースパッケージの dSYM 生成を省略している。

## 実機での観測

- iPhone 12 mini、iOS 17.0、rootless 環境で、初回の arm64 framework 読込は `have 'arm64', need 'arm64e'` と失敗した。ローカル観測ログ: `research/evidence/bundle-load.jsonl`。
- arm64e パッケージのインストール後、`sharingd` 内のロード済みモジュール一覧に `AirQuick.dylib` と `AirQuickCore.framework/AirQuickCore` が存在し、`AQNearbyBridge` クラスが見えることを確認した。ローカル観測ログ: `research/evidence/tweak-status.jsonl`。
- 観測ログ `research/evidence/` は実機固有のパス等を含むため Git の追跡対象外。実機モジュールのロード自体は、発見・画面表示・PIN 照合・承認・双方向ファイル転送の成功を意味しない。別途行った実転送の結果は [実機検証](device-validation.md) に記録する。
- コードを変更した後は、インストール済みパッケージにその変更が含まれているとは限らない。`./scripts/build-package.sh` で再生成し、ファイルの SHA-256 とインストールの成否をその都度確認する。

## 2026-10-31 watchdog 障害と試験ドライバの監査

以下は障害時点のローカルに保存されたログとソースの読取結果であり、原因の確定ではない。05:24 頃からの限定試験については下記を参照。

### 観測された時系列

- 04:48:05 頃、`xpcproxy` が dyld の Objective-C 初期化通知中に SIGTRAP で終了した。記録ファイルの時刻は 04:48:21（`research/evidence/panic-20261031/xpcproxy-2026-10-31-044821.ips`）。これが後述の停止にどう関係するかは不明。
- 04:51:24 の受信画面キャプチャは SecureWindow とヒットビューを記録した（`research/evidence/receive-0405-capture.jsonl`）。04:51:34 のタップ試験の出力ファイルは空で、タップの開始・送出・結果はいずれも判定できない（`research/evidence/receive-0405-tap.jsonl`）。キャプチャは 04:48 の xpcproxy 異常より後であり、その異常の原因にはなり得ない。
- ファイル名の時刻を JST に換算すると 04:54:29 になる userspace watchdog 記録には、SpringBoard、thermalmonitord、runningboardd、wifid の 180 秒間の check-in 失敗と、Dopamine が userspace reboot を行った旨がある（`research/evidence/panic-20261031/userspace-panic-1793390069.ips`）。
- 04:56:25 の kernel panic は、`watchdogd` から 90 秒 check-in がなかった watchdog timeout。panic task は `kernel_task`、backtrace には `AppleARMWatchdogTimer` がある（`research/evidence/panic-20261031/panic-full-2026-10-31-045625.000.ips`）。この backtrace は監視タイムアウトを示すものであり、最初の停止原因を特定するものではない。

### ドライバ・計測手順のリスクと未確定事項

- `aqtouch.c` は列挙した digitizer service の registry ID を、実イベントの sender ID であると確認せずに設定して `IOHIDEventSystemClientDispatchEvent` を呼ぶ。API は配送成功を返さず、校正時に設定値は変化しなかった。down 後の異常終了や up イベント生成失敗では入力が中途半端に残る可能性がある。これが watchdog 障害を起こした証拠はない。
- `aqsynthetic.m` は private UIKit / IOHID のイベント生成・`sendEvent:` と、main queue に対する無期限の同期 dispatch を使う。想定外の再入・例外・UI 停止の可能性があり、例外時は一時 HID オブジェクトが解放されない経路もある。いずれもユーザー空間の危険性の分析であり、この panic との因果関係は未確認。
- 画面キャプチャ手順は main queue で `drawViewHierarchyInRect:afterScreenUpdates:YES` を呼ぶ。描画の待機や再入が長引くという仮説はあるが、実際にそこで停止したことはログから確認できない。Frida の `research/probes/frida/runtime.py` にも `script.load()` の内部タイムアウトはない。
- `build-synthetic-touch.sh` の出力は `aqsynthetic-window.dylib` だが、`ios-ui-probe.py` は旧 `aqsynthetic.dylib` をロードする。2 つのバイナリが一致する保証はなく、どちらを使用したかを分けて扱う。
- window のポインタ一致と汎用 `CGDrawingView` 祖先の確認は、対象ボタン・表示内容・PIN の一致を保証しない。再利用された古い handle や画面遷移にも誤操作の可能性がある。ツールの正常な戻り値は、目的の UI が操作された証拠にはならない。

複数のサービスが同時に応答しなくなった経緯、Frida や独立ドライバの影響、脱獄環境・dyld の影響は切り分けられていない。障害後はいったん追加の注入・タップ・再起動を停止した。その後の限定試験でも因果関係は未確定である。


## 05:22〜05:25 のリスク低減版

- `.build/tests-hardened-20261031.log`：ホスト mock / Swift assert 7 件、iOS 17 Simulator XCTest 4 件が成功。Xcode の SDK ビルド番号警告は出たが、XCTest は失敗 0 件で終了した。
- `.build/modern-offline-20261031.log`：modern catalog mock と iOS arm64e compile-only 型検査に成功。`.build/modern-selection-abi-20261031.log`：selection 呼出規約 fixture の compile-only 成功。いずれも専用画面や実機 private ABI の動作確認ではない。
- 当時のパッケージ SHA-256：`3da413cabf1bc5f177247f21e3640e62cc3453eb6832eae7fd1e2bb3333a5236`。旧パッケージ `129d28488bb6de08268e252afd3fa6ff8e0765e9654de1d0b8a7b084814977a4` は `.build/package-history/dev.airquick-129d28488bb6.deb` に保存。以後のビルド・導入履歴は下記、最新状態は冒頭を参照。
- 05:24 頃の導入後、実機の dylib SHA-256 `2f5be6ad5df371b0c273b31af3c715359e68d95c2b3367727eda43122154e8e7` と Core SHA-256 `d0065a17b8f2b472f25cb6f3efd71fbeb64f8ed8d79c0c558b9a32773121d70d` がローカル stage と一致し、sharingd が PID 1153 で再起動した。記録：`research/evidence/install-hardened-20261031.txt` 等。
- `icli` で Settings → 一般 → AirDrop → すべての人を操作し、AX と設定値を確認。対象 mDNS の観測も記録された（`research/evidence/icli-enable-receiving-20261031.txt`、`research/evidence/icli-hardened-status-20261031.txt`、`research/evidence/hardened-mdns-20261031.txt`）。この時点では受信承認・保存は未実施だった。panic の原因・再発防止・長時間安定性は未検証。

## 51 B 双方向成功版と、後続の UI 修正版を区別する

- `.build/tests-coldstart-diag-20261031.log`：ホスト 7 プログラムと Simulator XCTest 4 件が成功。診断版 `.deb` の SHA は `5e078e9b13d910adb1bc98c2c851b27d29df7934816215da966dc5c7ba6e5d09`。この版で純正受信確認 / Files 共有シートから 51 B を往復し、各ハッシュが一致した。保存版は `.build/package-history/dev.airquick-5e078e9b13d9.deb`。
- 実機成功後、native UI に 1% が残る問題を確認。`Tweak.mm` の progress を 0–100 に変換し、NaN / Infinity を除外して clamp し、native の Waiting / Sending / Sent / Failed へ状態値を修正した。純正再タップの `cancelAirDropForNode:` から、関連付けた自身の転送 ID だけを取り消す経路も追加した。根拠は [native-integration.md](native-integration.md)。
- この時点のビルドは実機成功版と異なり、UI 修正版の実機表示・取消は未検証だった。ホストテストだけで表示成功とは扱わない。試験後の実機上の 5e 版は当時、自動読み込みを無効化した。

取消レビューで、node タグ付け後の登録前取消と、取消配送前の controller 無効化で要求が失われる競合を指摘した。送信ごとの immutable ID / atomic cancelled token に修正し、開始前取消は未送信で片付け、登録後は UI の active 状態で取消を捨てないようにした。旧 token や ID は新しい送信を変更しない。ホストテストには node / controller 両経路の登録前取消、invalidate 後、旧 ID / token、重複と非 QS の pass-through を含めた。

さらに、同名端末に PIN が誤表示される条件を修正し、表示名ではなく device ID を照合するテストを加えた。再レビューで先の取消漏れ 2 件は対処済みと確認したが、native queue の契約、node の同一 instance、実機取消は未検証。開始判定直後に別 thread の取消が入る場合は、開始後に main queue で取り消すため、接続が一度も開始しないことを保証するものではない。

### 06:05 時点の成果物

| 版 | SHA-256 | 検証・導入状態 |
|---|---|---|
| 51 B 往復成功版 | `5e078e9b13d910adb1bc98c2c851b27d29df7934816215da966dc5c7ba6e5d09` | 実機導入・両方向の保存とハッシュ一致。06:05 当時は自動読み込み無効 |
| 06:05 当時の UI / 取消 / PIN 対象修正版 | `3f08a2e1915c30aded34c2abc346b5e1646d9a637bf76af90d1b12d1cae6db17` | ローカル build / package 検査済み。実機未導入 |

06:05 当時の `.deb` のパスは `packages/dev.airquick_0.1.0_iphoneos-arm64.deb`。同じ package version 0.1.0 でも内容が異なるため、version 名だけで一致と判断しない。最終の `scripts/test.sh` は `.build/tests-native-ui-final-20261031.log`（ホスト 7 プログラムと Simulator 4 tests、0 failures）、build / package 検査は `.build/build-native-ui-final-20261031.log`。modern offline mock / 型検査と selection ABI compile-only も別途成功したが、専用 UI や private endpoint fixture の実機実行は未実施。

06:08 に、保存した 5e 版 `.deb` をホストで展開し、実機に残る disabled 版の両バイナリと SHA-256 を比較したところ一致した。dylib は `70af2744d19351c8ba09838ef55e55cffb11fe3897a7432f1e8efa948027e577`、Core は `23da0d40b6c8bcb527eaae1603fd722df76880c44f525729917cc0953b137b2a`。`research/evidence/success-package-binary-digests-20261031.txt` と `research/evidence/icli-final-binary-and-health-20261031.txt` を参照。最新 UI 修正版を実機へ導入したことにはならない。

## 06:45：実機 UI 修正版と modern 独立試験

- 成功版 `.deb`：`0de1d256c0875112368705b401db67cc7e4b6169dc1aeeaff47f00db748b4f8e`、保存 `.build/package-history/dev.airquick-0de1d256c087.deb`。同じ版で PIN / 100% / 双方向 51 B と各保存ハッシュを実証。06:45 当時の `packages/dev.airquick_0.1.0_iphoneos-arm64.deb` はこの版。
- dylib SHA：`b5bef6b40b99f6df8424c9ad1730149d8b5c8e1eef83dfc45da58cf060cdfd00`、Core SHA：`2fede9149598a178128d83c41cfff51609e0370bfc4372c480d4d9d6b3b96f71`。06:44 の実機読出しと `.deb` 展開物が一致。自動読み込みは無効に戻した。
- `AQNearbyBridge.discoveredDevices` を main-queue 用 snapshot getter として追加し、既存の通知作成も再利用。discovery refcount と snapshot の XCTest を通過した。
- PIN 修正：純正 `sendAirDropUpdateForSessionWithID:realName:status:progress:` は前後の state が 3/11 の連続 Waiting なら早期 return する。connecting では update を送らず、PIN 付き waiting だけで候補名の反映→最初の state 3 を FIFO 送出する。連続 Waiting 抑止 mock と同名別 device の PIN 非表示をテストし、実機で PIN 9617 の表示・承認・100% を確認。
- `.build/tests-all-modern-20261031.log`：既存ホスト 7 プログラム、modern 6 系統（catalog、lookup、native mock、decoration、selection、provider）、Simulator XCTest 4 tests / 0 failures を通し実行。decoration 系統には resilient Swift mock / enum fixture の複数実行を含む。`.build/build-pin-update-20261031.log` は全 modern `.mm` を含む arm64e build / package PASS、`.build/final-ui-fix-package-check-20261031.log` は最後の package 検査。
- modern の実機独立試験：`research/evidence/modern-app-endpoint-ownership-sh-20261031.txt`（C→Swift application endpoint と private +1 支持、exit 0）、`research/evidence/modern-decoration-device-enum-20261031.txt`（実 DeviceDiscoveryUI の waiting / sending / sent / cancelled / failed-empty の PAC / VWT / enum payload / destroy、exit 0）。対象は 21A329。native picker / decorate / 送信は呼んでいない。
- 06:45 当時、modern 関連ソースは constructor を持たず、明示 install・selection-ready YES を呼んでいない。shared item provider のファイル表現 helper、選択 gate、C browser diff、native decoration は未接続。個別 helper の PASS を専用画面の成功と解釈しない。

### 08:19 JST：試験後の状態

08:16 の確認では uptime 3:20、最新の panic report は従来の 04:56 のまま。端末内の独立 fixture と既知の一時ファイル 39 件はローカルへ SHA 確認付きで保存後に削除した。受信済みファイルと trustcache は変更していない。`research/evidence/final-native-phase-health-and-owned-temp-inventory-20261031.txt`、`research/evidence/owned-final-device-cleanup-20261031.txt`。Android は非公開・Bluetooth OFF に復元後、利用者が許可した充電中の画面維持のみ 15 に再設定し、通常の wake / dismiss-keyguard API 後に showing=false / secure=false / Awake を確認した。iPhone は Contacts Only、AirQuick 自動読み込み有効。

### USB SSH の待受アドレス

08:20 の確認で旧 iproxy は IPv6 wildcard で待ち受けていたため、自身が起動した PID 15498 を終了し、`--source 127.0.0.1 --udid TARGET 2222:22` を明示した USB 転送に置換した。最初の detached 起動は持続しなかったため、実行セッションで再起動した。最終 PID 96195 は `127.0.0.1:2222` のみで LISTEN し、同ポート経由の SSH を再確認した。端末の資格情報は変更していない。`research/evidence/usb-ssh-localhost-binding-20261031.txt`。
