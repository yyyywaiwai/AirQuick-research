# AirQuickApp

AirQuick の通信コアを再利用した、未脱獄 iPhone / iPad 向け Quick Share 互換アプリです。画面は **Compose Multiplatform + Material 3 Expressive**、通信・ファイル操作・効果音は Swift で実装しています。

| 項目 | 設定 |
|---|---|
| アプリ名 | AirQuickApp |
| Bundle ID | `com.yyyywaiwai.AirQuickApp` |
| Deployment Target | iOS 16.0 |
| 対象バージョン | 0.1.3（build 7） |
| Compose Multiplatform | 1.12.2 |
| Material 3 | 1.12.0-alpha03（Expressive API を使用、alpha 版） |
| Kotlin / Gradle | 2.4.20 / 9.6.1 |
| 実機 / Simulator | arm64 / arm64（x86_64 Simulator は対象外） |

## 表示言語

既定言語は英語です。日本語（`ja`）と簡体字中国語（`zh-Hans`）に対応し、iOS の言語設定に従って表示します。未対応言語の文言は英語にフォールバックします。アプリ独自の言語切り替え設定は設けていません。

画面・読み上げ用ラベル・エラー・ライセンス画面の補足説明は Compose の文字列リソース、iOS の権限説明とファイル選択エラーは各言語の `.lproj` で管理します。端末名、ファイル名、確認コード、ライセンス原文は翻訳しません。

ローカライズ・画面・状態をテストするには、AirQuickApp ディレクトリで `./gradlew :shared:jvmTest` を実行します。

## 外観

iOS のライト／ダークモードに自動で追従し、アプリを開いたまま外観を切り替えても反映します。背景、カード、文字、端末アイコン、進捗、ダイアログにそれぞれの配色を使います。アプリ独自の外観設定は設けていません。

## 使い方

現在の作業ツリーの使い方です。過去の build ごとの実機検証結果は後述します。これらの過去の結果は今回追加した外観・バックグラウンド転送・写真選択の検証結果ではありません。

1. 両方の端末で Bluetooth と Wi-Fi をオンにし、iOS で Bluetooth とローカルネットワークへのアクセスを許可します。
2. 受信する端末で「受信」を開きます。Android の Quick Share を使う場合は、相手から見つけられるようにします。
3. 送信する端末で「送信」→「ファイルを選択」または「写真・動画を選択」を開き、送信する項目を選んでから送信先を選びます。
4. Android が作る転送用ネットワークへの参加確認が表示された場合は、必要に応じて許可します。この OS の確認はファイルの受信承認とは別です。
5. 受信側で両端末の確認コードを照合し、「承認」を押します。受信後のファイルは保存先に応じて「写真」、アプリの「ダウンロード」、ファイルアプリから開けます。

同じ LAN にいても、端末間通信やマルチキャストが遮断されていると LAN 経路を利用できない場合があります。Android 側の Quick Share の実装・設定によっても発見や転送ができない場合があります。
受信は承認後に開始します。同名のファイルは受信ごとに別ディレクトリへ保存し、既存ファイルを上書きしません。受信した HTTP(S) リンクはボタンを押したときだけ開きます。

### 写真ライブラリから送信

「写真・動画を選択」は iOS 標準の写真ピッカーを開きます。写真と動画を複数選択でき、選んだ項目だけをアプリの `Documents/Outgoing` にコピーして、通常のファイル転送と同じ経路で送信します。写真ライブラリ全体の読み取り権限は要求せず、ライブラリ内の項目を変更・削除しません。受信時の写真追加権限とは別の処理です。

再エンコードを避ける `current` 表現を要求し、ピッカーが返すファイル形式と名前を使用します。書類選択と共通で最大 1,024 件・合計 4 GiB、コピー後に 64 MiB の空き容量を残す制限があります。すべてのコピーに成功してから選択を置き換え、途中で失敗した分のバッチは削除します。キャンセルや読み込み失敗では、それまでの選択を保持します。

### バックグラウンド転送

送信開始、または受信リクエストの承認を前面で行った後は、バックグラウンドでも転送を継続します。

- **iOS 26 以降:** `BGContinuedProcessingTask` を要求し、システムに進捗を通知します。システムの表示から停止した場合も、転送の中止と実行権の解放を行います。要求が受理されない場合は、`beginBackgroundTask` の有限の実行時間を使います。
- **iOS 16〜18:** `beginBackgroundTask` で、OS が許可する間だけ継続します。実行時間の延長や完了は保証されません。
- 転送完了・失敗・キャンセル時に実行権を解放します。受信後にサムネイル生成や写真保存が必要な場合は、その処理まで保持します。実行期限が切れた転送は停止してエラーを表示しますが、ネットワーク受信が済んだファイルと処理中の PhotoKit 保存は破棄しません。

バックグラウンドでは新しい端末を探索せず、未承認の受信リクエストも受け付けません。常時の受信待機、アプリの強制終了後の継続・自動再開は対象外です。無線状態や相手側の制限によって転送が中断される場合もあります。[Apple の継続処理タスクの説明](https://developer.apple.com/documentation/backgroundtasks/performing-long-running-tasks-on-ios-and-ipados)

### 効果音とサムネイル

効果音には `AVAudioSession` の `ambient` カテゴリを使用し、再生中の音楽と重ねて鳴らします。音楽を停止・減音する設定は使わず、端末の消音設定には従います。

送信画面ではファイル選択後、受信画面ではファイル本体の受信後に、画像または動画の代表サムネイルを 1 枚表示します。画像は向きを補正して縮小し、動画は先頭フレームを使います。写真ライブラリへの保存でアプリ内の原本が削除されても、転送カードのサムネイルは保持します。生成できない形式や破損ファイルは従来のファイルアイコンで表示します。

承認前・受信途中のプレビュー交換は実装していないため、その段階ではファイルアイコンを表示します。本家 Quick Share とのピクセル単位の一致は未検証です。

### 写真・動画の保存

設定の「写真・動画の保存先」は「写真ライブラリ」が初期値です。新しく受信した写真・動画は、いったんアプリ内の `Documents/Received` に保存した後、写真ライブラリへの追加を試みます。写真へのアクセスは追加専用（`addOnly`）で、既存の写真は閲覧しません。写真・動画の候補がない受信では、写真へのアクセス確認は表示されません。「アプリ内」を選ぶと、写真ライブラリへの追加処理を呼ばず、受信した写真・動画を `Received` に残します。

候補にはファイルの拡張子から `UTType` の image / movie / video に該当するものを選びます。実際に追加できるのは PhotoKit が内容を受け入れる形式です。通常のファイルは保存先の設定にかかわらず `Received` に残り、リンクも従来どおり扱います。ネットワーク受信後に追加が必要な場合は `saving` 状態となり「写真に保存しています…」と表示します。処理後は `finished` 状態に移ります。保存成功や原本削除の件数は表示せず、保存・削除に失敗した場合の案内だけを表示します。

写真ライブラリには、一時領域に作った非公開のスナップショットを渡します。追加に成功した新規受信分は、原本の識別情報と内容の一致を確認したうえで、アプリ内の原本を削除します。処理中に原本が編集されるなど、一致を確認できない場合は原本を残します。追加に失敗したファイルも原本を残します。追加後に原本の削除が失敗した場合は、その件数を別に知らせ、原本はダウンロードに残ります。既存の受信ファイルを遡って移行・削除することや、保存失敗後の自動再試行はありません。

保存時には、処理中の写真・動画 1 件分の一時的な空き容量が追加で必要です。スナップショットは通常の処理完了後に削除します。

build 7 の最終保存 helper を使った独立した iOS 17 Simulator テストでは、PNG と MP4 の保存成功、破損 PNG、写真追加の権限拒否、成功・失敗の混在を検証しました。成功分は原本が削除され、失敗分は原本が保持されました。4 ケースの完了後、一時スナップショットのディレクトリは残っていませんでした。これはフルアプリや実機の検証ではありません。Simulator の検証記録（`.build/airquick-app/settings-20261106/smoke/verification-snapshot-final.json`）

build 6 の保存 helper を組み込んだ独立した iOS 17 Simulator テストでは、PhotoKit の完了 callback で PNG と 1 秒の MP4 は成功 2 件・失敗 0 件、破損 PNG は成功 0 件・失敗 1 件、追加権限拒否時は成功 0 件・失敗 2 件でした。当時の各ケースで原本の内容は保持され、完了通知はメインスレッドで呼ばれました。Simulator では権限を `simctl` で付与・拒否したため、許可ダイアログの操作は行っていません。写真一覧を読み取っての再照合も行っていません。Simulator の検証記録（`.build/airquick-app/photos-20261106/smoke/RESULTS.md`）

build 7 の iPad Air M2 と Xiaomi 14 の試験では、最初の PNG 受信で写真への保存が失敗しました。原本は `Received` に残り、読み戻した SHA-256 は送信元と一致しました。一時スナップショットの残存はありませんでした。**失敗の原因は特定できていません。** その後、保存処理の挙動を変えず診断ログを追加した版で、PNG（619,327 bytes）と MP4（1,175,550 bytes）を各 1 回受信し、両端の確認コードを照合して承認しました。それぞれ写真保存 1 件・アプリ内原本削除 1 件の表示とログを確認し、新規原本と一時スナップショットの残存はありませんでした。

既存 12 件と初回失敗で残った 1 件は、後続試験後も相対パス・サイズ・更新日時が維持されていました。これら全件の内容ハッシュは比較していません。今回の成功分は写真ライブラリ内の実物の再照合と動画再生を行っておらず、通信経路も LAN / AP のどちらか判定していません。build 7 の実機記録（`.build/airquick-app/final-build7-20261106/physical/verification.json`）

build 6 の実機試験では、iPad Air M2（iPadOS 27.0.1）に build 5 から署名を揃えて上書き導入し、Xiaomi 14（Android 16）から生成した PNG（2560×1440、619,327 bytes）と H.264 の MP4（1280×720、30 fps、3 秒、1,175,550 bytes）を各 1 回受信しました。両端の確認コードを照合して承認し、iPad の初回の写真追加確認も許可しました。各回の保存成功表示と、写真アプリでの画像表示・動画再生を確認しています。写真アプリの情報欄で元の名前・形式・解像度・動画の長さ・保存元を確認し、`Received` 内の原本 2 件は読み戻して送信元との SHA-256 一致を確認しました。動画は画面録画の 3 時点で表示内容の変化を確認していますが、全区間の連続再生や音声は検証していません。通信媒体のログは判定していないため、LAN・AP のどちらの経路かは特定していません。

上書き導入の前後で、既存の `Received` 内の通常ファイル 7 件は相対名・サイズ・更新日時が変わらないことを確認しました。既存ファイルの内容の SHA-256 までは照合していません。試験には生成した画像・動画のみを使い、既存の写真は変更していません。その他の形式、長時間の転送、バックグラウンドでの保存、および今回対象外の iOS 16 実機での動作は未検証です。実機試験の記録（`.build/airquick-app/photos-20261106/physical`）

## 通信方式と tweak との差

**通信方針（2026-11-06）:** BLE による候補検出を必須とし、LAN TCP と UKEY2 の接続を優先します。初回接続は、同じ端末の LAN 情報がすでに解決済みでも 3 秒遅らせ、その間に情報の到着を待ちます。認証前の初回接続が失敗した場合は、3 秒の待機を置かず BLE のみで再試行し、必要に応じて Android の転送用 AP を交渉します。候補の消失や取消時は自動再試行しません。SSID の一致だけで同一 LAN と判断しません。同じ LAN につないでいても、期限内に接続先を解決できなければ AP が使われる可能性があります。Wi-Fi Aware は対象外で、iOS 16.0 の deployment target は維持します。

- `Sources/AirQuickCore` と Nearby Connections SDK を使用し、UKEY2、暗号化、同意、進捗、キャンセル処理を再利用します。
- LAN 経路を利用できない場合、Android が作成する転送用 AP に iOS が公開 API の `NEHotspotConfiguration` で参加を試みます。OS の参加確認に対する操作は、ファイル受信時の PIN 確認・承認とは別です。アプリが管理する既存の同名設定は変更せず、参加確認が保留のままなら 30 秒でアプリ側の試行を終了します。OS の応答が戻るまで、次の参加要求は受け付けません。
- 転送用 AP はバックグラウンドで切断されないよう `joinOnce = false` を使い、このアプリが追加した設定だけを通常の切断時に削除します。異常終了に備えて有効期間を 1 日に制限し、所有記録が残った設定は次回の通信初期化時に削除します。SSID の所有記録にパスワードは保存しません。`joinOnce = true` では、アプリが 15 秒を超えてバックグラウンドにいる場合や端末のスリープ時に接続が解除されます。[Apple の joinOnce 仕様](https://developer.apple.com/documentation/networkextension/nehotspotconfiguration/joinonce)
- 転送イベントを受けている間は iOS の自動ロックを一時的に抑止し、完了・失敗・キャンセル・非 active 時に元へ戻します。バックグラウンド実行権は自動ロック抑止とは別に管理します。

**0.1.3（build 4）は iPad Air M2 と Xiaomi 14 で、同一 LAN と Android AP の各経路につき各方向 1 回、16 MiB の転送と受信 SHA-256 一致を確認しました。** 大容量・長時間の転送と iOS 16 実機は未検証です。[実装と検証状況](BLE-LAN-AP-VALIDATION-20261106.md) を参照してください。[LAN 専用版 0.1.2 の実機検証](LAN-ONLY-VALIDATION-20261105.md) と [旧 AP 対応の試験記録](HOTSPOT-VALIDATION-20261104.md) は履歴であり、新バージョンの動作を示すものではありません。
**0.1.3（build 5）は iPad Air M2 と Xiaomi 14 で、iPad → Android の 16 MiB と Android → iPad の 128 MiB を各 1 回転送し、受信ファイルの SHA-256 一致を確認しました。** 両方向とも PIN を照合して承認しています。同一 LAN を用意していましたが、この UI 試験では通信媒体のログを採取しておらず、LAN 経由と断定できません。build 5 での AP 経路は再検証していません。検証記録（`.build/airquick-app/ui-20261106/verification.json`） を参照してください。

設定画面ではデバイス名と写真・動画の保存先を変更できます。デバイス名は保存され、近くの端末への広告にも反映されます。名前は制御文字を除く UTF-8 で 1〜100 バイトです。ホーム画面には iPhone / iPad の種別に応じたアイコン、アプリ情報には実際のバージョンと build 番号を表示します。操作のないホームの矢印と、未実装の機能を示す設定項目は表示しません。

Google アカウント連携、アカウントに基づく「自分のデバイス」分類、QR 共有、共有拡張、バックグラウンドでの常時受信待機は実装していません。iOS 16.0 の deployment target と iOS 16 実機での動作確認は別項目です。

## UI・画像・音声の根拠

0.1.3（build 5）では送信先の端末アイコンを囲むリングに進捗を表示し、受信中はファイル行の右端に円形インジケーターを配置しました。完了・失敗時のアイコン、状態文言、操作ボタンも調整しています。通信コードや保存処理は変更せず、画像・音声素材も追加していません。iPad と Xiaomi 14 を使い、送信の承認待ちリング・完了チェック、受信中の円弧・完了チェックと双方向の転送を確認しました。

build 6 の JVM テストでは、AppBridge の 15 件と UI fixture の 1 件が PASS しました。fixture は iPhone 相当と iPad 相当の 2 サイズで送受信や写真保存の状態を描画し、計 22 枚の画像を生成します。画像の生成確認であり、本家画面とのピクセル比較や実機転送の検証ではありません。Apple Silicon Mac の JVM テスト用には別途 Skiko のデスクトップ runtime を追加しています。iOS 用 Skiko はアプリの依存です。

Xiaomi 14 上の Google Play 開発者サービス 26.43.30 に含まれる Quick Share を、APK の manifest・resources・対象クラスと実画面で調査しました。REA skill の手順に従い、接続済み REA / JADX MCP がない環境では設定を変更せず Android SDK / JADX のローカル解析を使用しています。

- 受信・送信の 2 タブ、カード、配色、余白、選択ファイル、近くの端末、ダウンロード画面を再現しています。
- アプリ内のアイコンは APK の vector path を抽出して使用します。テーマ tint は Compose 側で指定します。アプリアイコンは AirDrop 風の電波リングと Quick Share 由来の双方向矢印を組み合わせたデザインに変更しました。[AppIcon.icon](https://github.com/yyyywaiwai/AirQuickApp/blob/main/iosApp/AirQuickApp/AppIcon.icon) を Icon Composer で開くと、背景・電波リング・矢印を個別に編集できます。[編集方法と検証結果](icon/README.md)
- 元の受信同意・受信成功・送信成功・失敗音を、iOS で扱うステレオ PCM WAV へ変換して使用します。音の選択は元の resource 名に基づきます。元アプリのすべてのイベントとの対応を逆コンパイルで確定したものではありません。
- iPad の幅、iOS の文字描画・ファイル選択・システム共有シート、未対応機能の扱いには差があります。全画面のピクセル単位の一致を保証するものではありません。

出所・resource ID・元 APK / 音声の SHA-256・画面寸法・調査の限界は [APK 調査記録](quickshare-ui/FINDINGS.md) に記録しています。APK 本体と個人情報を含む画面は Git 対象外です。

設定内の「ライセンス」には通信・UI に使う依存ライブラリ 21 件の通知を表示します。各項目を開くとライセンス本文を読めます。

通信コアなどの OSS の出所は [THIRD_PARTY_NOTICES.md](https://github.com/yyyywaiwai/AirQuickCore/blob/main/THIRD_PARTY_NOTICES.md) に記載しています。

## ビルド

### Xcode から

1. [AirQuickApp.xcodeproj](https://github.com/yyyywaiwai/AirQuickApp/blob/main/iosApp/AirQuickApp.xcodeproj) を Xcode で開きます。
2. scheme に `AirQuickApp`、実行先に iPhone・iPad または arm64 Simulator を選びます。
3. Product → Build（⌘B） でビルドします。起動する場合は Run（⌘R） を使います。

Nearby SDK の受信ゲート用フラグは、アプリのビルド設定と SDK の `Package.swift` に設定済みです。Compose の `Shared.framework` も Build 中に自動生成します。実機の署名は現在の team を引き継ぎ、別の team を使う場合は Xcode の Signing & Capabilities で変更できます。

JDK 21 を使用します。`JAVA_HOME` を省略した場合は、macOS に登録された JDK 21、なければ Android Studio 同梱の JBR を選びます。Gradle Wrapper は同梱しています。初回は Gradle / Kotlin / SwiftPM の依存取得が必要です。

新規取得した作業コピーなどでローカルの Nearby SDK がまだ生成されていない場合は、Xcode で開く前に次を 1 回実行します。この準備には XcodeGen を使用します。

```sh
cd AirQuickApp
./scripts/generate-project.sh
```

### CLI から

Simulator 向けにビルドします。

```sh
cd AirQuickApp
./scripts/build.sh
```

実機向けビルドでは送信先と自身の Apple Development team を指定します。

```sh
cd AirQuickApp
DESTINATION='generic/platform=iOS' ./scripts/build.sh \
  DEVELOPMENT_TEAM=YOUR_TEAM_ID 'CODE_SIGN_IDENTITY=Apple Development' \
  CODE_SIGN_STYLE=Automatic -allowProvisioningUpdates \
  -derivedDataPath ../.build/airquick-app/DerivedData
```

実機への導入にはこの Bundle ID と対象端末、および `com.apple.developer.networking.HotspotConfiguration` entitlement を許可する Apple Development の署名・プロビジョニングが必要です。

## テスト

```sh
cd AirQuickApp
./gradlew :shared:jvmTest
(cd .. && ./tests/core/test-p2p-adapter.sh)
python3 tests/test-p2p-build-audit.py
python3 tests/test-prepare-nearby-app.py
python3 tests/test-hybrid-sdk.py
python3 tests/test-ble-discovery.py
python3 tests/test-lan-cache-wait.py
python3 tests/test-license-notices.py
bash tests/test-hotspot.sh
bash tests/test-photos.sh
bash tests/test-transport.sh
bash tests/test-selection.sh
bash tests/test-thumbnails.sh # 動画 fixture の生成に ffmpeg を使用
clang++ -std=c++17 -pthread tests/test-ble-peer-gate.cc -o /tmp/aq-test-gate && /tmp/aq-test-gate
```

Swift 側には `iosApp/TransportTests`、`iosApp/SoundTests`、`iosApp/WakeLockTests`、`iosApp/PhotosTests`、`iosApp/SelectionTests` のホストテストを用意しています。状態更新、重複同意防止、JSON 境界、保存先の分離、同名受信、音声イベントの重複抑止、スリープ抑止、写真保存・選択コピーの処理を検証します。バックグラウンド実行権の開始・解放・期限切れと、受信の保存確定が期限切れより先に進んだ場合も検査します。これらのホストテストは実際のネットワーク発見・転送や写真ライブラリへの保存の確認とは別です。

2026-11-07 の作業ツリーでは、JVM の 27 件、ライト／ダーク各 32 枚の描画、選択コピー・バックグラウンド転送ライフサイクル・AP 設定管理などのホストテストと、iOS Simulator 向けの全体ビルドが成功しました。写真・動画とファイルの選択ボタンは、同じ塗りつぶしスタイルで写真・動画を左、ファイルを右に一行配置し、それぞれラベルの左にアイコンを表示します。日本語・英語・簡体字中国語、375／390／820dp、ライト／ダークの 18 fixture でも、配置・一行表示・アイコン・各選択コマンドを検査しました。iOS 26 の Simulator では、生成した PNG と MP4 を写真ピッカーから同時に選び、送信一覧への反映とサンドボックス内コピーの SHA-256 一致を確認しています。Simulator の検証記録（`.build/airquick-app/appearance-20261107/verification.json`）

同日の最終アイコン版を iPad Air M2（iPadOS 27.0.1）に上書き導入し、システムのライト／ダーク切り替えへの追従と、写真ピッカーで選んだ生成 PNG・MP4 の Xiaomi 14 への送信・受信 SHA-256 一致を確認しました。アプリをホームへ移したまま、Android → iPad の 512 MiB 受信と iPad → Android の 256 MiB 送信も各 1 回完了し、元データとの SHA-256 が一致しています。いずれも OS の `BGContinuedProcessingTask` handler の起動と、背景状態での進捗・正常終了をログで確認しました。媒体ログは暗号化された Wi-Fi LAN 経路です。元から存在した `Received` の 13 ファイル（324,151,877 bytes）は再読み出しし、内容の SHA-256 と metadata の保持を確認しています。実機試験の記録（`.build/airquick-app/physical-background-20261107/verification.json`）

画面ロック中の双方向通信、OS のシステム停止操作、今回の AP 経路、iOS 26 実機の submit 分岐と旧 iOS の `beginBackgroundTask` は、この実機試験では未検証です。`Shared/libicu` の iOS 18.5 向けオブジェクトを iOS 16 target にリンクする警告が残っているため、iOS 16 実機の互換性確認も必要です。

build 7 は Photos・Transport・Downloads・Command・EndpointInfo・Sound・WakeLock などのホストテストが PASS しました。P2P adapter を含む 17 系統のホスト検査も PASS しています。ホスト検査の集計（`.build/airquick-app/final-build7-20261106/host-checks-summary.tsv`） JVM テストは 19 件 PASS し、2 サイズで送受信・設定・ライセンス表示の fixture を計 32 枚生成しました。画像生成はピクセル比較や実機検証ではありません。

診断ログを追加した最終 build 7 の実機向け署名ビルド・署名検証と Simulator ビルドが成功しました。ゲート用フラグは C / C++ / Objective-C++ の応答ファイル 42 件と Swift importer 両方を監査しています。フラグ監査（`.build/airquick-app/final-build7-20261106/build-flags-audit.log`） 診断追加前の同じ UI を使った iOS 17・iPhone 15 Simulator の起動確認では、ホームの phone アイコンと設定画面の build 7 表示を確認しました。これは発見・転送の試験ではありません。[設定と保存の検証記録](SETTINGS-VALIDATION-20261106.md)

開発署名の成果物は AirQuickApp 0.1.3 build 7 IPA（`.build/airquick-app/AirQuickApp-0.1.3-build7-licenses-development.ipa`） です。導入には対象端末を含む開発用署名・プロビジョニングが必要です。

build 6 は実機向けの署名付きビルドと `codesign --verify --deep --strict` が成功しました。Photos.framework と写真への追加専用の使用目的キーを含んでいます。JVM の 16 件、および Photos・Transport・Downloads・Command・WakeLock・Sound のホストテストも PASS しました。

選択したファイルは送信中の消失を防ぐため `Documents/Outgoing` にコピーします。現在はそのコピーが残るため、不要になったコピーは転送終了後にファイルアプリから削除してください。元の選択ファイルは変更しません。

依存バージョンの一次資料: [JetBrains Compose Multiplatform 1.12.2 release](https://github.com/JetBrains/compose-multiplatform/releases/tag/v1.12.2)。
