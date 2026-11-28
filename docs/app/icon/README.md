# AirQuickApp アイコン

`concept-v7-quickshare-arrows.png` を出発点に、利用者のスクリーンショットに合わせて内側の円と矢印を一体化し、矢印を時計回りに 90 度回転しました。完成版は `Default.png` です。画像を貼り込んだものではなく、背景と二つのベクターレイヤーを持つ Icon Composer ドキュメントです。

## 編集

[AppIcon.icon](https://github.com/yyyywaiwai/AirQuickApp/blob/main/iosApp/AirQuickApp/AppIcon.icon) を Icon Composer で開きます。

- **AppIcon**：青い背景グラデーション。Dark ではシステムの暗い背景を使用します。
- **01-signal-rings**：下側が開いた外側の電波リング。
- **02-sharing-arrows**：内側の円を兼ねる、上下向きの双方向矢印。

両レイヤーの中心は `(512, 524)` です。外側リングの中心線半径は 280、線幅は 42 です。矢印のパスは `19/36` 倍し、円弧の公称中心線半径を 190、線幅を約 42.2 に合わせています。重なっていた内側の電波リングは削除しており、二重の縁や影は生じません。

色・位置・ガラス効果は Icon Composer で調整できます。輪郭を変える場合は `.icon/Assets/` 内の SVG を編集します。二つとも 1024 × 1024 の座標系を使っています。`layers/` は取り込み時の SVG の控えで、アプリのビルド元は `.icon/Assets/` です。

中央の矢印は既存の `quick_share.xml` のパスを縮小して使用しています。出所は [Quick Share UI 調査記録](../quickshare-ui/FINDINGS.md) を参照してください。本変更で商標や素材の利用条件の確認を行ったわけではありません。

## ビルドへの組み込み

XcodeGen の既存の `AirQuickApp` ソース指定で `.icon` をリソースに含め、既存設定 `ASSETCATALOG_COMPILER_APPICON_NAME: AppIcon` で選択します。二重管理を避けるため、旧 `AppIcon.appiconset` は取り除きました。旧ファイルの控えはローカルの `.build/airquick-app/icon-20261106/previous-AppIcon.appiconset/` にあります。

Icon Composer 27.2 で作成・再オープンを確認しました。背景の二色グラデーションは既存のネイティブ `.icon` に保存されていた形式を参照し、影と透過率は本ドキュメントが保存したフィールドを調整しています。これは当該バージョンでの確認であり、独自に定義した汎用 JSON 仕様ではありません。

## 確認結果 — 2026-11-06

- Xcode 27.2 の Simulator 向け Debug ビルド成功（deployment target: iOS 16.0）。
- ビルド済みアプリの iPhone / iPad 両方で `CFBundleIconName = AppIcon` を確認。
- `Assets.car` と旧 OS 用の 120 × 120 / 152 × 152 PNG の生成を確認。
- ネイティブの Default / Dark / TintedLight / TintedDark / ClearLight / ClearDark を書き出し。Default / Dark / TintedLight / ClearLight と Default の 32 / 60 px を目視確認。
- 二つの SVG の存在・座標系、Xcode のリソース登録、アイコンメタデータ、書き出しファイルを assert で確認。

`Default.png` は保存済みドキュメントからのネイティブ書き出しです。再生成には次のコマンドを使います。

```sh
"/Applications/Xcode.app/Contents/Applications/Icon Composer.app/Contents/Executables/ictool" \
  AirQuickApp/iosApp/AirQuickApp/AppIcon.icon \
  --export-image \
  --output-file docs/app/icon/Default.png \
  --platform iOS --rendition Default --width 1024 --height 1024 --scale 1
```

ビルドログと小サイズ・各外観の書き出しは `.build/airquick-app/icon-20261106/` にあります。Simulator ホーム画面での表示、実機へのインストール、App Store への提出は未実施です。ビルドには既存の Kotlin/Native ICU オブジェクトの deployment target に関する警告があり、旧 OS の実行互換性を今回確認したものではありません。

## tweak のアイコン

deb の `Icon` と PreferenceLoader は、同じ `.icon` の `Default`（ライト）を書き出した PNG を使います。PreferenceLoader 用の 29 pt を 1x / 2x / 3x で保存し、deb では 3x を参照します。アイコンを編集した場合は、リポジトリのルートで次を実行して更新します。

```sh
for scale in 1 2 3; do
  suffix=''; [ "$scale" = 1 ] || suffix="@${scale}x"
  "/Applications/Xcode.app/Contents/Applications/Icon Composer.app/Contents/Executables/ictool" \
    AirQuickApp/iosApp/AirQuickApp/AppIcon.icon --export-image \
    --output-file "layout/Library/PreferenceLoader/Preferences/AirQuick${suffix}.png" \
    --platform iOS --rendition Default --width 29 --height 29 --scale "$scale"
done
python3 tests/packaging/test-icons.py
```
