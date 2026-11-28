for (const n of ['SFAirDropBrowser','SFAirDropNode']) {ObjC.choose(ObjC.classes[n],{onMatch(o){send({n,handle:o.handle.toString(),description:o.toString(),people:n==='SFAirDropBrowser'?o.people()?.toString():null,delegate:n==='SFAirDropBrowser'?o.batchDelegate()?.$className:null});},onComplete(){}});}
send(Process.enumerateModules().filter(m=>/Sharing|ShareSheet/.test(m.name)).map(m=>m.name));
