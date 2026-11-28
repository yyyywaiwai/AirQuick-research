Interceptor.attach(ObjC.classes.NSNotificationCenter['- postNotificationName:object:userInfo:'].implementation, {
 onEnter(a) {
  try {
   if(a[2].isNull()) return;
   const name=new ObjC.Object(a[2]).toString();
   if(name==='AQDevicesChanged'||name==='AQTransferChanged') send({event:name,data:a[4].isNull()?null:new ObjC.Object(a[4]).toString()});
  } catch(e) { send({error:String(e)}); }
 }
});
send('watch-ready');
