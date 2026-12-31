const COPY = {
  ko: {
    language: '언어', sidebarResize: '사이드바 가장자리를 끌어 조절', mobileMenu: '☰ 메뉴 · 책 찾기', mobileClose: '⌄ 검색창 접기', mobileFind: '⌃ 책 검색 열기', findTab: 'Book Quest', findTitle: '책 찾아보기', aiTitle: 'AI Research',
    searchPlaceholder: '서명·저자·출판사·연도·ISBN·등록번호', searchLabel: '서명, 저자, 출판사, 연도, ISBN, 등록번호 검색',
    advancedTitle: '상세검색', advancedToggle: '상세검색 조건 열기 또는 접기', title: '서명', author: '저자', year: '출판년도', publisher: '출판사', isbn: 'ISBN', reg: '등록번호',
    searchExample: '예: {value}',
    noBooks: '소장자료 목록을 불러오는 중입니다.', noResults: '검색 결과가 없습니다.',
    searchCountCompact: '{n}건', searchCountCompactLimit: '{n}건 · 30건 표시', searchCount: '검색 결과 {n}건', searchCountLimit: '검색 결과 {n}건 · 먼저 30건 표시',
    locationMissing: '위치 확인 필요', guide: '서가 길찾기', follow: '캐릭터 따라가기', walk: '걸어서 찾아가기',
    navigate: '선택한 책 찾아가기 ↗', idle: '서 있기', walking: '걷기', running: '달리기',
    loadBooks: '소장자료 목록을 불러오는 중입니다.', booksReady: '도서관 소장자료를 검색할 수 있습니다.',
    loadBooksFailed: '소장자료 목록을 불러오지 못했습니다. 페이지를 새로고침해 주세요.',
    arrivalGuide: '선택한 책이 있는 련의 앞·뒷면으로 안내합니다.', locationUnknown: '이 자료는 현재 배치표에서 이동 위치를 확정하지 못했습니다.',
    aiHint: '연구주제를 자연어로 입력하면 관련 책을 추천합니다.', aiTopic: '연구주제',
    aiPlaceholder: '예: 계약 체결 과정의 신의성실 원칙을 프랑스법과 독일법에서 비교하고 싶어', aiSearch: 'AI로 추천받기 ↗',
    aiTour: '첫 번째 추천 책 찾아가기 ↗', aiTourMoving: '책으로 이동 중…', aiNext: '다음 책 찾아가기 · {next}/{total} ↵', aiTourDone: '추천 책 탐색 완료',
    aiArrivedWaiting: '{current}/{total}번째 책에 도착했습니다. 열람한 뒤 아래 버튼을 누르거나 Enter를 눌러 다음 책으로 이동하세요.', aiNextMoving: '다음 추천 책으로 이동 중입니다.', aiTourComplete: '추천 도서 탐색을 마쳤습니다.',
    aiMin: '연구주제를 4자 이상 입력해 주세요.', aiSearching: '책을 찾는 중입니다. 소장자료와 외부 자료의 관련성을 분석하고 있어요…',
    aiRecommended: '법학자료실 소장자료 중 관련성 순으로 {n}권을 추천했습니다.', aiNoResults: '관련 도서를 찾지 못했습니다.', aiSearchBusy: '검색 중…',
    expand: '펼치기', collapse: '접기', nowFinding: '지금 찾아가는 책', arrived: '도착한 책', evidence: '근거', bookLocationBadge: '책 위치', offscreen: '화면 밖',
    explore: '둘러보기', iso: '◇ 조감도', top: '⊞ 드론뷰', free: '자유탐색', freeHint: '방향키/WASD로 이동하고 화면을 드래그해 둘러보세요. 자유탐색 아이콘을 다시 누르면 마우스 이동으로 시점을 바꿀 수 있습니다. Esc로 해제합니다. 문은 가까이서 클릭하거나 E로 엽니다.', freeHintMobile: '방향키로 이동하고 화면을 드래그해 둘러보세요. 문은 가까이서 탭해 엽니다.', freeHintAdmin: '화면을 드래그해 둘러보세요. 자유탐색 아이콘을 다시 누르면 마우스 이동 방식으로 전환되며 Esc로 해제합니다. 개체는 방향키로 옮기고 WASD로 걷습니다. 문은 더블클릭 또는 E로 엽니다.', freeDoorHint: '문을 클릭·탭하거나 E를 눌러 여세요.', freeDoorHintAdmin: '클릭·탭: 개체 선택 · 문 더블클릭·두 번 탭 또는 E: 열기',
    selectedGuide: '선택한 책이 있는 련의 앞·뒷면으로 안내합니다.', locationUnconfirmed: '이 자료는 현재 배치표에서 이동 위치를 확정하지 못했습니다.',
    standing: '캐릭터가 서 있습니다. 책을 골라 길 안내를 시작해 보세요.', movementPaused: '이동을 멈췄습니다. 스페이스바를 누르면 다시 이동합니다.', movingWalk: '선택한 서가까지 걸어가는 중입니다.', movingRun: '선택한 서가까지 달려가는 중입니다.',
    selectBook: '책을 선택하면 길찾기를 시작할 수 있습니다.', routeSearching: '{name}까지 갈 수 있는 길을 찾는 중…', routeFound: '{name}까지 이동 중입니다.',
    noPath: '현재 통로에서 갈 수 있는 길을 찾지 못했어요. 배치를 확인해 주세요.', originBlocked: '현재 위치에서 통로를 찾지 못했어요. 통로 쪽으로 조금 이동한 뒤 다시 시도해 주세요.',
    arrivedAt: '도착했습니다 · {title} · {location} (해당 칸)', routeGuide: '{location} · 약 {distance}m · 해당 련 앞까지 안내',
    characterReady: '캐릭터와 소장자료를 불러온 뒤 다시 시도해 주세요.', noPlaced: '위치가 확인된 추천 도서가 없습니다.',
    recommendationStarted: '첫 번째 추천 책으로 이동합니다. 도착 후 열람하고 다음 책을 선택해 주세요.', characterUnready: '캐릭터 또는 책 위치가 아직 준비되지 않았습니다.',
    findingBook: '지금 찾아가는 책',
    entranceStarting: '입구 계단을 올라가며 책 찾기를 시작합니다.', stairsClimbing: '캐릭터가 입구 계단을 올라갑니다.',
    entranceIntro: '캐릭터가 화면 왼쪽 끝에서 달려와 계단 앞에서 속도를 늦춥니다.', bookMoving: '{title} · {location}까지 이동 중입니다.',
    modelMissing: '모델에서 Idle, Walk, Run 동작을 찾지 못했어요.', characterReady: '캐릭터 준비 완료 · 도서관 소장자료를 검색할 수 있습니다.',
    characterAndBooksLoading: '캐릭터 준비 완료 · 소장자료 목록을 불러오는 중입니다.', characterLoadFailed: '캐릭터를 불러오지 못했습니다. 페이지를 새로고침해 주세요.',
    characterAtStairs: '캐릭터가 첫 계단에서 기다리고 있습니다. 책을 선택해 주세요.', characterNoRoute: '안내 캐릭터를 배치하면 길 안내를 사용할 수 있어요.',
  },
  en: {
    language: 'Language', sidebarResize: 'Drag the sidebar edge to open or close', mobileMenu: '☰ Menu · Find a book', mobileClose: '⌄ Close search', mobileFind: '⌃ Open book search', findTab: 'Book Quest', findTitle: 'Find a Book', aiTitle: 'AI Research',
    searchPlaceholder: 'Title · author · publisher · year · ISBN · record no.', searchLabel: 'Search title, author, publisher, year, ISBN, or record number',
    advancedTitle: 'Advanced search', advancedToggle: 'Show or hide advanced search fields', title: 'Title', author: 'Author', year: 'Publication year', publisher: 'Publisher', isbn: 'ISBN', reg: 'Record number',
    searchExample: 'e.g. {value}',
    noBooks: 'Loading library holdings…', noResults: 'No matching books found.',
    searchCountCompact: '{n} results', searchCountCompactLimit: '{n} · first 30', searchCount: '{n} results', searchCountLimit: '{n} results · showing the first 30',
    locationMissing: 'Location unavailable', guide: 'Find a Shelf', follow: 'Follow character', walk: 'Walk to the book',
    navigate: 'Navigate to selected book ↗', idle: 'Stand', walking: 'Walk', running: 'Run',
    loadBooks: 'Loading library holdings…', booksReady: 'Search the library holdings.',
    loadBooksFailed: 'Could not load the holdings. Refresh the page and try again.',
    arrivalGuide: 'Guidance leads to the front or back of the book’s shelf bay.', locationUnknown: 'The book’s location is not confirmed in the current layout.',
    aiHint: 'Describe your research topic in your own words to find relevant books held by the library.', aiTopic: 'Research topic',
    aiPlaceholder: 'Example: Compare the duty of good faith in contract formation under French and German law', aiSearch: 'Get AI recommendations ↗',
    aiTour: 'Go to first recommended book ↗', aiTourMoving: 'Navigating to the book…', aiNext: 'Go to next book · {next}/{total} ↵', aiTourDone: 'Recommendation tour complete',
    aiArrivedWaiting: 'Book {current} of {total} reached. Read it, then use the button below or press Enter to continue.', aiNextMoving: 'Navigating to the next recommended book.', aiTourComplete: 'You have finished exploring the recommended books.',
    aiMin: 'Enter a research topic of at least 4 characters.', aiSearching: 'Finding books. Comparing library holdings with external sources for relevance…',
    aiRecommended: '{n} relevant books recommended from the Law Library holdings.', aiNoResults: 'No related books were found.', aiSearchBusy: 'Searching…',
    expand: 'Read more', collapse: 'Show less', nowFinding: 'Finding this book', arrived: 'Reached this book', evidence: 'Source', bookLocationBadge: 'Book location', offscreen: 'Offscreen',
    explore: 'Explore', iso: '◇ Overview', top: '⊞ Drone view', free: 'Free explore', freeHint: 'Move with WASD or arrow keys and drag to look around. Click Free explore again for mouse look; press Esc to release it. Click a nearby door or press E to open it.', freeHintMobile: 'Use the arrows to move; drag the scene to look around. Tap a nearby door to open it.', freeHintAdmin: 'Drag to look around. Click Free explore again for mouse look, and press Esc to release it. Use arrows to move a selected object and WASD to walk. Double-click a door or press E to open it.', freeDoorHint: 'Click or tap the door, or press E to open it.', freeDoorHintAdmin: 'Click/tap: select · double-click/tap or E: open door', freeDoorToggleHint: 'Click or tap this door to open it; click or tap again to close it.', freeDoorToggleHintAdmin: 'Double-click/tap to open or close this door · Single click selects',
    selectedGuide: 'Guidance leads to the front or back of the selected book’s shelf bay.', locationUnconfirmed: 'The book’s location is not confirmed in the current layout.',
    standing: 'The character is standing. Select a book to start navigation.', movementPaused: 'Movement paused. Press Space to resume.', movingWalk: 'Walking to the selected shelf…', movingRun: 'Running to the selected shelf…',
    selectBook: 'Select a book to start navigation.', routeSearching: 'Finding a route to {name}…', routeFound: 'Moving to {name}.',
    noPath: 'No route is available from this aisle. Please check the layout.', originBlocked: 'Could not find an aisle from here. Move closer to an aisle and try again.',
    arrivedAt: 'Arrived · {title} · {location} (target bay)', routeGuide: '{location} · about {distance} m · guidance to the shelf bay',
    characterReady: 'Load the character and holdings before trying again.', noPlaced: 'No recommended books have confirmed locations.',
    recommendationStarted: 'Navigating to the first recommended book. Read it after arrival, then choose when to continue.', characterUnready: 'The character or book location is not ready yet.',
    findingBook: 'Finding this book',
    entranceStarting: 'Starting your book search by climbing the entrance steps.', stairsClimbing: 'The character is climbing the entrance steps.',
    entranceIntro: 'The character runs in from the far left and slows down at the stairs.', bookMoving: 'Moving to {title} · {location}.',
    modelMissing: 'Could not find Idle, Walk, and Run animations in the model.', characterReady: 'Character ready · Search the library holdings.',
    characterAndBooksLoading: 'Character ready · Loading the library holdings…', characterLoadFailed: 'Could not load the character. Refresh the page and try again.',
    characterAtStairs: 'The character is waiting on the first step. Select a book.', characterNoRoute: 'Place the guide character to enable navigation.',
  },
  zh: {
    language: '语言', sidebarResize: '拖动侧栏边缘以展开或收起', mobileMenu: '☰ 菜单 · 查找图书', mobileClose: '⌄ 收起搜索栏', mobileFind: '⌃ 打开图书搜索', findTab: '查找图书', findTitle: '查找图书', aiTitle: '按研究主题查找',
    searchPlaceholder: '书名·作者·出版社·年份·ISBN·登录号', searchLabel: '按书名、作者、出版社、年份、ISBN或登录号搜索',
    advancedTitle: '高级搜索', advancedToggle: '展开或收起高级搜索条件', title: '书名', author: '作者', year: '出版年份', publisher: '出版社', isbn: '登录号', reg: '登录号',
    searchExample: '例如：{value}',
    noBooks: '正在加载馆藏目录…', noResults: '没有找到匹配的图书。',
    searchCountCompact: '{n}条', searchCountCompactLimit: '{n}条 · 显示30条', searchCount: '找到 {n} 条结果', searchCountLimit: '找到 {n} 条 · 仅显示前 30 条',
    locationMissing: '位置未确认', guide: '书架导航', follow: '跟随角色', walk: '步行前往',
    navigate: '前往所选图书 ↗', idle: '站立', walking: '步行', running: '奔跑',
    loadBooks: '正在加载馆藏目录…', booksReady: '可以搜索图书馆馆藏。',
    loadBooksFailed: '无法加载馆藏目录，请刷新页面后重试。',
    arrivalGuide: '将指引您前往该书所在书架的正面或背面。', locationUnknown: '当前布局中尚未确认该书的位置。',
    aiHint: '用自然语言描述研究主题，查找图书馆馆藏中相关度较高的图书。', aiTopic: '研究主题',
    aiPlaceholder: '例如：比较法国法和德国法中合同订立过程的诚信原则', aiSearch: '获取 AI 推荐 ↗',
    aiTour: '前往第一本推荐图书 ↗', aiTourMoving: '正在前往图书…', aiNext: '前往下一本 · {next}/{total} ↵', aiTourDone: '推荐图书浏览完成',
    aiArrivedWaiting: '已到达第 {current}/{total} 本书。阅读后点击下方按钮或按 Enter 前往下一本。', aiNextMoving: '正在前往下一本推荐图书。', aiTourComplete: '已完成推荐图书浏览。',
    aiMin: '请输入至少 4 个字符的研究主题。', aiSearching: '正在查找图书，并分析馆藏与外部资料的相关性…',
    aiRecommended: '从法学资料室馆藏中按相关度推荐了 {n} 本书。', aiNoResults: '没有找到相关图书。', aiSearchBusy: '正在搜索…',
    expand: '展开', collapse: '收起', nowFinding: '正在前往此书', arrived: '已到达此书', evidence: '依据', bookLocationBadge: '图书位置', offscreen: '屏幕外',
    explore: '浏览空间', iso: '◇ 总览', top: '⊞ 无人机视角', free: '自由探索', freeHint: '用方向键或 WASD 移动，拖动画面环顾四周。再次点击自由探索图标可启用鼠标视角，按 Esc 解除。靠近门后点击或按 E 开门。', freeHintMobile: '用方向键移动，拖动画面环顾四周。靠近门后点击开门。', freeHintAdmin: '拖动画面环顾四周。再次点击自由探索图标可启用鼠标视角，按 Esc 解除。方向键可移动选中对象，WASD 可行走。双击门或按 E 开门。', freeDoorHint: '点击门或按 E 开门。', freeDoorHintAdmin: '点击画面中央：选择对象 · 双击或按 E：开门',
    selectedGuide: '将指引您前往所选图书所在书架的正面或背面。', locationUnconfirmed: '当前布局中尚未确认该书的位置。',
    standing: '角色正在等待。选择一本书开始导航。', movementPaused: '移动已暂停。按空格键继续。', movingWalk: '正在步行前往所选书架…', movingRun: '正在奔跑前往所选书架…',
    selectBook: '选择图书后即可开始导航。', routeSearching: '正在查找前往 {name} 的路线…', routeFound: '正在前往 {name}。',
    noPath: '当前通道没有可用路线，请检查布局。', originBlocked: '未能从当前位置找到通道，请移近通道后重试。',
    arrivedAt: '已到达 · {title} · {location}（目标书格）', routeGuide: '{location} · 约 {distance} 米 · 指引至书架书格',
    characterReady: '请等待角色和馆藏目录加载完成后重试。', noPlaced: '没有已确认位置的推荐图书。',
    recommendationStarted: '正在前往第一本推荐图书。到达后请阅读，再选择继续时间。', characterUnready: '角色或图书位置尚未准备好。',
    findingBook: '正在前往此书',
    entranceStarting: '角色正从入口台阶上楼，开始查找图书。', stairsClimbing: '角色正在走上入口台阶。',
    entranceIntro: '角色从画面最左侧跑来，并在台阶前减速。', bookMoving: '正在前往 {title} · {location}。',
    modelMissing: '模型中未找到待机、步行和奔跑动作。', characterReady: '角色已准备好 · 可以搜索馆藏图书。',
    characterAndBooksLoading: '角色已准备好 · 正在加载馆藏目录…', characterLoadFailed: '无法加载角色，请刷新页面后重试。',
    characterAtStairs: '角色正在第一级台阶上等待。请选择一本书。', characterNoRoute: '请放置导航角色以启用路线指引。',
  },
};

const STORAGE_KEY = 'nebookator-language-v1';
let current = 'ko';
try {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (['ko', 'en', 'zh'].includes(saved)) current = saved;
} catch { /* The public entrance also works with browser storage blocked. */ }

export function getLanguage() { return current; }
export function t(key, values = {}) {
  let value = COPY[current]?.[key] || COPY.ko[key] || key;
  for (const [name, replacement] of Object.entries(values)) value = value.replace(`{${name}}`, String(replacement));
  return value;
}

function setText(selector, key) {
  const element = document.querySelector(selector);
  if (element) element.textContent = t(key);
}

export function applyLanguage() {
  document.documentElement.lang = current === 'zh' ? 'zh-CN' : current;
  const select = document.getElementById('languageSelect');
  if (select && select.value !== current) select.value = current;
  setText('#mobileMenu', 'mobileMenu');
  const sidebarHandle = document.getElementById('desktopSidebarHandle');
  if (sidebarHandle) sidebarHandle.setAttribute('aria-label', t('sidebarResize'));
  setText('#bookLookupTitle', 'findTitle');
  setText('#aiNavigatorPanel .book-title', 'aiTitle');
  setText('#aiNavigatorPanel .book-hint', 'aiHint');
  setText('.ai-topic-label', 'aiTopic');
  setText('#aiSearch', 'aiSearch');
  setText('#aiTour', 'aiTour');
  setText('#bookGuideHeading', 'guide');
  const advancedToggle = document.querySelector('.book-advanced-heading');
  if (advancedToggle) advancedToggle.setAttribute('aria-label', t('advancedToggle'));
  setText('.explore-view-modes > .section-label', 'explore');
  const search = document.getElementById('bookSearch');
  if (search) { search.placeholder = t('searchPlaceholder'); search.setAttribute('aria-label', t('searchLabel')); }
  const topic = document.getElementById('aiTopic');
  if (topic) topic.placeholder = t('aiPlaceholder');
  for (const [id, key] of [['navigateBook','navigate'],['findBookTab','findTab'],['aiNavigatorTab','aiTitle']]) setText(`#${id}`, key);
  for (const [id, key, example] of [
    ['bookSearchTitle','title'], ['bookSearchAuthor','author'],
    ['bookSearchYear','year','2026'], ['bookSearchIsbn','isbn'],
    ['bookSearchPublisher','publisher'], ['bookSearchReg','reg','Y0123456'],
  ]) {
    const input = document.getElementById(id);
    const label = input?.closest('label');
    if (label?.firstChild) label.firstChild.textContent = `${t(key)} `;
    if (input && example) input.placeholder = t('searchExample', {value: example});
  }
  const languagePicker = document.getElementById('languageSelect');
  if (languagePicker) languagePicker.setAttribute('aria-label', t('language'));
  document.querySelectorAll('.finder-view-grid [data-view]').forEach(button => { button.textContent = t(button.dataset.view); });
  document.querySelectorAll('.explore-view-grid [data-view]').forEach(button => { const label=t(button.dataset.view).replace(/^[◇⊞▤]\s*/, ''); const span=button.querySelector('.view-icon-label'); if(span)span.textContent=label;else if(!button.querySelector('svg'))button.textContent=label; button.setAttribute('aria-label',label);button.title=label; if(button.dataset.view==='free')button.setAttribute('aria-description',t(document.body.classList.contains('admin-overview')?'freeHintAdmin':'freeHint')); });
  document.querySelectorAll('.animation-buttons [data-character-animation]').forEach(button => {
    button.textContent = t(({Idle:'idle',Walk:'walking',Run:'running'})[button.dataset.characterAnimation]);
  });
  window.dispatchEvent(new CustomEvent('nebookator-language-change', { detail: { language: current } }));
}

export function initLanguage() {
  const select = document.getElementById('languageSelect');
  if (select) {
    select.value = current;
    select.addEventListener('change', () => {
      current = ['ko', 'en', 'zh'].includes(select.value) ? select.value : 'ko';
      try { localStorage.setItem(STORAGE_KEY, current); } catch { /* Use the in-memory choice. */ }
      applyLanguage();
    });
  }
  applyLanguage();
}
