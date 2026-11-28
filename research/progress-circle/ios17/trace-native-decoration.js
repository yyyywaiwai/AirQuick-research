const m=Process.getModuleByName('DeviceDiscoveryUI');
const name='$s17DeviceDiscoveryUI33_DDDevicePickerViewController_iOSC8decorate_4withy10Foundation4UUIDV_AA21_DDEndpointDecorationOtF';
let count=0;
Interceptor.attach(m.getExportByName(name).strip(), {onEnter(args){
 if(count++>=2048)return;
 try{send({time:Date.now(),picker:this.context.x20.toString(),uuid:Array.from(new Uint8Array(args[0].readByteArray(16))).map(v=>v.toString(16).padStart(2,'0')).join(''),firstDouble:args[1].readDouble(),valueBytes:Array.from(new Uint8Array(args[1].readByteArray(32))).map(v=>v.toString(16).padStart(2,'0')).join('')});}catch(e){send({error:String(e)});}
}});
send({ready:true,module:m.path});
