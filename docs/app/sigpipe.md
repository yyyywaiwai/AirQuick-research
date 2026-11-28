# SIGPIPE の切断時検証

## 観測と対処

- iPad の console log では BLE の接続・切断後、アプリが signal 13 で終了した。ただし、クラッシュ時の stack trace は得られておらず、送信元が BLE stream とまでは特定できていない。
- アプリ起動時に `signal(SIGPIPE, SIG_IGN)` を設定する。これはプロセス全体に影響し、異常を成功に変えるものではない。Apple はソケットの SIGPIPE を process-wide で ignore するか、個別ソケットに `SO_NOSIGPIPE` を設定する方法を説明している。[Apple: Avoiding Common Networking Mistakes](https://developer.apple.com/library/archive/documentation/NetworkingInternetWeb/Conceptual/NetworkingOverview/CommonPitfalls/CommonPitfalls.html)
- 既存 Wi-Fi helper は自身のプロセスで SIGPIPE を ignore し、hotspot connection は自身の socket に `SO_NOSIGPIPE` を設定している。これは app の signal 設定とは独立している。

## SDK のエラー処理上の注意

Nearby の `GNCBLEL2CAPStream` は、`NSOutputStream` の write が負値ならログだけを出して戻る。output stream の error/end event もログのみで、pending write はその時点では完了しない。input stream 側の error/end によって `tearDown` が実行されれば pending completion は失敗するが、input event の到着は保証されていない。また、既に閉じた stream への `sendData` は現状 completion に YES を返す。

[Apple: NSOutputStream write:maxLength:](https://developer.apple.com/documentation/foundation/nsoutputstream/1410720-write?language=occ) によると stream の書き込み失敗は `-1` と `streamError` で報告される。SIGPIPE の無視だけでは error propagation や再接続の完了は証明されない。実機で切断後の探索・送信完了・再試行、ハングと偽成功の有無を確認する。
