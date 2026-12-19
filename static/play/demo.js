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
    frame = document.createElement('iframe');
    frame.title = el('strong').textContent;
    frame.src = '/play/?' + game;
    frame.onload = () => frame?.focus({preventScroll:true});
    stage.append(frame);
  };
  el('[data-watch]').onclick = () => {
    track('Demo Watch Video');
    showPlayer();
    video.controls = true;
    video.play().catch(() => video.focus());
  };
  const stop = el('[data-stop]');
  stop.onclick = async () => {
    const game = frame?.contentWindow.Module;
    if (game?.delveStop) {
      stop.disabled = true;
      stop.textContent = 'Saving…';
      let timer;
      try {
        await Promise.race([
          game.delveStop(),
          new Promise((_, reject) => {
            timer = setTimeout(() => reject(new Error('Save timed out')), 8000);
          })
        ]);
      } catch (error) {
        console.error('Could not confirm Delve save', error);
        if (!confirm('Delve could not confirm the save. Stop anyway and risk losing progress? Cancel to keep playing.')) {
          game.delveStopping = false;
          frame.focus({preventScroll:true});
          return;
        }
      } finally {
        clearTimeout(timer);
        stop.disabled = false;
        stop.textContent = 'Stop';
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
