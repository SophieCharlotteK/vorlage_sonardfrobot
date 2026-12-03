/* Run with Node.js >= 18: node tests/test_logic.cjs
 * Test the real application script with simulated DOM / network APIs.
 * This does not launch mobile browsers, native apps, or Bluetooth.
 */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { webcrypto } = require('node:crypto');
const root = path.resolve(__dirname, '..');
const config = JSON.parse(fs.readFileSync(path.join(root, 'projects.json')));
const project = config.projects[0];
const raw = fs.readFileSync(path.join(root, project.hex));
const code = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const prefix = 'microbithex://?data:application/x-microbit-hex;base64,';

/** Small DOM stand-in supporting the properties used by app.js. */
class Element {
  constructor() { this.attrs = new Map(); this.events = {}; this.hidden=false; this.children=[]; this.textContent=''; this.dataset={}; this.classList={toggle(){}}; }
  setAttribute(k,v) {this.attrs.set(k,String(v));}
  getAttribute(k) {return this.attrs.get(k)??null;}
  hasAttribute(k) {return this.attrs.has(k);}
  removeAttribute(k) {this.attrs.delete(k);}
  set href(v) {this.setAttribute('href',v);}
  get href() {return this.getAttribute('href');}
  set download(v) {this.setAttribute('download',v);}
  replaceChildren(...v) {this.children=v;}
  addEventListener(k,f) {this.events[k]=f;}
  focus(){} select(){}
}

/** Run app.js for a device, then wait for its asynchronous initialization. */
async function simulate({ua, platform='Linux', touch=0, failed=false, query='', clipboard=true}) {
  const elements=new Map();
  const buttons=['ios','android','desktop'].map(p=>{const b=new Element();b.dataset.platform=p;return b;});
  const $=id=>{if(!elements.has(id))elements.set(id,new Element());return elements.get(id);};
  let copied=null;
  const document={getElementById:$,querySelectorAll:()=>buttons,createElement:()=>new Element(),createTextNode:s=>s};
  const navigator={userAgent:ua,platform,maxTouchPoints:touch};
  if(clipboard) navigator.clipboard={writeText:async text=>{copied=text;}};
  const fetch=async name=>{
    if(name==='projects.json')return {ok:true,json:async()=>config};
    if(failed)return {ok:false,status:404};
    assert.equal(name,project.hex);
    return {ok:true,arrayBuffer:async()=>raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength)};
  };
  vm.runInNewContext(code,{document,navigator,fetch,location:{search:query,protocol:'https:'},URLSearchParams,Uint8Array,btoa:s=>Buffer.from(s,'binary').toString('base64'),crypto:webcrypto,window:{crypto:webcrypto},console:{warn(){}}});
  // Wait for config fetch and optional async SHA-256 calculation.
  for(let i=0;i<100;i++){if($('primary').href)break;await new Promise(r=>setTimeout(r,5));}
  return {$,buttons,getCopied:()=>copied};
}

(async()=>{
  const android=await simulate({ua:'Mozilla/5.0 (Linux; Android 14)'});
  assert.equal(android.$('primary').href,project.hex);
  assert.equal(android.$('primary').getAttribute('download'),project.filename);
  assert.equal(android.buttons[1].getAttribute('aria-pressed'),'true');
  console.log('PASS Android detection and download configuration');
  const ios=await simulate({ua:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)'});
  assert.ok(ios.$('primary').href.startsWith(prefix));
  assert.deepEqual(Buffer.from(ios.$('primary').href.slice(prefix.length),'base64'),raw);
  assert.equal(ios.$('download').hidden,false);
  assert.equal(ios.$('browser').href,project.editorUrl);
  assert.equal(ios.$('primary').hasAttribute('download'),false);
  ios.buttons[2].events.click();
  assert.equal(ios.$('primary').href,project.editorUrl);
  ios.buttons[0].events.click();
  assert.ok(ios.$('primary').href.startsWith(prefix));
  console.log('PASS iOS deep-link roundtrip (byte exact), fallbacks and manual switching');
  const ipad=await simulate({ua:'Mozilla/5.0 (Macintosh; Intel Mac OS X)',platform:'MacIntel',touch:5});
  assert.equal(ipad.buttons[0].getAttribute('aria-pressed'),'true');
  console.log('PASS iPadOS desktop-user-agent detection');
  const failure=await simulate({ua:'iPhone',failed:true});
  assert.equal(failure.$('primary').href,project.hex);
  assert.equal(failure.$('primary').getAttribute('download'),project.filename);
  assert.ok(failure.$('primary-note').textContent.includes('nicht verfügbar'));
  console.log('PASS iOS failed prefetch uses file fallback');
  const pc=await simulate({ua:'Desktop',query:'?projekt=missing'});
  assert.equal(pc.$('primary').href,project.editorUrl);
  assert.equal(pc.$('primary').children[0], 'In MakeCode öffnen (Browser, nicht App)');
  assert.ok(fs.readFileSync(path.join(root,'index.html'),'utf8').includes('In MakeCode öffnen (Browser, nicht App)'));
  assert.ok(pc.$('primary-note').textContent.includes('nicht die micro:bit-App'));
  console.log('PASS browser label explicitly distinguishes native app');
  assert.ok(pc.$('status').textContent.includes('nicht gefunden'));
  await pc.$('copy').events.click();
  assert.equal(pc.getCopied(),project.shareUrl);
  const noClip=await simulate({ua:'Desktop',clipboard:false});
  await noClip.$('copy').events.click();
  assert.equal(noClip.$('copy-fallback').hidden,false);
  assert.equal(noClip.$('copy-fallback').value,project.shareUrl);
  await android.$('copy-option').events.click();
  assert.equal(android.getCopied(),project.shareUrl);
  assert.equal(android.$('copy-option-status').hidden,false);
  assert.ok(android.$('copy-option-status').textContent.includes('kopiert'));
  assert.ok(android.$('option-one-title').textContent.includes('HEX-Datei'));
  await noClip.$('copy-option').events.click();
  assert.equal(noClip.$('copy-option-fallback').hidden,false);
  assert.equal(noClip.$('copy-option-fallback').value,project.shareUrl);
  assert.equal(noClip.$('copy-option-status').hidden,false);
  console.log('PASS project fallback and both copy buttons, including manual copy fallback');
  console.log(`Deep-link length: ${ios.$('primary').href.length} characters`);
})().catch(err=>{console.error(err);process.exitCode=1;});
