import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile, readdir, mkdir, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

const main = 'https://www.nebookator.com';
const pages = 'https://topfeel2000-debug.github.io';
const prefix = process.env.PAGES_BASE_PATH || '/nebook-cator/';
assert.match(prefix, /^\/(?:[\w-]+\/)*$/);
const input = 'pages', output = 'dist-pages';
const files = (await readdir(input)).filter(file =>
  /^[\w-]+\.(?:html|css|js|json|svg)$/.test(file) && file !== 'assets.json');
const assets = JSON.parse(await readFile(join(input,'assets.json'),'utf8'));
const names = new Set([...files,...Object.keys(assets)]);
const api = new Set(['book-location-data','layout','ai-navigator','voice-guide','voice-speech','usage']);
const external = new Set(['admin','demo','demo2','whitepaper','yuaxcampus']);

// Keep visitor source identical to the production files. Only resolve host-
// dependent paths when publishing to the project subdirectory.
function adapt(name, source) {
  if (name.endsWith('.json') || name.endsWith('.svg')) return source;
  let out = source.replace(/(["'\x60])\/(?!\/)([a-zA-Z0-9._/-]+)(?=["'\x60?])/g, (_,q,path)=>{
    if (path.startsWith('api/') && api.has(path.slice(4))) return q+main+'/api/pages/'+path.slice(4);
    if (external.has(path)) return q+main+'/'+path;
    if (names.has(path) || path==='human-rights-panorama/') return q+prefix+path;
    throw Error('Unmapped production path in '+name+': '+path);
  });
  if (name.endsWith('.html')) out=out.replaceAll('href="/"','href="'+prefix+'"');
  if (name==='plan2-meshes.js') {
    // Published layouts can contain an absolute image path stored in D1.
    const original="e.image||'"+prefix+"law-library-vertical-sign.png'";
    assert.ok(out.includes(original));
    out=out.replace(original,"e.image === '/law-library-vertical-sign.png' ? '"+prefix+"law-library-vertical-sign.png' : ("+original+")");
  }
  if (name==='layout-publisher.js' || name==='usage-counter.js') {
    out=out.replaceAll("credentials:'same-origin'","credentials:'omit'");
  }
  return out;
}

async function checkedFetch(url, init={}) {
  for(let attempt=1;attempt<=3;attempt++) {
    try {
      const res=await fetch(url,{...init,redirect:'error',signal:AbortSignal.timeout(60000)});
      if (res.ok || res.status<500 && res.status!==429 || attempt===3) return res;
      await res.body?.cancel();
    } catch (error) {
      if (attempt===3) throw new Error('Could not load '+url,{cause:error});
    }
    await delay(1000*attempt);
  }
}

async function checkServer() {
  const endpoint=main+'/api/pages/';
  const get = async path=>{
    const res=await checkedFetch(endpoint+path,{headers:{Origin:pages}});
    assert.equal(res.status,200,'GET '+path+' returned '+res.status);
    assert.equal(res.headers.get('access-control-allow-origin'),pages,'CORS '+path);
    return res;
  };
  const plan=await (await get('layout')).json();
  assert.ok(plan.layout?.entities?.length>0 && !plan.canPublish);
  console.log('Published layout',plan.version,plan.layout.entities.length,'entities');
  const books=await get('book-location-data?stream=1');
  assert.match(books.headers.get('content-type'),/application\/x-ndjson/);
  const expected=Number(books.headers.get('x-book-count'));
  let total=0, tail='';
  for await (const part of books.body.pipeThrough(new TextDecoderStream())) {
    tail+=part;
    const lines=tail.split('\n');
    tail=lines.pop();
    for (const line of lines) total+=JSON.parse(line).length;
  }
  assert.equal(tail.trim(),'');
  assert.ok(expected>5 && total===expected, 'Incomplete live catalogue');
  console.log('Verified',total,'catalogue records');
  for (const name of ['ai-navigator','voice-guide','voice-speech','usage']){
    const check=await checkedFetch(endpoint+name,{method:'OPTIONS',headers:{
      Origin:pages,'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'content-type'
    }});
    assert.ok(check.ok,'OPTIONS '+name+' returned '+check.status);
    assert.equal(check.headers.get('access-control-allow-origin'),pages);
    assert.equal(check.headers.get('access-control-allow-credentials'),null);
    assert.match(check.headers.get('access-control-allow-methods'),/POST/);
    assert.match(check.headers.get('access-control-allow-headers'),/content-type/i);
  }
  console.log('Public search, speech and usage preflights passed.');
  // Verify real, anonymous POST handling as well as preflights. Empty requests
  // must stop at input validation, before any model or speech generation.
  const post=async (name,body)=>{
    const response=await fetch(endpoint+name,{
      method:'POST',redirect:'error',signal:AbortSignal.timeout(20000),
      headers:{Origin:pages,'Content-Type':'application/json'},
      body:JSON.stringify(body)
    });
    assert.equal(response.headers.get('access-control-allow-origin'),pages,'POST origin '+name);
    assert.equal(response.headers.get('access-control-allow-credentials'),null);
    return response;
  };
  const command=await post('voice-guide',{utterance:'북퀘스트에서 민법 찾아줘',tab:'catalog',language:'ko'});
  assert.equal(command.status,200);
  const result=await command.json();
  assert.equal(result.action,'catalog_search');
  assert.equal(result.query,'민법');
  for(const action of ['ai-navigator','voice-speech']){
    const invalid=await post(action,{});
    assert.equal(invalid.status,400,'Input validation for '+action+' returned '+invalid.status);
    await invalid.body?.cancel();
  }
  console.log('Verified visitor POST responses for catalogue voice commands, research and speech validation.');
}

async function copyAsset([file,hash]) {
  assert.match(file,/^[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*(?:\.[a-zA-Z0-9]+)+$/);
  let data;
  if (process.env.NEBOOKATOR_PUBLIC_DIR) {
    data=await readFile(join(process.env.NEBOOKATOR_PUBLIC_DIR,file));
  } else {
    const res=await checkedFetch(main+'/'+file);
    assert.ok(res.ok,file+' returned '+res.status);
    data=new Uint8Array(await res.arrayBuffer());
  }
  assert.equal(createHash('sha256').update(data).digest('hex'),hash,'Production asset changed: '+file);
  const dest=join(output,file);
  await mkdir(dirname(dest),{recursive:true});
  await writeFile(dest,data);
}

await rm(output,{recursive:true,force:true});
await mkdir(output,{recursive:true});
if (!process.env.NEBOOKATOR_PUBLIC_DIR) await checkServer();
for (const file of files) {
  const source=await readFile(join(input,file),'utf8');
  await writeFile(join(output,file),adapt(file,source));
}
const queue=Object.entries(assets);
await Promise.all(Array.from({length:6},async ()=>{
  while(queue.length) await copyAsset(queue.shift());
}));
await writeFile(join(output,'.nojekyll'),'');
console.log('Published client files:',files.length,'Verified public assets:',Object.keys(assets).length);
