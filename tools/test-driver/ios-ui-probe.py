#!/usr/bin/env python3
"""Inspect or dispatch a class-guarded synthetic tap in the active iOS app."""
import argparse
import math
import pathlib
import frida
import frida_tools

p = argparse.ArgumentParser()
p.add_argument("action", choices=("inspect", "tap"))
p.add_argument("x", type=float)
p.add_argument("y", type=float)
p.add_argument("--expect", help="required ancestor class for tap")
p.add_argument("--device", required=True, help="Frida device identifier")
p.add_argument("--process", required=True, help="target process PID or Frida-visible name")
a = p.parse_args()
if not math.isfinite(a.x) or not math.isfinite(a.y) or a.x < 0 or a.y < 0:
    p.error("coordinates must be finite and non-negative")
if a.action == "tap" and not a.expect:
    p.error("tap requires --expect with the observed target ancestor class")
bridge = (pathlib.Path(frida_tools.__file__).parent / "bridges/objc.js").read_text()
target = int(a.process) if a.process.isdecimal() else a.process
session = frida.get_device(a.device, timeout=5).attach(target)
try:
    script = session.create_script(bridge + '''
const m = Module.load('/var/jb/usr/local/libexec/AirQuick/aqsynthetic.dylib');
const inspect = new NativeFunction(m.getExportByName('AQTestInspect'), 'pointer', ['double', 'double']);
const tap = new NativeFunction(m.getExportByName('AQTestTap'), 'int', ['double', 'double', 'pointer']);
rpc.exports = {
  inspect(x,y) { return inspect(x,y).readUtf8String(); },
  tap(x,y,expected) { return tap(x,y,Memory.allocUtf8String(expected)); }
};
''')
    script.load()
    print(script.exports_sync.inspect(a.x, a.y) if a.action == "inspect"
          else script.exports_sync.tap(a.x, a.y, a.expect))
finally:
    session.detach()
