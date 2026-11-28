const sharing=Process.getModuleByName('Sharing');
for(const off of [0x1f0,0x200,0x2c0,0x2d0]){
 const slot=ptr('0x1eb058000').add(off);const value=slot.readPointer();
 for(const e of sharing.enumerateExports())if(e.type==='variable'&&e.address.equals(slot))send({off,slot:slot.toString(),symbol:e.name})
}
