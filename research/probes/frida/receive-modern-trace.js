function object(p){return p.isNull()?null:new ObjC.Object(p)}
function value(p){const o=object(p);return o?o.toString():null}
for(const [name, selectors] of Object.entries({
 'DaemoniOSLibrary.AirDropUISessionClient':['- acceptWasRequestedForTransferIdentifier:','- cancellationWasRequestedForTransferIdentifier:','- closeWasRequestedForTransferIdentifier:'],
 'DaemoniOSLibrary.SDAirDropUISessionManager':['- updatedTransfer:','- removedTransfer:'],
 'BSXPCServiceConnectionProxy<SFAirDropUIServer>':['- transferStartedForIdentifier:isFromMe:withTransferState:itemCount:senderName:localizedTransferDescription:previewImageData:previewImageIsSensitive:','- transferUpdatedForIdentifier:withTransferState:transferAccepted:completedUnitCount:totalUnitCount:localizedTransferDescription:actionsData:completedURLsData:','- transferEndedForIdentifier:']
})){
 const cls=ObjC.classes[name];if(!cls)continue;
 for(const sel of selectors){const method=cls[sel];if(!method)continue;Interceptor.attach(method.implementation,{onEnter(args){try{let p={name,selector:sel};
  if(name.includes('AirDropUISessionClient'))p.id=value(args[2]);
  else if(name.includes('SDAirDropUISessionManager'))p.argClass=object(args[2])?.$className||null;
  else {p.id=value(args[2]);if(sel.includes('Started')){p.fromMe=value(args[3]);p.state=value(args[4]);p.itemCount=value(args[5]);}else if(sel.includes('Updated')){p.state=value(args[3]);p.accepted=value(args[4]);p.completed=value(args[5]);p.total=value(args[6]);}}
  send(p)}catch(e){send({name,selector:sel,error:String(e)})}}});}
}
send({event:'trace-ready'});
