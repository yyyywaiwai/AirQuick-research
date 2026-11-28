const p=ObjC.classes.SDAirDropTransferManager['- transferUserResponseUpdated:'].implementation.strip();
let table=p.add(0x3dc), branch=p.add(0xe8);
for(let n=0;n<4;n++){let off=table.add(n*4).readS32();send({response:n,destinationOffset:branch.add(off).sub(p).toString(),branch:branch.toString(),offset:off});}
