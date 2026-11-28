# Everyone の10分制限を切り替えるオプションの静的調査

2026-11-03 JST。`sharingd` の期限切れ処理だけをオプションで抑止すれば、手動で選んだ Off / Contacts Only を上書きせずに Everyone を維持できる。以下はローカルバイナリの静的調査であり、実機での10分超の待機、設定画面、無線公開、転送を検証した結果ではない。

## iOS 17 では期限切れ処理に二つの経路がある

主な調査対象は `.build/native/sharingd`。Mach-O は arm64e、MinOS / SDK は 17、UUID は `F75B938A-B135-337C-A4FF-A462EB25D096`、SHA-256 は `c4c0bc87ef12e3cb416416020e9f69af6cfca9da3873859d329771080fcc6b43`。アドレスはこのバイナリの unslid VM address であり、実装で固定アドレスを使う必要はない。

| `SDStatusMonitor` のメソッド | アドレス | 確認した処理 |
| --- | --- | --- |
| `+sharedMonitor` | `0x1000048f8` | `dispatch_once` で singleton を生成し、`activate` を呼んで返す |
| `-setDiscoverableMode:` | `0x1001d0544` | 指定されたモードを保存・同期し、`updateDiscoverableMode` を呼ぶ |
| `-updateDiscoverableMode` | `0x1001d0680` | 初回の期限確認、現在モードの更新、変更時の期限更新と通知 |
| `-_isEveryoneModeExpired` | `0x1001dc840` | 期限日がないか、現在時刻が期限以降なら YES |
| `-_checkEveryoneModeExpiry` | `0x1001dca2c` | 時間制限対象で、現在モードのキャッシュが未初期化のときだけ初回確認 |
| `-_expireEveryoneModeAndOnlySetDefault:` | `0x1001dcacc` | Everyone を Contacts Only に戻し、タイマーを解除 |
| `-_updateEveryoneModeExpiryDateOnChange:` | `0x1001dcc54` | Everyone への変更時に `EveryoneModeUpdateTime` を保存してタイマーを作成。それ以外では解除 |
| `-_scheduleCheckForEveryoneModeExpiry` | `0x1001dcda8` | 保存モードが Everyone かつタイマーがない場合だけ、残り時間でタイマーを作成 |
| `-_cancelCheckForEveryoneModeExpiry` | `0x1001dcf94` | `dispatch_source_cancel` 後にタイマーの参照を nil にする |
| `-_currentEveryoneModeExpiryInterval` | `0x1001dd108` | `max(期限日 - 現在時刻, 0)`。期限日がない場合も 0 |

初回確認は `_isEveryoneModeExpired` が YES なら `_expireEveryoneModeAndOnlySetDefault:YES` を呼ぶ。一方、タイマーの block（`0x1001dcf88`）は期限を再検査せず、`_expireEveryoneModeAndOnlySetDefault:NO` を直接呼ぶ。したがって、`_isEveryoneModeExpired` を NO にするだけでは通常の10分タイマーを止められない。

`OnlySetDefault:YES` は、保存済み `DiscoverableMode` が Everyone なら Contacts Only に変換し、`NSUserDefaults` に保存・同期する。`NO` は同じ変換後に `-setDiscoverableMode:` を呼び、現在モードと通知も更新する。どちらも最後にタイマーを解除する。

このバイナリでは、期限切れ用の `objc_msgSend` stub `0x10056a9a0` への直接 B / BL を走査した結果、上記の初回確認（`0x1001dcaac`、YES）とタイマー（`0x1001dcf90`、NO）の2か所を確認した。動的な Objective-C 呼び出しを網羅したという意味ではない。

## 最小の実装は期限切れメソッド一つの hook

- オプション OFF、未設定、設定読み込み失敗では元の期限切れ処理を使う。
- オプション ON では `_expireEveryoneModeAndOnlySetDefault:` の YES / NO 両方を抑止し、残っている期限タイマーを解除する。
- 設定を ON にした時点でも既存タイマーを解除する。
- OFF に戻したら `_scheduleCheckForEveryoneModeExpiry` を呼ぶ。保存モードが Everyone のときだけタイマーが作られるため、Off / Contacts Only を Everyone に変えない。
- `_isEveryoneModeExpired`、`setDiscoverableMode:`、EveryoneModeUpdateTime の保存は変更しない。

OFF に戻すと、元の Everyone 選択時点からの期限が復活する。すでに期限を過ぎていれば、残り時間は 0 となり、純正処理で Contacts Only に戻る。OFF にした時点から新たに10分を与える実装ではない。

`_checkEveryoneModeExpiry` は、現在モードのキャッシュが初期化済みなら何もしない。設定 OFF の反映にこれだけを呼んでも、解除済みのタイマーは再作成されない。

手動の Off / Contacts Only は `setDiscoverableMode:` → `updateDiscoverableMode` の経路で反映される。期限切れメソッドだけの hook なら、この経路と受信同意の処理には変更を加えない。ON のまま新たに Everyone を選ぶと純正タイマーが一度作られる場合はあるが、期限切れ hook で抑止・解除できる。繰り返し Everyone を書き戻す監視処理は不要。

## タイマーの操作は main queue にそろえる

`_scheduleCheckForEveryoneModeExpiry` は `0x1001dce40` で `_dispatch_main_q` をタイマーの実行キューに指定する。設定変更通知から singleton を取得し、cancel / schedule を呼ぶ処理も main queue に dispatch する。`+sharedMonitor` は単なる参照取得ではなく初回には生成・`activate` を伴うので、バックグラウンドの設定読み取りキュー上で呼ばない。

期限切れ hook 自体は元の呼び出しキューと同期性を保つ。実機で全呼び出し元のキューを計測した結果ではない。

## OS ごとの確認範囲

| 調査対象 | 確認範囲 |
| --- | --- |
| iOS 15 / 19A346 | 既存 `.build/ios15-static/analysis/sharingd-objc.txt` には今回の EveryoneMode 期限メソッド群がない。メソッド不在なら hook を登録しない |
| iOS 16 / 20H348 | 既存バイナリと metadata に同じ期限メソッド群を確認。expire の引数は `_Bool`、schedule / cancel は引数なし void |
| iOS 17 / 上記 UUID | メソッド本体、初回とタイマーの呼び出し、手動モード変更、singleton を逆アセンブルで確認 |
| iOS 18 / 22A3354 | 既存 `.build/ios18-static/receiver-audit/sharingd-full.txt` に同じメソッド群と型を確認 |
| iOS 26 / 23B85 | 既存 `.build/ios26-static/sharingd.objc.txt` に同じメソッド名を確認。今回、本体の互換性は調査していない |

iOS 16 の対象 SHA-256 は `7bea52f70bbae225393b83eba2e294210daa709a107b9733ca80a607545885fa`。iOS 18 は `939a3ac5bf92bf6dd6e724673047f9be094c9bf02cf72ea1c208fa1cc5cb8832`。

実装では、プロセスが `sharingd` であること、クラスと必要メソッドの存在、戻り値・引数の型を確認してから hook を登録する。メソッド名の一致だけでは未検証 OS の動作を保証しない。

## 回帰テストと実機確認

ホストの fixture では、既定 OFF、ON / OFF の切り替え、期限切れの YES / NO 両経路、手動 Off / Contacts Only の維持、不正な設定値、クラス・メソッド・型の不一致を検査する。PreferenceLoader の設定キー、ドメイン、変更通知名、配布パッケージ内の設定ファイルについても一致を検査する。

実機では Everyone を明示選択した後、ON で10分を超えて Apple / Quick Share の両方から公開状態を確認する。続いて手動 Off / Contacts Only、期限後のオプション OFF、sharingd 再起動、再度の Everyone 選択を確認する。設定画面の純正「10分間のみ」ラベルは、この期限切れ hook だけでは変更されない。

オプション ON の間は、手動で受信範囲を変えるまで周囲の相手に公開され続ける。公開範囲を維持する変更であり、受信時の承認を省略する変更ではない。

## 実装とローカル検証（0.1.6）

`AQEveryoneTimeout.mm` が期限切れメソッドを hook し、`AQLifecycle.mm` の既存 single-flight キューでオプションを読み込む。PreferenceLoader の Darwin 通知で再読込を要求し、既存の約2秒ごとの監視も維持する。設定値は Boolean の true だけを ON とし、未設定・型不一致・同期失敗は OFF とする。

起動直後に期限切れが先行して保存モードを書き換えないよう、最初の非同期設定 snapshot が届くまでは期限切れを保留する。最初の読み取りを含め4秒で期限切れにし、純正処理へ戻す。期限切れ後の遅延した結果は既存の generation 検査で破棄する。設定変更だけで Quick Share の受信を停止・再開する処理は追加していない。

個別 fixture は次を PASS した。

- 未設定・不正な型・同期失敗での既定 OFF。
- クラス不在・メソッド型不一致で hook せず、繰り返し install で二重 hook しない。
- 起動時の `OnlySetDefault:YES` と通常タイマーの `NO` の抑止、OFF 時の純正処理への復帰。
- 元の期限の保持、手動 Off / Contacts Only の維持。
- 最初の設定読み取りが停止した場合の保留解除、遅延した ON の拒否、通知による ON / OFF 時に受信を再起動しないこと。
- 実 Swift bridge と AQReceiving を含む既存 lifecycle fixture（modern=0 / 1）。

arm64 / arm64e の tweak と arm64 の Wi-Fi helper を Theos でビルドし、次の候補パッケージを作成した。Core は今回変更せず、既存0.1.5と同じバイナリを再利用した。Nearby source pin、SwiftPM lock、framework のハッシュを検査してからパッケージ化した。Core の再コンパイルは行っていない。

この試験用パッケージには、Everyone オプションのコミット範囲外である先行の Wi-Fi ヘルパー復帰修正も含まれる。記載したハッシュはその作業ツリーから作成した配布物のものである。[試験パッケージの構成](everyone-timeout-device-validation-20261103.md#導入したもの) を参照。

```text
package: .build/everyone-timeout/packages/com.yyyywaiwai.airquick_0.1.6_iphoneos-arm64.deb
package SHA-256: 88360d3d0a1c59063381844d3ed3a5dcf2d10727cde34a1b290925781a97845d
Core SHA-256: 6857e6f61ad5b5fba267b83b3bc316dc59031e46f155eb3da56a0c026ffd6c0a
tweak SHA-256: a8b28eaeed0eedd81a301c04eb98ff2e650c78927559bc2bd62a3ba13647f7a6
```

`scripts/check-package.sh` で設定 plist、PreferenceLoader 依存、キー・ドメイン・既定値・通知名、両アーキテクチャを確認した。0.1.6以降では設定の欠落・不一致を拒否し、0.1.0〜0.1.5の旧バージョンの検査は維持する。実行ログは `.build/everyone-timeout/` にある。

`AIRQUICK_HOST_ONLY=1 ./scripts/test.sh` は全 suite を終了コード0で完了し、最終行は `HOST SUITE PASSED (Simulator skipped by AIRQUICK_HOST_ONLY=1)` だった。初回の統合 fixture のリンクエラーは、新しい設定関数の stub を `P2PLifecycleFixture.mm` に追加して解消した。その後、最初から再実行した。成功ログは `host-tests.log`、初回の失敗ログは `host-tests-first.log` に保持している。

上の PASS はローカル検証段階のホスト fixture とパッケージ検査の結果である。その後、同じ候補パッケージを iPhone 12 mini / iOS 17.0 に導入し、11分超の Everyone 維持、期限超過後の51 B受信、sharingd 再起動、OFF 時の期限復帰を確認した。[実機検証の条件・証拠・制約](everyone-timeout-device-validation-20261103.md) を参照。Simulator XCTest は実施していない。
