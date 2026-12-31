import { getMissionRecording } from './mission-recordings.js?v=20261201-v1';
import { createMissionPhrasePicker, missionPhrases } from './mission-phrases.js?v=20261207-target-callouts-v1';
import { createRadioStatic } from './radio-static.js?v=20261201-v1';
import { getLanguage } from './language.js?v=20261119-free-look-optional-v2';

const messages={
  ko:{ask:'알겠습니다. 찾으실 책이나 연구주제를 말씀해 주십시오.',search:q=>`수신 확인. “${q}” 관련 도서를 수색하겠습니다.`,found:(q,n)=>`수색 완료. “${q}” 검색 결과 ${n}권을 표시했습니다. 안내할 번호를 말씀해 주십시오.`,empty:q=>`보고드립니다. “${q}”의 검색 결과가 없습니다.`,number:'현재 표시된 검색 결과의 번호를 말씀해 주십시오.',unplaced:title=>`보고드립니다. ${title}의 소장 위치가 확인되지 않아 안내할 수 없습니다.`,unready:'해당 책의 위치를 확인할 수 없어 안내할 수 없습니다.',go:(n,title)=>`명령 확인. ${n}번, ${title} 서가로 안내하겠습니다.`,choose:'먼저 안내할 책을 선택해 주십시오.',selected:'명령 확인. 선택하신 책의 서가로 안내하겠습니다.',idle:'현재 이동 중인 경로가 없습니다.',pause:'명령 확인. 현 위치에서 대기하겠습니다.',resume:'명령 확인. 이동을 재개하겠습니다.',exit:'보고드립니다. 현재는 책이 있는 서가까지 안내할 수 있습니다. 계단을 내려가 건물 밖으로 나가는 경로는 아직 연결되지 않았습니다.',help:'찾으실 책이나 검색 결과 번호를 말씀해 주십시오.',unsupported:'이 브라우저는 음성 인식을 지원하지 않습니다. Chrome에서 시도해 주십시오.',listening:'무전 수신 중. 말씀해 주십시오.',receiving:q=>`수신 중: ${q}`,received:q=>`수신: ${q}`,noSpeech:'음성이 들리지 않았습니다. 다시 송신해 주십시오.',permission:'브라우저에서 마이크 사용을 허용해 주십시오.',lost:'무전 연결이 끊겼습니다. 다시 시도해 주십시오.',startError:'무전을 시작할 수 없습니다. 잠시 후 다시 시도해 주십시오.',error:'무전 연결을 확인해 주십시오.'},
  en:{ask:'Copy that. Which book or research topic should I search?',search:q=>`Copy that. Searching for “${q}”.`,found:(q,n)=>`Search complete. ${n} results for “${q}” are displayed. Give me a number to guide you.`,empty:q=>`Report: no results for “${q}”.`,number:'Give me a number from the visible results.',unplaced:title=>`Report: I cannot confirm the shelf location of ${title}.`,unready:'I cannot confirm the shelf location of that book.',go:(n,title)=>`Copy that. Guiding you to result ${n}, ${title}.`,choose:'Select a book first, please.',selected:'Copy that. Guiding you to the selected book.',idle:'There is no route in progress.',pause:'Copy that. Holding position.',resume:'Copy that. Resuming the route.',exit:'Report: I can guide you to book shelves. The route down the stairs and outside the building is not connected yet.',help:'Tell me a book title or a result number.',unsupported:'Speech recognition is unavailable in this browser. Try Chrome.',listening:'Radio open. Go ahead.',receiving:q=>`Receiving: ${q}`,received:q=>`Received: ${q}`,noSpeech:'I did not hear you. Try again.',permission:'Allow microphone access in your browser.',lost:'Radio connection lost. Try again.',startError:'Cannot start the radio. Try again shortly.',error:'Check the radio connection.'},
  zh:{ask:'收到。请说出书名或研究主题。',search:q=>`收到。正在查找“${q}”。`,found:(q,n)=>`检索完毕。“${q}”显示${n}条结果。请说出需要带路的编号。`,empty:q=>`报告：没有找到“${q}”的结果。`,number:'请说出当前结果中的编号。',unplaced:title=>`报告：无法确认《${title}》的馆藏位置。`,unready:'无法确认这本书的馆藏位置。',go:(n,title)=>`收到。正在带您前往第${n}项《${title}》的书架。`,choose:'请先选择一本书。',selected:'收到。正在带您前往所选图书的书架。',idle:'目前没有正在行进的路线。',pause:'收到。原地待命。',resume:'收到。继续前进。',exit:'报告：目前只能带您前往馆藏书架。下楼梯并离开建筑的路线尚未连接。',help:'请告诉我书名或搜索结果编号。',unsupported:'此浏览器不支持语音识别，请使用 Chrome。',listening:'无线电接通，请讲。',receiving:q=>`接收中：${q}`,received:q=>`已收到：${q}`,noSpeech:'没有听清，请再试一次。',permission:'请允许浏览器使用麦克风。',lost:'无线电连接中断，请重试。',startError:'无法启动无线电，请稍后重试。',error:'请检查无线电连接。'},
};

export function initCharacterRadio(getNavigator){
  const button=document.getElementById('capture'),caption=document.getElementById('voiceDialogue');
  if(!button||!caption)return;
  const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
  let recognition=null,listening=false,busy=false,speaking=false,sessionActive=false;
  let audio=null,speechSerial=0,sessionId=0,restartTimer=0;
  const radioStatic=createRadioStatic();
  let progressSpeech=false,arrivalStatic=false;
  const lang=()=>['ko','en','zh'].includes(getLanguage())?getLanguage():'ko';
  const phrase=(key,...args)=>{const value=messages[lang()][key];return typeof value==='function'?value(...args):value;};
  const tags={ko:'ko-KR',en:'en-US',zh:'zh-CN'};
  const stopAudio=()=>{
    radioStatic.stop();audio?.pause();if(audio?.src?.startsWith('blob:'))URL.revokeObjectURL(audio.src);audio=null;
    window.speechSynthesis?.cancel();
  };
  const scheduleListen=(delay=350)=>{
    if(!sessionActive||restartTimer)return;
    restartTimer=setTimeout(()=>{restartTimer=0;startListening();},delay);
  };
  const finishSpeech=serial=>{
    if(serial!==speechSerial)return;
    speaking=false;scheduleListen();
  };
  const fallbackSpeech=(message,language,serial,style='normal')=>{
    if(!window.speechSynthesis){finishSpeech(serial);return;}
    try{
      const utterance=new SpeechSynthesisUtterance(message);utterance.lang=tags[language];utterance.rate=style==='callout'?1.08:.98;utterance.pitch=style==='callout'?.94:.86;
      const voices=window.speechSynthesis.getVoices().filter(item=>item.lang.toLowerCase().startsWith(language));
      utterance.voice=voices.find(item=>/male|onyx|inj(o|u)n|daniel|yunxi/i.test(item.name))||voices[0]||null;
      utterance.onend=utterance.onerror=()=>finishSpeech(serial);
      window.speechSynthesis.speak(utterance);
    }catch{finishSpeech(serial);}
  };
  const say=(message,speak=true,{style='normal',language=lang(),valid=()=>true,crackle=false,progress=false}={})=>{
    caption.hidden=false;caption.textContent=message;
    const serial=++speechSerial;
    stopAudio();speaking=speak;progressSpeech=progress;
    if(!speak)return;
    let noisePlayed=false;
    const beforeSpeech=async()=>{
      if(serial!==speechSerial||!valid())return false;
      if(crackle&&!noisePlayed){noisePlayed=true;radioStatic.play(1);await new Promise(resolve=>setTimeout(resolve,180));}
      return serial===speechSerial&&valid();
    };
    const discard=()=>{if(serial===speechSerial){caption.hidden=true;finishSpeech(serial);}};
    const recording=style==='callout'?getMissionRecording(message,language):null;
    const voiceResponse=recording?fetch(recording,{cache:'force-cache'}):fetch('/api/voice-speech',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text:message,language,style})});
    voiceResponse
      .then(async response=>{if(!response.ok)throw Error('speech');return response.blob();})
      .then(async blob=>{
        if(serial!==speechSerial)return;
        if(!await beforeSpeech()){discard();return;}
        audio=new Audio(URL.createObjectURL(blob));
        audio.onended=()=>{URL.revokeObjectURL(audio.src);audio=null;finishSpeech(serial);};
        await audio.play();
      }).catch(async()=>{if(serial===speechSerial){stopAudio();if(await beforeSpeech())fallbackSpeech(message,language,serial,style);else discard();}});
  };
  const nextMissionPhrase=createMissionPhrasePicker();
  const sayMissionCallout=phase=>{
    const text=nextMissionPhrase(phase);
    if(phase==='start')arrivalStatic=Math.random()<.5;
    if(text)say(text,true,{style:'callout',language:'en',crackle:phase==='start'||phase==='arrival'&&arrivalStatic});
  };
  window.addEventListener('nebookator:route-progress-report',event=>{
    const {routeId,stage}=event.detail||{};
    const valid=()=>!!getNavigator()?.canReportRoute(routeId,stage)&&!sessionActive;
    if(!missionPhrases[stage]||sessionActive||speaking||busy||!valid())return;
    say(nextMissionPhrase(stage),true,{style:'callout',language:'en',valid,progress:true});
  });
  window.addEventListener('nebookator:route-report-stop',()=>{
    if(!progressSpeech)return;
    progressSpeech=false;speechSerial++;stopAudio();speaking=false;caption.hidden=true;
  });
  window.addEventListener('nebookator:mission-callout',event=>{
    const phase=event.detail?.phase;
    if(phase==='start'&&sessionActive){arrivalStatic=true;return;}
    if(phase==='arrival'&&sessionActive){const current=recognition;recognition=null;listening=false;current?.abort();}
    sayMissionCallout(phase);
  });
  const currentCards=()=>{
    const research=document.getElementById('aiNavigatorTab')?.getAttribute('aria-selected')==='true';
    return {research,cards:[...document.querySelectorAll(research?'#aiResults .ai-book-card':'#bookList .book-card')]};
  };
  async function execute(intent,token){
    const {research,cards}=currentCards(),navigator=getNavigator();
    if(intent.action==='catalog_search'||intent.action==='research_search'){
      if(!intent.query){say(phrase('ask'));return;}
      const ai=intent.action==='research_search';
      document.getElementById(ai?'aiNavigatorTab':'findBookTab')?.click();
      const input=document.getElementById(ai?'aiTopic':'bookSearch');
      input.value=intent.query;
      input.dispatchEvent(new Event('input',{bubbles:true}));
      if(ai){document.getElementById('aiSearch')?.click();say(phrase('search',intent.query));}
      else{
        await new Promise(resolve=>setTimeout(resolve,220));
        if(!sessionActive||token!==sessionId)return;
        const count=document.querySelectorAll('#bookList .book-card').length;
        say(count?phrase('found',intent.query,count):phrase('empty',intent.query));
      }
      return;
    }
    if(intent.action==='result'){
      const index=intent.index-1,card=cards[index];
      if(index<0||!card){say(phrase('number'));return;}
      const title=card.querySelector('strong')?.textContent||`${intent.index}번 책`;
      if(research){
        const reg=card.dataset.reg;
        if(!reg||!navigator?.startRecommendedRoute([reg])){say(phrase('unready'));return;}
      }else{
        card.click();
        const go=document.getElementById('navigateBook');
        if(go?.disabled){say(phrase('unplaced',title));return;}
        go.click();
      }
      if(navigator?.isNavigating?.())sayMissionCallout('start');else say(phrase('go',intent.index,title));return;
    }
    if(intent.action==='selected'){
      const go=document.getElementById('navigateBook');
      if(go?.disabled){say(phrase('choose'));return;}
      go.click();if(navigator?.isNavigating?.())sayMissionCallout('start');else say(phrase('selected'));return;
    }
    if(intent.action==='pause'||intent.action==='resume'){
      if(!navigator?.isNavigating()){say(phrase('idle'));return;}
      if(navigator.isPaused?.()!==(intent.action==='pause'))navigator.toggleMovementPause();
      say(phrase(intent.action));return;
    }
    if(intent.action==='exit'){
      say(phrase('exit'));return;
    }
    say(intent.reply||phrase('help'));
  }
  async function handle(utterance,token){
    if(busy)return;busy=true;
    say(phrase('received',utterance),false);
    try{
      const {research,cards}=currentCards();
      const response=await fetch('/api/voice-guide',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({utterance,language:lang(),tab:research?'research':'catalog',results:cards.slice(0,8).map(card=>card.querySelector('strong')?.textContent||'')})});
      const contentType=response.headers.get('content-type')||'';
      if(!contentType.includes('application/json'))throw Error(phrase('error'));
      const intent=await response.json();
      if(!sessionActive||token!==sessionId)return;
      if(!response.ok)throw Error(intent.error||phrase('error'));
      await execute(intent,token);
    }catch(error){if(sessionActive&&token===sessionId)say(error.message||phrase('error'));}
    finally{busy=false;scheduleListen();}
  }
  const activeTitle='짧게 누르면 화면 저장 · 길게 누르면 무전 종료';
  const idleTitle='짧게 누르면 화면 저장 · 길게 누르면 캐릭터와 무전';
  const stopSession=(keepCaption=false)=>{
    sessionActive=false;sessionId++;
    clearTimeout(restartTimer);restartTimer=0;
    const current=recognition;recognition=null;listening=false;
    current?.abort();
    speechSerial++;stopAudio();speaking=false;
    button.setAttribute('aria-pressed','false');button.title=idleTitle;
    button.setAttribute('aria-label',idleTitle);
    if(!keepCaption)caption.hidden=true;
  };
  function startListening(){
    if(!sessionActive||recognition||busy||speaking)return;
    const token=sessionId,current=new Recognition();
    let heard=false;
    recognition=current;current.lang=tags[lang()];current.interimResults=true;current.continuous=false;
    current.onstart=()=>{
      if(token!==sessionId)return;
      listening=true;say(phrase('listening'),false);
    };
    current.onresult=event=>{
      if(token!==sessionId)return;
      const result=event.results[event.resultIndex];if(!result)return;
      const spoken=result[0]?.transcript?.trim();if(!spoken)return;
      if(result.isFinal&&!heard){heard=true;current.stop();handle(spoken,token);}
      else if(!heard)say(phrase('receiving',spoken),false);
    };
    current.onerror=event=>{
      if(token!==sessionId)return;
      if(event.error==='no-speech')say(phrase('noSpeech'),false);
      else if(event.error==='not-allowed'||event.error==='service-not-allowed'){
        stopSession(true);say(phrase('permission'),false);
      }
      else say(phrase('lost'),false);
    };
    current.onend=()=>{
      if(token!==sessionId||recognition!==current)return;
      recognition=null;listening=false;scheduleListen();
    };
    try{current.start();}catch{stopSession(true);say(phrase('startError'),false);}
  }
  button.addEventListener('radio-activate',()=>{
    if(sessionActive){stopSession();return;}
    if(!Recognition){say(phrase('unsupported'));return;}
    sessionActive=true;sessionId++;
    button.setAttribute('aria-pressed','true');button.title=activeTitle;
    button.setAttribute('aria-label',activeTitle);
    startListening();
  });
  button.title=idleTitle;
}
