(() => {
  'use strict';

  // Graceful Facebook Instant Games (FBInstant v7.1) lifecycle wrapper.
  // Safely no-ops outside Facebook so the build also runs cleanly locally.
  const fb = typeof window !== 'undefined' ? window.FBInstant : null;
  if (!fb || typeof fb.initializeAsync !== 'function') {
    window.IcebergFBInstant = { active: false };
    return;
  }

  let started = false;
  let progress = 10;
  const bump = (value) => {
    progress = Math.max(progress, Math.min(100, Math.round(value)));
    try { fb.setLoadingProgress(progress); } catch {}
  };

  window.IcebergFBInstant = {
    active: true,
    bumpProgress: bump,
    getPlayerName: () => {
      try { return fb.player.getName(); } catch { return null; }
    },
    saveData: (data) => {
      try { return fb.player.setDataAsync(data); } catch { return Promise.resolve(); }
    },
    loadData: (keys) => {
      try { return fb.player.getDataAsync(keys); } catch { return Promise.resolve({}); }
    },
  };

  fb.initializeAsync()
    .then(() => {
      bump(55);
      const waitForReady = () => {
        if (document.readyState === 'complete') {
          bump(100);
          if (!started) {
            started = true;
            fb.startGameAsync().catch(() => {});
          }
        } else {
          bump(80);
          setTimeout(waitForReady, 120);
        }
      };
      waitForReady();
    })
    .catch((err) => {
      console.warn('FBInstant initialization skipped:', err);
    });
})();
