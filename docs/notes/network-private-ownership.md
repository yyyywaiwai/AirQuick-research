# iOS 17 Network の private factory 戻り値の所有権

## 対象と結論

対象は iPhone13,1 / iOS 17.0 (21A329) の DeviceSupport 内 `System/Library/Frameworks/Network.framework/Network`、arm64e UUID `FEA84175-E98E-3156-BB1D-E670F2A0D000`、SHA-256 `25d1c176490bba657293c71710d932989917a2b36f82abb36839c90cef365edf`。アドレスはこのイメージの unslid VM address である。

`nw_endpoint_create_application_service` と `nw_browse_result_create` の非 NULL 戻りは、この iOS 17.0 (21A329) の正常系について **+1 が静的・独立プロセス実測の両方から支持される**。ただし下の shared-cache 最適化済み branch 先はバイナリとして直接読めておらず、stub ターゲットの名前は完全に直接検証できていない。各一回の観測はあらゆる入力や別の OS ビルドへの一般化を意味しない。

## 根拠

`xcrun nm -m` で両関数の開始と次のシンボルを確認し、`xcrun llvm-objdump -d --start-address=... --stop-address=...` で全範囲を読んだ。`_nw_endpoint_create_application_service` は `0x1885fdfd0` から次の関数 `0x1885fe840` まで、`_nw_browse_result_create` は `0x1883f0324` から少なくとも `0x1883f0770` の stack-check 終端まで。成功戻りはそれぞれ一つの共通 epilogue を通り、その終端自体に autorelease の呼出しはない。

- application service: `0x1885fe204` の allocator 候補から取得し、`0x1885fe224` で `-[NWConcrete_nw_application_service_endpoint initWithApplicationService:alias:serviceUUID:deviceName:deviceModel:contactID:]` を呼ぶ。非 NULL を `x19` に保存、`0x1885fe230` から `0x18d898940`、次に `0x1885fe534` から `0x18d8987f0` を呼び、`0x1885fe550` で `x19` を戻す。後述の対応が正しければ retain_x19 と release_x19 の対であり、alloc/init が持つ +1 が残る。
- browse result: `0x1883f036c` の allocator 候補、`0x1883f0398` の super init 候補を経て `x21` に結果を保持。`0x1883f03f8` から `0x18d898970`、`0x1883f0404` から `0x18d898810` を呼び、`0x1883f0428` で `x21` を戻す。後述の対応が正しければ retain_x21 と release_x21 の対であり、alloc/init の +1 が残る。
- 同一 Network の `_nw_browse_result_create_mutable_copy` は `0x1883f09f0` で `nw_browse_result_create` を呼んで結果を `x20` に入れ、`0x1883f0a94` で追加 retain や autorelease なしにそのまま返す。コピー関数の通常の所有権契約と整合するが、名前だけを独立した証明としない。

### Stub 対応の検証範囲

`xcrun otool -Iv Network` は Network ローカルの `__TEXT,__auth_stubs` と import 名を列挙できる。一方、関数本体に現れる `0x18d898xxx` は抽出済み Network image の範囲外の shared-cache preoptimized stub 群であり、`llvm-objdump` が付ける最寄りシンボル `objc_msgSend$writeToFile:atomically:+...` は実際の解決名ではない。

次の複数の branch はローカル import stub の各アドレスに **すべて同じ差 `0x4d5173c` を加えた値**に一致し、かつ機械語の引数・使用レジスタとも一致する。

| local stub | import | external branch candidate |
|---|---|---|
| `0x188b46f04` | `_objc_alloc` | `0x18d898640` |
| `0x188b46f34` | `_objc_autoreleaseReturnValue` | `0x18d898670`（上記の成功経路では呼ばれない） |
| `0x188b47024` | `_objc_msgSendSuper2` | `0x18d898760` |
| `0x188b470b4` | `_objc_release_x19` | `0x18d8987f0` |
| `0x188b470d4` | `_objc_release_x21` | `0x18d898810` |
| `0x188b47204` | `_objc_retain_x19` | `0x18d898940` |
| `0x188b47234` | `_objc_retain_x21` | `0x18d898970` |

対応は強い証拠だが、cache 由来の元データがなければ、一定差のみを根拠にした stub 実体の直接証明とは扱わない。`xcrun dyld_info -fixups Network` は抽出イメージで `malformed mach-o image: indirect symbol table iextdefsym != nlocalsym` を返した。DeviceSupport は元の共有キャッシュ全体を含まず、`0x18d898xxx` 自体の命令は読めていない。`libobjc.A.dylib` の実 export は別アドレスにある。

## 独立プロセスでの実測

`research/evidence/modern-app-endpoint-ownership-sh-20261031.txt` は、対象端末の独立プロセス内で、公開 `nw_endpoint_create_host` を対照に private application endpoint と browse result の正常系を試し、終了コード 0 を確認した記録である。他プロセスには hook せず、明示的な `AQ_FIXTURE_RELEASE_PRIVATE_CREATE=1` 指定に限って private factory の元の create 参照を解放した。

各対象に zeroing weak と独立の追加 retain を設定して autorelease pool を抜け、追加 retain のみを解放した後に生存を確認し、さらに元の create 参照を解放したところ、公開対照・private endpoint・private browse result のいずれも weak が消失した。browse result の入力 endpoint は別途保持している。これは観測した各オブジェクトに追加 retain 以外の参照があり、さらに 1 回解放すると消失したことを示す。静的所見との整合は +1 を支持するが、他の内部所有者や別入力・別 OS の挙動まで排除する一般的な証明ではない。弱参照や前提が成立しない場合は保留し、CFGetRetainCount の一回の値で結論しない。

同じ独立 fixture では作成した application-service endpoint を C browser result として渡し、Swift `NWBrowser.Result` の `.opaque`、service UUID、endpoint と result の別々の TXT、added change を確認した。これは実 AirDrop picker の候補表示・選択・転送の証拠ではない。

先行する zsh wrapper の `fixture_exit=145` は停止中 child を wait したことによる観測であり、対象が最終的に exit 145 だったと解釈しない。後続の `sh` wrapper は `fixture_exit=0` を記録した。別途、同一 bytes の C marker は `/tmp` では exit 137、`/var/jb/usr/local/libexec/AirQuickFixture/` では constructor / main 到達・exit 0 だったが、実行パスによる差の根本原因は未特定。

再現時は専用 fixture の PID のみを確認して debugged にし、必要な信頼追加も当該 binary の CDHash に限定する。trustcache を全消去せず、自身が作成したプロセス・パスのみを後片付けする。private create 参照の解放は明示 opt-in の独立試験に限定し、製品プロセスへこの実験を持ち込まない。
