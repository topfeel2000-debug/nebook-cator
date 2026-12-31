import { startSearch } from './book-search.js?v=20261217-live-v1';

const search = startSearch(message => self.postMessage(message));
self.onmessage = event => search(event.data);
