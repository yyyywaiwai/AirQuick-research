"""Run one local, explicitly selected runtime probe and detach afterwards."""
import argparse,frida,json,os,pathlib,threading
from frida_tools import __file__ as ft
p=argparse.ArgumentParser();p.add_argument('process');p.add_argument('script',type=pathlib.Path);p.add_argument('--seconds',type=float,default=0);args=p.parse_args()
d=frida.get_device(os.environ['AIRQUICK_DEVICE_UDID'],timeout=5) if os.environ.get('AIRQUICK_DEVICE_UDID') else frida.get_usb_device(timeout=5)
bridge=(pathlib.Path(ft).parent/'bridges/objc.js').read_text()
s=d.attach(int(args.process) if args.process.isdecimal() else args.process)
script=s.create_script(bridge+'\nconst ObjC=bridge;\n'+args.script.read_text())
script.on('message',lambda m,data:print(json.dumps(m,ensure_ascii=False),flush=True))
try:
 script.load()
 if args.seconds:threading.Event().wait(args.seconds)
finally:s.detach()
