#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/../../.."
sdk=$(xcrun --sdk iphoneos --show-sdk-path)
out=.build/modern-selection-abi
mkdir -p "$out"
xcrun swiftc -target arm64e-apple-ios17.0 -sdk "$sdk" -O -emit-ir research/probes/abi/modern-selection-abi.swift -o "$out/swift.ll"
xcrun clang -target arm64e-apple-ios17.0 -isysroot "$sdk" -fobjc-arc -O2 -S -emit-llvm research/probes/abi/modern-selection-abi.m -o "$out/objc.ll"
xcrun clang -target arm64e-apple-ios17.0 -isysroot "$sdk" -fobjc-arc -O2 -S research/probes/abi/modern-selection-abi.m -o "$out/objc.s"
grep -E 'define .*swiftcc.*AQSelectionSwiftFixture\(ptr .*ptr swiftself' "$out/swift.ll"
grep -E 'define .*swiftcc.*AQSelectionReplacementFixture\(ptr .*ptr.*swiftself' "$out/objc.ll"
grep -E 'objc_retain_x20' "$out/objc.s"
printf 'Compile-only arm64e convention fixture passed; no device code executed.\n'
