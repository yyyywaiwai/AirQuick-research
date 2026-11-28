const targets={
 'SDAirDropTransferManager':['- askEventForRecordID:withResults:','- progressEventForRecordID:withResults:','- cancelEventForRecordID:withResults:','- errorEventForRecordID:withResults:','- finishedEventForRecordID:withResults:','- transferUserResponseUpdated:','- setTransferState:forTransfer:shouldNotify:shouldCleanup:'],
 'SFAirDropTransfer':['- initWithIdentifier:initialInformation:','- updateWithInformation:','- setUserResponse:','- setTransferState:'],
 'DaemoniOSLibrary.AirDropUISessionClient':['- acceptWasRequestedForTransferIdentifier:','- cancellationWasRequestedForTransferIdentifier:'],
};
for(const [name,methods] of Object.entries(targets)){
 let c=ObjC.classes[name];if(!c){send({name,error:'missing'});continue;}
 let meta={};for(const m of c.$ownMethods)try{meta[m]=c[m].types}catch{};send({name,methods:meta});
 for(const m of methods){if(!c[m])continue;let pc=c[m].implementation.strip(),lines=[];for(let i=0;i<300;i++){try{let ins=Instruction.parse(pc),extra='';if(ins.mnemonic==='bl'){try{let a=Instruction.parse(ptr(ins.operands[0].value));let b=Instruction.parse(a.next);if(a.mnemonic==='adrp'&&b.mnemonic==='ldr')extra=ptr(a.operands[1].value).add(b.operands[1].value.disp).readPointer().readUtf8String()}catch{}}lines.push(pc+' '+ins+(extra?' // '+extra:''));pc=ins.next;if(['ret','retab'].includes(ins.mnemonic))break;}catch(e){lines.push('ERROR '+e);break}}send({name,m,lines});}
}
