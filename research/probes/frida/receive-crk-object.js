ObjC.schedule(ObjC.mainQueue,()=>{
 try{
  const C=ObjC.classes.CRKConcreteSharingAirDropTransfer, ns=ObjC.classes.NSString, URL=ObjC.classes.NSURL;
  const url=URL.fileURLWithPath_(ns.stringWithString_('/var/mobile/Library/AirQuick/Inbox/airquick-metadata-sample.txt'));
  const set=ObjC.classes.NSSet.setWithObject_(url);
  const str=s=>ns.stringWithString_(s);
  const o=C.alloc().initWithAutoAccept_hideProgress_senderName_previewImageData_bundleID_sourceBundleID_itemsDescription_fileURLs_resultHandler_(0,0,str('AirQuick fixture'),NULL,str('dev.airquick.fixture'),str('dev.airquick.fixture'),str('AirQuick fixture'),set,NULL);
  const d=o.transferInfoDictionary();
  send({event:'dictionary',class:d.$className,description:d.toString()});
  o.invalidate();
  send({event:'invalidated'});
 }catch(e){send({event:'error',error:String(e)})}
});
