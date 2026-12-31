import { bookBatches, loadBookLocationData } from './book-location-loader.js?v=20261217-stream-v1';

const normalize = value => String(value ?? '').normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const compact = value => value.replace(/\s+/gu, '');
const digits = value => value.replace(/\D/g, '');
const weights = [12, 12, 9, 8, 7, 5, 4, 3, 1];
const columns = {title:[0,1], author:[2], publicationYear:[3], isbn:[4], publisher:[5], reg:[6]};

export function makeQuery(value, advanced) {
  const terms = normalize(value).split(/\s+/u).filter(Boolean).map(term => {
    if (/^\d{4}년판?$/u.test(term)) return term.replace(/년판?$/u, '');
    if (/^\d{4}판$/u.test(term)) return term.slice(0, 4);
    return term.replace(/(?<=.{2})(의|은|는|이|가|을|를|와|과|도|에|에서|으로)$/u, '');
  }).filter(Boolean);
  const filters = [];
  for (const [name, indexes] of Object.entries(columns)) {
    const numeric = name === 'publicationYear' || name === 'isbn';
    const text = normalize(advanced[name]);
    const token = numeric ? digits(text) : text;
    if (token) filters.push({indexes, numeric, token, short:compact(token)});
  }
  return terms.length || filters.length ? {terms, filters} : null;
}

function indexBook(book) {
  const year = book.publicationYear || (book.title + ' ' + book.callNo).match(/(?:19|20)\d{2}/u)?.[0];
  const fields = [book.title, book.titleHangul, book.author, year, book.isbn, book.publisher,
    book.reg, book.callNo, book.location].map(normalize);
  return {reg:book.reg, fields, compact:fields.map(compact).join('\0')};
}

function scoreBook(row, {terms, filters}) {
  // Each term has no spaces. A direct hit is necessarily a compact hit too.
  for (const term of terms) if (!row.compact.includes(term)) return -1;
  for (const {indexes, numeric, token, short} of filters) {
    if (!indexes.some(i => numeric ? digits(row.fields[i]).includes(token)
      : row.fields[i].includes(token) || compact(row.fields[i]).includes(short))) return -1;
  }
  let score = 0;
  for (const term of terms) {
    let direct = 0;
    for (let i = 0; i < weights.length; i++) {
      if (row.fields[i].includes(term)) direct += weights[i];
    }
    if (direct) score += direct;
    else for (let i = 0; i < weights.length; i++) {
      if (compact(row.fields[i]).includes(term)) score += Math.max(1, weights[i] - 2);
    }
  }
  return score;
}

// Retain just the best 30 in catalogue order for equal scores. While the
// download is in progress, only the new rows need scoring for the same query.
export function createBookIndex() {
  const rows = [];
  let query, ranked, count;
  function rank(row) {
    const score = scoreBook(row, query);
    if (score < 0) return;
    count++;
    if (ranked.length === 30 && ranked[29].score >= score) return;
    let low = 0, high = ranked.length;
    while (low < high) {
      const mid = (low + high) >> 1;
      if (score > ranked[mid].score) high = mid;
      else low = mid + 1;
    }
    ranked.splice(low, 0, {reg:row.reg, score});
    if (ranked.length > 30) ranked.pop();
  }
  return {
    add(books) {
      for (const book of books) {
        const row = indexBook(book);
        rows.push(row);
        if (query) rank(row);
      }
    },
    search(next) {
      query = next;
      ranked = [];
      count = 0;
      if (query) for (const row of rows) rank(row);
    },
    result() { return {regs:ranked.map(item => item.reg), count}; },
  };
}

export function startSearch(emit, batches = bookBatches, fallback = loadBookLocationData) {
  let index = createBookIndex(), current, ready = false, lastShown = 0;
  function publish(force = false) {
    if (!current?.query) return;
    const result = index.result();
    // Paint the first hits immediately, then a full page and the final ranking.
    if (!force && !ready && (!result.count || (lastShown && (lastShown >= 30 || result.count < 30)))) return;
    lastShown = result.count;
    emit({type:'matches', id:current.id, ready, ...result});
  }
  async function append(books) {
    for (let i = 0; i < books.length; i += 768) {
      const batch = books.slice(i, i + 768);
      index.add(batch);
      emit({type:'books', books:batch});
      publish();
      // Service keystrokes between batches, even on a fast cache hit.
      if (globalThis.scheduler?.yield) await globalThis.scheduler.yield();
      else await new Promise(resolve => setTimeout(resolve, 0));
    }
  }
  async function load() {
    try {
      for await (const books of batches(import.meta.url)) await append(books);
    } catch {
      // Never mix an interrupted stream with an older or newer catalogue.
      index = createBookIndex();
      index.search(current?.query);
      lastShown = 0;
      emit({type:'reset'});
      await append(await fallback(import.meta.url));
    }
    ready = true;
    emit({type:'ready'});
    publish(true);
  }
  load().catch(error => {
    console.error('Book location data failed to load:', error);
    emit({type:'error'});
  });
  return message => {
    current = message;
    lastShown = 0;
    index.search(current.query);
    publish(true);
  };
}
