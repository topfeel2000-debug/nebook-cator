export async function loadBookLocationData(baseUrl, fetcher=fetch){
  try{
    const live=await fetcher(new URL('/api/book-location-data',baseUrl),{cache:'no-store'});
    if(live.ok){
      const items=await live.json();
      if(Array.isArray(items))return items;
    }
  }catch(error){
    console.warn('Uploaded book list unavailable; loading the built-in catalog.',error);
  }
  const fallback=await fetcher(new URL('./book-location-data.json',baseUrl),{cache:'force-cache'});
  if(!fallback.ok)throw new Error(`기본 목록 요청 실패: ${fallback.status}`);
  const items=await fallback.json();
  if(!Array.isArray(items))throw new Error('책 목록 형식이 올바르지 않습니다.');
  return items;
}

// A normal fetch lets the browser revalidate its private copy by ETag.
// Lines hold complete book arrays. Network packets can split a UTF-8 character.
export async function* bookBatches(baseUrl, fetcher = fetch) {
  const response = await fetcher(new URL('/api/book-location-data?stream=1', baseUrl));
  if (!response.ok) throw new Error('Catalogue stream unavailable: ' + response.status);
  if (!response.headers.get('Content-Type')?.includes('application/x-ndjson')) {
    // Compatible with a server still returning the original JSON array.
    const items = await response.json();
    if (!Array.isArray(items)) throw new Error('Invalid catalogue response');
    yield items;
    return;
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  const expected = Number(response.headers.get('X-Book-Count'));
  let received = 0, tail = '';
  try {
    while (true) {
      const {done, value} = await reader.read();
      tail += decoder.decode(value, {stream: !done});
      let end;
      while ((end = tail.indexOf('\n')) !== -1) {
        const items = JSON.parse(tail.slice(0, end));
        tail = tail.slice(end + 1);
        if (!Array.isArray(items)) throw new Error('Invalid catalogue batch');
        received += items.length;
        yield items;
      }
      if (done) break;
    }
    if (tail.trim() || !received || (expected && expected !== received)) throw new Error('Incomplete catalogue stream');
  } finally {
    reader.releaseLock();
  }
}
