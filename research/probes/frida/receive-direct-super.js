for(const n of ['SDAirDropClassroomTransferManager','DaemoniOSLibrary.SDAirDropReceiveClassroomHandler']){
 let c=ObjC.classes[n];while(c){send({target:n,owner:c.$className,methods:c.$ownMethods.filter(m=>/dispatchQueue|activate|init|queue|dealloc|delegate|transfer/i.test(m))});c=c.$superClass}
}
