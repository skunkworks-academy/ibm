'use strict';

// Deterministic protocol test, independent of Chromium/network. Browser enforcement
// of the sandbox is tested separately in defender-activity.cjs.
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const origin = 'https://ibm.skunkworksacademy.com';
const collectorOrigin = 'https://skunkworks-dp101-analytics.vercel.app';
const key = 'ska:dp101:analytics:v1';
const courseKey = 'ska:dp101:v1:network';
const stream = 'G-NWBW8HWEDR';

function element() {
  const listeners = new Map();
  return {
    hidden:false, style:{}, dataset:{}, attributes:{}, removed:false,
    addEventListener(name, fn, options) { listeners.set(name,[...(listeners.get(name)||[]),{fn,once:options?.once}]); },
    removeEventListener(name, fn) { listeners.set(name,(listeners.get(name)||[]).filter(l=>l.fn!==fn)); },
    emit(name, event = {}) { for (const l of [...(listeners.get(name)||[])]) { if (l.once) this.removeEventListener(name,l.fn); l.fn(event); } },
    setAttribute(name, value) { this.attributes[name] = value; },
    remove() { this.removed = true; }, focus() {}
  };
}

function run(directory) {
  const parentCode = fs.readFileSync(path.join(directory, 'activity.js'),'utf8');
  const html = fs.readFileSync(path.join(directory,'activity-frame.htm'),'utf8');
  // This is a literal fixture contract, not an HTML sanitizer. Check the exact
  // bootstrap markers and hash its bytes without an HTML-filtering regex.
  const start = html.indexOf('<script>');
  const end = html.indexOf('</script>',start+8);
  assert.ok(start >= 0 && end > start+8,'Expected the single inline bootstrap');
  assert.equal(html.indexOf('<script>',start+8),-1);
  const script = html.slice(start+8,end);
  assert.ok(html.includes("'sha256-"+createHash('sha256').update(script).digest('base64')+"'"));
  function fixture(choice) {
    const storage = new Map([[courseKey,'PRIVATE_RECEIPT']]);
    if (choice) storage.set(key, JSON.stringify(choice));
    const cookieJar = new Map([['learner','PRIVATE_COOKIE']]);
    const pending = [];
    const ports = [];
    class MessageChannel {
      constructor() {
        const makePort = () => ({
          closed:false,
          close() { this.closed = true; },
          postMessage(data) {
            const packet = structuredClone(data);
            pending.push(() => {
              if (!this.closed && !this.peer.closed) this.peer.onmessage?.({data:packet});
            });
          }
        });
        this.port1=makePort(); this.port2=makePort();
        this.port1.peer=this.port2; this.port2.peer=this.port1;
        ports.push(this.port1);
      }
    }
    const root = element(), panel = element(), allow = element(), deny = element();
    const status = element(), note = element(), summary = element();
    root.dataset.page = 'network';
    root.querySelector = selector => ({'#dp-privacy':panel,'#dp-note':note}[selector]);
    panel.querySelector = selector => ({'#dp-allow':allow,'#dp-deny':deny,'#dp-status':status,summary}[selector]);
    const frame = element();
    const parent = element();
    const child = element();
    let tag, appended = false;
    const cleanup = element();
    let created = 0, cleanupAppended = false;
    const document = {
      ...element(), querySelector:()=>root, referrer:origin+'/PRIVATE_REFERRER',
      title:'Network | SKA-DP-101', createElement:()=>created++===0 ? frame : cleanup,
      body:{append(f) { if (f===frame) appended=true; else {assert.equal(f,cleanup); cleanupAppended=true;} }},
      get cookie() { return [...cookieJar].map(([k,v])=>k+'='+v).join('; '); },
      set cookie(line) {
        const [pair] = line.split(';');
        const [name,value] = pair.split('=');
        if (line.includes('Max-Age=0;')) cookieJar.delete(name);
        else cookieJar.set(name,value);
      }
    };
    const childDocument = {createElement:()=>element(),head:{append(s) { tag=s; }}};
    const globals = Object.assign(parent,{
      document, location:{origin,pathname:'/storage-defender/network/'}, navigator:{},
      localStorage:{getItem:k=>storage.get(k) ?? null,setItem:(k,v)=>storage.set(k,String(v)),
        removeItem:k=>storage.delete(k)}, URL, MessageChannel, crypto:require('node:crypto').webcrypto,
      setTimeout:()=>1, clearTimeout:()=>{}
    });
    globals.window=globals; globals.top=globals;
    child.window=child; child.self=child; child.parent=parent; child.origin=collectorOrigin;
    child.location={pathname:'/storage-defender/activity-frame.htm',search:'',hash:''};
    child.document=childDocument;
    // Model the transfer only; the browser tests verify actual cross-origin enforcement.
    frame.contentWindow = {
      postMessage(data,target,transfer) {
        assert.equal(data,'dp101:connect'); assert.equal(target,collectorOrigin); assert.equal(transfer.length,1);
        child.emit('message',{data,origin,source:parent,ports:transfer});
      }
    };
    vm.runInNewContext(script, child);
    vm.runInNewContext(parentCode, globals);
    return {
      root, allow, deny, frame, parent, child, storage, cookieJar, ports,
      appended:()=>appended, tag:()=>tag, cleanupAppended:()=>cleanupAppended,cleanup,
      loadFrame:()=>frame.emit('load',{currentTarget:frame}),
      drain() { while(pending.length) pending.shift()(); }
    };
  }
  const f=fixture();
  assert.equal(f.appended(),false);
  assert.equal(f.cookieJar.has('skadp101_client'),false);
  f.allow.emit('click');
  assert.equal(f.frame.attributes.sandbox,'allow-scripts allow-same-origin');
  assert.equal(f.frame.src,collectorOrigin+'/storage-defender/activity-frame.htm');
  // Invalid source or origin must not initialise the tag.
  f.child.emit('message',{source:{},origin,data:'dp101:connect',ports:[{}]});
  f.child.emit('message',{source:f.parent,origin:'https://other.example',data:'dp101:connect',ports:[{}]});
  assert.equal(f.tag(),undefined);
  f.loadFrame();
  assert.equal(f.tag().src,'https://www.googletagmanager.com/gtm.js?id=GTM-N9K723H8');
  assert.equal(f.tag().referrerPolicy,'no-referrer');
  assert.equal(f.child.dataLayer.length,0);
  f.parent.emit('message',{data:'tag-ready'});
  assert.equal(f.child.dataLayer.length,0);
  f.tag().onload();
  f.drain();
  const queue=()=>JSON.parse(JSON.stringify(f.child.dataLayer.map(item=>item.event ? item : Array.from(item))));
  const initial=queue();
  assert.deepEqual(initial.map(item=>item.event || item[0]),['consent','gtm.js','js','config','event','event']);
  assert.equal(initial[3][1],stream);
  assert.equal(initial[3][2].page_location,origin+'/storage-defender/network/');
  assert.equal(initial[3][2].page_referrer,origin+'/');
  assert.equal(initial[3][2].client_id,f.cookieJar.get('skadp101_client'));
  assert.equal(initial[0][2].ad_storage,'denied');
  assert.ok(!JSON.stringify(initial).includes('PRIVATE_'));
  f.root.emit('dp:lab_attempt',{detail:'PRIVATE_INPUT'});
  f.drain();
  assert.deepEqual(queue().at(-1),['event','dp101_lab_attempt',{send_to:stream,course_id:'SKA-DP-101',course_page:'network'}]);
  f.deny.emit('click');
  assert.equal(f.frame.removed,true);
  assert.equal(f.ports[0].closed,true);
  assert.equal(f.cleanupAppended(),true);
  assert.equal(f.cleanup.src,collectorOrigin+'/storage-defender/activity-clear.htm');
  assert.equal(f.cookieJar.has('skadp101_client'),false);
  assert.equal(f.cookieJar.get('learner'),'PRIVATE_COOKIE');
  assert.equal(f.storage.get(courseKey),'PRIVATE_RECEIPT');
  const count=queue().length;
  f.root.emit('dp:lab_pass');
  f.drain();
  assert.equal(queue().length,count);

  // Simulate withdrawal saved in another tab before its storage notification arrives.
  const pending=fixture({allowed:true,until:Date.now()+60000});
  pending.loadFrame();
  pending.storage.delete(key);
  pending.tag().onload();
  pending.drain();
  assert.equal(pending.frame.removed,true);
  assert.equal(pending.child.dataLayer.length,0);
  assert.equal(pending.cookieJar.has('skadp101_client'),false);

  const expired=fixture({allowed:true,until:Date.now()-1});
  assert.equal(expired.appended(),false);
  assert.equal(expired.cookieJar.has('skadp101_client'),false);
  console.log('PASS DP-101 bridge protocol, CSP hash, parent-only consent check, event scope and withdrawal');
}

module.exports=run;
if (require.main===module) run(process.argv[2] || path.join(__dirname,'../storage-defender'));
