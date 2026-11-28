# 設定と写真保存の検証 — 2026-11-06

対象は AirQuickApp 0.1.3 build 7。写真保存 helper の最終 SHA-256 は `54d9382c4e8450488a6aa1aa3138a246fadc2ad7d838636db0d9c1b15b55ffe9`。先行のスナップショット版から、個人情報を出さない診断ログのみを追加し、保存処理の挙動は変更していない。

## ビルドとホスト検査

- 最終版の実機向け署名ビルドと Simulator ビルド、署名検証は成功した。SDK の C / C++ / Objective-C++ 応答ファイル 42 件と Swift importer 両方のゲートフラグ監査も PASS。JVM テストは 19 件、生成 fixture は 32 枚。既存のホスト検査 17 系統と最終 Photos ホストテストが PASS。ログと集計（`.build/airquick-app/final-build7-20261106`）
- 診断ログ追加前の同じ UI を持つ製品アプリを iOS 17・iPhone 15 Simulator で起動し、phone アイコンと `0.1.3（build 7）` の表示を確認した。発見・転送・写真保存を確認する試験ではない。UI 記録（`.build/airquick-app/final-build7-20261106/simulator/RESULTS.json`）
- 実機試験と同じ最終 helper を使った独立 iOS 17 Simulator の PhotoKit 試験は、成功・破損・権限拒否・混在の 4 ケースが PASS。コンパイル前後と試験後でソースの SHA-256 が一致し、通常終了後の一時ディレクトリ残存は 0 件だった。写真一覧の読み戻しは行っていない。PhotoKit 記録（`.build/airquick-app/settings-20261106/smoke/verification-snapshot-final.json`）

## iPad 実機

署名系統を維持して iPad Air M2（iPadOS 27.0.1）に上書き導入した。元の `Received` 12 件は、相対パス・サイズ・更新日時が維持された。内容のハッシュは全件比較していない。送信端末は Xiaomi 14（Android 16）。

1. 診断追加前のスナップショット版で最初の PNG は写真への保存に失敗した。受信原本は残り、読み戻した SHA-256 は送信元 fixture と一致した。一時スナップショットの残存は 0 件。失敗の原因は未特定。
2. 診断を追加した最終版で、新規 PNG（619,327 bytes）と MP4（1,175,550 bytes）を各 1 回受信した。両回とも両端の確認コードを照合して承認し、写真保存 1 件・原本削除 1 件の表示と成功ログを確認した。新規原本と一時スナップショットの残存はなかった。
3. 既存 12 件と初回失敗で残った 1 件の計 13 件は、後続試験後も相対パス・サイズ・更新日時が維持された。13 件すべての内容ハッシュは比較していない。

実機の総合記録（`.build/airquick-app/final-build7-20261106/physical/verification.json`） と 初回失敗の記録（`.build/airquick-app/final-build7-20261106/physical/initial-failure.json`） を参照。今回、写真ライブラリ内の実物の再照合と新規動画の再生は行っておらず、LAN / AP のどちらの経路かも判定していない。build 6 の写真アプリ表示・動画再生の結果とは区別する。

## 残る確認

強制終了時の一時ファイル掃除、バックグラウンドでの保存、iOS 16 実機は未検証。写真保存中には対象ファイル 1 件分の一時空き容量が必要。

開発署名成果物: AirQuickApp 0.1.3 build 7 IPA（`.build/airquick-app/AirQuickApp-0.1.3-build7-snapshot-development.ipa`）。
