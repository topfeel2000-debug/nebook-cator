import { t, getLanguage } from './language.js?v=20261217-live-search-v1';
import { makeQuery, startSearch } from './book-search.js?v=20261217-live-v1';

// This module runs independently of Three.js. The navigator connects when
// the scene is ready, including any book selected during scene startup.
const $ = id => document.getElementById(id);
const list = $('bookList'), badge = $('bookSearchCount');
const inputs = {
  title: $('bookSearchTitle'), author: $('bookSearchAuthor'), publicationYear: $('bookSearchYear'),
  isbn: $('bookSearchIsbn'), publisher: $('bookSearchPublisher'), reg: $('bookSearchReg'),
};
const books = new Map();
let navigation, selected, armed = false, ready = false, failed = false;
let request = {id:0, query:null}, matches, send;

function locationStatus(book) {
  if (book.status === 'placed') return book.location;
  if (getLanguage() === 'ko' && book.status?.startsWith('칸 확인 필요')) return '칸 위치 확인 필요';
  if (getLanguage() === 'ko' && book.status?.startsWith('배치 제외')) return book.status.replace('배치 제외: ', '배치 제외 · ');
  if (getLanguage() === 'ko' && book.status?.includes('중복')) return '스캔 위치 확인 필요';
  return t('locationMissing');
}

function markSelected(book) {
  selected = book;
  for (const row of list.querySelectorAll('.book-card')) {
    const active = row.dataset.reg === book?.reg;
    row.setAttribute('aria-selected', String(active));
    row.classList.toggle('selected', active);
  }
}

// Count a completed search once, after typing settles or a result is chosen.
let searchTimer, countedId=0;
function countQuest() {
  if (!request.query || request.id===countedId || matches?.id!==request.id) return;
  countedId=request.id;
  window.dispatchEvent(new CustomEvent('nebookator:usage',{detail:{event:'quest'}}));
}
function choose(book, navigate = false) {
  countQuest();
  armed = true;
  if (navigation) {
    navigation.select(book);
    if (navigate) navigation.go();
  } else markSelected(book);
}

function card(book) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'book-card';
  button.setAttribute('role', 'option');
  button.dataset.reg = book.reg;
  button.setAttribute('aria-selected', String(selected?.reg === book.reg));
  button.classList.toggle('selected', selected?.reg === book.reg);
  const title = document.createElement('strong'), detail = document.createElement('small');
  title.textContent = book.title || '(서명 정보 없음)';
  detail.textContent = [book.reg, book.callNo, locationStatus(book)].filter(Boolean).join(' · ');
  button.append(title, detail);
  button.onclick = () => {
    if (matches?.id !== request.id) return;
    choose(book);
    button.focus({preventScroll:true});
  };
  button.addEventListener('keydown', event => {
    if (event.key !== 'Enter' || event.repeat || event.isComposing || matches?.id !== request.id) return;
    event.preventDefault();
    event.stopPropagation();
    choose(book, true);
  });
  return button;
}

function render() {
  const result = matches?.id === request.id ? matches : null;
  const pending = !!request.query && !result?.ready && !failed;
  list.setAttribute('aria-busy', String(pending));
  badge.hidden = true;
  badge.textContent = '';
  badge.removeAttribute('aria-label');
  badge.removeAttribute('title');
  const focusedReg = list.contains(document.activeElement) && document.activeElement.dataset.reg;
  const rows = (result?.regs || []).map(reg => card(books.get(reg)));
  if (rows.length) {
    list.replaceChildren(...rows);
    if (focusedReg) rows.find(row => row.dataset.reg === focusedReg)?.focus({preventScroll:true});
    const panel = $('bookAdvancedPanel');
    if (panel && !panel.contains(document.activeElement)) panel.open = false;
  } else if (request.query || failed) {
    const message = document.createElement('p');
    message.className = 'book-empty';
    message.textContent = t(failed ? 'loadBooksFailed' : pending ? 'noBooks' : 'noResults');
    list.replaceChildren(message);
  } else list.replaceChildren();

  // Partial rows are usable, but counts and "no results" need the full set.
  if (result?.ready) {
    const n = result.count.toLocaleString(getLanguage());
    const description = t(result.count > 30 ? 'searchCountLimit' : 'searchCount', {n});
    badge.textContent = t(result.count > 30 ? 'searchCountCompactLimit' : 'searchCountCompact', {n});
    badge.setAttribute('aria-label', description);
    badge.title = description;
    badge.hidden = false;
  }
  list.dispatchEvent(new Event('book-quest-render'));
}

function receive(message) {
  if (message.type === 'books') {
    for (const book of message.books) books.set(book.reg, book);
  } else if (message.type === 'matches') {
    if (message.id !== request.id || !request.query) return;
    matches = message;
    if(message.ready && request.id!==countedId){
      clearTimeout(searchTimer);
      searchTimer=setTimeout(countQuest,900);
    }
    render();
  } else if (message.type === 'ready') {
    ready = true;
    navigation?.ready();
  } else {
    failed = message.type === 'error';
    ready = false;
    matches = null;
    books.clear();
    render();
  }
}

function connectSearch() {
  try {
    const worker = new Worker(new URL('./book-search-worker.js?v=20261217-live-v1', import.meta.url), {type:'module'});
    worker.onmessage = event => receive(event.data);
    worker.onerror = event => {
      event.preventDefault();
      worker.terminate();
      receive({type:'reset'});
      send = startSearch(receive);
      send(request);
    };
    return message => worker.postMessage(message);
  } catch {
    // Browsers without module Workers can still search in short batches.
    return startSearch(receive);
  }
}

function search() {
  clearTimeout(searchTimer);
  const advanced = Object.fromEntries(Object.entries(inputs).map(([name, input]) => [name, input?.value]));
  const query = makeQuery($('bookSearch').value, advanced);
  armed = false;
  request = {id:request.id + 1, query};
  if (!query || !books.size) render();
  else list.setAttribute('aria-busy', 'true');
  send(request);
}

function searchEnter(event) {
  if (event.key !== 'Enter' || event.repeat || event.isComposing || event.keyCode === 229) return;
  event.preventDefault();
  if (matches?.ready) countQuest();
  if (!armed) {
    armed = true;
    if (matches?.id === request.id && matches.count) $('bookAdvancedPanel').open = false;
    return;
  }
  if (matches?.id !== request.id || !matches.regs.length) return;
  if (!matches.regs.includes(selected?.reg)) choose(books.get(matches.regs[0]));
  navigation?.go();
}

export const bookQuest = {
  connect(controller) {
    navigation = controller;
    if (selected) controller.select(selected);
    if (ready) controller.ready();
  },
  markSelected,
  get ready() { return ready; },
  getBook: reg => books.get(reg),
};

send = connectSearch();
for (const input of [$('bookSearch'), ...Object.values(inputs)]) {
  input?.addEventListener('input', search);
  input?.addEventListener('keydown', searchEnter);
}
window.addEventListener('nebookator-language-change', render);
search();
