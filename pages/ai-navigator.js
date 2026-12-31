import { t, getLanguage } from './language.js?v=20261217-live-search-v1';

export function initAiNavigator(getNavigator){
  const $=id=>document.getElementById(id);
  const findTab=$('findBookTab'),aiTab=$('aiNavigatorTab');
  if(!findTab||!aiTab)return;
  const findPanel=$('findBookPanel'),aiPanel=$('aiNavigatorPanel'),topic=$('aiTopic'),search=$('aiSearch'),status=$('aiStatus'),results=$('aiResults'),tour=$('aiTour');
  const controls = $('aiSearchControls');
  const summary = controls.querySelector('summary');
  const lookup = controls.parentElement;
  let ranked=[],lastSearchedQuery='',tourStage='ready',tourCurrent=0,tourTotal=0;
  function updateTourButton(){
    if(!tour)return;
    tour.disabled=!ranked.some(book=>book.status==='placed')||tourStage==='moving'||tourStage==='complete';
    tour.textContent=t(tourStage==='moving'?'aiTourMoving':tourStage==='waiting'?'aiNext':tourStage==='complete'?'aiTourDone':'aiTour',tourStage==='waiting'?{next:tourCurrent+1,total:tourTotal}:{});
  }
  function markCurrent({reg,phase}={}){
    for(const card of results.querySelectorAll('.ai-book-card')){
      const active=card.dataset.reg===reg;
      card.classList.toggle('ai-current',active);
      const badge=card.querySelector('.ai-current-badge');
      badge.hidden=!active;
      if(active){badge.textContent=phase==='arrived'?t('arrived'):t('nowFinding');card.scrollIntoView({block:'nearest',behavior:'smooth'});}
    }
  }
  document.addEventListener('ai-navigation-book',event=>markCurrent(event.detail));
  document.addEventListener('ai-navigation-tour',event=>{
    const {phase,currentIndex=0,total=0}=event.detail||{};
    if(phase==='cancelled'){tourStage='ready';tourCurrent=0;tourTotal=0;updateTourButton();return;}
    tourCurrent=currentIndex;tourTotal=total;tourStage=phase;
    updateTourButton();
    if(phase==='waiting'){
      tour.focus({preventScroll:true});
    }
  });
  window.addEventListener('nebookator-language-change',()=>{
    updateSearchSummary();
    if (search.disabled) status.textContent = t('aiSearching');
    for(const card of results.querySelectorAll('.ai-book-card')){
      const action=card.querySelector('.ai-result-action');
      if(action)action.textContent=t(card.classList.contains('expanded')?'collapse':'expand');
    }
  });
  function updateSearchSummary() {
    const labels = {
      ko: ['AI 리서치 검색 메뉴 펼치기', 'AI 리서치 검색 메뉴 접기'],
      en: ['Show AI Research search', 'Hide AI Research search'],
      zh: ['展开 AI 研究搜索', '收起 AI 研究搜索'],
    };
    summary.setAttribute('aria-label', (labels[getLanguage()] || labels.ko)[controls.open ? 1 : 0]);
  }
  controls.addEventListener('toggle', updateSearchSummary);
  updateSearchSummary();

  function mode(ai){
    findPanel.hidden=ai;aiPanel.hidden=!ai;
    findTab.classList.toggle('active',!ai);aiTab.classList.toggle('active',ai);
    findTab.setAttribute('aria-selected',String(!ai));aiTab.setAttribute('aria-selected',String(ai));
    if (ai) (controls.open ? topic : summary).focus({preventScroll:true});
  }
  findTab.onclick=()=>mode(false);aiTab.onclick=()=>mode(true);
  function render(items){
    results.replaceChildren();ranked=items;tourStage='ready';tourCurrent=0;tourTotal=0;updateTourButton();
    for (const [index, book] of items.entries()) {
      const card = document.createElement('article');
      card.className = 'ai-book-card';
      card.dataset.reg = book.reg;

      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'ai-result-row';
      row.setAttribute('aria-expanded', 'false');

      const title = document.createElement('strong');
      title.textContent = `${index + 1}. ${book.title}`;
      const detail = document.createElement('small');
      detail.textContent = [book.author, book.callNo, book.location || t('locationMissing')].filter(Boolean).join(' · ');

      const meta = document.createElement('span');
      meta.className = 'ai-result-row-meta';
      const action = document.createElement('span');
      action.className = 'ai-result-action';
      action.textContent = t('expand');
      const badge = document.createElement('span');
      badge.className = 'ai-current-badge';
      badge.hidden = true;
      meta.append(action, badge);
      row.append(title, detail, meta);

      const details = document.createElement('div');
      details.id = `ai-result-details-${index + 1}`;
      details.className = 'ai-result-details';
      details.hidden = true;
      row.setAttribute('aria-controls', details.id);

      const reason = document.createElement('p');
      reason.textContent = book.reason || t('aiNoResults');
      details.append(reason);
      if (book.sources?.length) {
        const sourceList = document.createElement('div');
        sourceList.className = 'ai-sources';
        for (const source of book.sources) {
          const link = document.createElement('a');
          link.href = source.url;
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          link.textContent = `${t('evidence')}: ${source.label}`;
          sourceList.append(link);
        }
        details.append(sourceList);
      }

      row.onclick = () => {
        const expanded = card.classList.toggle('expanded');
        row.setAttribute('aria-expanded', String(expanded));
        action.textContent = t(expanded ? 'collapse' : 'expand');
        details.hidden = !expanded;
      };

      card.append(row, details);
      results.append(card);
    }
  }
  search.onclick = async () => {
    if (search.disabled) return;
    const query = topic.value.trim();
    if (query.length < 4) {
      controls.open = true;
      status.textContent = t('aiMin');
      topic.focus();
      return;
    }

    window.dispatchEvent(new CustomEvent('nebookator:usage',{detail:{event:'research'}}));
    const hadFormFocus = controls.contains(document.activeElement);
    controls.open = false;
    lookup.classList.add('is-searching');
    lookup.scrollTop = 0;
    if (hadFormFocus && !aiPanel.hidden) summary.focus({preventScroll:true});
    search.disabled = true;
    search.textContent = t('aiSearchBusy');
    status.classList.add('ai-status-loading');
    status.textContent = t('aiSearching');
    render([]);

    try {
      const response = await fetch('/api/ai-navigator', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({topic: query, language: getLanguage()}),
      });
      const data = await response.json();
      if (!response.ok) throw Error(data.error || 'AI 검색에 실패했습니다.');
      const books = data.results || [];
      if (controls.contains(document.activeElement) && document.activeElement !== summary && !aiPanel.hidden) {
        summary.focus({preventScroll:true});
      }
      controls.open = !books.length;
      render(books);
      lastSearchedQuery = query;
      status.textContent = books.length ? t('aiRecommended', {n: books.length}) : t('aiNoResults');
    } catch (error) {
      controls.open = true;
      status.textContent = error.message || t('aiNoResults');
    } finally {
      search.disabled = false;
      search.textContent = t('aiSearch');
      status.classList.remove('ai-status-loading');
      lookup.classList.remove('is-searching');
      lookup.scrollTop = 0;
      results.scrollTop = 0;
    }
  };
  topic.addEventListener('keydown',event=>{
    if(event.key!=='Enter'||event.shiftKey||event.isComposing||event.keyCode===229)return;
    event.preventDefault();
    const query=topic.value.trim();
    if(query===lastSearchedQuery&&ranked.some(book=>book.status==='placed'))activateTour();
    else if(tourStage==='waiting')activateTour();
    else if(tourStage==='moving'||tourStage==='complete')return;
    else search.click();
  });
  window.addEventListener('keydown',event=>{
    if(event.key!=='Enter'||event.shiftKey||event.isComposing||event.keyCode===229||tourStage!=='waiting')return;
    const target=event.target;
    if(target===topic||target?.closest?.('button,a,input,textarea,select,[contenteditable="true"]'))return;
    event.preventDefault();activateTour();
  });
  window.addEventListener('nebookator-language-change',updateTourButton);
  function activateTour(){
    if(tourStage==='waiting'){
      if(!getNavigator()?.advanceRecommendedRoute())status.textContent=t('characterUnready');
      return;
    }
    if(tourStage!=='ready')return;
    const placed=ranked.filter(book=>book.status==='placed').map(book=>book.reg);
    if(!getNavigator()?.startRecommendedRoute(placed)){status.textContent=t('characterUnready');return;}
  }
  tour.onclick=activateTour;
}
