send({modules:Process.enumerateModules().filter(x=>/AirQuick/.test(x.name)).map(x=>x.path),bridge:!!ObjC.classes.AQNearbyBridge});
ObjC.schedule(ObjC.mainQueue,()=>{try{const b=ObjC.classes.AQNearbyBridge.shared();b.startDiscovery();send('discovery-started');}catch(e){send(String(e));}});
