const C=ObjC.classes['DaemoniOSLibrary.ShareSheetAirDropNode'];
for(const sel of ['- init','- setNodeIdentifier:','- setEndpointUUID:','- setDisplayName:','- setRealName:','- setModel:']){
  const f=C[sel],p=f.implementation.strip(), lines=[];let pc=p;
  for(let i=0;i<70;i++){try{let a=Instruction.parse(pc);lines.push(pc+' '+a);pc=a.next;if(a.mnemonic==='retab'||a.mnemonic==='ret')break}catch(e){lines.push(String(e));break}}
  send({sel,address:p.toString(),base:Process.mainModule.base.toString(),symbol:DebugSymbol.fromAddress(p).toString(),lines});
}
const symbols=Process.mainModule.enumerateSymbols().filter(x=>/ShareSheetAirDropNode/.test(x.name));send({symbols:symbols.map(x=>({name:x.name,address:x.address.toString()}))});
let cur=C;while(cur){send({className:cur.$className,methods:cur.$ownMethods.filter(x=>/init|new|alloc|decode|nodeWith/i.test(x))});cur=cur.$superClass;}
