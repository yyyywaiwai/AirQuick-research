let cls=ObjC.classes['DaemoniOSLibrary.SDAirDropReceiveClassroomHandler'];
for(const m of ['- askEventForRecordID:withResults:','- progressEventForRecordID:withResults:']){
 let pc=cls[m].implementation.strip(),lines=[];for(let i=0;i<200;i++){let ins;try{ins=Instruction.parse(pc)}catch(e){lines.push(String(e));break};let extra='';if(ins.mnemonic==='bl'||ins.mnemonic==='b')try{let p=ptr(ins.operands[0].value);extra=DebugSymbol.fromAddress(p).toString()}catch{}lines.push(pc+' '+ins+(extra?' // '+extra:''));pc=ins.next;if(['ret','retab'].includes(ins.mnemonic))break;}send({method:m,lines})
}
