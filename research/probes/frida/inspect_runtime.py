import frida,json,os,pathlib,sys
from frida_tools import __file__ as ft
bridge=(pathlib.Path(ft).parent/'bridges/objc.js').read_text()
d=frida.get_device(os.environ['AIRQUICK_DEVICE_UDID'],timeout=5) if os.environ.get('AIRQUICK_DEVICE_UDID') else frida.get_usb_device(timeout=5)
s=d.attach(sys.argv[1] if len(sys.argv)>1 else 'MobileSafari')
script=s.create_script(bridge+'\nconst ObjC=bridge;\nrpc.exports={inspect(){const names=Object.keys(ObjC.classes).filter(n=>/AirDrop|SharingView|ActivityViewController|ActivityItemProvider/.test(n));const out={};for(const n of names){out[n]=ObjC.classes[n].$ownMethods;}return out;}};')
script.load()
try: print(json.dumps(script.exports_sync.inspect(),indent=2))
finally:s.detach()
