// Deliberately independent of the search and 3D render loops. Reports contain
// counters, a rotating random browser key and, only on route start, catalogue metadata.
const opt = 'nb-stats-disabled';
const key = 'nb-browser-v1';
const forced = navigator.doNotTrack==='1' || navigator.globalPrivacyControl===true;
let fallback, disabled=forced || navigator.webdriver;
try { disabled ||= localStorage.getItem(opt)==='yes'; } catch { disabled=true; }
function browserKey() {
  if (fallback && fallback.expires>Date.now()) return fallback.id;
  try {
    const record = JSON.parse(localStorage.getItem(key) || 'null');
    if (record?.expires>Date.now() && typeof record.id==='string') fallback=record;
  } catch {}
  if (!fallback || fallback.expires<=Date.now()) {
    fallback={id:crypto.randomUUID(),expires:Date.now()+180*86400000};
    try { localStorage.setItem(key,JSON.stringify(fallback)); } catch {}
  }
  return fallback.id;
}

let visible=false, last=0, activity=0;
const idleAfter=300000;
function report(event,book) {
  if(disabled || !visible) return;
  try {
    const now=performance.now();
    const ms=Math.max(0,Math.min(90000,Math.round(Math.min(now,activity+idleAfter)-last)));
    last=now;
    const lang=document.documentElement.lang.split('-')[0];
    const data={event,ms,browser:browserKey(),lang:['ko','en','zh'].includes(lang)?lang:'ko'};
    if(event==='start' && book){
      data.reg=String(book.reg || '').slice(0,32);
      data.title=String(book.title || '').slice(0,180);
    }
    fetch('/api/usage',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},
      keepalive:true,cache:'no-store',body:JSON.stringify(data)}).catch(()=>{});
  } catch {} // Optional metrics must never interrupt the navigator.
}
function openPage(){
  if (visible || document.visibilityState!=='visible' || disabled) return;
  visible=true;
  last=activity=performance.now();
  report('visit');
}
function closePage(){
  if(!visible)return;
  if(performance.now()-activity<idleAfter) report('pulse');
  visible=false;
}
function wake(){
  if(!visible || disabled)return;
  const now=performance.now();
  if(now-activity>=idleAfter){ last=now; activity=now; report('visit'); }
  activity=now;
}
for(const type of ['pointerdown','keydown','wheel','touchstart'])window.addEventListener(type,wake,{passive:true,capture:true});
document.addEventListener('visibilitychange',()=>document.hidden ? closePage() : openPage());
window.addEventListener('pagehide',closePage);
window.addEventListener('pageshow',openPage);
setInterval(()=>{if(visible && performance.now()-activity<idleAfter)report('pulse');},45000);
window.addEventListener('nebookator-language-change',()=>{if(visible)report('pulse');});
window.addEventListener('nebookator:usage',({detail})=>{
  if(!detail || !['quest','research','start','arrival'].includes(detail.event))return;
  wake();
  report(detail.event,detail.book);
});
window.addEventListener('storage',event=>{
  if(event.key===key)fallback=null;
  if(event.key===opt && !forced){disabled=event.newValue==='yes'; disabled ? (visible=false) : openPage();}
});
openPage();

// An unobtrusive choice next to the other visitor preferences.
const trigger=document.getElementById('usageChoice');
const dialog=document.getElementById('usageInfo');
const toggle=document.getElementById('allowUsage');
const labels={
  ko:['이용 정보 설정','통계에 참여하면 이 브라우저에 180일간 임의 번호를 둡니다. 방문과 활동 시간, 접속 국가, 화면 언어, 검색·길찾기 횟수를 집계합니다. 도서별 길찾기 순위는 브라우저 번호와 분리합니다. 이용통계에는 검색어와 IP 주소를 저장하지 않습니다.','이 브라우저의 이용통계 참여','닫기'],
  en:['Usage preferences','A random browser ID lasts 180 days. We count visits, active time, country, display language, searches and directions. Book rankings are separate from browser IDs. Usage statistics do not store IP addresses or search terms.','Include this browser in statistics','Close'],
  zh:['使用信息设置','本浏览器的随机编号保留180天。统计访问、活跃时间、所在国家或地区、界面语言、搜索和导航次数。图书排名与浏览器编号分开。使用统计不保存搜索词和IP地址。','允许本浏览器参与使用统计','关闭']
};
function translate() {
  const words=labels[document.documentElement.lang.split('-')[0]] || labels.ko;
  trigger.title=words[0]; trigger.setAttribute('aria-label',words[0]);
  dialog.querySelectorAll('[data-word]').forEach(el=>{el.textContent=words[el.dataset.word];});
}
window.addEventListener('nebookator-language-change',translate);
translate();
trigger.onclick=()=>{toggle.checked=!disabled;toggle.disabled=forced;dialog.showModal();};
toggle.onchange=()=>{
  disabled=!toggle.checked;
  try {
    if(disabled){localStorage.setItem(opt,'yes');localStorage.removeItem(key);fallback=null;visible=false;}
    else { localStorage.removeItem(opt);openPage(); }
  } catch {disabled=true;toggle.checked=false;}
};
