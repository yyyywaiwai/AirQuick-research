for(const n of ['DaemoniOSLibrary.AirDropUISessionClient','DaemoniOSLibrary.SDAirDropUISessionManager','BSXPCServiceConnectionProxy<SFAirDropUIServer>']){
 const c=ObjC.classes[n];if(!c)continue;for(const m of c.$ownMethods){if(!/transfer|Requested/.test(m))continue;let pc=c[m].implementation.strip(),lines=[];for(let i=0;i<4;i++){try{let x=Instruction.parse(pc);lines.push(x.toString());pc=x.next}catch(e){lines.push(String(e));break}}send({class:n,selector:m,imp:c[m].implementation.toString(),lines})}
}
