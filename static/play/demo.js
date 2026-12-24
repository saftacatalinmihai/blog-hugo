(() => {
  const box = document.querySelector('.wasm-demo');
  if (!box) return;
  const game = box.dataset.game;
  const track = (name, props) => {
    if (typeof window.plausible === 'function') window.plausible(name, { props: { demo: game, ...props } });
  };
  const el = selector => box.querySelector(selector);
  const stage = el('.demo-stage'), cover = el('.demo-cover'), bar = el('.demo-bar');
  const start = el('[data-start]'), full = el('[data-full]'), video = el('video');
  let frame;
  cover.hidden = false;
  video.controls = false;
  full.hidden = !document.fullscreenEnabled;

  function showPlayer() {
    cover.hidden = true;
    bar.hidden = false;
  }
  start.onclick = () => {
    track('Demo Play');
    showPlayer();
    video.hidden = true;
    box.classList.add('playing');
    const activeFrame = document.createElement('iframe');
    activeFrame.title = el('strong').textContent;
    activeFrame.src = game === 'delve' ? (box.dataset.src || 'https://delve.mihai-safta.dev/') : '/play/?' + game;
    if (game === 'delve') activeFrame.allow = 'autoplay';
    activeFrame.onload = () => { if (frame === activeFrame) activeFrame.focus({preventScroll:true}); };
    frame = activeFrame;
    stage.append(activeFrame);
  };
  el('[data-watch]').onclick = () => {
    track('Demo Watch Video');
    showPlayer();
    video.controls = true;
    video.play().catch(() => video.focus());
  };
  const stop = el('[data-stop]');
  stop.onclick = async () => {
    let frameModule = null;
    try {
      frameModule = frame?.contentWindow?.Module;
    } catch {
      frameModule = null;
    }
    if (frameModule?.delveStop) {
      stop.disabled = true;
      stop.textContent = frameModule.online ? 'Leaving…' : 'Saving…';
      let timer;
      try {
        await Promise.race([
          frameModule.delveStop(),
          new Promise((_, reject) => {
            timer = setTimeout(() => reject(new Error('Save timed out')), 8000);
          })
        ]);
      } catch (error) {
        console.error('Could not confirm Delve save', error);
        if (!confirm('Delve could not confirm the save. Stop anyway and risk losing progress? Cancel to keep playing.')) {
          frameModule.delveStopping = false;
          frame.focus({preventScroll:true});
          return;
        }
      } finally {
        clearTimeout(timer);
        stop.disabled = false;
        stop.textContent = 'Stop';
      }
    } else if (frame && game === 'delve') {
      const activeFrame = frame;
      let targetOrigin = null;
      try {
        const parsed = new URL(activeFrame.src, location.href);
        if (parsed.origin && parsed.origin !== 'null') targetOrigin = parsed.origin;
      } catch {
        targetOrigin = null;
      }
      if (targetOrigin) {
        stop.disabled = true;
        stop.textContent = 'Leaving…';
        try {
          await new Promise(resolve => {
            const done = () => {
              clearTimeout(timer);
              window.removeEventListener('message', onMessage);
              resolve();
            };
            const onMessage = event => {
              if (event.source === activeFrame.contentWindow &&
                  event.origin === targetOrigin &&
                  event.data?.type === 'delve-stopped') {
                done();
              }
            };
            const timer = setTimeout(done, 1000);
            window.addEventListener('message', onMessage);
            try {
              activeFrame.contentWindow?.postMessage({ type: 'delve-stop' }, targetOrigin);
            } catch {
              done();
            }
          });
        } finally {
          stop.disabled = false;
          stop.textContent = 'Stop';
        }
      }
    }
    track('Demo Stop', { mode: frame ? 'wasm' : 'video' });
    if (document.fullscreenElement === box) document.exitFullscreen().catch(() => {});
    frame?.remove();
    frame = null;
    video.pause();
    video.controls = false;
    video.hidden = false;
    video.load();
    box.classList.remove('playing');
    bar.hidden = true;
    cover.hidden = false;
    start.focus({preventScroll:true});
  };
  full.onclick = async () => {
    const entering = document.fullscreenElement !== box;
    try {
      if (entering) await box.requestFullscreen();
      else await document.exitFullscreen();
      track('Demo Fullscreen', { state: entering ? 'enter' : 'exit' });
    } catch { full.hidden = true; }
  };
  document.addEventListener('fullscreenchange', () => {
    full.textContent = document.fullscreenElement === box ? 'Exit full screen' : 'Full screen';
    frame?.focus({preventScroll:true});
  });
})();
