// Calm Ambient 1 (Synthwave 4k), 2 (Synthwave 15k), and 3 (Lifewave 2k)
// by The Cynic Project, CC0. Source pages:
// https://opengameart.org/content/calm-ambient-1-synthwave-4k
// https://opengameart.org/content/calm-ambient-2-synthwave-15k
// https://opengameart.org/content/calm-ambient-3-lifewave-2k
// The three tracks are joined with short crossfades after trimming trailing silence.
// Audio loads independently of the 3D scene/catalog.
const footer = document.querySelector('.sidebar-footer');
if (footer) {
  // Each visit starts with sound enabled. Keep the editor's own mute preference.
  const storageKey = document.body.classList.contains('admin-overview') ? 'nebookator-background-music-muted' : null;
  let muted = false;
  if (storageKey) {
    try { muted = localStorage.getItem(storageKey) === 'true'; } catch {}
  }
  const audio = new Audio();
  audio.loop = true;
  audio.preload = 'none';
  audio.volume = 0.4;
  audio.src = '/audio/calm-ambient-rotation.mp3?v=20261208-three-track-v1';
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'background-music-toggle';
  button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/><path class="music-off" d="m3 3 18 18"/></svg>';
  const demos = Array.from(footer.querySelectorAll('.sidebar-demo-link'));
  if (demos.length) demos[demos.length - 1].after(button);
  else footer.prepend(button);
  // Both controls drive the same player, including autoplay and demo pauses.
  const buttons = [button];
  const viewport = document.getElementById('viewport');
  if (viewport) {
    const cornerButton = button.cloneNode(true);
    viewport.after(cornerButton);
    buttons.push(cornerButton);
  }
  let watchingDemo = false;
  let awaitingGesture = false;
  const sync = () => {
    const playing = !audio.paused;
    if (playing) awaitingGesture = false;
    const waiting = awaitingGesture && !muted && !watchingDemo;
    const english = document.documentElement.lang.startsWith('en');
    const chinese = document.documentElement.lang.startsWith('zh');
    demos.forEach((demo, index) => {
      demo.title = english
        ? ['Demo 1 · Full video (5:24)', 'Demo 2 · Short version (4:01)'][index]
        : chinese
          ? ['演示 1 · 完整版（5分24秒）', '演示 2 · 精简版（4分1秒）'][index]
          : ['데모 1 · 전체 영상 (5분 24초)', '데모 2 · 숏버전 (4분 1초)'][index];
      demo.setAttribute('aria-label', demo.title + (english ? ' (new tab)' : chinese ? '（新标签页）' : ' (새 탭)'));
    });
    const label = waiting
      ? (english ? 'Click to start background music' : chinese ? '点击开始播放背景音乐' : '클릭하면 배경음악이 시작됩니다')
      : english ? (playing ? 'Pause background music' : 'Play background music') : chinese ? (playing ? '暂停背景音乐' : '播放背景音乐') : (playing ? '배경음악 끄기' : '배경음악 켜기');
    for (const control of buttons) {
      control.setAttribute('data-awaiting-gesture', String(waiting));
      control.setAttribute('aria-pressed', String(playing));
      control.setAttribute('aria-label', label);
      control.title = `${label} · Calm Ambient 1·2·3 — The Cynic Project (CC0)`;
    }
  };
  const start = () => {
    if (watchingDemo || muted || !audio.paused) return;
    audio.play().then(sync).catch(error => {
      awaitingGesture = error?.name === 'NotAllowedError';
      sync();
    });
  };
  if (demos.length) {
    // Keep the user's music preference when moving between the two tabs.
    const resume = () => {
      if (!watchingDemo || document.hidden) return;
      watchingDemo = false;
      start();
    };
    const pause = () => {
      if (audio.paused) return;
      watchingDemo = true;
      audio.pause();
    };
    let channel;
    for (const demo of demos) demo.addEventListener('click', () => {
      pause();
      if (!channel && 'BroadcastChannel' in window) {
        channel = new BroadcastChannel('nebookator-demo');
        channel.onmessage = ({data}) => {
          if (data === 'playing') pause();
          if (data === 'closed') resume();
        };
      }
    });
    window.addEventListener('focus', resume);
    document.addEventListener('visibilitychange', resume);
  }
  const toggleMusic = () => {
    watchingDemo = false;
    muted = !audio.paused;
    if (storageKey) {
      try { localStorage.setItem(storageKey, String(muted)); } catch {}
    }
    if (muted) audio.pause(); else start();
    sync();
  };
  for (const control of buttons) control.addEventListener('click', toggleMusic);
  // Browsers may require a user gesture before allowing audible autoplay.
  const unlock = event => {
    if (!buttons.some(control => control.contains(event.target)) && !demos.some(demo => demo.contains(event.target))) {
      watchingDemo = false;
      start();
    }
  };
  // Capture the first interaction even when a 3D or sidebar control handles it.
  // Touch browsers can require the end of the tap before accepting play().
  for (const type of ['pointerdown', 'touchend', 'click', 'keydown']) {
    document.addEventListener(type, unlock, { capture: true, passive: true });
  }
  audio.addEventListener('play', sync);
  audio.addEventListener('pause', sync);
  window.addEventListener('nebookator-language-change', sync);
  sync();
  start();
}
