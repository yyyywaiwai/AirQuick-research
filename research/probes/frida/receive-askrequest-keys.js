const mod=Process.getModuleByName('sharingd'), sharing=Process.getModuleByName('Sharing');
const symbols={};for(const e of sharing.enumerateExports())if(e.type==='variable'&&/^kSFOperation/.test(e.name))symbols[e.address.toString()]=e.name;
let pc=mod.base.add(0x22f204),end=mod.base.add(0x231c00), rows=[];
while(pc.compare(end)<0){try{const a=Instruction.parse(pc);if(a.mnemonic==='adrp'){let b=Instruction.parse(a.next);if(b.mnemonic==='ldr'&&b.operands[1]?.type==='mem'&&b.operands[1].value.base===a.operands[0].value){let slot=ptr(a.operands[1].value).add(b.operands[1].value.disp);let key=symbols[slot.readPointer().toString()];if(key)rows.push({pc:pc.toString(),key,register:b.operands[0].value})}}pc=a.next}catch{pc=pc.add(4)}}send({rows})
