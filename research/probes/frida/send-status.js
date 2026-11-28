for(const [c,m,n] of [['SDAirDropClient','- postNotificationForTransferStatus:progress:',300],['SDAirDropSession','- postNotificationForTransferStatus:progress:',300]]){
 let pc=ObjC.classes[c][m].implementation.strip();const regs={};const lines=[];
 for(let i=0;i<n;i++){const ins=Instruction.parse(pc);let extra='';try{
 if(ins.mnemonic==='adrp')regs[ins.operands[0].value]=ptr(ins.operands[1].value);
 if(ins.mnemonic==='add'&&ins.operands[2]?.type==='imm'&&regs[ins.operands[1].value])regs[ins.operands[0].value]=regs[ins.operands[1].value].add(ins.operands[2].value);
 if(ins.mnemonic==='ldr'&&ins.operands[1]?.type==='mem'&&regs[ins.operands[1].value.base]){let p=regs[ins.operands[1].value.base].add(ins.operands[1].value.disp).readPointer();regs[ins.operands[0].value]=p;try{extra=p.readUtf8String(120).split('\x00')[0];}catch{}}
 if(ins.mnemonic==='bl'){const t=ptr(ins.operands[0].value);const a=Instruction.parse(t);const b=Instruction.parse(a.next);if(a.mnemonic==='adrp'&&b.mnemonic==='ldr'){try{extra=ptr(a.operands[1].value).add(b.operands[1].value.disp).readPointer().readUtf8String();}catch{}}}
 }catch{}lines.push(pc+' '+ins+(extra?' // '+extra:''));pc=ins.next;if(ins.mnemonic==='retab'||ins.mnemonic==='ret')break;}
 send({c,m,lines});}
