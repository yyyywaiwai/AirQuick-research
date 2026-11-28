#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/../.."
mkdir -p .build
sdk=$(xcrun --sdk iphoneos --show-sdk-path)
xcrun --sdk iphoneos clang -arch arm64e -isysroot "$sdk" -miphoneos-version-min=17.0 \
  -fobjc-arc -fblocks -dynamiclib -framework UIKit -framework Foundation -framework CoreGraphics \
  -Wall -Wextra -Werror tools/test-driver/aqsynthetic.m -o .build/aqsynthetic-window.dylib
ldid -S .build/aqsynthetic-window.dylib
