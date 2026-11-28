# 共有形式の実機検証：2026-10-31

対象は iPhone 12 mini / iOS 17.0 21A329 の rootless 環境と Xiaomi 14 の標準 Quick Share。純正の専用 AirDrop 画面と受信確認を使い、新しい製品 UI は追加していない。以下は各記載版での限定的な結果であり、現行版ですべてを再試験したという意味ではない。実機固有情報を含む `research/evidence/` と `.build/` はローカル証拠。

## 3b778…：終了判定の修正後の再試験

現行版は `3b77842f5fab46cd49206458105574b63bf90d7e37b0c671cf6050c6417a49dc`。同一 LAN で HTTPS URL 52 B（PIN 7822）の Android 受信内容一致・純正送信済み表示、4 MiB FILE（PIN 0860）の新規保存物 SHA 一致、逆方向 51 B（PIN 3288）の純正確認と新規保存物 SHA 一致を確認した。FILE の送信済み表示と受信完了バナーは撮影できず、Android UI・保存物・native への finished 通知で区別して記録している。[変更・証拠・制約](peer-completion-validation-20261031.md)

## 5cdd…：Safari URL の製品 smoke は不一致

純正 Safari → AirDrop 専用画面 → Android の HTTPS URL 52 B、PIN 0951 の試験で、iPhone は「送信済み」を表示したが、Android は「ファイルを転送できません」と表示した。`research/evidence/native-final-5cdd-url-send-live-20261031.txt` の local modern `finished` だけでは相手側成功を示さない。この試行は失敗として扱い、同版の HTTP 53 B 成功とも区別する。アカウントを除いた観測は `research/evidence/native-5cdd-url-comparison-20261031.json`。後続 `3b778…` で終了判定と ACK parser を修正し、同じ HTTPS URL の再試験に成功したが、単回の旧失敗の原因を確定したわけではない。

## 5cdd… 版の中断試験（当時の結果）

当時の診断版は SHA-256 `5cdd0d3ea6f20b6bf897f0a9f4e2f0d2f30ef5fa9a1c60f42e04e62552f14a78`。256 MiB 受信の実切断後に timeout と部分ファイル削除を確認し、同じ Android 画面から再選択して新規受信したファイルの SHA-256 一致を確認した。先行版で単回発生した再試行時の承認 UI 不表示の原因は未確定。証拠と試行の区別は [受信中断記録](disconnect-validation-20261031.md)。現行 `3b778…` で大容量中断を再試験したとは扱わない。

## 09:17 導入版：URL 送信、写真・複数ファイル受信、辞退

`.deb` SHA-256 は `8d2cc25fe7c8d7191fcc8aa7bce9eb5188aef14b113f6623c0c7f7a75f00ebe3`（`research/evidence/preintro-control-package-sha-20261031.txt`）。以下の結果はこの版での限定試験。

- **Android → iPhone の PNG 写真**：PIN 4750 を双方で照合し、純正バナー「1枚の写真」で受け入れ。09:24:32 JST に Photos へ自動 import された `IMG_0127.PNG` は 3,827 B、480 × 480、SHA-256 `d8dea3da5a782e8dfc66f68ca4f51c9c54cbc7bae0d94e20c32d6c6d5e5eb740` で送信元と一致した。完了バナーのタップ前に Photos の読み取り専用 DB で確認し、Downloads の該当パスにはなかった。証拠：`research/evidence/native-png-phone-pin-ocr-20261031.txt`、`research/evidence/native-png-phone-complete-ocr-20261031.txt`、`research/evidence/native-png-android-pin-20261031.txt`、`research/evidence/native-png-android-sent-20261031.txt`、`research/evidence/native-png-phone-result-20261031.txt`、`research/evidence/native-png-photos-exact-digest-20261031.txt`。90 秒のプロトコルログ取得は `icli` の 60 秒上限を超えて失敗しており、trace は成功の根拠としていない（`research/evidence/native-png-inbound-transfer-trace-20261031.txt`）。
- **Android → iPhone の複数ファイル**：標準 Documents UI で自分のフォルダ内の PNG 3,827 B とテキストファイル 51 B を選択し、両端末の PIN 6750 と純正バナー「2個のファイル」を照合して受諾。AirDrop の完了表示と Android の「送信しました」を確認した。送信前には存在しなかった iCloud Drive Downloads の `image.png` と `note.txt` は、それぞれ inode 9465019 / 9465020、SHA-256 `d8dea3da5a782e8dfc66f68ca4f51c9c54cbc7bae0d94e20c32d6c6d5e5eb740` / `7005f7154254555ff7ea408149f3e0ad44f0249ef5e4293b5b796e109c7abcea` で送信元と一致。単体 PNG の Photos 自動 import と異なり、この異種ファイル 2 件は Files の Downloads に保存された。証拠：`research/evidence/native-multi-downloads-before-20261031.txt`、`research/evidence/native-multi-android-pin-20261031.txt`、`research/evidence/native-multi-android-sent-20261031.txt`、`research/evidence/native-multi-phone-pin-ocr-20261031.txt`、`research/evidence/native-multi-phone-complete-ocr-20261031.txt`、`research/evidence/native-multi-phone-result-20261031.txt`。`research/evidence/native-multi-inbound-trace-20261031.txt` に introduction type 1 → files=2 → accepted=1 → terminal reason=none も記録。
- **iPhone → Android の URL 送信**：両端の PIN 8120 を照合して Android で承認。純正専用画面で「送信済み」、Android で「受信しました」を確認し、53 B の URL が Android AX の受信内容と完全一致した。証拠：`research/evidence/latest-outbound-url-phone-pin-ocr-20261031.txt`、`research/evidence/latest-outbound-url-phone-sent-ocr-20261031.txt`、`research/evidence/latest-outbound-url-android-pin-20261031.txt`、`research/evidence/latest-outbound-url-android-received-20261031.txt`、`research/evidence/latest-outbound-url-exact-check-20261031.json`。`research/evidence/latest-outbound-url-trace-20261031.txt` は sharingd プロセスだけを対象とした取得で count=0 だった。送信元の AirDrop UI プロセスは対象に含めていない。送信 trace は成功の根拠にせず、両端末の UI と Android AX の完全一致を根拠とする。
- **Android → iPhone の URL 辞退**：PIN 8271 を両端末で照合し、iPhone の純正確認で「辞退」。Android は「承認されませんでした」と表示し、iPhone は設定画面のまま。`research/evidence/native-url-decline-8d-android-pin-20261031.txt`、`research/evidence/native-url-decline-8d-phone-pin-ocr-20261031.txt`、`research/evidence/native-url-decline-8d-android-result-20261031.txt`、`research/evidence/native-url-decline-retry-trace-20261031.txt`。trace は introduction type 1 と `cancel_user_rejected` を記録した。
- 先行 `e09b…` 版の PIN 2680 は `missing_introduction` で承認前に失敗しており、辞退成功ではない（`research/evidence/native-url-decline-trace-20261031.txt`）。`8d2cc…` は introduction 前の type 5 / 7 補助 frame に対応するが、今回 type 1 で成功したことは、前回の原因や type 5 / 7 の実発生・修正効果を証明しない。

この 8d2cc… 版では URL 送信と写真・複数ファイル受信を限定的に確認した。Android Bluetooth page scan の元値はユーザーからも不明との回答があり、推測で変更していない。

## iPhone → Android

- **Web URL**：`0a7d105030492654cdc69f73e6da12599a7a6f6bd2e0e4223b82fdd3e870a1a2` 版、PIN 4750。53 B の検証 URL が Android の Quick Share に表示され、内容が一致。純正画面の「送信済み」も確認した。`research/evidence/semantic-link-android-received-20261031.txt`、`research/evidence/semantic-link-native-sent-ocr-20261031.txt`。
- **任意テキスト**：`b1200ff41e584a65eebc3dcc1cc518f1b4266e3b72c474801744678c70f2412d` 版、PIN 7183。日本語、絵文字、結合文字、改行を含む 89 B の UTF-8 が Android の受信表示と完全一致し、SHA-256 は `d7b18484b91b67019e7c68b72c89c98bb70fba4499958f8cf26ba2f370cf9796`。`research/evidence/semantic-text-exact-utf8-check-20261031.json`、`research/evidence/semantic-text-android-received-20261031.txt`、`research/evidence/semantic-text-native-sent-ocr-20261031.txt`。
  - 先行の診断版 `95ffb23d05ecad0503f6d01181310ccca9b325d78b4558a0c2c5b18b6e003414` では、provider が `NSString` の利用可能性を示しても `loadObject` は -1200 を返した。型付き `loadItem` の NSString callback を使う修正後に上記の成功を確認した。診断時の失敗と修正版の結果を混同しない。
- **写真**：同じ `b120…` 版、PIN 0841。自前の 480 × 480 / 3,827 B PNG を Photos に保存し、読み取り専用のメタデータで候補が一意であること、元ファイルの SHA と画像のピクセル一致を確認。Photos の実際の共有 → 純正 AirDrop 専用画面から送信し、Android の `IMG_0126.PNG` は元と同じ SHA-256 `d8dea3da5a782e8dfc66f68ca4f51c9c54cbc7bae0d94e20c32d6c6d5e5eb740`。`research/evidence/owned-photo-identity-20261031.txt`、`research/evidence/owned-photo-thumbnail-match-20261031.json`、`research/evidence/owned-photo-android-digest-20261031.txt`、`research/evidence/owned-photo-native-sent-ocr-20261031.txt`。Photos の private URL からの操作は成功しておらず、この結果の根拠には使わない。
- **複数ファイル**：同じ `b120…` 版、PIN 3746。4 MiB のバイナリと 51 B テキストを同時に送信し、Android に新規保存された両ファイルの SHA-256 が各原本と一致した。バイナリ `2b07811057df887086f06a67edc6ebf911de8b6741156e7a2eb1416a4b8b1b2e`、テキスト `7005f7154254555ff7ea408149f3e0ad44f0249ef5e4293b5b796e109c7abcea`。`research/evidence/multi-outbound-android-received-20261031.txt`、`research/evidence/multi-outbound-new-file-digests-20261031.txt`、`research/evidence/multi-outbound-native-trace-20261031.txt`。

テキスト送信試験の呼び出し元には QA 用 loopback ページの `navigator.share({text})` を使用した。このページは tweak に含まれず、製品用のボタンや転送画面ではない。

## Android → iPhone：先行する `e09b…` 版

パッケージ SHA-256 は `e09b7e9a1854dd595c4483a724c4b351ed33db437f20d4ac66e8fdbdd91cb45d`（`research/evidence/native-url-receive-package-sha-20261031.txt`）。

- **テキスト**：PIN 5972、純正の受信確認から承認。iPhone の iCloud Drive Downloads に保存された `2026-10-31 08.59.28.txt` は 89 B、SHA-256 `d7b18484b91b67019e7c68b72c89c98bb70fba4499958f8cf26ba2f370cf9796`。`research/evidence/semantic-text-inbound-pin-5972-ocr-20261031.txt`、`research/evidence/semantic-text-inbound-android-sent-20261031.txt`、`research/evidence/semantic-text-inbound-iphone-digest-20261031.txt`。
- **URL**：PIN 7503 で 0 ファイルの純正 AirDrop バナーを承認し、完了・1 項目を確認。別の PIN 9126 の試験では完了バナーをタップして Safari を開き、表示されたアドレスが送信元の URL とフラグメント `#incoming-7f26-2` を含めて一致した。自動で開いたとは扱わない。`research/evidence/native-url-inbound-pilot-trace-20261031.txt`、`research/evidence/native-url-completion-before-tap-20261031.txt`、`research/evidence/native-url-inbound-open-retry-trace-20261031.txt`、`research/evidence/native-url-inbound-open-exact-check-20261031.json`。

## 完了条件：同一 Wi-Fi に接続していない場合

利用者の 2026-10-31 の追加指定により、両端末が同じ Wi-Fi に接続していない場合の自動接続と転送も対象に含む。この文書の実機成功は同一 Wi-Fi LAN 上での限定的な結果であり、自動接続を実証していない。接続方式は未確定で、実装・実機検証とも未完了。Everyone 受信でよく、Contacts Only 対応は実装対象外。

## ビルド・未検証範囲

`8d2cc…` 版は `.build/build-preintro-control-20261031.log` の arm64e build / package 検査が成功。09:30–09:31 に現行ソースのホスト試験を再実行し、exit 0 を確認した（`.build/tests-final-8d-host-20261031.log`）。対象は受信確認、送信内容・実 protobuf、補助 frame の検証、modern discovery・選択・統合、provider、iOS arm64e compile-only など。Simulator 部分は実行しておらず、直近の CoreSimulator の版不一致と過去の Simulator 成功は区別する。先行 `e09b…` 版のビルド・ホスト試験記録も保持する。

最新の URL 辞退と PNG 受信の結果は冒頭を参照。8d2cc… 版の複数ファイル受信と URL 送信も上記のとおり確認。Wi-Fi Direct、動画・連絡先・Live Photo、切断・長時間安定性、04:56 watchdog panic の原因と再発防止などは未検証または未対応。受信対象は Everyone のみで、利用者の 2026-10-31 の指定により Contacts Only 対応は実装対象外とする。Contacts Only 設定では Quick Share を受信しない。上記の個別成功で、全形式や完全置換を証明するものではない。

## 09:32 時点の試験後状態

- iPhone の受信設定を `Contacts Only` に戻した。tweak の自動読み込みは有効のまま。この設定では Quick Share 受信も停止するため、次の受信試験では純正設定を「すべての人（10分間のみ）」へ変更する。
- Android は Quick Share の可視性「誰にも許可しない」と Bluetooth OFF を確認した。充電中の画面維持はユーザーが許可した値 15 を継続し、page scan は元値不明のため推測で変更していない。
- QA 用 HTTP サーバーは Mac の 8766 と iPhone loopback の 8767 を停止し、接続が拒否されることを確認した。今回列挙した端末内の一時スクリプト、画面キャプチャ、導入用 `.deb` を SHA とともに記録して削除した。受信物・試験原本・自己生成写真は保持した。
- アカウント名や無関係の共有候補を含み得る一時 UI dump 41 件を削除した。転送に必要な Android AX はアカウントラベルを除外して保存し、iPhone の PIN・完了表示は OCR でも記録した。
- 09:30 の確認では稼働時間は約 4 時間 34 分、見つかった最新 panic report は 04:56 のものだった。この観測は長時間の安定性や panic の原因解決を証明しない。

状態・削除記録：`research/evidence/semantic-final-services-restore-20261031.txt`、`research/evidence/semantic-final-phone-receive-mode-20261031.txt`、`research/evidence/semantic-final-phone-health-restore-20261031.txt`、`research/evidence/semantic-qa-temp-cleanup-20261031.txt`、`research/evidence/semantic-current-private-ui-cleanup-20261031.json`。
