let imp=ObjC.classes['DaemoniOSLibrary.SDAirDropReceiveClassroomHandler']['- askEventForRecordID:withResults:'].implementation.strip();
let first=Instruction.parse(imp),branch=Instruction.parse(imp.add(0x14));
for(const [label,target] of [['body',ptr(first.operands[1].value)],['helper',ptr(branch.operands[0].value)]]){
 let pc=target,lines=[];for(let i=0;i<550;i++){try{let x=Instruction.parse(pc),extra='';if(['bl','b'].includes(x.mnemonic))try{extra=DebugSymbol.fromAddress(ptr(x.operands[0].value)).toString()}catch{}lines.push(pc+' '+x+(extra?' // '+extra:''));pc=x.next;if(['ret','retab'].includes(x.mnemonic))break}catch(e){lines.push('ERROR '+e);break}}send({label,target:target.toString(),lines})
}
