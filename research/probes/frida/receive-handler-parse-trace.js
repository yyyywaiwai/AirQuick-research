let m=Process.getModuleByName('sharingd');
for(let [name,off] of [['ask-task',0x269d68],['ask-parse-wrapper',0x26974c],['ask-parse',0x22f204]]){
 try{Interceptor.attach(m.base.add(off),{onEnter(args){this.tid=this.threadId;send({event:'enter',name,thread:this.tid})},onLeave(ret){send({event:'leave',name,thread:this.tid,swiftErrorRegister:this.context.x21.toString(),retval:ret.toString()})}});send({event:'hooked',name})}catch(e){send({event:'error',name,error:String(e)})}
}
send({event:'trace-ready'});
