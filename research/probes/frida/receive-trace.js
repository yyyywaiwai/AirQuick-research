const c=ObjC.classes.SDAirDropTransferManager;
const identifiers=new Set();
function obj(p){return p.isNull()?null:new ObjC.Object(p)}
function string(o){return o?o.toString():null}
function safeInfo(o){
 if(!o)return null;
 const out={class:o.$className};
 if(!o.respondsToSelector_('allKeys'))return out;
 const keys=o.allKeys(), fields=[];
 for(let i=0;i<keys.count();i++){
  const key=keys.objectAtIndex_(i); const value=o.objectForKey_(key);let row={key:string(key),class:value?value.$className:null};
  if(value&&['FileName','TotalBytes','BytesCopied','SenderComputerName','SenderFirstName','ItemsDescription','FileSize','FileType'].includes(row.key))row.value=string(value);
  fields.push(row);
 }
 out.fields=fields;return out;
}
for(const event of ['ask','progress','cancel','error','finished']){
 const m=c['- '+event+'EventForRecordID:withResults:'];if(!m)continue;
 Interceptor.attach(m.implementation, {onEnter(args){try{let id=string(obj(args[2]));if(event==='ask')identifiers.add(id);if(identifiers.has(id))send({event,id,results:safeInfo(obj(args[3]))})}catch(e){send({event,error:String(e)})}}});
}
Interceptor.attach(c['- transferUserResponseUpdated:'].implementation,{onEnter(args){try{let t=obj(args[2]);let id=string(t.identifier());if(identifiers.has(id))send({event:'response',id,response:t.userResponse().toString(),state:t.transferState().toString(),failure:t.failureReason().toString(),destination:string(t.customDestinationURL())})}catch(e){send({event:'response',error:String(e)})}}});
send({event:'trace-ready'});
