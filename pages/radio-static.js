// Short filtered noise bursts, synthesized locally without an audio download.
export function createRadioStatic() {
  let context;
  const sources = new Set();
  const unlock = () => {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      context ||= new AudioContext();
      if (context.state === 'suspended') context.resume().catch(() => {});
    } catch {}
  };
  document.addEventListener('pointerdown', unlock, { passive: true });
  document.addEventListener('keydown', unlock);
  return {
    play(count = 1) {
      if (!context || context.state !== 'running') return;
      try {
        for (let i = 0; i < count; i++) {
          const duration = .08 + Math.random() * .07;
          const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * duration), context.sampleRate);
          const samples = buffer.getChannelData(0);
          for (let j = 0; j < samples.length; j++) samples[j] = (Math.random() * 2 - 1) * (Math.random() > .08 ? 1 : .1);
          const source = context.createBufferSource(); source.buffer = buffer;
          const filter = context.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = 1900; filter.Q.value = .7;
          const gain = context.createGain(); const start = context.currentTime + i * .18;
          gain.gain.setValueAtTime(0, start);
          gain.gain.linearRampToValueAtTime(.075, start + .008);
          gain.gain.linearRampToValueAtTime(0, start + duration);
          source.connect(filter); filter.connect(gain); gain.connect(context.destination);
          sources.add(source);
          source.onended = () => { sources.delete(source); source.disconnect(); filter.disconnect(); gain.disconnect(); };
          source.start(start); source.stop(start + duration);
        }
      } catch {}
    },
    stop() { for (const source of sources) { try { source.stop(); } catch {} } sources.clear(); },
  };
}
