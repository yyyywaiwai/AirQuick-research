for(const n of Object.keys(ObjC.protocols).filter(n=>/ClassroomTransfer/.test(n))){let p=ObjC.protocols[n];send({name:n,methods:p.methods})}
