ObjC.schedule(ObjC.mainQueue,()=>{
 const mod=Process.getModuleByName('DeviceDiscoveryUI');
 send({module:mod.path,base:mod.base,exports:mod.enumerateExports().filter(e=>/decorate|DDEndpointDecorationOMa/.test(e.name)).map(e=>({name:e.name,address:e.address}))});
 const nav=ObjC.classes.UINavigationController;
 const vc=ObjC.classes.UIViewController;
 function desc(c,depth){if(depth>6)return null;return {c:c.$className,p:c.handle.toString(),children:c.childViewControllers().toString(),ivars:Object.keys(c.$ivars).filter(x=>/picker|browser|discovery/i.test(x))};}
 if(vc)for(const c of ObjC.chooseSync(vc)){if(/AirDrop|DDDevicePicker/.test(c.$className))send(desc(c,0));}
});
