const targets={
 'SDAirDropClassroomTransferManager':['- updateTransferWithIdentifier:withState:information:completionHandler:','- makeDestinationDirectoryWithIdentifier:error:','- alertManager'],
 'DaemoniOSLibrary.SDAirDropReceiveClassroomHandler':['- askEventForRecordID:withResults:','- progressEventForRecordID:withResults:','- errorEventForRecordID:withResults:','- finishedEventForRecordID:withResults:'],
 'SDAirDropTransferManager':['- askEventForRecordID:withResults:'],
 'DaemoniOSLibrary.SDAirDropUISessionManager':['- updatedTransfer:','- removedTransfer:'],
 '_SFAirDropTransferObserver':['- updatedTransfer:','- removedTransfer:'],
 'SFAirDropTransferObserver':['- updatedTransfer:','- removedTransfer:']
};
let count=0;
for(const [name,methods] of Object.entries(targets)){
 const c=ObjC.classes[name];if(!c){send({event:'missing',name});continue;}
 for(const method of methods){
  if(!c[method])continue;
  try { Interceptor.attach(c[method].implementation,{
   onEnter(args){this.traceID=++count;send({event:'enter',name,method,id:this.traceID,thread:this.threadId,self:args[0].toString(),arg2:args[2].toString(),arg3:args[3].toString()})},
   onLeave(retval){send({event:'leave',name,method,id:this.traceID,thread:this.threadId,retval:retval.toString()})}
  });send({event:'hooked',name,method}); }catch(e){send({event:'hook-error',name,method,error:String(e)})}
 }
}
send({event:'trace-ready'});
