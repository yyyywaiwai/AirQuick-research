# Quick Share 実機・APK 調査（2026-11-03）

## 対象と限界

Xiaomi 14（23127PN0CG、Android 16）、日本語、1200 × 2670 px、480 dpi（3 px/dp）。Google Play 開発者サービス `com.google.android.gms` 26.43.30、versionCode 264330035。対象は実機で起動中の `com.google.android.gms.nearby.sharing.main.MainActivity`。APK と個人情報を含む送信／設定画面は `.build/airquick-app/` にのみ保存し Git 対象外。受信画面 `01-main.png` とメニュー `03-menu.png` はこのディレクトリ。個別の画面・文言・色・余白は端末のテーマ、状態、バージョン、言語の影響を受ける。

`base.apk` SHA-256: `8395c70a5e4ffbe2712aea7e1045d700b282f0a67d19b80686c595c991f12112`。manifest と resources は Android SDK `aapt2` で調査。JADX の単一クラス逆コンパイルでは `MainActivity` は `blhe` を継承する薄いクラス、`blhe` は Chimera の GmsActivityProxy であった。これは画面の実装・音声呼び出しの特定ではない。REA doctor は Codex 登録なし、JADX MCP JAR なしと診断したため設定を変更せず、上記のローカルツールを使用した。

## 画面観測

- ツールバー：戻る、Quick Share、ヘルプ、メニュー。下部固定ナビは「受信」「送信」の 2 タブ、選択中アイコン背後に丸い淡紫ピル。高さ約 80 dp（システムナビ除く）。
- 受信：左右 16 dp のカード。見出しは左 24 dp。表示名カード高さ約 68 dp。受信準備のカード高さ約 168 dp、その下に約 88 dp のダウンロード履歴カード。大きなカードは大きめの丸角。実測ピクセル例：背景 `#F2F0F5`、カード `#FBF9FE`、下部ナビ `#EDEBF1`。端末テーマ由来の色で固定仕様ではない。
- 送信：表示名、選択中ファイル数のカード（展開、ファイル削除）、自分のデバイス、付近のデバイスの順。端末は丸い色面・端末アイコン・名前のグリッド。付近カード右上に QR ボタン。既存選択中のファイルで観測しただけで、送信・削除は行っていない。
- メニューは「設定」「フィードバックを送信」。設定は大見出し、受信／送信の丸ボタン、アカウント、デバイス名、共有範囲、モバイルデータ設定のグループを確認。設定への移動時に「すべてのユーザーに公開されなくなりました」のトーストを確認（初期の一時公開は終了）。
- 2026-11-03 の初回調査では、受信同意 PIN、送受信中・成功・失敗画面、実際の効果音再生は未観測。

## APK 資源の出所

`drawable/gs_quick_share_vd_24` (`0x7f0806bc`, `res/H2T.xml`) の vector path を CMP `quick_share.xml` に移植。アプリアイコン `drawable/sharing_ic_v3` (`0x7f080fca`, `res/782.xml`) は adaptive icon で、その前景 `sharing_ic_v3_foreground` は同じ Quick Share vector。背景は `google_blue500`。CMP 移植ではテーマ依存 tint を除き fill を黒にしてあり、呼び出し側で着色する。

以下も資源名から画面に対応しそうな候補として vector の path を抽出したもので、画面の実参照は未確定。各ファイル名に `qs_` を接頭。

| CMP drawable | APK resource | APK path |
|---|---|---|
| arrow_back | gs_arrow_back_rond100_vd_theme_24 | res/G3z.xml |
| delete | gs_delete_vd_24 | res/WUA.xml |
| download_filled / download_outline | gs_download_2_fill1_vd_theme_24 / gs_download_2_vd_theme_24 | res/Anx.xml / res/3WQ.xml |
| help / history / more | gs_help_vd_theme_24 / gs_history_vd_theme_24 / gs_more_vert_vd_24 | res/2p5.xml / res/V-W.xml / res/0vb.xml |
| phone / smartphone / qr | gs_phone_android_vd_theme_24 / gs_smartphone_vd_theme_24 / gs_qr_code_2_vd_theme_24 | res/AKs.xml / res/WsB.xml / res/GHu.xml |
| upload_filled / upload_outline | gs_upload_2_fill1_vd_theme_24 / gs_upload_2_vd_theme_24 | res/Nip.xml / res/jJK.xml |

音声は `raw` 資源から OGG 原本を `.build/airquick-app/apk/sounds/` に抽出し、FFmpeg で PCM 16-bit WAV に変換して iOS Sounds に配置。**次のイベント名は資源名に基づく推定で、実際のコード参照と実機再生は未確認。**

| WAV | raw 資源名 | APK path | OGG SHA-256 |
|---|---|---|---|
| discover.wav | NRBY_Fx_Discover | res/fLa.ogg | 7f526aae68669d8d92c12d3cc86987ad83c74d45aa93a41069f977df4e160764 |
| failure.wav | NRBY_Fx_Failure | res/JQU.ogg | 4afcc5ea67c5c3bae86ca3749ac3424bd442fb5dd8321da58028f47f6a22e307 |
| failure_short.wav | NRBY_Fx_FailureShort | res/R4y.ogg | d29da21aa71097b61f480dc9dad54a5053b081793f41e1e4b231df2e5df1b114 |
| receive_success.wav | NRBY_HS_RcvSuccess | res/W9n.ogg | b29f24367daa1aa3456aa86c4c5eea56786b3aadefac1380b9989aebf6a68c5d |
| send_success.wav | NRBY_HS_SndSuccess | res/LeH.ogg | 3210ea0778183ad50a2e99a1e17dbdae9e4da5e64c250b6c64548f45ed4f0a78 |
| send_success_short.wav | NRBY_HS_SndSuccessShort | res/Iio.ogg | b5656228333c411ce887c28404cbdc624e1d4dd905b78f8e0b84b9faf0db81f8 |
| receive_consent.wav | NbyShr_RcvConsent | res/hOG.ogg | a1a9089051ccb70de31a6427a75e4dd74f0d493f5d4051671f31568598e62eef |

Google 提供 APK 由来の素材であり、配布・公開時の再利用権は別途確認が必要。

## アイコンと音声変換の追記

`sharing_ic_v3` の背景参照 `google_blue500` は `gm_ref_palette_blue500` → `#4285F4`、前景パスの fill は Android の `@android:color/white`。Android adaptive icon XML の inset を約 26.667% と解釈し、白い glyph を青地に配置して iOS 向け 1024 × 1024 RGB PNG にラスタライズした。生成画像 SHA-256: `4b7b6a5beb6157e3f162f7ac864bc1d3587ef04fb399d651a460f82cbcb61a3b`。iOS アイコンは角丸マスクを含まず、OS に任せる。

元 OGG の receive_success / send_success / send_success_short は 3.0ch。オリジナルの 3ch PCM WAV を `.build/airquick-app/apk/sounds-original-wav/` に保全した後、元 OGG を FFmpeg の `-ac 2 -c:a pcm_s16le` で stereo にダウンミックスした。上表の OGG SHA と、配布用 WAV の SHA は以下で対応する。音色のミックスは 3ch 原本と同一ではない。

| PCM WAV | SHA-256 |
|---|---|
| receive_success.wav | cf509219687da977466c1efa867ab0d788a706634a49f4ea9d8e9140b596a8ab |
| send_success.wav | effb53ff78a9a0b28a4d6dd8c573cedf38642f419e7ff38b9f100825471a320d |
| send_success_short.wav | 4d88aaf8262207133a62d13064f5f2f6cc6dde3cbee6a5987f9c39dbbf89c77d |

追加の画面アイコン候補についても path を抽出。用途は資源名からの候補であり、画面実参照は未確認。

| CMP drawable | APK resource | APK path |
|---|---|---|
| qs_check | gs_check_vd_theme_24 | res/OQm.xml |
| qs_chevron_right | gs_chevron_right_vd_theme_24 | res/7dU.xml |
| qs_expand_more / qs_expand_less | quantum_gm_ic_expand_more_vd_theme_24 / quantum_gm_ic_expand_less_vd_theme_24 | res/vi-.xml / res/h1T.xml |
| qs_close / qs_description | gs_close_vd_theme_24 / gs_description_vd_theme_24 | res/7vf.xml / res/qus.xml |
| qs_tablet / qs_laptop | gs_tablet_vd_theme_24 / gs_laptop_windows_vd_theme_24 | res/_Dd.xml / res/edc.xml |

## 送受信中の表示（2026-11-06 追記）

Xiaomi 14 の保存済み実機画像を追加で確認した。画面は 1200 × 2670 px、480 dpi のため、寸法は 3 px を 1 dp として換算した概算。色はこの端末のテーマに依存する。

- 送信中は送信先の端末アイコンの外側にリングがあり、外径約 60 dp、線幅約 4 dp、内円の直径約 44 dp、リングと内円の間隔約 4 dp。画像で確認した色は、リングの灰色が `#C7C5CF`、内円の淡紫色が `#E1E0FC`、カード背景が `#FBF8FE`。根拠は `.build/airquick-app/ble-lan-ap-validation/device-20261106/ap-attempt2b-pin-android.png`。
- 受信中はファイル行の右端に、径約 24 dp、線幅約 2 dp の紫色の部分円弧が見える。根拠は同ディレクトリの `ap-reverse-android-pin.png`。完了時には右端が紫色の塗り円と白いチェックに変わる。塗り円の直径は画像から約 28 dp と推定したが、build 5 の実装は 24 dp で、この差がある。完了画面の根拠は `ap-reverse-android-progress.png`。
- 送信完了時は端末の位置に濃紫色の塗り円と白いチェックを表示し、失敗時は赤い塗り円と白い感嘆符を表示する。根拠は `ap-attempt2b-android-progress.png` と `ap-attempt1-android-expired.png`。

いずれも静止画の観測であり、部分円弧の開始角、回転方向、速度、アニメーションか進捗率の表示かは確定していない。APK 内には汎用の進捗アニメーション資源があるが、この画面からの参照は未確認。build 5 の不定状態には Material の円形インジケーターを使用し、元の動きとの一致は未検証。

## build 5 の実機表示と転送（2026-11-06）

AirQuickApp 0.1.3 build 5 を iPad Air M2 に導入し、Xiaomi 14 と双方向の転送を試した。iPad → Android の 16 MiB、Android → iPad の 128 MiB は、いずれも両端末の PIN を照合してから承認し、受信ファイルの SHA-256 一致を確認した。各方向 1 回の結果である。検証結果は verification.json（`.build/airquick-app/ui-20261106/verification.json`） に記録している。

送信側の待機リングは `.build/airquick-app/ui-20261106/ipad-send-waiting.png` で確認した。この画像には確認コードが含まれるため、本文には表示しない。完了チェックは 送信完了画面（`.build/airquick-app/ui-20261106/ipad-send-complete.png`） で確認した。受信側の円弧は フレーム 3（`.build/airquick-app/ui-20261106/ipad-receive-frame-3.png`）、フレーム 8（`.build/airquick-app/ui-20261106/ipad-receive-frame-8.png`）、完了チェックは 受信完了画面（`.build/airquick-app/ui-20261106/ipad-receive-complete.png`） で確認した。送信時の録画は moov 欠損のため映像を検証していない。

同一 LAN を用意したが、この試験では通信媒体ログを採取しておらず、実際の経路は確定していない。build 5 の AP 経路、不定アニメーションの元画面とのタイミング、VoiceOver、大きな文字サイズは未検証である。
