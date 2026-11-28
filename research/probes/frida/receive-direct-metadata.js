for (const n of ['DaemoniOSLibrary.SDAirDropReceiveClassroomHandler','SDAirDropClassroomTransferManager','DaemoniOSLibrary.SDAirDropUISessionManager']) {
 const c=ObjC.classes[n];if(!c){send({name:n,error:'missing'});continue;}
 let methods={};for(const m of c.$ownMethods)try{methods[m]=c[m].types}catch{}
 const copy=new NativeFunction(Module.getGlobalExportByName('class_copyIvarList'),'pointer',['pointer','pointer']);
 const name=new NativeFunction(Module.getGlobalExportByName('ivar_getName'),'pointer',['pointer']);
 const type=new NativeFunction(Module.getGlobalExportByName('ivar_getTypeEncoding'),'pointer',['pointer']);
 const count=Memory.alloc(4), list=copy(c.handle,count),ivars=[];
 for(let i=0;i<count.readU32();i++){let v=list.add(i*Process.pointerSize).readPointer(),t=type(v);ivars.push({name:name(v).readUtf8String(),type:t.isNull()?null:t.readUtf8String()})}
 if(!list.isNull())new NativeFunction(Module.getGlobalExportByName('free'),'void',['pointer'])(list);
 send({name:n,methods,ivars});
}
