const c=ObjC.classes['DaemoniOSLibrary.AirDropUISessionClient'];
const m=c?.['- acceptWasRequestedForTransferIdentifier:'];
if(!m){send({error:'method unavailable'});}else{
 const imp=m.implementation.strip(),r=Process.findRangeByAddress(imp),mod=Process.findModuleByAddress(imp);
 if(!r || !r.protection.includes('x') || !mod || mod.name!=='sharingd')send({error:'IMP is not in sharingd executable range',imp:imp.toString()});
 else { let pc=imp,lines=[]; for(let i=0;i<8;i++){try{let ins=Instruction.parse(pc);lines.push({address:pc.toString(),text:ins.toString(),mnemonic:ins.mnemonic,operands:ins.operands});pc=ins.next}catch(e){lines.push({error:String(e)});break}}
 send({module:mod.name,base:mod.base.toString(),imp:imp.toString(),offset:imp.sub(mod.base).toString(),types:m.types,lines}); }
}
