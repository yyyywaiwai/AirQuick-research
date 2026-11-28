for(const n of ['DaemoniOSLibrary.AirDropUISessionClient','DaemoniOSLibrary.SDAirDropUISessionManager','CRKConcreteSharingAirDropTransfer','SFAirDropTransferItem','BSXPCServiceConnectionProxy<SFAirDropUIServer>']){
 const c=ObjC.classes[n]; if(!c){send({name:n,error:'missing'});continue;}let methods={};for(const m of c.$ownMethods){try{methods[m]=c[m].types}catch{}}send({name:n,methods});
}
