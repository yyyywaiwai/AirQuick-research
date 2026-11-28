# 同一 LAN の受信中断：2026-10-31 の実機記録

対象は `0c42f445135428a3097f86abe326a9e5ec2146ca0ef6b1e7e988629c1d09900f` 版の iPhone 12 mini / iOS 17.0 と Android 標準 Quick Share。受信範囲は Everyone。試験用ファイルは所有する 256 MiB のバイナリで、サイズ 268,435,456 B、SHA-256 `11ebbaf1abe4d05df4ef00dfa915931d4d5c39c7bb28c7deab3099b2022bd070`。原本の記録は `research/evidence/disconnect-fixture-256m-20261031.json`。

## 正常受信：中断なし

PIN 6384 を照合して受信した実ファイルは 268,435,456 B、SHA-256 が原本と完全一致し、inode は 9466024。`research/evidence/send-gates-256m-received-digest-20261031.txt`。`research/evidence/disconnect-live-trace-20261031.txt` には純正確認の accepted=1 と 32 秒後の `terminal reason=none` がある。

当初の中断試験では、監視先の Downloads と転送中 staging の場所が異なり、部分ファイルを検出できなかった。helper は安全停止し Wi-Fi OFF を実行せず、結果は通常の 256 MiB 完了だった。これを切断試験の成功として数えない。

## 実際の Wi-Fi 切断：部分ファイルが残存

別の 256 MiB 転送で PIN 8589 を照合して受諾後、実際の AirDrop staging で 11,534,336 B の部分ファイルを観測して Android の Wi-Fi を OFF にした。サイズは 15,204,352 B で停止し、約 15 秒後に Wi-Fi を ON に戻した。`research/evidence/disconnect-b-wifi-observation-20261031.jsonl`。

復帰後約 62 秒の時点でも、staging に同じ inode 9466178・15,204,352 B の部分ファイルが残り、Downloads の対象最終ファイルは存在しなかった（`research/evidence/disconnect-b-post-recovery-files-20261031.jsonl`）。`research/evidence/disconnect-b-live-trace-20261031.txt` の観測範囲 60 秒には accepted=1 があるが terminal の記録はない。これは当該時点の cleanup・終了通知に問題が残る観測であり、それ以降の挙動や原因を確定するものではない。

## 修正の状態

後続ソースには、I/O 30 秒と close 3 秒の期限、byte frame の取扱い、部分ファイルの安全な cleanup に関する修正が入った。後続の `f3d9…` 版で実機再試験した。部分ファイル 12,058,624 B を確認後に Android Wi-Fi を OFF にしたところ、約 30 秒後に staging の部分ファイルが消え、`terminal reason=cancel_timeout` を観測。対象の最終保存先にもファイルがないことを確認した。Wi-Fi は約 40 秒後に ON に戻した。`research/evidence/disconnect-c-idle-fix-wifi-observation-20261031.jsonl`、`research/evidence/disconnect-c-idle-fix-live-trace-20261031.txt`、`research/evidence/disconnect-c-no-partial-or-false-success-20261031.jsonl`。これは今回の自動 cleanup の成功であり、あらゆる切断や長期安定性の実証ではない。

## 診断版 `5cdd…`：切断後の再受信も確認

導入した `.deb` の SHA-256 は `5cdd0d3ea6f20b6bf897f0a9f4e2f0d2f30ef5fa9a1c60f42e04e62552f14a78`（`research/evidence/receive-diagnostics-package-sha-20261031.txt`）。PIN 3068 で受諾し、11,010,048 B の部分ファイルを確認して Android の Wi-Fi を約 40 秒 OFF にした。14,155,776 B で停止後、約 30 秒で staging の部分ファイルが削除され、`cancel_timeout` を観測した。診断 trace では native state 4 の completion が success=1 / error なしで返り、invalidate の前後も記録された。`research/evidence/receive-diagnostics-cut-wifi-observation-20261031.jsonl`、`research/evidence/receive-diagnostics-cut-live-20261031.txt`。

同じ Android の Quick Share 画面で再選択し、新たな PIN 3311 と iPhone の純正承認を確認。新規の 256 MiB ファイルは約 36.5 秒、inode 9467688、SHA-256 `11ebbaf1abe4d05df4ef00dfa915931d4d5c39c7bb28c7deab3099b2022bd070` で原本と一致し、Android は「送信しました」と表示した。`research/evidence/receive-diagnostics-retry-256m-result-20261031.txt` と `research/evidence/receive-diagnostics-after-timeout-retry-20261031.txt`。後者の 60 秒 trace は承認までで、完了は観測窓外。iPhone 完了バナーも撮影できていないため、完了の根拠には使わない。

先行 `f3d9…` 版では再試行が native ask まで到達したが、確認 UI が出なかった単回観測があり、原因は未解明。`5cdd…` の変更は診断ログのみで、この問題を修正したとは断定しない。
