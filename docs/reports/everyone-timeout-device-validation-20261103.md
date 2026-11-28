# Everyone の10分制限オプションの実機検証（0.1.6）

2026-11-03 JST。iPhone 12 mini / iOS 17.0 に AirQuick 0.1.6 を導入し、PreferenceLoader の設定画面、約11分の Everyone 保持、期限超過後の Android からの受信、プロセス再起動後の保持、OFF 時の純正期限への復帰を確認した。以下は実機で観測した範囲の記録であり、ほかの端末・OSや長時間安定性を保証するものではない。実装と静的調査は [Everyone の10分制限を切り替えるオプションの静的調査](everyone-timeout-option-20261103.md) を参照。

試験後は AirQuick 0.1.6 を導入したまま、AirDrop は元の Contacts Only、解除オプションは元の未設定（既定 OFF）へ戻した。今回受信した51 B のファイルは保持している。

以下の `device/` はローカルの `.build/everyone-timeout/device/` を指す。

## 導入したもの

- AirQuick: `com.yyyywaiwai.airquick` 0.1.6。
- PreferenceLoader: 2.2.8。
- 対象端末: iPhone 12 mini / iOS 17.0。比較用 Android は Xiaomi 14 / Android 16。
- パッケージ: `.build/everyone-timeout/packages/com.yyyywaiwai.airquick_0.1.6_iphoneos-arm64.deb`。

```text
package SHA-256:
88360d3d0a1c59063381844d3ed3a5dcf2d10727cde34a1b290925781a97845d

tweak SHA-256:
a8b28eaeed0eedd81a301c04eb98ff2e650c78927559bc2bd62a3ba13647f7a6

Core SHA-256:
6857e6f61ad5b5fba267b83b3bc316dc59031e46f155eb3da56a0c026ffd6c0a

Wi-Fi helper SHA-256:
a421f034f0acfaff8f07214157f3185584e4a85f1736d69ef8aea61358a9b9cd

PreferenceLoader plist SHA-256:
fdcfc8243a08f4ecb7be3030bb53785e45f17c54cf708da3a07c5438f2a9548c
```

実機側の上記4ファイルを読み戻し、パッケージ展開物とハッシュが一致することを assert で確認した。パッケージ・PreferenceLoader の導入済みバージョンと照合結果は `device/installed-validation.json` にある。Core は変更せず、0.1.5 の検証済みバイナリを再利用している。tweak は arm64 / arm64e、Wi-Fi helper は arm64 でビルドした。パッケージ内容・依存・設定キーの検査結果は `.build/everyone-timeout/package-check.log` と `device/preinstall-package-check.log` にある。

試験用パッケージには、作業開始前からあった Wi-Fi ヘルパーの復帰修正も含まれる。この先行差分は Everyone オプションのコミットには含めていない。上記のハッシュは試験した作業ツリーから作成した配布物の同一性を示すものであり、Everyone オプションのコミットだけから再生成したパッケージとは区別する。

導入前の13:43:49に取得した `device/baseline.json` では、AirQuick は0.1.5、AirDrop の保存値は Contacts Only、`DisableEveryoneTimeout` は未設定だった。`device/install-direct.log` で0.1.5から0.1.6への `dpkg` 更新完了を確認した。

## 設定画面と手動の公開範囲変更

設定アプリの AirQuick ページに **Disable 10min restrictions** が表示された。初回表示は OFF、操作後は ON で、近くの機器から引き続き発見される旨の説明文も表示される。画像は `device/preference-off.jpg` と `device/preference-on.jpg` に保存した。純正 AirDrop 設定の「すべての人（10分間のみ）」というラベルは変更していない。

ON にした後でも、純正 AirDrop 設定から手動で公開範囲を変更できた。

| 操作 | 時刻（JST） | 少し待って取得した `DiscoverableMode` |
| --- | --- | --- |
| 受信しない | 13:46:35 | `Off` |
| 連絡先のみ | 13:46:39 | `Contacts Only` |

根拠は `device/manual-modes.jsonl` の画面操作・直後の設定読み取りと、`device/manual-modes-delayed.json` の遅延後の読み取りである。少なくとも、オプション ON が手動設定を Everyone に書き戻してはいない。これだけで、各モードで相手側から候補が消えることや、すべての受信経路が停止することまで検証したとは扱わない。

## Everyone を一度選んだまま約11分保持

13:46:57.526 に純正設定で Everyone を一度選択した。`device/mode-syslog.txt` には次の順序を記録している。

- `sharingd` PID 12868 が Everyone を保存値から読み取った。
- `EveryoneModeUpdateTime` が13:46:57に更新された。
- 純正の期限タイマーが残り約599.999秒で作成された。
- 13:46:59に AirQuick の受信モードが有効になり、Quick Share の広告開始成功が記録された。

以後、`device/everyone-11min.jsonl` で約30秒ごとに、保存モード、オプションの値と型、元の Everyone 更新時刻、`sharingd` の PID を読み取った。全23サンプルで Everyone / Boolean の `true` / PID 12868、更新時刻 `2026-11-03T04:46:57.526Z` が一致した。最後のサンプルは13:57:59、経過661.765秒で、純正の600秒の期限を超えていた。計測中に Everyone を再選択したり、保存済みの開始時刻を更新したり、プロセスを再起動したりしていない。

予定されていた期限付近の13:56:57には、同じ PID で `Cancelling scheduled everyone mode expiry handler` を記録した。この計測区間のログに Contacts Only への期限切れを示す行はなかった。これは設定値の連続サンプルを補う観測であり、tweak 内の atomic 値やタイマーオブジェクトを直接読み取ったものではない。

13:58に純正 AirDrop 設定を開き直し、「すべての人（10分間のみ）」にチェックがあることを確認した。画像は `device/ios-after-11min.jpg`、画面と設定読み取りは `device/ios-after-11min.jsonl` と `device/after-11min-prefs.jsonl` にある。

Mac の純正 Finder でも探索を開き直して iPhone 12 mini の候補を目視した。ただし同じ Apple アカウントの My Devices 経路を含む条件のため、その候補だけを Everyone の無線公開の証明には使わない。観測は操作担当の CUA transcript にあり、独立した画像ファイルは保存していない。

## 期限超過後の Android からの発見・受信

11分の計測後、Android 側で共有画面を開き直して新規に探索し、iPhone 12 mini を発見した。今回のために用意した `airquick-everyone-20261103.txt`（51 B）の送信を開始し、両端末の PIN `2632` とファイル名を照合した後、iPhone の純正受信確認で「受け入れる」を選んだ。

iPhone 側で受信完了を確認し、14:00:33に保存済みの実ファイルを読み戻した。原本と受信ファイルのサイズはともに51 B で、SHA-256 が一致した。元の Everyone 選択から約13分36秒後の観測であり、途中で Everyone を再選択していない。

```text
sha256:
da429ea3d3e05fda65f982565b867476e979bc7417132754aa4c8a2670f7a757

received path:
/var/mobile/Library/Mobile Documents/com~apple~CloudDocs/Downloads/airquick-everyone-20261103.txt
```

根拠は `device/receive-validation.json`、`device/ios-receive-pin.jpg`、`device/ios-receive-complete.jpg`、Android の新規探索・PIN・完了の画面と `device/android/completed-validation.json`。51 B の単一ファイルによる受信試験であり、大容量転送、全形式、逆方向の送信の成功を示すものではない。

## 元の期限を過ぎた状態での再起動と OFF

受信完了後もオプションを ON にしたまま、Everyone の開始日時を変えずに `sharingd` だけを再起動した。`device/restart-on-validation.json` では、再起動前の PID 12868 から13177に変わり、14:01:36と14:01:42の両サンプルでも Everyone / `true` / 元の開始日時 `2026-11-03T04:46:57.526Z` を維持した。Everyone を選び直して期限を延長した試験ではない。

この再起動中、最初のログ採取は旧 PID に絞っていたため、新 PID の初期化・startup 期限切れ呼び出しの直接ログは採れていない。再起動後の保持は保存値と PID の機能観測として扱う。startup hook 内部を直接計測した証拠とは区別する。

14:02:25に PreferenceLoader のスイッチだけを OFF にした。`device/off-expired-validation.json` では、操作前の Everyone / `true` が2.779秒後には Contacts Only / `false` へ変わった。Everyone の開始日時は元のままで、OFF の時点から新たな10分を付与していない。

OFF 試験では全 PID を対象とするログ採取を開始し直した。`device/mode-syslog.txt` に、同じ PID 13177 で次の順序を記録した。

- 14:02:27.044: 純正の期限タイマーを残り0秒で作成。
- 14:02:27.044: `Everyone mode expired - setting to Contacts Only`。
- 14:02:27.091: Everyone → Contacts Only の変更通知。
- 14:02:27.581: AirQuick の受信モードが無効化。

純正 AirDrop 設定画面の Contacts Only への復帰も `device/ios-off-expired.jpg` と `device/ios-off-expired.jsonl` に保存した。設定保存だけでなく、純正期限切れ処理と AirQuick の受信停止が連動したことを確認できた。

## 証拠から判断できる範囲

| 証拠 | 確認できること | それだけでは確認できないこと |
| --- | --- | --- |
| 設定画面の OFF / ON 画像 | PreferenceLoader が項目とスイッチを描画したこと | `sharingd` が設定を読み取ったこと、hook 内部の値 |
| CFPreferences 経由の設定読み取り | 保存済みのモード、オプションの Boolean 値、Everyone 開始日時 | tweak 内の atomic 値、タイマーオブジェクトの有無、無線上の公開状態 |
| 同じ開始日時と同じ `sharingd` PID の連続サンプル | 設定の再選択・日時の再更新・プロセス再起動で10分を延長した形跡がないこと | hook の各呼び出し、タイマーの直接状態 |
| `advertising_started ok=1` | その時点で Quick Share の広告開始が成功したこと | 11分間の広告継続、相手の検出、接続や転送の成功 |
| Android の候補画面 | その画面で相手を発見したこと | ファイルの到達、サイズ・ハッシュの一致 |
| 導入物とパッケージのハッシュ一致 | 試験端末に配置されたファイルが対象パッケージと同じこと | 動作や長時間安定性 |

Android の画像・UI XML は個人名を含み得るため、この文書には埋め込まない。ローカルの `device/android/` に保持し、必要な結果だけを本文へ要約する。

## 導入スクリプトで見つかった既存の Bash 3.2 対応不具合

最初の `scripts/install.sh` 実行は、通常引数での `legacy[@]: unbound variable` によりパッケージ転送前に停止した。`set -u` を使う Bash 3.2 で空配列を展開したことが原因で、記録は `device/install.log` にある。その後、検査済みパッケージを直接導入し、上記の `dpkg` 更新完了を確認した。

スクリプトは、空の `legacy` 配列ではなく、最初から検査コマンドを持つ `check_package` 配列を作り、`--legacy` を指定されたときだけ追加する形に修正した。引数検証、SSH 接続先の検証、転送・導入のエラー処理は維持している。

`tests/packaging/test-install.py` では通常引数と `--legacy`、エラー・クリーンアップの経路を、ホストの GNU Bash 3.2.57で検査した。SSH は mock であり、修正後スクリプトで実機導入を再実行した結果ではない。修正後に `AIRQUICK_HOST_ONLY=1 ./scripts/test.sh` を最初から実行し、終了コード0、最終行 `HOST SUITE PASSED (Simulator skipped by AIRQUICK_HOST_ONLY=1)` を確認した。成功ログは `device/host-tests-after-install-fix.log` に保存した。

## 試験終了時の状態

14:03:44の `device/final-state.json` で、AirQuick 0.1.6 / PreferenceLoader 2.2.8 の継続導入、Contacts Only、解除オプション未設定、純正の `EveryoneModeExpiryTimeInterval` も未設定であることを確認した。オプションのキーを削除して変更通知を送り、設定画面のスイッチも `0` / OFF であることを確認した。受信モードと解除オプションの設定は試験前の状態に戻っている。

同時点で `sharingd` は PID 13177、製品の Wi-Fi helper は PID 12860で生存していた。今回取得した `sharingd` と設定アプリのクラッシュ照会はともに0件だったが、長時間安定性や端末全体のクラッシュ不在を証明するものではない。

Android は共有画面を終了してホームへ戻し、無線・公開範囲の設定は変更していない。`device/android/final-state.json` では Wi-Fi / Bluetooth はともに ON、元の Wi-Fi へ5220 MHzで接続していた。Mac は今回開いた検証用 Finder ウインドウを閉じ、元の Downloads ウインドウは保持した。

今回の受信ファイルは残し、端末内の staging 用 deb と試験用一時画像は削除した。今回起動したログ採取と USB proxy も終了し、対応する PID が存在しないことを確認した。終了確認は `device/final-state.json` の `cleanup` に保存している。製品の Wi-Fi helper は停止していない。

## 未検証の範囲

オプション ON で Everyone を選んだ場合は、利用者が手動で公開範囲を変えるまで近くの相手に発見される状態が続く。受信の承認やファイル検証を省略する機能ではない。他機種・他 OS、長時間連続利用、Apple 端末との今回のバージョンでの送受信、Simulator XCTest は未検証。
