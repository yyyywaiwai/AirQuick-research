#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/../.."
mkdir -p .build
sdk=$(xcrun --sdk iphoneos --show-sdk-path)
xcrun --sdk iphoneos clang -arch arm64 -isysroot "$sdk" -miphoneos-version-min=17.0 \
  -Wall -Wextra -Werror -framework CoreFoundation tools/test-driver/aqtouch.c -o .build/aqtouch
ldid -Stools/test-driver/entitlements.plist .build/aqtouch
