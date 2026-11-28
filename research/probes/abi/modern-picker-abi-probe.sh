#!/bin/sh
# Compile-only probe: does not load or call the private iOS framework.
set -eu
dir=$(mktemp -d "${TMPDIR:-/tmp}/airquick-picker-abi.XXXXXX")
trap 'rm -rf "$dir"' EXIT HUP INT TERM
cat > "$dir/Probe.swift" <<'SWIFT'
import Foundation
import Combine
extension NSObject {
    @_silgen_name("$s17DeviceDiscoveryUI33_DDDevicePickerViewController_iOSC9endpoints7Combine18PassthroughSubjectCy10Foundation4UUIDVs5Error_pGvg")
    func airQuickEndpoints() -> PassthroughSubject<UUID, Error>
}
func subject(_ object: NSObject) -> PassthroughSubject<UUID, Error> {
    object.airQuickEndpoints()
}
SWIFT
sdk=$(xcrun --sdk iphoneos --show-sdk-path)
xcrun swiftc -target arm64e-apple-ios17.0 -sdk "$sdk" -emit-assembly "$dir/Probe.swift" -o "$dir/Probe.s"
grep -Eq 'mov[[:space:]]+x20, x0' "$dir/Probe.s"
grep -Eq 'bl[[:space:]]+_\$s17DeviceDiscoveryUI33_DDDevicePickerViewController_iOSC9endpoints7Combine18PassthroughSubjectCy10Foundation4UUIDVs5Error_pGvg' "$dir/Probe.s"
printf '%s\n' 'PASS: arm64e compile-only getter ABI probe (runtime and target linkage unverified)'
