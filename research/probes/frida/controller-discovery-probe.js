let controller;
ObjC.schedule(ObjC.mainQueue,()=>{const q=new ObjC.Object(Module.getGlobalExportByName('_dispatch_main_q'));controller=ObjC.classes.SDShareSheetAirDropController.alloc().initWithSessionID_queue_('AirQuickProbe',q);controller.activateWithBundleID_('com.apple.mobilesafari');send('controller-active');});
setTimeout(()=>ObjC.schedule(ObjC.mainQueue,()=>{if(controller){send({nodes:controller.availableNodes().toString()});controller.invalidate();controller=null;}}),3000);
