for(const name of ['SFAirDropClassroomTransferManager','SDAirDropClassroomTransferManager']){
 const c=ObjC.classes[name],m='- updateTransferWithIdentifier:withState:information:completionHandler:';
 if(c?.[m])Interceptor.attach(c[m].implementation,{onEnter(a){send({class:name,event:'update',id:new ObjC.Object(a[2]).toString(),state:a[3].toInt32()});}});
}
for(const name of ['CRKConcreteSharingAirDropTransfer'])for(const m of ['- transferWithIdentifierWasAccepted:','- transferWithIdentifierWasDeclined:','- transferWithIdentifierWasDeclined:withFailureReason:']){const c=ObjC.classes[name];if(c?.[m])Interceptor.attach(c[m].implementation,{onEnter(a){send({class:name,event:m,id:new ObjC.Object(a[2]).toString()});}});}
for(const name of ['DaemoniOSLibrary.SDAirDropUISessionManager']){const c=ObjC.classes[name],m='- updatedTransfer:';if(c?.[m])Interceptor.attach(c[m].implementation,{onEnter(a){send({class:name,event:m,argClass:new ObjC.Object(a[2]).$className});}});}
send('native-pipeline-ready');
