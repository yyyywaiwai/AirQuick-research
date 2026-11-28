for (const name of ['SFAirDropBrowser','SFAirDropNode','SFAirDropTransfer','SDAirDropUISessionManager','SDAirDropHandler','SDShareSheetSession']) {
 const c=ObjC.classes[name]; if(!c)continue;
 const methods={};for(const m of c.$ownMethods){try{methods[m]=c[m].types;}catch{}}
 let instanceVars=[];const class_copyIvarList=new NativeFunction(Module.getGlobalExportByName('class_copyIvarList'),'pointer',['pointer','pointer']); const ivar_getName=new NativeFunction(Module.getGlobalExportByName('ivar_getName'),'pointer',['pointer']); const ivar_getTypeEncoding=new NativeFunction(Module.getGlobalExportByName('ivar_getTypeEncoding'),'pointer',['pointer']);const count=Memory.alloc(4);const ivars=class_copyIvarList(c.handle,count);for(let i=0;i<count.readU32();i++){const v=ivars.add(i*Process.pointerSize).readPointer();instanceVars.push([ivar_getName(v).readUtf8String(),ivar_getTypeEncoding(v).readUtf8String()]);}if(!ivars.isNull())new NativeFunction(Module.getGlobalExportByName('free'),'void',['pointer'])(ivars);
 send({name,methods,instanceVars,protocols:c.$protocols});
}
send(Process.enumerateModules().filter(m=>/Sharing|ShareSheet/.test(m.name)).map(m=>({name:m.name,path:m.path})));
for(const m of Process.enumerateModules().filter(m=>m.name==='Sharing'))send(m.enumerateExports().filter(e=>/SFNode(Create|Set|Copy)|kSFOperation|kSFNode/.test(e.name)));
