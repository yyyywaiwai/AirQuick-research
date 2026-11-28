const targets=['0x1eb0978a0','0x1eb097880','0x1eb0978c0'];
for(const mod of Process.enumerateModules().filter(m=>m.name==='Sharing'))for(const e of mod.enumerateExports())if(e.type==='variable'&&/^kSFOperation/.test(e.name))try{let v=e.address.readPointer().toString();if(targets.includes(v))send({addr:v,key:e.name})}catch{}
