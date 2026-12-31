export function createLayoutPublisher({getLayout,getBaseline,applyLayout,toast}){
  const $=id=>document.getElementById(id),publish=$('publishLayout'),load=$('loadPublished'),restore=$('restorePublished'),status=$('publishStatus'),versionCount=$('serverLayoutVersion');
  let version=0,published=null,canPublish=false,canRestore=false,busy=false,available=false;
  function showServerVersion(data){if(!versionCount)return;versionCount.textContent=`서버 ${data.version}번`;versionCount.title=data.updatedAt?`서버 저장: ${new Date(data.updatedAt).toLocaleString('ko-KR')}`:'아직 배포된 배치가 없습니다.';}
  function showUnverifiedVersion(){if(versionCount){versionCount.textContent='서버 확인 필요';versionCount.title='저장 응답과 서버 배치를 다시 확인해 주세요.';}}
  const same=()=>published&&JSON.stringify(getLayout())===JSON.stringify(published);
  function render(message){publish.disabled=busy||!available||!canPublish;load.disabled=busy||!available;restore.disabled=busy||!available||!canPublish||!canRestore;status.textContent=message||(!available?'서버 연결을 확인해 주세요.':canPublish?(same()?`배포 완료 · 버전 ${version}`:`편집 중 · ‘현재배치 배포’를 눌러 적용하세요. (버전 ${version})`):'배포는 관리자 계정에서 할 수 있습니다.');}
  async function read(){
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
    try{
      const response=await fetch('/api/layout',{cache:'no-store',credentials:'same-origin',signal:controller.signal});
      if(!response.ok)throw Error('배포된 배치를 확인하지 못했습니다. 임시 편집은 계속할 수 있습니다.');
      return await response.json();
    }finally{clearTimeout(timer);}
  }
  // Start the D1 read while the static floor plan is downloading. The first
  // render still uses the exact published layout, but no longer waits for two
  // sequential network round trips.
  function preload(){return read().then(data=>({data}),error=>({error}));}
  function accept(data){version=data.version;published=data.layout||getBaseline();canPublish=data.canPublish;canRestore=data.canRestore;available=true;}
  async function initialize(prefetched){try{const result=prefetched?await prefetched:{data:await read()};if(result.error)throw result.error;const data=result.data;accept(data);showServerVersion(data);render();return published;}catch(error){showUnverifiedVersion();render(error.message);return null;}}
  async function write(action){
    if(busy||!canPublish)return;
    let postAccepted=false;
    busy=true;render(action==='restore'?'이전 배치를 복원·배포하고 있습니다…':'현재배치를 배포하고 있습니다…');
    try{
      const submitted=structuredClone(getLayout());
      const response=await fetch('/api/layout',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,expectedVersion:version,layout:submitted,baseline:getBaseline()})});
      const data=await response.json();if(!response.ok)throw Error(data.error||'배포하지 못했습니다.');
      postAccepted=true;
      // Keep the draft even if the follow-up read fails. A successful POST has
      // already incremented the server version at this point.
      accept(data);
      let verified;
      try{verified=await read();}catch{throw Error(`배포 응답은 받았지만 서버 재확인에 실패했습니다. 배치 버전 ${version}을 다시 확인해 주세요.`);}
      accept(verified);
      if(verified.version!==data.version||JSON.stringify(verified.layout)!==JSON.stringify(data.layout))throw Error('배포 응답과 서버에 저장된 배치가 다릅니다. 현재 편집본을 보관하고 배포 상태를 확인해 주세요.');
      showServerVersion(verified);
      // Adopt server compatibility changes only when the user has not edited
      // the scene while the save was in flight. Keep newer work as a draft.
      if(JSON.stringify(getLayout())===JSON.stringify(submitted))applyLayout(verified.layout);
      try{localStorage.setItem('library-space-plan2-v2',JSON.stringify({baseVersion:version,entities:getLayout().entities}));}catch{}
      toast(action==='restore'?'이전 배치를 복원·배포하고 서버에서 확인했습니다.':'현재배치를 서버에서 다시 확인했습니다. 다른 브라우저에도 적용됩니다.');
      render(same()?`서버 저장 확인 · 버전 ${version} · ${new Date(verified.updatedAt).toLocaleString('ko-KR')}`:'서버 저장은 확인되었습니다. 배포 중 추가로 수정한 내용은 다시 배포해 주세요.');
    }catch(error){if(postAccepted)showUnverifiedVersion();toast(error.message);render(error.message);}finally{busy=false;publish.disabled=!available||!canPublish;load.disabled=!available;restore.disabled=!available||!canPublish||!canRestore;}
  }
  publish.addEventListener('click',()=>write('publish'));
  restore.addEventListener('click',()=>{if(confirm('이전 배치로 복원하고 모든 접속자에게 배포할까요?'))write('restore');});
  load.addEventListener('click',async()=>{if(busy)return;if(!same()&&!confirm('임시 편집 대신 배포된 배치를 불러올까요?'))return;busy=true;render('배포된 배치를 불러오고 있습니다…');try{const data=await read();accept(data);showServerVersion(data);applyLayout(published);toast('배포된 배치를 불러왔습니다.');}catch(error){toast(error.message);}finally{busy=false;render();}});
  window.addEventListener('focus',async()=>{if(busy||!available)return;const clean=same();try{const data=await read();showServerVersion(data);if(data.version!==version){if(clean){accept(data);applyLayout(published);render();}else render('새 배치가 배포되었습니다. 임시 편집을 보관하려면 먼저 배치 파일을 저장한 후, 배포된 배치를 불러오세요.');}}catch{}});
  return {get version(){return version;},get canPublish(){return canPublish;},initialize,preload,markChanged(){if(!busy)render();}};
}
