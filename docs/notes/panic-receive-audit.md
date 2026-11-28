# 2026-10-31 watchdog と受信実装の静的監査

## 記録された事実

- `research/evidence/panic-20261031/userspace-panic-1793390069.ips` は、SpringBoard、thermalmonitord、runningboardd、wifid の check-in が 180 秒途絶し、Dopamine が userspace reboot を実施したと記録する。
- `research/evidence/panic-20261031/panic-full-2026-10-31-045625.000.ips` は 04:56:25 に kernel の AppleARMWatchdogTimer が「watchdogd から 90 秒 check-in なし」を検出したと記録する。watchdog 自体の backtrace はトリガーの位置であり、最初の原因の特定にはならない。
- この full panic の stackshot では、PID 40507 diagnosticd の唯一の thread 3403856 は `mach_msg send` で `com.apple.diagnosticd` 宛の in-transit port を待ち、turnstile に同 thread を待っていると記録される。SpringBoard PID 40525 main、thermalmonitord 40523、runningboardd 40522、wifid 40526、frida-server 40487、sharingd 39619 の複数 thread、および watchdogd の診断 thread も同 endpoint / thread への待機として記録される。これは snapshot 時点の待機関係であり、どの作業が最初の契機かは示さない。
- diagnosticd や再起動後の SpringBoard などの frame は既存 crash report と UUID が一致する Dopamine 側 dyld と systemhook を含むが、スタックへの出現は原因の証明ではない。sharingd の記録された user frame は sharingd 本体・dyld・共有キャッシュ等で、AirQuick または AirQuickCore に帰属する frame は確認できなかった。実行履歴全体や snapshot 前の状態を否定するものではない。
- `xpcproxy-2026-10-31-044821.ips` は約 8 分前の別の dyld initializer 中の `SIGTRAP`、`ExcUserFault_diagnosticd-2026-10-31-045652.ips` は full panic 後に記録された別の simulated `EXC_GUARD` / LIBXPC fault である。これらだけで今回の原因や時系列上の必然的な繋がりは判定できない。

## 障害時点の AirQuick ソースのリスク（因果関係は未実証）

1. `Sources/AirQuickTweak/AQLifecycle.mm` は sharingd の main queue 上で、2 秒ごとに `CFPreferencesAppSynchronize` と値取得を同期実行する。設定サービスが応答しない場合、受信設定以外の sharingd main queue を巻き込んで停滞する可能性がある。この snapshot で当該呼出しが待っていた証拠はない。
2. `Sources/AirQuickTweak/AQReceiving.mm` は main 上で CRK の生成、metadata 取得、invalidate を行う。CRK constructor の manager activate は以前の静的解析で確認済みで、private XPC 等の停滞が main に伝播する可能性がある。ただしその場で同期的に待っていたことは示されていない。
3. `Sources/AirQuickCore/InboundNearbyConnection.swift` の progress は受信 chunk ごとに main へ dispatch し、bridge がさらに main に dispatch し、AQReceiving が classroom server queue に update を投げる。大きな転送や遅い相手では未処理更新と callback が蓄積し得る。今回の 51 bytes 実験で蓄積が起きた証拠はない。
4. AQUpdate は main→server queue→main を `dispatch_async` で接続し、AQNativeResponse も main へ非同期に渡す。短い `@synchronized` は native ID と server 参照の保護に使い、元の accept/cancel 実装は lock の外で呼ぶ。見えた範囲では explicit `dispatch_sync` / semaphore wait による循環はないが、private API 内部の同期処理や lock は未解明。
5. server が completion を返さない場合、queued block と受信 state の保持が長期化し得る。実際の保持グラフや積み上がりは未観測で、これを watchdog の原因と断定しない。受信停止は進行中転送を cancel するため、今後変更するなら部分ファイル保護を維持する必要がある。

## 障害時点の最小対処候補（当時の判断）

- 実機調査とパニックの切り分け中は、root 担当が指示したとおり端末操作を停止し、現在の証拠とパッケージ・設定を保全する。
- 端末が安定した後、AirQuick を無効にした同一状態の再発有無と、ログ・実際のロード対象・設定を比較する。注入無効化や再起動自体も端末状態を変えるため、その時点の所有者の判断で行う。
- 修正するなら、まず CFPreferences の同期取得を main 外の専用直列キューへ移し、停止・失敗時は fail closed とする。取り残された同期要求が重複増殖しないよう single-flight と、設定が一定時間確認できない場合の main 側停止をセットで設計・テストする。
- progress は最新値だけをまとめて上限頻度で UI 更新し、terminal event は必ず最後に配送する。既存の受諾、拒否、取消、完了の意味やエラーハンドリングは維持する。
- 上記は一般的なリスク低減であり、現時点で panic の再発防止を証明するものではない。実装・実機試験は親担当との合意後とする。


## 05:24 頃の修正と限定試験

- CFPreferences の同期取得を main 外の専用直列キューに移し、要求を single-flight に制限した。4 秒以内に確認できない場合は、main queue が動作していることを前提に公開状態を fail closed にする。期限切れで同期読み取り自体を強制終了するわけではなく、その完了までは新しい読み取りを開始しない。
- 共有シートと browser の探索利用を bridge で参照カウントし、最後の利用者が停止した後の遅延結果を無視する。共有シート controller の重複 invalidate・取得前 invalidate は探索停止を過剰に呼ばない。
- ホスト 7 テストと iOS 17 Simulator XCTest 4 件が成功した（`.build/tests-hardened-20261031.log`）。modern catalog mock と型検査・selection ABI fixture はホスト／compile-only の確認であり、実機 private ABI や専用画面の動作を証明しない。
- 05:24 頃、修正版 `.deb` を導入し sharingd を再起動、自動読み込みを有効に戻して限定試験を再開した。導入記録：`research/evidence/install-hardened-20261031.txt`。`icli` で AirDrop の「すべての人」を設定後、対象 mDNS サービスが観測された（`research/evidence/icli-enable-receiving-20261031.txt`、`research/evidence/icli-hardened-status-20261031.txt`、`research/evidence/hardened-mdns-20261031.txt`）。この時点で Android からの受諾・受信完了は未確認。

これらは一般的なリスク低減と限定試験の結果であり、watchdog の原因や再発防止を確定するものではない。長時間の安定性も未確認。progress 更新や private API の待機に関する上記の懸念も、今回の修正で解消済みとは判断しない。
