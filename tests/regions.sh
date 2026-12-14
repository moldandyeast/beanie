#!/bin/bash
set -eu
mkdir -p build
node tests/native.cjs --regions
xcrun swiftc -module-cache-path "$PWD/build/Modules" build/driver.swift -o build/driver
node tests/regions.mjs
