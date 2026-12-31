import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {bookBatches} from '../dist-pages/book-location-loader.js';
import {makeQuery,createBookIndex} from '../dist-pages/book-search.js';

const read=file=>readFileSync(join('dist-pages',file),'utf8');
const prefix=process.env.PAGES_BASE_PATH || '/nebook-cator/';
const main='https://www.nebookator.com';
const html=read('index.html');

test('serve the visitor app in the repository path, with no iframe or sample shell',()=>{
  assert.match(html,/<title>네북케이터 · 법학자료실<\/title>/);
  assert.match(html,/sidebar-collapsed" data-initial-view="free"/);
  for(const id of ['bookSearch','bookSearchReg','aiTopic','usageChoice','worldSidebar','navigateBook','capture']) {
    assert.ok(html.includes('id="'+id+'"'),id);
  }
  for(const path of ['/admin','/demo','/demo2']) assert.ok(html.includes('href="'+main+path+'"'));
  assert.ok(html.includes('href="'+prefix+'"'));
  assert.doesNotMatch(html,/iframe|main\.tsx|http-equiv="refresh"|Supabase|Browse sample books/i);
  for(const filename of ['admin1.html','admin-workspace.js','admin-workspace.css','main.tsx','.env','assets.json']){
    assert.equal(existsSync('dist-pages/'+filename),false);
  }
});

test('Page styles, modules, textures, worker and panorama files resolve under the Pages base',()=>{
  const urls = new Set();
  const files = readdirSync('dist-pages',{recursive:true}).filter(n=>/\.(?:html|css|js)$/.test(n));
  for(const file of files){
    const code=read(file);
    for(const [,path] of code.matchAll(/(?:from\s*|(?:import|new URL)\(\s*)['"](\.[^'"]+)['"]/g)){
      assert.ok(existsSync(join('dist-pages',dirname(file),path.split('?')[0])),file+' -> '+path);
    }
    if(file.startsWith('vendor/')) continue;
    for(const [,path] of code.matchAll(/(?:src|href)="([^"#]+)"/g)) {
      if(!path || /^(https?:|data:)/.test(path)) continue;
      urls.add(path.split('?')[0]);
    }
    for(const [,path] of code.matchAll(/['"](\/nebook-cator\/[^"'?]+)(?:\?[^"']*)?['"]/g)) urls.add(path);
    assert.doesNotMatch(code,/['"]\/api\//);
  }
  for(const url of urls){
    if (url.startsWith('/')) assert.ok(url.startsWith(prefix),url);
    const path=url.startsWith('/') ? url.slice(prefix.length) : url;
    assert.ok(existsSync(join('dist-pages',path)),url);
  }
  const tour=read('human-rights-tour.js');
  assert.ok(tour.includes(prefix+'human-rights-panorama/'));
  const photos=new Set(tour.match(/CAM_\d{14}_\d{4}_D\.webp/g));
  assert.equal(photos.size,65);
  for (const name of photos) for (const file of [name,name.replace('.webp','_preview.webp')]) {
    assert.ok(existsSync('dist-pages/human-rights-panorama/'+file),file);
  }
  for (const model of ['Soldier','SoldierFeet','human-rights-floor-plant']) {
    const data=readFileSync('dist-pages/models/'+model+'.glb');
    assert.equal(data.toString('ascii',0,4),'glTF');
    assert.equal(data.readUInt32LE(8),data.length);
  }
});

test('all six anonymous services point to the main library; count a streamed book batch', async()=>{
  for (const [file,action] of [['usage-counter','usage'],['layout-publisher','layout'],
    ['book-location-loader','book-location-data'],['ai-navigator','ai-navigator'],
    ['character-radio','voice-guide'],['character-radio','voice-speech']]) {
    assert.ok(read(file+'.js').includes(main+'/api/pages/'+action),action);
  }
  const rows=[];
  for await (const batch of bookBatches('https://topfeel2000-debug.github.io/nebook-cator/',async url=>{
    assert.equal(url.href,main+'/api/pages/book-location-data?stream=1');
    return new Response('[{"title":"민법"}]\n',{headers:{'Content-Type':'application/x-ndjson','X-Book-Count':'1'}});
  })) rows.push(...batch);
  assert.deepEqual(rows,[{title:'민법'}]);
});

test('the fallback catalogue supports registration search and shelf placement',()=>{
  const books=JSON.parse(read('book-location-data.json'));
  assert.ok(books.length>50000);
  const index=createBookIndex();
  const selected=books.find(book=>book.shelfId && book.reg && book.tier && book.bay);
  index.add(books);
  index.search(makeQuery('',{reg:selected.reg}));
  assert.ok(index.result().regs.includes(selected.reg));
  index.search(makeQuery('민법',{}));
  assert.ok(index.result().count>0);
  const plan=JSON.parse(read('plan2-data.json'));
  assert.deepEqual([plan.grid.columns,plan.grid.rows],[69,52]);
  assert.ok(plan.entities.length>100);
});
