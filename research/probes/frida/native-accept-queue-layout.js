const c=ObjC.classes['DaemoniOSLibrary.AirDropUISessionClient'];
if(!c){send({event:'missing'});}else{
 const getIvar=new NativeFunction(Module.getGlobalExportByName('class_getInstanceVariable'),'pointer',['pointer','pointer']);
 const getOffset=new NativeFunction(Module.getGlobalExportByName('ivar_getOffset'),'long',['pointer']);
 const ivar=getIvar(c.handle,Memory.allocUtf8String('queue'));
 if(ivar.isNull()){send({event:'missing-queue'});}else{
  const off=Number(getOffset(ivar)), clients=ObjC.chooseSync(c);
  const candidates=Object.keys(ObjC.classes).filter(n=>/^OS_dispatch_queue/.test(n)).map(n=>({name:n,handle:ObjC.classes[n].handle.strip().and(ptr('0x0000000ffffffff8')).toString()}));
  send({event:'inventory',count:clients.length,offset:off,candidateClasses:candidates.map(x=>x.name)});
  for(const o of clients){
   const slot=o.handle.add(off),sr=Process.findRangeByAddress(slot);
   if(!sr || !sr.protection.includes('r')){send({event:'unreadable-slot'});continue;}
   const q=slot.readPointer(),r=Process.findRangeByAddress(q);
   if(q.isNull()||!r||!r.protection.includes('r')){send({event:'unreadable-queue'});continue;}
   const raw=q.readPointer(),masked=raw.strip().and(ptr('0x0000000ffffffff8')).toString();
   send({event:'queue-layout',client:o.handle.toString(),queue:q.toString(),rangeProtection:r.protection,rawIsa:raw.toString(),matched:candidates.filter(x=>x.handle===masked).map(x=>x.name)});
  }
 }
}
