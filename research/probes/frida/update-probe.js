const c=ObjC.classes.SDShareSheetAirDropTransferUpdate;
const u=c.alloc().initWithSessionID_realName_('airquick-probe','AirQuick Probe');
for(const x of [0,1,2,3,4,9]){u.setState_(x);u.setProgress_(0.5);send({state:x,readback:u.state().toString(),progress:u.progress()});}
