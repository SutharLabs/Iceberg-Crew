(() => {
  'use strict';

  // Graceful YouTube Playables SDK (ytgame v1) lifecycle wrapper.
  // Safely no-ops outside YouTube so the build also runs cleanly locally.
  const yt = typeof window !== 'undefined' ? window.ytgame : null;
  if (!yt || !yt.game) {
    window.IcebergYTPlayables = { active: false };
    return;
  }

  let firstFrameSent = false;
  let readySent = false;

  const sendFirstFrame = () => {
    if (firstFrameSent) return;
    firstFrameSent = true;
    try { yt.game.firstFrameReady(); } catch {}
  };

  const sendGameReady = () => {
    sendFirstFrame();
    if (readySent) return;
    readySent = true;
    try { yt.game.gameReady(); } catch {}
  };

  window.IcebergYTPlayables = {
    active: true,
    firstFrameReady: sendFirstFrame,
    gameReady: sendGameReady,
    isAudioEnabled: () => {
      try { return yt.system && typeof yt.system.isAudioEnabled === 'function' ? yt.system.isAudioEnabled() : true; }
      catch { return true; }
    },
    sendScore: (value) => {
      try {
        if (yt.engagement && typeof yt.engagement.sendScore === 'function') {
          yt.engagement.sendScore({ value: Math.max(0, Math.round(Number(value) || 0)) });
        }
      } catch {}
    },
    saveData: (jsonString) => {
      try { return yt.game.saveData(String(jsonString)); } catch { return Promise.resolve(); }
    },
    loadData: () => {
      try { return yt.game.loadData(); } catch { return Promise.resolve(''); }
    },
  };

  // Signal firstFrameReady on initial paint and gameReady once window finishes loading.
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(() => sendFirstFrame());
  } else {
    setTimeout(sendFirstFrame, 50);
  }

  if (document.readyState === 'complete') {
    sendGameReady();
  } else {
    window.addEventListener('load', sendGameReady, { once: true });
  }

  // Respect YouTube global audio/pause hooks cleanly.
  try {
    if (yt.system && typeof yt.system.onAudioEnabledChange === 'function') {
      yt.system.onAudioEnabledChange((enabled) => {
        window.dispatchEvent(new CustomEvent('ytgame:audio-change', { detail: { enabled } }));
      });
    }
    if (yt.system && typeof yt.system.onPause === 'function') {
      yt.system.onPause(() => {
        window.dispatchEvent(new CustomEvent('ytgame:pause'));
      });
    }
    if (yt.system && typeof yt.system.onResume === 'function') {
      yt.system.onResume(() => {
        window.dispatchEvent(new CustomEvent('ytgame:resume'));
      });
    }
  } catch {}
})();
