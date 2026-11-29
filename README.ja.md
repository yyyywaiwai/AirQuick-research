# AirQuick-research

[English](README.md) | 日本語

AirQuick（[tweak](https://github.com/yyyywaiwai/AirQuickTweak) と [AirQuickApp](https://github.com/yyyywaiwai/AirQuickApp)）の開発で得た調査メモ、実機検証の記録、プローブ、ツール類を置くリポジトリです。

各記録の内容（事実・結果・対象範囲）は当時のまま保管しています。読みやすくするために、文章の表現だけを後から整えました。どの記録も特定の build と端末について書かれたもので、ユーザー向けのドキュメントではありません。製品そのものについては上記のリポジトリを参照してください。

## 構成

| パス | 内容 |
|---|---|
| `docs/notes/` | 日付を持たない調査メモ・設計メモ |
| `docs/reports/` | 実機検証や修正の記録。ファイル名末尾の `-YYYYMMDD` が日付 |
| `docs/app/` | AirQuickApp の検証記録・アイコン素材 |
| `docs/monorepo-readme.md` | 以前の単一リポジトリの README |
| `docs/app/monorepo-app-readme.md` | 以前のアプリ README |
| `research/probes/` | 端末上で動かすプローブとその結果 |
| `research/progress-circle/` | 進捗表示の調査資料 |
| `tools/` | テストドライバ、移植・ABI 検証のヘルパー |

索引は [docs/README.md](docs/README.md) と [research/README.md](research/README.md) にあります。

記録中の `.build/...` や `research/evidence/...` というパスは、リポジトリに含まれないローカル成果物を指しています。

## ライセンス

AirQuick-research の独自部分には [GNU Affero General Public License v3.0（AGPL-3.0-only）](LICENSE) が適用されます。第三者のコードや素材には、それぞれのライセンスが適用されます。
