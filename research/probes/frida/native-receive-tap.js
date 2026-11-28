const WINDOW='WINDOW', EXPECT='EXPECT', X=260.5, Y=111;
if(WINDOW==='WINDOW'||EXPECT==='EXPECT')throw new Error('fresh observed window and class required');
const m=Module.load('/var/jb/usr/local/libexec/AirQuick/aqsynthetic-window.dylib');
const tap=new NativeFunction(m.getExportByName('AQTestTapWindow'),'int',['uint64','double','double','pointer']);
send({window:WINDOW,expected:EXPECT,result:tap(uint64(WINDOW),X,Y,Memory.allocUtf8String(EXPECT))});
