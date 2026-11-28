// Test-only: parent must fill these from the current single 51-byte fixture and a visible native banner.
// This invokes the native UI callback, not a physical button tap and not production auto-accept.
const EXPECTED_CORE_ID = 'CORE_TRANSFER_ID';
const EXPECTED_NATIVE_ID = 'NATIVE_TRANSFER_ID';
const EXPECTED_PIN = 'PIN';
const EXPECTED_FILENAME = 'TEST_FILENAME';
const EXPECTED_CLIENT = 'CLIENT_POINTER';
const EXPECTED_QUEUE = 'QUEUE_POINTER';
const EXPECTED_SIZE = 51;
const UI_VISIBLE_CONFIRMED = false;
const UI_PROOF_ID = 'SCREENSHOT_EVIDENCE';

ObjC.schedule(ObjC.mainQueue, () => {
 try {
  if (!UI_VISIBLE_CONFIRMED || !UI_PROOF_ID || UI_PROOF_ID === 'SCREENSHOT_EVIDENCE' || !/^[0-9]{4}$/.test(EXPECTED_PIN) ||
      !/^[0-9A-Fa-f-]{36}$/.test(EXPECTED_CORE_ID) || !/^[0-9A-Fa-f-]{36}$/.test(EXPECTED_NATIVE_ID) ||
      EXPECTED_FILENAME === 'TEST_FILENAME' || !/^0x[0-9a-f]+$/i.test(EXPECTED_CLIENT) || !/^0x[0-9a-f]+$/i.test(EXPECTED_QUEUE)) {
   send({event:'blocked',reason:'fixture identifiers, queue/client, or visible-UI proof missing'}); return;
  }
  const Incoming = ObjC.classes.AQIncoming;
  const Client = ObjC.classes['DaemoniOSLibrary.AirDropUISessionClient'];
  const Serial = ObjC.classes.OS_dispatch_queue_serial;
  const method = Client?.['- acceptWasRequestedForTransferIdentifier:'];
  if (!Incoming || !Client || !Serial || !method || method.types !== 'v24@0:8@16') {
   send({event:'blocked',reason:'runtime class or selector signature mismatch'}); return;
  }
  const imp = method.implementation.strip(), range = Process.findRangeByAddress(imp), image = Process.findModuleByAddress(imp);
  if (!range?.protection.includes('x') || image?.name !== 'sharingd' || imp.sub(image.base).toString() !== '0x3686a8') {
   send({event:'blocked',reason:'unexpected selector implementation'}); return;
  }
  const matches = ObjC.chooseSync(Incoming).filter(t => t.identifier()?.toString() === EXPECTED_CORE_ID);
  if (matches.length !== 1) { send({event:'blocked',reason:'core ID must select exactly one transfer'}); return; }
  const t = matches[0], native = t.native();
  if (!native || native.identifier()?.toString() !== EXPECTED_NATIVE_ID || !t.askReady() || t.responded() || t.accepted() ||
      Number(t.total()) !== EXPECTED_SIZE || Number(t.fileCount()) !== 1 ||
      !native.senderName()?.toString().endsWith(`(PIN: ${EXPECTED_PIN})`)) {
   send({event:'blocked',reason:'transfer state or native ID/PIN/size mismatch'}); return;
  }
  const files = native.fileURLs()?.allObjects();
  if (!files || Number(files.count()) !== 1 || files.objectAtIndex_(0).lastPathComponent().toString() !== EXPECTED_FILENAME) {
   send({event:'blocked',reason:'file metadata mismatch'}); return;
  }
  const clients = ObjC.chooseSync(Client);
  if (clients.length !== 1 || clients[0].handle.toString() !== EXPECTED_CLIENT) {
   send({event:'blocked',reason:'client count or pointer mismatch'}); return;
  }
  const getIvar = new NativeFunction(Module.getGlobalExportByName('class_getInstanceVariable'),'pointer',['pointer','pointer']);
  const getOffset = new NativeFunction(Module.getGlobalExportByName('ivar_getOffset'),'long',['pointer']);
  const ivar = getIvar(Client.handle, Memory.allocUtf8String('queue'));
  if (ivar.isNull() || Number(getOffset(ivar)) !== 8) { send({event:'blocked',reason:'queue ivar mismatch'}); return; }
  const slot = clients[0].handle.add(8), slotRange = Process.findRangeByAddress(slot);
  if (!slotRange?.protection.includes('r')) { send({event:'blocked',reason:'queue slot not readable'}); return; }
  const queue = slot.readPointer(), queueRange = Process.findRangeByAddress(queue);
  if (queue.isNull() || queue.toString() !== EXPECTED_QUEUE || !queueRange?.protection.includes('r')) {
   send({event:'blocked',reason:'queue pointer mismatch'}); return;
  }
  const mask = ptr('0x0000000ffffffff8');
  if (!queue.readPointer().strip().and(mask).equals(Serial.handle.strip().and(mask))) {
   send({event:'blocked',reason:'queue is not the observed serial dispatch queue class'}); return;
  }
  const client = clients[0].retain();
  const deadline = Date.now() + 1000;
  ObjC.schedule(queue, () => {
   try {
    if (Date.now() > deadline) { send({event:'blocked',reason:'queue dispatch expired'}); return; }
    client.acceptWasRequestedForTransferIdentifier_(ObjC.classes.NSString.stringWithString_(EXPECTED_NATIVE_ID));
    send({event:'native-callback-invoked',uiProof:UI_PROOF_ID});
   } catch(e) { send({event:'callback-error',error:String(e)}); }
   finally { client.release(); }
  });
 } catch(e) { send({event:'preflight-error',error:String(e)}); }
});
