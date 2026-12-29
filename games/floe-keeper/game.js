(() => {
  'use strict';

  const canvas = document.getElementById('board');
  const ctx = canvas.getContext('2d');
  const $ = (id) => document.getElementById(id);
  const cutFeedback = $('cut-feedback');
  const animalCanvas = $('animal-layer');
  const effectsCanvas = $('effects-layer');
  const effects = effectsCanvas.getContext('2d');
  const breakupScene = window.FloeBreakup;
  const audio = window.FloeIceAudio;
  const undersideRules = window.FloeUndersideRules;
  const undersideRenderer = window.FloeUnderside;
  const undersideLevels = window.FloeUndersideLevels;
  let animalRenderer;
  function setupAnimalRenderer() {
    try { animalRenderer = window.FloeAnimals.create(animalCanvas); }
    catch (error) { console.warn('3D animals could not be initialized', error); }
    animalCanvas.hidden = !animalRenderer;
  }
  const geometry = window.FloeCuts;
  const ice = window.FloeIce;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const portraitLayout = window.matchMedia('(max-width: 680px) and (orientation: portrait)');
  const rawLevels = [
    { name: 'First Drift', trim: 22, margin: .105, tide: 0, crew: [[.48,.53],[.56,.51]], points: [[.1,.16],[.88,.12],[.97,.48],[.88,.83],[.52,.91],[.12,.79],[.04,.44]] },
    { name: 'Narrow Passage', trim: 27, margin: .12, tide: .025, crew: [[.48,.49],[.55,.51]], points: [[.1,.1],[.87,.17],[.96,.42],[.87,.76],[.66,.91],[.22,.86],[.05,.54]] },
    { name: 'Three Together', trim: 31, margin: .13, tide: .03, crew: [[.43,.5],[.5,.53],[.57,.49]], points: [[.12,.12],[.86,.09],[.95,.37],[.89,.73],[.72,.91],[.19,.86],[.04,.54]] },
    { name: 'Windward Edge', trim: 33, margin: .14, tide: .045, crew: [[.46,.48],[.54,.52],[.5,.59]], points: [[.16,.08],[.9,.14],[.98,.51],[.86,.89],[.5,.94],[.12,.83],[.03,.45]] },
    { name: 'Long Blue', trim: 35, margin: .145, tide: .05, crew: [[.4,.49],[.48,.51],[.55,.53]], points: [[.06,.22],[.27,.08],[.84,.11],[.97,.38],[.89,.78],[.58,.92],[.12,.84],[.03,.53]] },
    { name: 'Tide Turn', trim: 37, margin: .15, tide: .062, crew: [[.45,.45],[.53,.48],[.48,.56]], points: [[.09,.1],[.76,.05],[.94,.22],[.98,.61],[.77,.9],[.26,.94],[.05,.68]] },
    { name: 'Last Light', trim: 39, margin: .155, tide: .072, crew: [[.43,.48],[.51,.51],[.57,.48],[.5,.58]], points: [[.14,.07],[.91,.17],[.97,.46],[.87,.84],[.46,.93],[.1,.79],[.03,.43]] },
    { name: 'Open Water', trim: 41, margin: .16, tide: .08, crew: [[.42,.48],[.5,.51],[.57,.5],[.49,.59]], points: [[.08,.13],[.82,.06],[.96,.25],[.93,.72],[.72,.91],[.2,.9],[.04,.61]] },
    { name: 'Shrinking Crest', trim: 42, margin: .162, tide: .09, crew: [[.43,.49],[.51,.52],[.58,.49]], points: [[.11,.13],[.84,.10],[.95,.36],[.88,.76],[.62,.90],[.18,.84],[.05,.52]] },
    { name: 'Cross Current', trim: 43, margin: .165, tide: .098, crew: [[.44,.47],[.52,.51],[.48,.57]], points: [[.10,.11],[.86,.13],[.96,.44],[.86,.82],[.52,.92],[.14,.80],[.05,.46]] },
    { name: 'Pack Ice Squeeze', trim: 44, margin: .168, tide: .106, crew: [[.43,.49],[.50,.52],[.57,.50],[.49,.58]], points: [[.12,.11],[.88,.11],[.96,.45],[.87,.84],[.50,.92],[.14,.82],[.05,.47]] },
    { name: 'Gale Ridge', trim: 45, margin: .17, tide: .115, crew: [[.44,.48],[.51,.51],[.57,.49],[.50,.57]], points: [[.10,.12],[.86,.09],[.95,.39],[.88,.80],[.54,.91],[.15,.83],[.05,.48]] },
    { name: 'Whitecap Drift', trim: 46, margin: .172, tide: .122, crew: [[.44,.49],[.51,.51],[.56,.50],[.49,.57]], points: [[.11,.12],[.85,.12],[.94,.46],[.85,.82],[.51,.90],[.16,.81],[.06,.48]] },
    { name: 'Stormbreaker Floe', trim: 47, margin: .175, tide: .13, crew: [[.44,.48],[.50,.52],[.56,.49],[.50,.58]], points: [[.12,.12],[.86,.10],[.94,.44],[.86,.82],[.52,.91],[.16,.82],[.06,.46]] }
  ];
  const castByLevel = [
    ['penguin','seal'], ['penguin','fox'], ['penguin','seal','fox'], ['penguin','bear','seal'],
    ['penguin','fox','seal'], ['penguin','bear','seal'], ['penguin','seal','fox','penguin'], ['penguin','bear','fox','seal'],
    ['penguin','fox','seal'], ['bear','seal','fox'], ['penguin','bear','fox','seal'], ['seal','bear','penguin','fox'],
    ['bear','fox','seal','penguin'], ['penguin','bear','seal','fox']
  ];
  // Generate 36 additional progressively harder Surface levels (50 Top View levels total).
  const extraSurfaceNames = [
    'Frost Margin', 'Shear Ice', 'Polar Eddy', 'Icebow Bend', 'Brine Channel',
    'Drift Arc', 'Frozen Narrows', 'North Gale', 'Swell Crest', 'Crystal Shelf',
    'Aurora Drift', 'Rime Point', 'Eddy Reef', 'Glacial Spit', 'White Squall',
    'Icefield Edge', 'Breaker Ledge', 'Tempest Floe', 'Arctic Verge', 'Frozen Horizon',
    'Polar Crown', 'Icefall Bend', 'Shatter Rim', 'Bitter Swell', 'Frostline Cut',
    'Driftspire', 'Keel Shadow', 'Cold Front', 'Glacier Crest', 'Tidal Drift',
    'Blizzard Shelf', 'Sea Smoke', 'Arctic Pinch', 'Snowcap Spur', 'Stormwatch',
    'Apex Floe'
  ];
  const extraSurfaceCasts = [
    ['penguin', 'seal', 'fox'], ['penguin', 'bear', 'seal'], ['fox', 'bear', 'seal', 'penguin'],
    ['penguin', 'fox', 'seal'], ['bear', 'seal', 'fox', 'penguin'], ['penguin', 'bear', 'fox', 'seal']
  ];
  extraSurfaceNames.forEach((name, i) => {
    const t = i / (extraSurfaceNames.length - 1);
    const cast = extraSurfaceCasts[i % extraSurfaceCasts.length];
    const crew = cast.length === 3
      ? [[.44, .48], [.51, .52], [.57, .49]]
      : [[.43, .48], [.50, .52], [.57, .49], [.49, .58]];
    const sides = 7 + (i % 3);
    const points = [];
    for (let s = 0; s < sides; s++) {
      const ang = (s / sides) * Math.PI * 2 + i * .23;
      const rx = .42 + Math.sin(s * 2.1 + i * 1.3) * .04;
      const ry = .39 + Math.cos(s * 1.7 + i * .9) * .038;
      points.push([Number((.5 + Math.cos(ang) * rx).toFixed(3)), Number((.51 + Math.sin(ang) * ry).toFixed(3))]);
    }
    rawLevels.push({
      name,
      trim: Math.min(56, Math.round(47 + t * 9)),
      margin: Number((.176 + t * .024).toFixed(3)),
      tide: Number((.132 + t * .078).toFixed(3)),
      crew,
      points
    });
    castByLevel.push(cast);
  });
  // Progressively shrink the floating ice surface area around the crew center as levels advance.
  function shrinkIce(points, crew, scale) {
    if (scale >= .999) return points;
    const cx = crew.reduce((s, p) => s + p[0], 0) / crew.length;
    const cy = crew.reduce((s, p) => s + p[1], 0) / crew.length;
    return points.map(([x, y]) => [cx + (x - cx) * scale, cy + (y - cy) * scale]);
  }
  const levels = rawLevels.map((lvl, index) => {
    const scale = 1 - (index / Math.max(1, rawLevels.length - 1)) * .26;
    return { ...lvl, points: shrinkIce(lvl.points, lvl.crew, scale) };
  });
  const surfaceCrew = {
    penguin: {mass: .10, clearance: .024, name: 'penguin'},
    fox: {mass: .11, clearance: .032, name: 'fox'},
    seal: {mass: .16, clearance: .037, name: 'seal'},
    bear: {mass: .23, clearance: .045, name: 'polar bear'}
  };
  const campaign = [...levels, ...undersideLevels];
  const surfaceCutLimit = 5;
  const coastlines = levels.map((level, index) => weatherCoastline(level.points, index));
  const training = window.FloeTraining;
  const trainingCoastlines = training.map((lesson, index) => weatherCoastline(lesson.points, index + levels.length));
  const cutEdgeIndices = new WeakMap();
  let iceSurfaces = new WeakMap();
  let sideIceSurfaces = new WeakMap();
  let sideIceVolume;
  let waterSurface;
  const key = 'floe-keeper-v1';
  const saved = (() => { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; } })();
  const trainingKey = 'floe-crew-training-v1';
  const trainingSave = (() => {
    try { return JSON.parse(localStorage.getItem(trainingKey)) || {}; } catch { return {}; }
  })();
  let trainingDone = trainingSave.done === true;
  let trainingStep = trainingDone ? null : Math.max(0, Math.min(training.length - 1, Number(trainingSave.step) || 0));
  let guideVisible = true;
  let guidePath = null;
  let {
    levelIndex, lastTopLevel, lastSideLevel, highestTopUnlocked, highestSideUnlocked,
    campaignComplete, bestScore, levelStars, levelBestScores
  } = restoreCampaignProgress(saved);
  let challengeIndex = null, undersideBoard = null, sideSupport = null;
  let keyboardCut = null;
  let pausedSurface = null;
  let score = 0, cuts = 0, removed = 0, poly = [], crew = [], cast = [], originArea = 1;
  let layout = { x: 0, y: 0, w: 0, h: 0, taper: 0 }, drag = null, previous = null, lost = false, reviveUsed = false, scoreBoost = false, braceActive = false;
  let fittedBoard = {width: 0, height: 0};
  let cutAnimation = null, breakup = null, frame = 0;
  let tiltState = { angle: 0, velocity: 0, target: 0, lastTime: 0 };
  let heaveState = { offset: 0, velocity: 0, target: 0, lastTime: 0 };
  let waterRipples = [];
  let celebrationParticles = [];
  let feedbackTimer, resultTimer;
  let muted = (() => { try { return localStorage.getItem('floe-sound') === 'off'; } catch { return false; } })();
  const rewardedAdsEnabled = (() => {
    try { return JSON.parse($('platform-note')?.textContent || '{}')?.rewardedAds === true; }
    catch { return false; }
  })();
  const rewardCooldown = 10 * 60 * 1000;
  const reviveOfferInterval = 60 * 1000;
  const reviveOfferKey = 'floe-keeper-last-revive-offer';
  let lastRewardAt = (() => { try { return Number(sessionStorage.getItem('floe-keeper-last-reward') || 0); } catch { return 0; } })();
  let lastReviveOfferedAt = (() => { try { return Number(sessionStorage.getItem(reviveOfferKey) || 0); } catch { return 0; } })();
  let sdkReady = false, gameplayActive = false, platformMuted = false;
  let startupFinished = false, sdkLoading = false;
  let adBusy = false, adMuted = false, rewardedAdsBlocked = false;
  const inTraining = () => trainingStep !== null && challengeIndex === null;
  const inChallenge = () => challengeIndex !== null;
  const underneath = () => inChallenge() || (!inTraining() && levelIndex >= levels.length);
  const level = () => inChallenge() ? undersideLevels[challengeIndex] :
    inTraining() ? training[trainingStep] : campaign[levelIndex];
  const shoreline = () => underneath() ? level().points : inTraining() ? trainingCoastlines[trainingStep] : coastlines[levelIndex];

  function weatherCoastline(points, seed) {
    return points.flatMap((start, edge) => {
      const end = points[(edge + 1) % points.length];
      const dx = end[0] - start[0], dy = end[1] - start[1], length = Math.hypot(dx, dy);
      const steps = Math.ceil(length * 29);
      const rim = [start];
      for (let i = 1; i < steps; i++) {
        const wave = Math.sin(i * 1.7 + edge * 2.7 + seed) * .009;
        const chip = Math.sin(i * 4.1 + seed * 3 + edge) * .004;
        const angle = (wave + chip) * Math.sin(Math.PI * i / steps);
        const t = i / steps;
        rim.push([start[0] + dx * t - dy / length * angle, start[1] + dy * t + dx / length * angle]);
      }
      return rim;
    });
  }

  function restoreCampaignProgress(data) {
    const firstSide = levels.length, lastLevel = campaign.length - 1;
    const knownTopCounts = {8: 8, 11: 8, 20: 14, 50: 35};
    const savedLevel = Number(data.level ?? 0), savedUnlock = Number(data.highestUnlocked ?? savedLevel);
    const savedFrontier = Math.max(savedLevel, savedUnlock);
    const starsCount = Array.isArray(data.levelStars) ? data.levelStars.length : 0;
    const scoresCount = Array.isArray(data.levelBestScores) ? data.levelBestScores.length : 0;
    const awardsCount = Math.max(starsCount, scoresCount);
    const canInferSize = Number.isInteger(savedLevel) && savedLevel >= 0 &&
      Number.isInteger(savedUnlock) && savedUnlock >= 0 &&
      data.campaignSize == null && data.topLevelCount == null &&
      data.lastTopLevel == null && data.lastSideLevel == null &&
      data.highestTopUnlocked == null && data.highestSideUnlocked == null;
    const awardsIdentifySize = awardsCount >= 11 && knownTopCounts[awardsCount] && savedFrontier < awardsCount;
    // The original campaign placed Side View at indices 8–10 before adding per-level awards or chapter fields.
    const noAwardsLegacy = !Array.isArray(data.levelStars) && !Array.isArray(data.levelBestScores) &&
      savedFrontier >= 8 && savedFrontier <= 10;
    let assumedCount = campaign.length;
    if (canInferSize && awardsIdentifySize) assumedCount = awardsCount;
    if (canInferSize && noAwardsLegacy) assumedCount = 11;
    const savedCount = Math.max(1, Math.trunc(Number(data.campaignSize) || assumedCount));
    const savedTopCount = Math.max(1, Math.min(savedCount,
      Math.trunc(Number(data.topLevelCount) || knownTopCounts[savedCount] || firstSide)));
    const clamp = (value, min, max) => Math.max(min, Math.min(max, Math.trunc(Number(value) || 0)));
    const currentIndex = index => index < savedTopCount
      ? Math.min(index, firstSide - 1)
      : Math.min(firstSide + index - savedTopCount, lastLevel);
    const savedIndex = value => clamp(value, 0, savedCount - 1);
    const resume = currentIndex(savedIndex(data.level));
    const legacyUnlock = savedIndex(data.highestUnlocked ?? data.level);
    const remapAwards = (entries, max) => {
      const result = Array(campaign.length).fill(0);
      if (Array.isArray(entries)) entries.slice(0, Math.min(savedCount, campaign.length)).forEach((value, index) => {
        const current = currentIndex(index);
        result[current] = Math.max(result[current], clamp(value, 0, max));
      });
      return result;
    };
    const levelStars = remapAwards(data.levelStars, 3);
    const levelBestScores = remapAwards(data.levelBestScores, Number.MAX_SAFE_INTEGER);
    const earnedUnlock = (start, end) => {
      for (let i = end; i >= start; i--) {
        if (levelStars[i] || levelBestScores[i]) return Math.min(i + 1, end);
      }
      return start;
    };
    // The versions before stars and the camera switch advanced through Top View first.
    const sequentialSave = (savedCount === 8 || savedCount === 11) && !Array.isArray(data.levelStars);
    const sequentialTopCleared = sequentialSave && (data.completed || legacyUnlock >= savedTopCount);
    const topHint = data.highestTopUnlocked ??
      (sequentialTopCleared ? savedTopCount : legacyUnlock < savedTopCount ? Math.max(legacyUnlock, resume < firstSide ? resume : 0) : 0);
    const highestTopUnlocked = Math.max(clamp(topHint, 0, firstSide - 1), earnedUnlock(0, firstSide - 1));
    const sideHint = data.highestSideUnlocked ?? (legacyUnlock >= savedTopCount ? legacyUnlock : savedTopCount);
    const highestSideUnlocked = Math.max(firstSide, currentIndex(savedIndex(sideHint)),
      resume >= firstSide ? resume : 0, earnedUnlock(firstSide, lastLevel));
    const lastTopLevel = clamp(data.lastTopLevel ?? (resume < firstSide ? resume : highestTopUnlocked), 0, highestTopUnlocked);
    const lastSideLevel = data.lastSideLevel == null
      ? (resume >= firstSide ? resume : highestSideUnlocked)
      : clamp(currentIndex(savedIndex(data.lastSideLevel)), firstSide, highestSideUnlocked);
    return {
      levelIndex: resume < firstSide ? lastTopLevel : lastSideLevel,
      lastTopLevel, lastSideLevel, highestTopUnlocked, highestSideUnlocked, levelStars, levelBestScores,
      campaignComplete: data.completed === true && savedCount === campaign.length && savedTopCount === firstSide,
      bestScore: Math.max(Number(data.bestScore) || 0, ...levelBestScores)
    };
  }

  function save(resume = levelIndex) {
    if (inTraining() || inChallenge()) return;
    if (resume < levels.length) lastTopLevel = resume;
    else lastSideLevel = resume;
    const reachedSide = highestSideUnlocked > levels.length || levelStars[levels.length - 1] > 0;
    const highestUnlocked = reachedSide ? highestSideUnlocked : highestTopUnlocked;
    try {
      localStorage.setItem(key, JSON.stringify({
        level: resume, highestUnlocked, bestScore, completed: campaignComplete,
        campaignSize: campaign.length, topLevelCount: levels.length,
        lastTopLevel, lastSideLevel, highestTopUnlocked, highestSideUnlocked, levelStars, levelBestScores
      }));
      localStorage.setItem('pk:floe-keeper', JSON.stringify({ best: highestUnlocked + 1, completed: campaignComplete }));
    } catch { /* private browsing */ }
  }

  function saveTraining(step = trainingStep) {
    try { localStorage.setItem(trainingKey, JSON.stringify({done: trainingDone, step})); }
    catch { /* private browsing */ }
  }

  function startCampaign() {
    trainingDone = true;
    trainingStep = null;
    saveTraining();
    beginLevel();
  }

  async function initSdk() {
    const sdk = window.CrazyGames?.SDK;
    if (!sdk) return;
    try {
      await sdk.init();
      if (sdk.environment === 'disabled') return;
    } catch { return; }
    sdkReady = true;
    try {
      applyPlatformSettings(sdk.game.settings);
      sdk.game.addSettingsChangeListener?.(applyPlatformSettings);
    } catch { /* The settings module may be unavailable in preview. */ }
    if (!startupFinished) {
      try {
        sdk.game.loadingStart?.();
        sdkLoading = true;
      } catch { /* Loading telemetry is optional during local preview. */ }
    } else if ($('overlay').classList.contains('hidden') && $('levels-overlay').classList.contains('hidden')) {
      signalGameplayStart();
    }
    if (!rewardedAdsEnabled) return;
    try {
      if (await sdk.ad?.hasAdblock?.()) suppressRewardedAds();
    } catch { /* The ad callback can still report availability. */ }
  }
  function applyPlatformSettings(settings) {
    platformMuted = settings?.muteAudio === true;
    updateSoundButton();
  }
  let lastGameplaySignalAt = 0;
  let pendingGameplayTimer = null;
  function flushGameplaySignal(shouldStart) {
    if (!sdkReady) return;
    if (shouldStart && !lost && !gameplayActive) {
      try {
        window.CrazyGames.SDK.game.gameplayStart();
        gameplayActive = true;
        lastGameplaySignalAt = Date.now();
      } catch { /* SDK can be unavailable in preview. */ }
    } else if (!shouldStart && gameplayActive) {
      gameplayActive = false;
      try {
        window.CrazyGames.SDK.game.gameplayStop();
        lastGameplaySignalAt = Date.now();
      } catch { /* SDK can be unavailable in preview. */ }
    }
  }
  function scheduleGameplaySignal(shouldStart) {
    if (!sdkReady) return;
    clearTimeout(pendingGameplayTimer);
    pendingGameplayTimer = null;
    const elapsed = Date.now() - lastGameplaySignalAt;
    if (elapsed >= 1050 || lastGameplaySignalAt === 0) {
      flushGameplaySignal(shouldStart);
    } else {
      pendingGameplayTimer = setTimeout(() => {
        pendingGameplayTimer = null;
        flushGameplaySignal(shouldStart);
      }, 1050 - elapsed);
    }
  }
  function signalGameplayStart() {
    if (!startupFinished || !sdkReady || lost || gameplayActive) return;
    scheduleGameplaySignal(true);
  }
  function signalGameplayStop() {
    if (!gameplayActive && !pendingGameplayTimer) return;
    scheduleGameplaySignal(false);
  }
  function signalHappyTime() {
    if (!sdkReady) return;
    try { window.CrazyGames.SDK.game.happytime?.(); } catch { /* Optional SDK cue. */ }
  }

  function fit() {
    const box = canvas.getBoundingClientRect();
    if (!box.width || !box.height) return;
    fittedBoard = {width: box.width, height: box.height};
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(box.width * dpr); canvas.height = Math.round(box.height * dpr);
    animalCanvas.width = canvas.width;
    animalCanvas.height = canvas.height;
    effectsCanvas.width = canvas.width;
    effectsCanvas.height = canvas.height;
    iceSurfaces = new WeakMap();
    sideIceSurfaces = new WeakMap();
    waterSurface = null;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    effects.setTransform(dpr, 0, 0, dpr, 0, 0);
    drag = null;
    if (portraitLayout.matches) {
      const w = box.width * (undersideBoard ? .84 : .86);
      const h = Math.min(box.height * (undersideBoard ? .72 : .64), w * (undersideBoard ? 1.12 : 1.04));
      layout = {x: (box.width - w) / 2, y: (box.height - h) * (undersideBoard ? .62 : .38),
        w, h, taper: undersideBoard ? 0 : .14, elevation: undersideBoard ? .23 : .27};
    } else if (undersideBoard) {
      layout = {x: box.width * .053, y: box.height * .14, w: box.width * .894, h: box.height * .73, taper: 0};
    } else {
      layout = {x: box.width * .115, y: box.height * .13, w: box.width * .77, h: box.height * .7, taper: 0};
    }
    if (breakup && !undersideBoard && layout.h > 0) breakup.plan = planBreakup(breakup.motion.sign);
    draw();
  }

  // Surface cutting stays on the ice plane. Perspective is applied only at the screen boundary.
  function projectIce(point) {
    if (!layout.taper) return point;
    const [x, y] = point;
    const depth = 1 - layout.taper * (y - .5);
    return [.5 + (x - .5) / depth, .5 + (y - .5) / depth];
  }

  function unprojectIce(point) {
    if (!layout.taper) return point;
    const [x, y] = point;
    const depth = 1 + layout.taper * (y - .5);
    return [.5 + (x - .5) / depth, .5 + (y - .5) / depth];
  }

  const toNorm = (p) => unprojectIce([(p.x - layout.x) / layout.w, (p.y - layout.y) / layout.h]);
  const audioPan = (x) => (x - .5) * 1.45;
  const {area, contains, distanceToBoundary} = geometry;
  function centroid(points) {
    let a = 0, x = 0, y = 0;
    for (let i = 0; i < points.length; i++) { const p = points[i], q = points[(i + 1) % points.length], cross = p[0] * q[1] - q[0] * p[1]; a += cross; x += (p[0] + q[0]) * cross; y += (p[1] + q[1]) * cross; }
    if (Math.abs(a) < 1e-6) return [0.5, 0.5];
    return [x / (3 * a), y / (3 * a)];
  }
  function computeMassProperties(points, animals, isUnderside = false) {
    const buoyancyCenter = centroid(points);
    const iceMass = Math.max(.01, area(points));
    let totalMass = iceMass;
    let weightedX = buoyancyCenter[0] * iceMass;
    let weightedY = buoyancyCenter[1] * iceMass;
    animals.forEach(([x, y], index) => {
      const kind = cast[index];
      const mass = surfaceCrew[kind]?.mass ?? .12;
      totalMass += mass;
      weightedX += x * mass;
      weightedY += y * mass;
    });
    const com = [weightedX / totalMass, weightedY / totalMass];
    const leverX = com[0] - buoyancyCenter[0];
    const momentX = totalMass * leverX;
    const momentY = totalMass * (com[1] - buoyancyCenter[1]);
    const tide = level().tide || 0;
    let heelX, heelY = 0;

    if (isUnderside) {
      // Ice removed below the waterline changes the load lever without shrinking the waterplane.
      const waterline = Math.max(...animals.map(([, y]) => y)) + .07;
      const width = sideWaterplaneWidth(points, waterline);
      const restoring = .09 + 2.4 * width ** 3;
      heelX = momentX / restoring + tide * .15;
    } else {
      const {xx, xy, yy} = waterplaneMoments(points, buoyancyCenter);
      // Solve for heel in both deck directions. A narrow floe resists least across its short axis.
      const kx = .08 + 34 * xx, ky = .08 + 34 * yy, cross = 34 * xy;
      const determinant = kx * ky - cross * cross;
      heelX = (ky * momentX - cross * momentY) / determinant + tide * .20;
      heelY = (kx * momentY - cross * momentX) / determinant;
    }
    const maxAngle = isUnderside ? .16 : .22;
    const targetTilt = Math.max(-maxAngle, Math.min(maxAngle, heelX));
    return {buoyancyCenter, com, leverX, heel: Math.hypot(heelX, heelY), targetTilt};
  }
  function waterplaneMoments(points, [cx, cy]) {
    let twiceArea = 0, xx = 0, yy = 0, xy = 0;
    for (let index = 0; index < points.length; index++) {
      const [ax, ay] = points[index], [bx, by] = points[(index + 1) % points.length];
      const x = ax - cx, y = ay - cy, nextX = bx - cx, nextY = by - cy;
      const cross = x * nextY - nextX * y;
      twiceArea += cross;
      xx += cross * (x * x + x * nextX + nextX * nextX);
      yy += cross * (y * y + y * nextY + nextY * nextY);
      xy += cross * (2 * x * y + x * nextY + nextX * y + 2 * nextX * nextY);
    }
    const winding = Math.sign(twiceArea);
    return {xx: xx * winding / 12, yy: yy * winding / 12, xy: xy * winding / 24};
  }
  function sideWaterplaneWidth(points, waterline) {
    const crossings = [];
    for (let index = 0; index < points.length; index++) {
      const [x, y] = points[index], [nextX, nextY] = points[(index + 1) % points.length];
      if ((y > waterline) === (nextY > waterline)) continue;
      crossings.push(x + (nextX - x) * (waterline - y) / (nextY - y));
    }
    crossings.sort((a, b) => a - b);
    let width = 0;
    for (let index = 1; index < crossings.length; index += 2) width += crossings[index] - crossings[index - 1];
    return width;
  }
  function updateTiltTarget(afterCut = false) {
    if (!poly.length) {
      tiltState = { angle: 0, velocity: 0, target: 0, lastTime: 0 };
      return 0;
    }
    const props = computeMassProperties(poly, crew, !!undersideBoard);
    const equilibriumShift = props.targetTilt - tiltState.target;
    tiltState.target = props.targetTilt;
    if (reducedMotion.matches) {
      tiltState.angle = props.targetTilt;
      tiltState.velocity = 0;
    } else if (afterCut) {
      tiltState.velocity = Math.max(-.38, Math.min(.38, tiltState.velocity + equilibriumShift * 4));
    }
    if (!tiltState.lastTime) tiltState.lastTime = performance.now();
    return equilibriumShift;
  }
  function stepTilt(now) {
    if (reducedMotion.matches) {
      tiltState.angle = tiltState.target;
      tiltState.velocity = 0;
      tiltState.lastTime = now;
      heaveState.offset = heaveState.target;
      heaveState.velocity = 0;
      heaveState.lastTime = now;
      return false;
    }
    const prevTime = tiltState.lastTime || now;
    const dt = Math.min(0.05, Math.max(0.001, (now - prevTime) / 1000));
    tiltState.lastTime = now;
    const springK = undersideBoard ? 18 : 16;
    const damping = undersideBoard ? 4.4 : 4.0;
    const accel = (tiltState.target - tiltState.angle) * springK - tiltState.velocity * damping;
    tiltState.velocity += accel * dt;
    tiltState.angle += tiltState.velocity * dt;
    const tiltSettling = Math.abs(tiltState.target - tiltState.angle) > 0.0005 || Math.abs(tiltState.velocity) > 0.0012;
    if (!tiltSettling) {
      tiltState.angle = tiltState.target;
      tiltState.velocity = 0;
    }
    // Archimedes vertical buoyancy heave: cutting mass buoys the remaining snow block upward.
    const heaveAccel = (heaveState.target - heaveState.offset) * 14 - heaveState.velocity * 3.4;
    heaveState.velocity += heaveAccel * dt;
    heaveState.offset += heaveState.velocity * dt;
    const heaveSettling = Math.abs(heaveState.target - heaveState.offset) > 0.05 || Math.abs(heaveState.velocity) > 0.1;
    if (!heaveSettling) {
      heaveState.offset = heaveState.target;
      heaveState.velocity = 0;
    }
    const ripplesAlive = waterRipples.length > 0;
    return tiltSettling || heaveSettling || ripplesAlive;
  }
  function spawnWaterRipple(normPoint, radiusScale = 1, strength = 1) {
    if (reducedMotion.matches) return;
    waterRipples.push({
      x: normPoint[0], y: normPoint[1],
      start: performance.now(),
      duration: 1100 + radiusScale * 550,
      radiusScale,
      strength
    });
    if (waterRipples.length > 18) waterRipples.shift();
  }
  function drawWaterRipples(now) {
    if (!waterRipples.length) return;
    const kept = [];
    ctx.save();
    for (const r of waterRipples) {
      const t = (now - r.start) / r.duration;
      if (t >= 1) continue;
      kept.push(r);
      const p = screen([r.x, r.y]);
      const ease = 1 - (1 - t) ** 2.4;
      const rx = layout.w * (.06 + .22 * ease) * r.radiusScale;
      const ry = rx * (undersideBoard ? .20 : layout.taper ? .46 : .62);
      const alpha = (1 - t) ** 1.6 * .55 * r.strength;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, rx, ry, 0, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(196, 246, 255, ${alpha.toFixed(3)})`;
      ctx.lineWidth = Math.max(.7, (1 - t) * 2.4);
      ctx.stroke();
      if (t > .12) {
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, rx * .72, ry * .72, 0, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(116, 224, 244, ${(alpha * .52).toFixed(3)})`;
        ctx.lineWidth = Math.max(.5, (1 - t) * 1.4);
        ctx.stroke();
      }
    }
    ctx.restore();
    waterRipples = kept;
  }
  function updateHeave(removedRatio = 0, impulseScale = 0) {
    const floatLift = -Math.min(11, removedRatio * 18);
    heaveState.target = floatLift;
    if (reducedMotion.matches) {
      heaveState.offset = floatLift;
      heaveState.velocity = 0;
    } else if (impulseScale) {
      heaveState.velocity = Math.max(-75, Math.min(75, heaveState.velocity - impulseScale * 85));
    }
    if (!heaveState.lastTime) heaveState.lastTime = performance.now();
  }
  function drawCenterOfMassMarker(tilt, isDragging = false) {
    if (!poly.length || lost || breakup) return;
    const props = computeMassProperties(poly, crew, !!undersideBoard);
    const leanMag = Math.abs(props.leverX);
    if (!isDragging && leanMag < (undersideBoard ? 0.012 : 0.028) && Math.abs(tilt) < (undersideBoard ? 0.014 : 0.026)) return;
    const pivot = screen(props.buoyancyCenter);
    const comPt = screen(props.com);
    const c = Math.cos(tilt), s = Math.sin(tilt);
    const rotate = (pt) => ({
      x: pivot.x + (pt.x - pivot.x) * c - (pt.y - pivot.y) * s,
      y: pivot.y + (pt.x - pivot.x) * s + (pt.y - pivot.y) * c
    });
    const b = pivot;
    const m = rotate(comPt);
    const heavy = Math.abs(props.targetTilt) > 0.085;
    const color = heavy ? '#ff8d7d' : Math.abs(props.targetTilt) > 0.04 ? '#ffcf72' : '#9fffe5';
    ctx.save();
    ctx.strokeStyle = color;
    ctx.globalAlpha = isDragging ? .85 : (undersideBoard ? .62 : .48);
    ctx.lineWidth = 1.4;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(m.x, m.y);
    ctx.stroke();
    ctx.setLineDash([]);
    // Buoyancy center ring
    ctx.beginPath();
    ctx.arc(b.x, b.y, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = '#072230cc';
    ctx.fill();
    ctx.strokeStyle = '#9fffe5';
    ctx.stroke();
    // Weighted center of mass diamond
    ctx.translate(m.x, m.y);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = color;
    ctx.strokeStyle = '#072230';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.rect(-4, -4, 8, 8);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  function stability(points, animals) {
    const stage = level();
    const shelfMargin = stage.margin * .21 - (braceActive ? .014 : 0);
    const shelfReserve = Math.min(...animals.map((animal, index) => {
      const distance = contains(points, animal) ? distanceToBoundary(points, animal) : 0;
      return (distance - surfaceCrew[cast[index]].clearance - shelfMargin) / .115;
    }));
    const {heel} = computeMassProperties(points, animals, false);
    const heelLimit = .24 - stage.margin * .40 + (braceActive ? .042 : 0);
    const heelReserve = 1 - heel / heelLimit;
    const reason = shelfReserve < -1e-6 ? 'shelf' : heelReserve < -1e-6 ? 'heel' : null;
    return {safe: reason === null, reserve: Math.max(0, Math.min(1, shelfReserve, heelReserve)), reason};
  }

  function beginLevel(withBoost = false) {
    signalGameplayStop();
    const stage = level(), practice = inTraining(), bottom = underneath();
    const restoreFocus = $('overlay').contains(document.activeElement);
    undersideBoard = bottom ? undersideRules.create(stage) : null;
    sideSupport = bottom ? undersideRules.assess(undersideBoard) : null;
    keyboardCut = null;
    poly = bottom ? undersideBoard.polygon : shoreline();
    crew = bottom ? stage.crew.map(({x, y}) => [x, y]) : stage.crew.map(point => [...point]);
    cast = bottom ? stage.crew.map(({kind}) => kind) : practice ? stage.cast : castByLevel[levelIndex];
    originArea = bottom ? undersideBoard.initialVolume : area(poly);
    cuts = 0; removed = 0; score = 0; lost = false; reviveUsed = false;
    scoreBoost = withBoost === true; braceActive = false; previous = null; drag = null;
    cutAnimation = null;
    breakup = null;
    tiltState = { angle: 0, velocity: 0, target: 0, lastTime: performance.now() };
    heaveState = { offset: 0, velocity: 0, target: 0, lastTime: performance.now() };
    waterRipples = [];
    audio.stop();
    clearCutFeedback();
    document.body.dataset.mode = practice ? 'training' : 'campaign';
    document.body.dataset.surface = bottom ? 'underside' : 'surface';
    $('level-label').textContent = practice ? 'LESSON' : 'LEVEL';
    $('level').textContent = practice
      ? `${trainingStep + 1} / ${training.length}`
      : bottom
        ? `${String(levelIndex - levels.length + 1).padStart(2, '0')} / ${undersideLevels.length}`
        : `${String(levelIndex + 1).padStart(2, '0')} / ${levels.length}`;
    $('level-name').textContent = stage.name;
    $('chapter-tag').textContent = practice ? 'TRAINING' : bottom
      ? 'SIDE VIEW · BELOW WATERLINE'
      : 'TOP VIEW · ' + ['CALM WATER', 'RISING TIDE', 'OPEN WATER', 'STORM SWELL', 'POLAR GALE'][Math.min(4, Math.floor(levelIndex / 7))];
    $('lesson-dots').hidden = !practice;
    [...$('lesson-dots').children].forEach((dot, index) => {
      dot.classList.toggle('complete', practice && index < trainingStep);
      dot.classList.toggle('current', practice && index === trainingStep);
    });
    labelControl('training-mode', practice ? (trainingDone ? 'Back to levels' : 'Skip training') : 'Training');
    $('training-mode').dataset.skip = String(practice);
    $('training-mode').hidden = false;
    const viewTop = $('view-top'), viewSide = $('view-side');
    if (viewTop && viewSide) {
      viewTop.setAttribute('aria-pressed', String(!bottom));
      viewSide.setAttribute('aria-pressed', String(bottom));
    }
    $('goal-label').textContent = bottom ? 'TRIM BELOW' : stage.requiresBreakup ? 'PRACTICE GOAL' : 'ICE TO TRIM';
    $('goal').textContent = stage.requiresBreakup ? 'Tip the ice' : (bottom ? stage.target : stage.trim) + '%';
    $('mission').textContent = bottom ? 'Keep a thick shelf under the crew.' :
      stage.requiresBreakup ? 'Watch what happens when support gives way.' :
      practice && stage.minCuts > 1 ? `Use at least ${stage.minCuts} cuts.` : 'Keep the crew on stable ice.';
    $('meter-name').textContent = bottom ? 'Support' : 'Balance';
    $('trimmed-name').textContent = bottom ? 'Removed' : 'Trimmed';
    $('cuts-name').textContent = 'Cuts';
    $('board-hint').hidden = practice || bottom;
    $('board-hint').style.opacity = '1';
    clearTimeout(resultTimer); resultTimer = null;
    $('overlay').classList.add('hidden');
    $('levels-overlay')?.classList.add('hidden');
    $('dialog-stars').hidden = true;
    $('score-breakdown').hidden = true;
    $('rest-note').hidden = true;
    $('overlay').querySelector('.dialog')?.classList.remove('grand-victory');
    $('undo').hidden = practice;
    $('undo').disabled = true;
    $('reset').disabled = false;
    labelControl('reset', practice ? 'Restart lesson' : inChallenge() ? 'Restart challenge' : 'Restart level');
    canvas.setAttribute('aria-label', `${bottom ? 'Side view of the ice.' : 'Surface view of the ice.'} Draw a cut from water to water. Use the arrow keys to move, Space to start or finish a cut, and Escape to cancel.`);
    guideVisible = practice || (bottom && !!stage.guide);
    refreshGuide();
    save();
    note(practice || bottom ? stage.instruction : 'Draw a curve from water to water.');
    updateTiltTarget(0);
    tiltState.angle = tiltState.target;
    tiltState.velocity = 0;
    updateHud(); fit();
    if (restoreFocus) canvas.focus({preventScroll: true});
    signalGameplayStart();
  }

  function refreshGuide() {
    const stage = level();
    const guides = inTraining() ? stage.guideVariants || [stage.guide] : [];
    guidePath = guides.find((path) => {
      if (!path) return false;
      const {pieces} = geometry.split(poly, path);
      const kept = pieces?.find((piece) => crew.every((animal) => contains(piece, animal)));
      return kept && area(poly) - area(kept) >= originArea * .03;
    }) || null;
    if (undersideBoard) guidePath = cuts === 0 ? stage.guide || null : null;
    $('guide-toggle').hidden = !guidePath;
    labelControl('guide-toggle', guideVisible ? 'Hide guide' : 'Show guide');
    $('guide-toggle').setAttribute('aria-pressed', String(guideVisible));
  }
  function updateHud() {
    const removedPct = Math.floor(removed * 100 / originArea);
    const st = undersideBoard ? sideSupport : stability(poly, crew);
    $('trimmed').textContent = removedPct + '%';
    $('cuts').textContent = `${cuts} / ${undersideBoard ? level().maxStrokes : surfaceCutLimit}`;
    $('score').textContent = String(Math.floor(score * (scoreBoost ? 2 : 1)));
    $('best-score').textContent = String(bestScore);
    const wobbly = st.reserve < .3;
    $('balance-label').textContent = st.safe ? (wobbly ? (undersideBoard ? 'THIN' : 'WOBBLY') : 'STEADY') :
      undersideBoard ? 'GIVING WAY' : 'TIPPING';
    $('balance-label').style.color = st.safe ? (wobbly ? '#ffcf72' : '#7de7e5') : '#ff8d7d';
    const fill = $('balance-fill'); fill.style.width = 5 + st.reserve * 95 + '%'; fill.classList.toggle('wobbly', wobbly);
    const undoBtn = $('undo');
    if (undoBtn) undoBtn.disabled = !previous || lost || !!cutAnimation || !!breakup || adBusy;
  }
  function viewportPoint([x, y]) { return {x: layout.x + x * layout.w, y: layout.y + y * layout.h}; }
  function screen(point) { return viewportPoint(projectIce(point)); }
  function iceDepth() { return Math.max(15, layout.h * (layout.taper ? .153 : .105)); }
  function planBreakup(sign) {
    const plane = layout.taper ? poly.map(projectIce) : poly;
    const plan = breakupScene.plan({
      polygon: plane, crew: layout.taper ? crew.map(projectIce) : crew, sign, geometry, centroid,
      aspect: layout.w / layout.h,
      depth: iceDepth() / layout.h
    });
    for (const chunk of plan.chunks) chunk.ice = layout.taper ? chunk.shape.map(unprojectIce) : chunk.shape;
    return plan;
  }
  function trace(points, position = screen) {
    ctx.beginPath();
    points.forEach((point, index) => {
      const p = position(point);
      if (index) ctx.lineTo(p.x, p.y);
      else ctx.moveTo(p.x, p.y);
    });
  }
  function requestDraw() {
    if (frame) return;
    frame = requestAnimationFrame((now) => {
      frame = 0;
      draw(now);
    });
  }
  function spawnCelebration(grand = false) {
    if (reducedMotion.matches) return;
    const w = canvas.clientWidth || 640, h = canvas.clientHeight || 420;
    const count = grand ? 120 : 42;
    const palette = ['#ffcf72', '#9fffe5', '#ffffff', '#7de7e5', '#ffb4a2', '#b9f3ff'];
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI * (.15 + Math.random() * .70);
      const speed = grand ? 180 + Math.random() * 340 : 120 + Math.random() * 210;
      celebrationParticles.push({
        x: grand ? w * (.18 + Math.random() * .64) : w * (.38 + Math.random() * .24),
        y: grand ? h * (.15 + Math.random() * .25) : h * .45,
        vx: Math.cos(angle) * speed * (Math.random() < .5 ? -1 : 1) * .65,
        vy: Math.sin(angle) * speed - (grand ? 90 : 40),
        size: grand ? 4 + Math.random() * 6 : 3 + Math.random() * 4.5,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - .5) * 9,
        color: palette[i % palette.length],
        life: 0,
        maxLife: grand ? 2.6 + Math.random() * 1.8 : 1.3 + Math.random() * .8,
        shape: i % 3
      });
    }
    requestDraw();
  }
  function drawCelebration() {
    if (!celebrationParticles.length) return false;
    const dt = .016;
    const kept = [];
    effects.save();
    for (const p of celebrationParticles) {
      p.life += dt;
      if (p.life >= p.maxLife) continue;
      p.vy += 320 * dt;
      p.vx *= .992;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;
      const alpha = Math.max(0, 1 - (p.life / p.maxLife) ** 1.7);
      effects.save();
      effects.translate(p.x, p.y);
      effects.rotate(p.rot);
      effects.globalAlpha = alpha;
      effects.fillStyle = p.color;
      if (p.shape === 0) effects.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * .65);
      else if (p.shape === 1) {
        effects.beginPath();
        effects.arc(0, 0, p.size * .42, 0, Math.PI * 2);
        effects.fill();
      } else {
        effects.beginPath();
        effects.moveTo(0, -p.size * .6);
        effects.lineTo(p.size * .5, p.size * .4);
        effects.lineTo(-p.size * .5, p.size * .4);
        effects.closePath();
        effects.fill();
      }
      effects.restore();
      kept.push(p);
    }
    effects.restore();
    celebrationParticles = kept;
    return celebrationParticles.length > 0;
  }
  function draw(now = performance.now()) {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    ctx.clearRect(0, 0, w, h);
    effects.clearRect(0, 0, w, h);
    drawWater(w, h);
    if (!poly.length) return;
    if (breakup) {
      if (undersideBoard) drawUndersideBreakup(now, w, h);
      else drawBreakup(now, w, h);
      return;
    }
    if (undersideBoard) {
      drawUnderside(now, w, h);
      return;
    }
    const motion = cutAnimation;
    const progress = motion ? cutProgress(motion, now) : 0;
    const celebrating = drawCelebration();
    drawWaterRipples(now);
    const tiltSettling = stepTilt(now);
    // Living tide swell rocks the snow block more noticeably as difficulty/tide rises.
    const activeTide = level().tide || 0;
    const tideSwell = !reducedMotion.matches && activeTide > 0
      ? Math.sin(now * .0016) * activeTide * .38
      : 0;
    const heaveY = heaveState.offset + tideSwell * 28;
    const tilt = tiltState.angle + floeTilt(motion, progress) + tideSwell * .42;
    if (motion && motion.direction.y < 0) drawDetachedIce(motion, progress);
    ctx.save();
    ctx.translate(0, heaveY);
    drawFloeAndResidents(tilt, motion, progress, w, h);
    ctx.restore();
    if (motion && motion.direction.y >= 0) drawDetachedIce(motion, progress);
    ctx.save();
    ctx.translate(0, heaveY);
    drawCenterOfMassMarker(tilt, !!(drag?.points?.length > 1 || keyboardCut?.points?.length > 1));
    ctx.restore();
    drawStrokeOverlay(motion);
    if (motion) {
      if (progress < 1) {
        if (motion.pausedAt === undefined) requestDraw();
      } else {
        cutAnimation = null;
        finishCut();
      }
    } else if (tiltSettling || celebrating || (activeTide > 0 && !reducedMotion.matches && !lost && !breakup)) {
      requestDraw();
    }
  }

  function floeTilt(motion, progress) {
    if (!motion) return 0;
    const wave = Math.sin(progress * Math.PI * 2.1) * Math.sin(progress * Math.PI);
    const rocking = motion.wobble ? .032 : (.005 + .015 * motion.relativeSize) * Math.abs(motion.direction.x);
    return motion.sign * wave * rocking;
  }

  function drawSideIce(polygon, supports = []) {
    const marks = supports.map(support => ({
      ...screen([support.x, support.y]),
      bottomY: screen([support.x, support.bottomY]).y,
      danger: support.danger
    }));
    const surface = sideIceSurface(polygon);
    const {bitmap, x, y, width, height} = surface.volume || {};
    if (bitmap) {
      ctx.drawImage(bitmap, x, y, width, height);
      undersideRenderer.drawSupports(ctx, marks, layout);
    } else {
      undersideRenderer.draw(ctx, {outline: surface.outline, layout, cutEdges: surface.cutEdges, supports: marks});
    }
  }

  function sideIceSurface(polygon) {
    const cached = sideIceSurfaces.get(polygon);
    if (cached) return cached;
    const outline = polygon.map(screen);
    let edges = cutEdgeIndices.get(polygon);
    if (!edges) {
      const original = level().points;
      edges = [];
      polygon.forEach((point, index) => {
        const next = polygon[(index + 1) % polygon.length];
        const middle = [(point[0] + next[0]) / 2, (point[1] + next[1]) / 2];
        if (distanceToBoundary(original, middle) > .0001) edges.push(index);
      });
      cutEdgeIndices.set(polygon, edges);
    }
    const cutEdges = edges.map(index => [outline[index], outline[(index + 1) % outline.length]]);
    let volume;
    if (sideIceVolume === undefined) {
      try { sideIceVolume = window.FloeIceVolume?.create() ?? null; }
      catch (error) {
        sideIceVolume = null;
        console.warn('3D underside could not be initialized', error);
      }
    }
    try { volume = sideIceVolume?.rasterize({outline, layout, cutEdges, elevation: layout.elevation}); }
    catch (error) { console.warn('3D underside could not be drawn', error); }
    const surface = {volume, outline, cutEdges};
    sideIceSurfaces.set(polygon, surface);
    return surface;
  }

  function drawUnderside(now, width, height) {
    const motion = cutAnimation;
    const progress = motion ? cutProgress(motion, now) : 0;
    const celebrating = drawCelebration();
    drawWaterRipples(now);
    const tiltSettling = stepTilt(now);
    const activeTide = level().tide || 0;
    const tideSwell = !reducedMotion.matches && activeTide > 0
      ? Math.sin(now * .0015) * activeTide * .34
      : 0;
    const heaveY = heaveState.offset * .75 + tideSwell * 22;
    const tilt = tiltState.angle + floeTilt(motion, progress) * .54 + tideSwell * .32;
    const pivot = screen(centroid(poly));
    if (motion) drawSideOffcut(motion, progress);
    ctx.save();
    ctx.translate(0, heaveY);
    rotateSurface(pivot, tilt);
    drawSideIce(poly, sideSupport.bridge ? [...sideSupport.supports, sideSupport.bridge] : sideSupport.supports);
    ctx.restore();
    const residents = undersideResidents(motion, progress, tilt).map(animal => {
      const r = rotatePoint(animal, pivot, tilt);
      return { ...animal, x: r.x, y: r.y + heaveY };
    });
    renderResidents(residents, width, height);
    ctx.save();
    ctx.translate(0, heaveY);
    drawCenterOfMassMarker(tilt, !!(drag?.points?.length > 1 || keyboardCut?.points?.length > 1));
    ctx.restore();

    drawStrokeOverlay(motion);
    if (motion) {
      if (progress < 1) {
        if (motion.pausedAt === undefined) requestDraw();
      } else {
        cutAnimation = null;
        finishSideCut();
      }
    } else if (tiltSettling || celebrating || (activeTide > 0 && !reducedMotion.matches && !lost && !breakup)) {
      requestDraw();
    }
  }

  function drawSideOffcut(motion, progress) {
    if (!motion.polygon || reducedMotion.matches) return;
    playOffcutCues(motion, progress);
    if (progress >= 1) return;
    const p = screen(motion.center);
    const drift = progress ** .82;
    ctx.save();
    ctx.translate(motion.direction.x * layout.w * drift * .075, layout.h * drift * .27);
    rotateSurface(p, (motion.direction.x * .17 + .06) * drift);
    ctx.globalAlpha = Math.min(1, (1 - progress) * 3.4);
    drawSideIce(motion.polygon);
    ctx.restore();
  }

  function undersideResidents(motion = null, progress = 0, tilt = 0) {
    const size = Math.min(layout.h * .15, layout.w * (layout.elevation === undefined ? .13 : .161));
    const shift = sideIceSurfaces.get(poly)?.volume?.anchorShift ?? {x: 0, y: 0};
    return sideSupport.supports.map((support, index) => {
      const kind = cast[index];
      const p = screen([support.x, support.y]);
      return {
        x: p.x + shift.x, y: p.y + shift.y, size, kind, index,
        pose: reactionPose(kind, index, motion, progress, tilt)
      };
    });
  }

  function undersideBreakupPlan(weakX) {
    const center = centroid(poly);
    const focus = Math.max(.21, Math.min(.79, weakX ?? center[0]));
    let fracture;
    for (const shift of [0, -.06, .06, -.12, .12, .19, -.19]) {
      const x = Math.max(.12, Math.min(.88, focus + shift));
      const jagged = [[x - .03, -.1], [x + .012, .24], [x - .014, .39], [x + .025, .56], [x - .01, .75], [x + .02, 1.1]];
      const split = geometry.split(poly, jagged);
      if (split.pieces?.every(piece => area(piece) > .018)) {
        fracture = split;
        break;
      }
    }
    const fault = fracture ? (fracture.seam[0][0] + fracture.seam[fracture.seam.length - 1][0]) * .5 : focus;
    const pieces = (fracture?.pieces || [poly]).map(polygon => ({
      polygon, side: centroid(polygon)[0] < fault ? -1 : 1
    }));
    const crewMiddle = (sideSupport.supports.length - 1) / 2;
    const paths = sideSupport.supports.map((support, index) => ({
      support, side: support.x < fault ? -1 : 1, impact: 2320 + index * 122,
      exit: [fault + (index - crewMiddle) * .043, support.y]
    }));
    return {pieces, paths, seam: fracture?.seam || [], center};
  }

  function drawUndersideBreakup(now, width, height) {
    const state = breakup, {plan} = state;
    const time = Math.min(breakupScene.duration, Math.max(0, (state.pausedAt ?? now) - state.start));
    const center = screen(plan.center);
    const clamp = (n) => Math.max(0, Math.min(1, n));
    const progress = clamp((time - breakupScene.splitAt) / 900);
    const drift = progress ** 2 * (3 - 2 * progress);
    const lean = breakupScene.tilt({sign: state.motion.sign}, time) * .64;
    const cameraScale = 1 - drift * .20;
    const camera = {x: width * .5, y: height * .42};
    const inView = (point) => ({
      x: camera.x + (point.x - camera.x) * cameraScale,
      y: camera.y + (point.y - camera.y) * cameraScale
    });
    const shift = (side, fraction = drift) => ({x: side * layout.w * .096 * fraction, y: layout.h * .11 * fraction});
    const perspective = (point, side, amount = drift) => {
      const offset = shift(side, amount);
      const p = rotatePoint(point, center, lean + side * amount * .075);
      return {x: p.x + offset.x, y: p.y + offset.y};
    };
    ctx.save();
    ctx.translate(camera.x, camera.y);
    ctx.scale(cameraScale, cameraScale);
    ctx.translate(-camera.x, -camera.y);
    if (time < 970) drawSideOffcut(state.motion, time / 970);
    if (time < breakupScene.splitAt) {
      ctx.save();
      rotateSurface(center, lean);
      drawSideIce(poly, sideSupport.bridge ? [...sideSupport.supports, sideSupport.bridge] : sideSupport.supports);
      drawUndersideFracture(plan.seam, time);
      ctx.restore();
    } else {
      for (const piece of plan.pieces) {
        const offset = shift(piece.side);
        ctx.save();
        ctx.translate(offset.x, offset.y);
        rotateSurface(center, lean + piece.side * drift * .075);
        drawSideIce(piece.polygon);
        ctx.restore();
      }
    }
    ctx.restore();
    const residents = undersideResidents().map((animal, index) => {
      const path = plan.paths[index];
      const {side, impact} = path;
      const t = clamp((time - 1510) / (impact - 1510));
      const grip = Math.sin(Math.PI * clamp((time - 440) / 1600));
      const age = time - impact;
      const water = age >= 0;
      const base = perspective(animal, side);
      const drop = Math.min(t ** 2 * 1.18, 1);
      const landing = perspective(screen(path.exit), 0, 1);
      landing.y += animal.size * (.72 + (index % 2) * .40);
      const x = water ? landing.x : base.x + (landing.x - base.x) * drop;
      const y = water ? landing.y : base.y + (landing.y - base.y) * drop;
      const pose = {
        ...animal.pose,
        lift: water ? -(.40 + Math.exp(-age / 170) * .60) : -grip * .15,
        roll: side * (grip * .15 + drop * .54) * (water ? Math.exp(-age / 250) : 1),
        headYaw: -side * grip * .29,
        limbs: grip * (.60 + Math.sin(time * .028 + index) * .17),
        stride: Math.sin(time * .04 + index) * grip * .43,
        pitch: drop * .40
      };
      const position = inView({x, y});
      const size = animal.size * cameraScale;
      if (water) drawSplash(position, age, size, index);
      return {...animal, ...position, size, pose, waterline: water ? position.y + size * .07 : undefined};
    });
    renderResidents(residents, width, height);
    finishBreakupFrame(state, time);
  }

  function drawUndersideFracture(seam, time) {
    const growth = Math.max(0, Math.min(1, (time - 400) / 570));
    const count = Math.ceil(seam.length * growth);
    if (count < 2) return;
    ctx.save();
    ctx.lineCap = 'round';
    trace(seam.slice(0, count));
    ctx.strokeStyle = '#e4fbffbd';
    ctx.lineWidth = 4.4;
    ctx.stroke();
    ctx.strokeStyle = '#143a51';
    ctx.lineWidth = 1.9 + growth;
    ctx.stroke();
    ctx.restore();
  }

  const reactions = {
    penguin: {jump: .31, limbs: .75, recoil: -.22, nod: .23},
    seal: {jump: .06, limbs: .44, recoil: -.42, nod: -.28},
    fox: {jump: .19, limbs: .42, recoil: .25, nod: .25},
    bear: {jump: .09, limbs: .60, recoil: -.17, nod: .23}
  };

  function restingYaw(kind) {
    return layout.taper && kind === 'seal' ? .84 : 0;
  }

  function reactionPose(kind, index, motion, progress, tilt) {
    const t = Math.max(0, Math.min(1, (progress - index * .025) / (1 - index * .025)));
    const flinch = motion ? Math.sin(Math.PI * Math.min(1, t / .51)) : 0;
    const brace = motion?.wobble ? Math.sin(Math.PI * t) : 0;
    const towardCut = motion ? Math.max(-1, Math.min(1, (motion.center[0] - crew[index][0]) * 4)) : 0;
    const species = reactions[kind];
    return {
      lift: species.jump * flinch - brace * (kind === 'bear' || kind === 'fox' ? .09 : 0),
      pitch: species.recoil * flinch + brace * .08,
      roll: tilt * (brace ? .78 : -.3),
      yaw: restingYaw(kind) + towardCut * flinch * .11,
      headYaw: towardCut * (flinch * .47 + brace * .13),
      headPitch: species.nod * flinch - brace * .10,
      limbs: species.limbs * (flinch * .86 + brace * .63),
      blink: motion && t < .24 ? Math.max(0, 1 - Math.abs(t - .15) / .075) : 0,
      tail: (motion?.sign || 0) * Math.sin(progress * 11) * (flinch * .43 + brace * .18)
    };
  }

  function drawFloeAndResidents(tilt, motion, progress, width, height) {
    const pivot = screen(centroid(poly));
    const c = Math.cos(tilt), s = Math.sin(tilt);
    const residents = crew.map((point, index) => {
      const p = screen(point), kind = cast[index];
      const x = p.x - pivot.x, y = p.y - pivot.y;
      return {
        x: pivot.x + x * c - y * s,
        y: pivot.y + x * s + y * c,
        size: surfaceResidentSize(point), kind, index,
        pose: reactionPose(kind, index, motion, progress, tilt)
      };
    });
    ctx.save();
    ctx.translate(pivot.x, pivot.y);
    ctx.rotate(tilt);
    ctx.translate(-pivot.x, -pivot.y);
    drawIceFloe(poly);
    ctx.restore();
    renderResidents(residents, width, height);
  }

  function surfaceResidentSize([, y]) {
    if (!layout.taper) return Math.min(layout.w * .082, layout.h * .139);
    const groupScale = .112 - Math.max(0, crew.length - 2) * .008;
    return Math.min(layout.w * groupScale / (1 - layout.taper * (y - .5)), layout.h * .145);
  }

  function renderResidents(residents, width, height) {
    residents.sort((a, b) => a.y - b.y);
    if (animalRenderer) {
      for (const animal of residents) {
        if (animal.waterline === undefined) drawAnimalShadow(animal);
      }
      animalRenderer.render(residents, width, height, layout.elevation);
    } else {
      for (const animal of residents) {
        ctx.save();
        if (animal.waterline !== undefined) {
          ctx.beginPath();
          ctx.rect(0, 0, width, Math.max(0, animal.waterline));
          ctx.clip();
        }
        ctx.translate(animal.x, animal.y - animal.pose.lift * animal.size);
        ctx.rotate(-animal.pose.roll);
        drawAnimal({x: 0, y: -animal.size * .41}, animal.kind, animal.index);
        ctx.restore();
      }
    }
  }

  function drawAnimalShadow({x, y, size, kind, pose}) {
    const span = size * (kind === 'seal' ? .90 : .75);
    ctx.save();
    ctx.translate(x + span * .12, y + size * .05);
    ctx.scale(1, .33);
    const shadow = ctx.createRadialGradient(0, 0, span * .08, 0, 0, span);
    shadow.addColorStop(0, 'rgba(9, 45, 61, .41)');
    shadow.addColorStop(.43, 'rgba(9, 45, 61, .26)');
    shadow.addColorStop(1, 'rgba(9, 45, 61, 0)');
    ctx.globalAlpha = 1 - Math.max(0, pose.lift);
    ctx.fillStyle = shadow;
    ctx.fillRect(-span, -span, span * 2, span * 2);
    ctx.restore();
  }

  function rotatePoint(point, pivot, angle) {
    const dx = point.x - pivot.x, dy = point.y - pivot.y;
    const sine = Math.sin(angle), cosine = Math.cos(angle);
    return {x: pivot.x + dx * cosine - dy * sine, y: pivot.y + dx * sine + dy * cosine};
  }

  function rotateSurface(pivot, angle) {
    ctx.translate(pivot.x, pivot.y);
    ctx.rotate(angle);
    ctx.translate(-pivot.x, -pivot.y);
  }

  function fragmentPosition(point, chunk, plan, time) {
    const drift = breakupScene.drift(chunk, time);
    const p = rotatePoint(viewportPoint(point), viewportPoint(chunk.center), drift.rotation);
    p.x += drift.x * layout.w;
    p.y += (drift.y + drift.sink) * layout.h;
    return rotatePoint(p, viewportPoint(plan.center), breakupScene.tilt(plan, time));
  }

  function drawBreakup(now, width, height) {
    const state = breakup;
    const {plan} = state;
    const time = Math.min(breakupScene.duration, Math.max(0, (state.pausedAt ?? now) - state.start));
    const tilt = breakupScene.tilt(plan, time);
    const separation = Math.max(0, Math.min(1, (time - breakupScene.splitAt) / 1050));
    const zoom = layout.taper ? 1 - .17 * separation ** 2 * (3 - 2 * separation) : 1;
    const camera = {x: width * .5, y: height * .5};
    const inView = (point) => ({x: camera.x + (point.x - camera.x) * zoom, y: camera.y + (point.y - camera.y) * zoom});
    ctx.save();
    ctx.translate(camera.x, camera.y);
    ctx.scale(zoom, zoom);
    ctx.translate(-camera.x, -camera.y);
    if (time < 950 && state.motion.polygon) drawDetachedIce(state.motion, time / 950);
    rotateSurface(viewportPoint(plan.center), tilt);
    if (time < breakupScene.splitAt) {
      drawIceFloe(poly);
      drawGrowingCracks(plan.seams, time);
    } else {
      for (const chunk of plan.chunks.slice().sort((a, b) => a.center[1] - b.center[1])) {
        const drift = breakupScene.drift(chunk, time);
        ctx.save();
        ctx.translate(drift.x * layout.w, (drift.y + drift.sink) * layout.h);
        rotateSurface(viewportPoint(chunk.center), drift.rotation);
        drawIceFloe(chunk.ice);
        ctx.restore();
      }
    }
    ctx.restore();
    const residents = plan.paths.map((path, index) => {
      const motion = breakupScene.animal(path, time);
      const kind = cast[index];
      const size = surfaceResidentSize(crew[index]) * zoom;
      const impact = inView(fragmentPosition(path.exit, path.owner, plan, path.impact));
      const p = inView(fragmentPosition(motion.point, path.owner, plan, time));
      const inWater = motion.waterAge >= 0;
      const scramble = Math.sin(time * .037 + index * 1.6) * motion.hold;
      const brace = motion.hold * (1 - motion.fall);
      const swim = inWater ? .40 + Math.exp(-motion.waterAge / 190) * .62 + Math.sin(motion.waterAge * .014) * .06 : 0;
      const stride = scramble * ((kind === 'penguin' ? .57 : .38) + motion.slide * .36);
      const flex = kind === 'seal' ? -.17 : .28;
      const pose = {
        lift: -.20 * brace + (kind === 'penguin' ? .08 : .045) * stride - swim,
        pitch: flex * brace + motion.fall * .65 * (inWater ? Math.exp(-motion.waterAge / 165) : 1),
        roll: tilt * .52 + path.sign * (.11 * scramble + motion.fall * .26) * (inWater ? Math.exp(-motion.waterAge / 195) : 1),
        yaw: restingYaw(kind) + path.sign * (.18 * brace + .18 * motion.slide),
        headYaw: path.sign * .31 * brace,
        headPitch: .24 * brace - motion.fall * .30,
        limbs: brace * (.56 + .26 * scramble) + motion.fall * (inWater ? .10 : .63),
        stride,
        blink: Math.max(0, 1 - Math.abs(time - (650 + index * 34)) / 75),
        tail: brace * .32 * scramble
      };
      if (inWater) {
        drawSplash(impact, motion.waterAge, size, index);
        return {x: impact.x, y: impact.y, kind, index, size, pose, waterline: impact.y + size * .06};
      }
      if (time > breakupScene.splitAt && !reducedMotion.matches) {
        drawIceScrapes(p, stride, brace, motion.slide, size);
      }
      return {x: p.x, y: p.y, kind, index, size, pose};
    });
    renderResidents(residents, width, height);

    finishBreakupFrame(state, time);
  }

  function finishBreakupFrame(state, time) {
    if (state.done) return;
    playBreakupCues(state, time);
    const lastSplash = state.plan.paths.at(-1).impact;
    const phase = time >= lastSplash ? 'water' : time >= 1770 ? 'sliding' : time >= 830 ? 'gripping' : 'tilting';
    if (phase !== state.phase) {
      state.phase = phase;
      note({gripping: 'The ice is cracking. The animals are trying to hold on.',
        sliding: 'The ice is breaking apart. The animals are slipping.',
        water: 'The animals have fallen into the water.'}[phase]);
    }
    if (time < breakupScene.duration) {
      if (state.pausedAt === undefined) requestDraw();
    }
    else {
      state.done = true;
      if (inTraining() && level().requiresBreakup) completeLesson();
      else fail(state.reason);
    }
  }

  function drawIceScrapes(p, stride, brace, slide, size) {
    const reach = .20 + slide * .16;
    effects.save();
    effects.translate(p.x, p.y + size * .1);
    effects.lineWidth = 1;
    effects.strokeStyle = `rgba(208, 249, 255, ${Math.abs(stride) * brace * .64})`;
    for (const side of [-1, 1]) {
      effects.beginPath();
      effects.moveTo(side * size * .33, size * .10);
      effects.lineTo(side * size * (.34 + reach * .38), size * reach);
      effects.lineTo(side * size * (.36 + reach * .68), size * (reach + .07));
      effects.stroke();
    }
    effects.restore();
  }

  function drawGrowingCracks(seams, time) {
    ctx.save();
    ctx.beginPath();
    poly.forEach((point, i) => {
      const p = screen(point);
      if (i) ctx.lineTo(p.x, p.y);
      else ctx.moveTo(p.x, p.y);
    });
    ctx.closePath();
    ctx.clip();
    for (const [index, seam] of seams.entries()) {
      const growth = Math.max(0, Math.min(1, (time - 370 - index * 230) / 490));
      const count = Math.ceil(seam.length * growth);
      if (count < 2) continue;
      trace(seam.slice(0, count), viewportPoint);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#dff9ffb0';
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.strokeStyle = '#113b52';
      ctx.lineWidth = 1 + growth * 3.4;
      ctx.stroke();
      for (let i = 3; i < count - 1; i += 4) {
        const p = viewportPoint(seam[i]), a = viewportPoint(seam[i - 1]);
        const dx = p.x - a.x, dy = p.y - a.y;
        const side = i % 3 ? .64 : -.74;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + dx * .43 - dy * side, p.y + dy * .43 + dx * side);
        ctx.lineTo(p.x + dx * .98 - dy * side * 1.31, p.y + dy * .98 + dx * side * 1.31);
        ctx.lineWidth = 1.05;
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawSplash(impact, age, size, index) {
    if (age > 1000 || reducedMotion.matches) return;
    const t = Math.min(1, age / 1000);
    effects.save();
    effects.translate(impact.x, impact.y);
    for (let i = 0; i < 3; i++) {
      const wave = Math.max(0, (t - i * .095) / (1 - i * .095));
      if (!wave) continue;
      effects.beginPath();
      effects.ellipse(0, 0, size * (.21 + wave * 1.83), size * (.045 + wave * .49), 0, 0, Math.PI * 2);
      effects.strokeStyle = `rgba(186, 245, 255, ${(1 - wave) * (.56 - i * .1)})`;
      effects.lineWidth = Math.max(.6, 2 * (1 - wave));
      effects.stroke();
    }
    for (let i = 0; i < 26; i++) {
      const seed = ((i * .618 + index * .47) % 1);
      const step = (age - (i % 7) * 13) / (255 + seed * 180);
      if (step <= 0 || step >= 1) continue;
      const x = size * (seed - .5) * (step * 2.32 + .2);
      const y = -size * Math.sin(step * Math.PI) * (.25 + i % 11 * .075);
      effects.beginPath();
      effects.ellipse(x, y, Math.max(.65, size * (.026 + i % 5 * .006) * (1 - step * .7)), size * .035, seed * 2.2, 0, Math.PI * 2);
      effects.fillStyle = `rgba(218, 251, 255, ${(1 - step) * .94})`;
      effects.fill();
    }
    effects.restore();
  }

  function playBreakupCues(state, time) {
    if (reducedMotion.matches) return;
    function at(id, when, play) {
      if (time < when || state.played.has(id)) return;
      state.played.add(id);
      if (!document.hidden) play();
    }
    const pan = audioPan(state.plan.center[0]);
    const side = state.motion.sign;
    at('strain', 180, () => audio.cue('creak', pan, .72));
    at('first crack', 385, () => audio.cue('crack', pan + side * .22, .58));
    at('second crack', 725, () => audio.cue('crack', pan - side * .18, .69));
    at('crew braces', 885, () => callNearestAnimal(state.motion, .65));
    at('break', breakupScene.splitAt, () => audio.cue('crack', pan, .95));
    at('ice slumps into water', breakupScene.splitAt + 425, () => audio.cue('berg-drop', pan + side * .12, .86));
    state.plan.paths.forEach((path, index) => {
      const kind = cast[index];
      const animalPan = audioPan(crew[index][0]);
      const splashSize = kind === 'bear' ? .76 : kind === 'seal' ? .65 : .52;
      at(`fall ${index}`, path.impact - 185, () => audio.animal(kind, 'fall', animalPan, .64));
      at(`splash ${index}`, path.impact, () => audio.cue('splash', audioPan(path.exit[0]), splashSize));
    });
  }

  function cutProgress(motion, now) {
    return Math.min(1, Math.max(0, ((motion.pausedAt ?? now) - motion.start) / motion.duration));
  }

  function callNearestAnimal(motion, strength) {
    const [x, y] = motion.center;
    let closest = 0;
    let distance = Infinity;
    crew.forEach(([animalX, animalY], index) => {
      const next = (animalX - x) ** 2 + (animalY - y) ** 2;
      if (next >= distance) return;
      closest = index;
      distance = next;
    });
    audio.animal(cast[closest], 'alert', audioPan(crew[closest][0]), strength);
  }

  function playOffcutCues(motion, progress) {
    const pan = audioPan(motion.center[0]);
    if (!motion.breaking && !motion.reacted && progress >= .15) {
      motion.reacted = true;
      callNearestAnimal(motion, motion.wobble ? .63 : .48);
      if (motion.wobble) audio.cue('creak', pan, .38);
    }
    if (motion.impactPlayed || progress < .65) return;
    motion.impactPlayed = true;
    const mass = Math.min(.84, .39 + motion.relativeSize * 1.14);
    audio.cue('ice-drop', pan + motion.direction.x * .17, mass * (undersideBoard ? .78 : 1));
  }

  function drawWater(w, h) {
    if (!waterSurface) {
      waterSurface = document.createElement('canvas');
      waterSurface.width = canvas.width;
      waterSurface.height = canvas.height;
      const surface = waterSurface.getContext('2d');
      surface.setTransform(waterSurface.width / w, 0, 0, waterSurface.height / h, 0, 0);
      paintWater(surface, w, h);
    }
    ctx.drawImage(waterSurface, 0, 0, w, h);
  }

  function paintWater(surface, w, h) {
    if (undersideBoard) {
      paintBelowWaterline(surface, w, h);
      return;
    }
    const light = surface.createRadialGradient(w * .43, h * .36, 0, w * .52, h * .55, Math.max(w, h) * .64);
    light.addColorStop(0, '#226980');
    light.addColorStop(.48, '#17485f');
    light.addColorStop(.82, '#0e2f44');
    light.addColorStop(1, '#081d2c');
    surface.fillStyle = light;
    surface.fillRect(0, 0, w, h);
    // Soft ambient caustic glow radiating beneath the floating snow block for grounded 3D depth.
    const pool = surface.createRadialGradient(
      layout.x + layout.w * .5, layout.y + layout.h * .52, layout.w * .08,
      layout.x + layout.w * .5, layout.y + layout.h * .54, Math.max(layout.w, layout.h) * .72
    );
    pool.addColorStop(0, 'rgba(98, 212, 232, .18)');
    pool.addColorStop(.45, 'rgba(42, 138, 168, .10)');
    pool.addColorStop(1, 'rgba(12, 42, 62, 0)');
    surface.fillStyle = pool;
    surface.fillRect(0, 0, w, h);
    const horizon = layout.taper ? .058 : 0;
    if (horizon) {
      const distance = surface.createLinearGradient(0, 0, 0, h);
      distance.addColorStop(0, '#214258');
      distance.addColorStop(horizon - .006, '#426779');
      distance.addColorStop(horizon + .002, '#32596d');
      distance.addColorStop(horizon + .071, '#32596d55');
      distance.addColorStop(.29, '#32596d00');
      distance.addColorStop(1, '#32596d00');
      surface.fillStyle = distance;
      surface.fillRect(0, 0, w, h);
    }
    for (let i = 0; i < 54; i++) {
      const x = w * ((i * .618033) % 1), depth = (i * .381967 + .13) % 1;
      const y = h * (horizon + (1 - horizon) * depth);
      const length = w * (.035 + (i % 7) * .014) * (horizon ? .52 + depth * .85 : 1);
      const shine = surface.createLinearGradient(x - length, 0, x + length, 0);
      shine.addColorStop(0, '#8ddce600');
      shine.addColorStop(.48, i % 6 ? '#8ddce620' : '#a9f1ef39');
      shine.addColorStop(1, '#8ddce600');
      surface.strokeStyle = shine;
      surface.lineWidth = .7 + i % 4 * .2;
      surface.beginPath();
      const wave = h * (horizon ? .002 + depth * .006 : .009);
      surface.moveTo(x - length, y + wave);
      surface.bezierCurveTo(x - length * .45, y - wave, x + length * .49, y + wave, x + length, y);
      surface.stroke();
    }
  }

  function paintBelowWaterline(surface, w, h) {
    const waterline = layout.y + layout.h * .178;
    const horizon = waterline / h;
    const water = surface.createLinearGradient(0, 0, 0, h);
    water.addColorStop(0, '#172f44');
    water.addColorStop(horizon - .02, '#3d6273');
    water.addColorStop(horizon - .003, '#487485');
    water.addColorStop(horizon + .008, '#28566c');
    water.addColorStop(horizon + .13, '#1e485d');
    water.addColorStop(horizon + .39, '#10354a');
    water.addColorStop(1, '#081e30');
    surface.fillStyle = water;
    surface.fillRect(0, 0, w, h);

    surface.save();
    surface.translate(w * .34, waterline);
    surface.scale(w * .68, h * .57);
    const skylight = surface.createRadialGradient(0, 0, 0, 0, 0, 1);
    skylight.addColorStop(0, 'rgba(146, 220, 226, .25)');
    skylight.addColorStop(.46, 'rgba(96, 187, 208, .13)');
    skylight.addColorStop(1, 'rgba(70, 164, 197, 0)');
    surface.fillStyle = skylight;
    surface.fillRect(-1, -1, 2, 2);
    surface.restore();

    for (let i = 0; i < 56; i++) {
      const x = w * ((i * .618033) % 1);
      const depth = ((i * .381966 + .12) % 1) ** 3;
      const y = waterline + h * (depth * .49 - .022);
      const length = w * (.025 + i % 11 * .009) * (1 + depth * .7);
      const wave = h * (.001 + depth * .012) * Math.sin(i * 1.8);
      const shine = surface.createLinearGradient(x - length, 0, x + length, 0);
      shine.addColorStop(0, 'rgba(142, 217, 229, 0)');
      shine.addColorStop(.47, `rgba(142, 217, 229, ${(.075 + (i % 6) * .024) * (1 - depth * .85)})`);
      shine.addColorStop(1, 'rgba(142, 217, 229, 0)');
      surface.beginPath();
      surface.moveTo(x - length, y + wave);
      surface.bezierCurveTo(x - length * .20, y - wave * 1.3, x + length * .23, y + wave, x + length, y);
      surface.strokeStyle = shine;
      surface.lineWidth = .7 + i % 4 * .2;
      surface.stroke();
    }

    const depthShade = surface.createRadialGradient(w * .52, h * .36, h * .08, w * .51, h * .44, Math.max(w * .62, h * .72));
    depthShade.addColorStop(.30, 'rgba(4, 14, 31, 0)');
    depthShade.addColorStop(1, 'rgba(4, 14, 31, .44)');
    surface.fillStyle = depthShade;
    surface.fillRect(0, 0, w, h);
  }

  function drawIceFloe(polygon) {
    let surface = iceSurfaces.get(polygon);
    if (!surface) {
      surface = paintIceFloe(polygon);
      iceSurfaces.set(polygon, surface);
    }
    ctx.drawImage(surface.bitmap, surface.x, surface.y, surface.width, surface.height);
  }

  function paintIceFloe(polygon) {
    const outline = polygon.map(screen);
    let edges = cutEdgeIndices.get(polygon);
    if (!edges) {
      const shore = shoreline();
      edges = [];
      if (polygon !== shore) polygon.forEach((point, index) => {
        const next = (index + 1) % polygon.length, end = polygon[next];
        const midpoint = [(point[0] + end[0]) / 2, (point[1] + end[1]) / 2];
        if (distanceToBoundary(shore, midpoint) > .0001) edges.push([index, next]);
      });
      cutEdgeIndices.set(polygon, edges);
    }
    const cutEdges = edges.map(([start, end]) => [outline[start], outline[end]]);
    const padding = 45, depth = iceDepth();
    const xs = outline.map((point) => point.x), ys = outline.map((point) => point.y);
    const x = Math.floor(Math.min(...xs) - padding), y = Math.floor(Math.min(...ys) - padding);
    const width = Math.ceil(Math.max(...xs) + padding + depth * .12 - x);
    const height = Math.ceil(Math.max(...ys) + padding + depth - y);
    const bitmap = document.createElement('canvas');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    bitmap.width = Math.ceil(width * dpr);
    bitmap.height = Math.ceil(height * dpr);
    const paint = bitmap.getContext('2d');
    paint.setTransform(bitmap.width / width, 0, 0, bitmap.height / height, 0, 0);
    paint.translate(-x, -y);
    ice.draw(paint, outline, {depth, cutEdges, materialBounds: layout});
    return {bitmap, x, y, width, height};
  }

  function drawDetachedIce(motion, progress) {
    playOffcutCues(motion, progress);
    if (progress >= 1) return;
    // Exponential water drag deceleration + subtle buoyant bobbing as the cut snow block drifts away.
    const drift = 1 - (1 - progress) ** 2.35;
    const bob = Math.sin(progress * Math.PI * 3.0) * (1 - progress) * Math.min(7, layout.h * .02);
    const center = screen(motion.center);
    const offsetX = motion.direction.x * layout.w * .19 * drift;
    const offsetY = motion.direction.y * layout.h * .22 * drift + bob;
    const roll = motion.direction.x * drift * .11 + Math.sin(progress * Math.PI * 2.2) * (1 - progress) * .025;
    ctx.save();
    ctx.translate(center.x + offsetX, center.y + offsetY);
    ctx.rotate(roll);
    ctx.scale(1 - progress * .06, 1 - progress * .11);
    ctx.translate(-center.x, -center.y);
    ctx.globalAlpha = Math.min(1, (1 - progress) * 2.6);
    drawIceFloe(motion.polygon);
    ctx.restore();
  }

  function drawCutGuide(points) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    trace(points);
    ctx.strokeStyle = '#0b384bc9';
    ctx.lineWidth = 4.5;
    ctx.stroke();
    ctx.strokeStyle = '#e6fcff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    const tip = screen(points[points.length - 1]);
    ctx.beginPath();
    ctx.arc(tip.x, tip.y, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = '#e6fcff';
    ctx.fill();
    ctx.restore();
  }

  function computeCutPreview(stroke) {
    if (!stroke || stroke.length < 2 || !poly.length) return null;
    try {
      if (undersideBoard) {
        const result = undersideRules.preview(undersideBoard, stroke);
        if (result.error) return {valid: false, label: result.error.includes('upper ledge') ? 'Too high' : result.error.includes('crew') ? 'Hits crew' : ''};
        const pct = Math.max(1, Math.round(result.removed * 100 / originArea));
        const savedState = undersideRules.snapshot(undersideBoard);
        let safe = true, wobbly = false;
        try {
          undersideBoard.polygon = result.polygon;
          undersideBoard.removed = undersideBoard.initialVolume - area(result.polygon);
          const check = undersideRules.assess(undersideBoard);
          safe = check.safe;
          wobbly = check.reserve < .3;
        } finally {
          undersideRules.restore(undersideBoard, savedState);
        }
        const nextProps = computeMassProperties(result.polygon, crew, true);
        const leanTag = Math.abs(nextProps.targetTilt) > .026
          ? (nextProps.targetTilt < 0 ? ' · Leans left' : ' · Leans right')
          : '';
        return {
          valid: true, safe, wobbly, piece: result.discarded,
          label: safe ? `+${pct}% · ${wobbly ? 'Thin' : 'Steady'}${leanTag}` : `+${pct}% · Giving way!`
        };
      }
      const {pieces, error} = geometry.split(poly, stroke);
      if (error || !pieces) return null;
      const keepIndex = pieces.findIndex(piece => crew.every(animal => contains(piece, animal)));
      if (keepIndex < 0) return {valid: false, label: 'Splits crew'};
      const next = pieces[keepIndex];
      const crowded = crew.findIndex((animal, index) => distanceToBoundary(next, animal) < surfaceCrew[cast[index]].clearance);
      if (crowded >= 0) return {valid: false, label: `Too close to ${surfaceCrew[cast[crowded]].name}`};
      const detached = pieces[1 - keepIndex];
      const amount = area(detached);
      if (amount < originArea * .03 || area(next) < .08) return null;
      const pct = Math.max(1, Math.round(amount * 100 / originArea));
      const check = stability(next, crew);
      const nextProps = computeMassProperties(next, crew, false);
      const leanTag = Math.abs(nextProps.targetTilt) > .026
        ? (nextProps.targetTilt < 0 ? ' · Leans left' : ' · Leans right')
        : '';
      const wobbly = check.reserve < .3;
      return {
        valid: true, safe: check.safe, wobbly, piece: detached,
        label: check.safe ? `+${pct}% · ${wobbly ? 'Wobbly' : 'Steady'}${leanTag}` :
          `+${pct}% · ${check.reason === 'shelf' ? 'Shelf giving way!' : 'Tipping!'}`
      };
    } catch { return null; }
  }

  function drawCutPreviewShape(preview) {
    if (!preview?.piece || preview.piece.length < 3) return;
    ctx.save();
    trace(preview.piece);
    ctx.closePath();
    ctx.fillStyle = !preview.safe ? '#ff8d7d59' : preview.wobbly ? '#ffcf7247' : '#7de7e538';
    ctx.fill();
    ctx.strokeStyle = !preview.safe ? '#ff8d7d99' : preview.wobbly ? '#ffcf7299' : '#9fffe599';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  function drawCutPreviewPill(preview, stroke) {
    if (!preview?.label) return;
    ctx.save();
    const tip = screen(stroke[stroke.length - 1]);
    ctx.font = '700 11px system-ui, -apple-system, sans-serif';
    const padX = 9;
    const tw = ctx.measureText(preview.label).width;
    const bw = tw + padX * 2, bh = 22;
    const x = Math.max(8, Math.min(canvas.clientWidth - bw - 8, tip.x - bw / 2));
    const y = Math.max(8, tip.y - bh - 14);
    ctx.fillStyle = '#071d29f2';
    ctx.strokeStyle = !preview.valid || !preview.safe ? '#ff8d7d' : preview.wobbly ? '#ffcf72' : '#7de7e5';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.roundRect(x, y, bw, bh, 11);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = !preview.valid || !preview.safe ? '#ffd2cb' : preview.wobbly ? '#ffe6ad' : '#e4fffb';
    ctx.textBaseline = 'middle';
    ctx.fillText(preview.label, x + padX, y + bh / 2 + .5);
    ctx.restore();
  }

  function drawStrokeOverlay(motion) {
    const stroke = drag?.points || keyboardCut?.points;
    if (stroke?.length > 1) {
      const preview = !lost && !motion && !breakup ? computeCutPreview(stroke) : null;
      if (preview) drawCutPreviewShape(preview);
      drawCutGuide(stroke);
      if (preview) drawCutPreviewPill(preview, stroke);
    } else if (guideVisible && guidePath && !lost && !motion && !stroke) drawTrainingGuide(guidePath);
    if (!keyboardCut || document.activeElement !== canvas) return;
    const marker = screen(keyboardCut.point);
    ctx.beginPath();
    ctx.arc(marker.x, marker.y, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = '#a8ffed';
    ctx.fill();
    ctx.strokeStyle = '#153e51';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  function drawTrainingGuide(points) {
    const warning = level().requiresBreakup;
    const accent = warning ? '#ffe4a0' : '#9fffe5';
    const start = screen(points[0]), end = screen(points[points.length - 1]);
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    trace(points);
    ctx.strokeStyle = warning ? '#593921cf' : '#082e40de';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.setLineDash([7, 5]);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.3;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(start.x, start.y, 8, 0, Math.PI * 2);
    ctx.fillStyle = '#102e41';
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(start.x, start.y, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = accent;
    ctx.fill();
    const last = screen(points[points.length - 2]);
    const angle = Math.atan2(end.y - last.y, end.x - last.x);
    ctx.beginPath();
    ctx.moveTo(end.x - 8 * Math.cos(angle - .60), end.y - 8 * Math.sin(angle - .60));
    ctx.lineTo(end.x, end.y);
    ctx.lineTo(end.x - 8 * Math.cos(angle + .60), end.y - 8 * Math.sin(angle + .60));
    ctx.stroke();
    ctx.restore();
  }
  function drawAnimal(p, kind, i) {
    const s = Math.min(layout.w, layout.h) * (kind === 'seal' ? .1 : .09);
    ctx.save(); ctx.translate(p.x, p.y); ctx.scale(s, s);
    ctx.fillStyle='#17526a55';ctx.beginPath();ctx.ellipse(0,1.06,.78,.23,0,0,Math.PI*2);ctx.fill();
    if(kind==='penguin') drawPenguinModel(i);
    else if(kind==='seal') drawSealModel();
    else if(kind==='bear') drawBearModel();
    else drawFoxModel();
    ctx.restore();
  }
  function faceEyes(y=-.2, spread=.17) {
    ctx.fillStyle='#faffff';ctx.beginPath();ctx.arc(-spread,y,.085,0,Math.PI*2);ctx.arc(spread,y,.085,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#173144';ctx.beginPath();ctx.arc(-spread+.018,y+.01,.041,0,Math.PI*2);ctx.arc(spread+.018,y+.01,.041,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(-spread+.03,y-.015,.015,0,Math.PI*2);ctx.arc(spread+.03,y-.015,.015,0,Math.PI*2);ctx.fill();
  }
  function drawPenguinModel(i) {
    const body=ctx.createRadialGradient(-.22,-.55,.08,.12,.05,.92);body.addColorStop(0,'#456a7b');body.addColorStop(.55,'#223e52');body.addColorStop(1,'#10283a');
    ctx.fillStyle=body;ctx.beginPath();ctx.ellipse(0,.05,.58,.78,-.04,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#132c3d';ctx.beginPath();ctx.ellipse(-.53,.22,.16,.44,-.42,0,Math.PI*2);ctx.ellipse(.53,.22,.16,.44,.42,0,Math.PI*2);ctx.fill();
    const belly=ctx.createRadialGradient(-.1,-.04,.05,0,.28,.7);belly.addColorStop(0,'#fff');belly.addColorStop(1,'#d7e9e8');ctx.fillStyle=belly;ctx.beginPath();ctx.ellipse(0,.27,.37,.49,0,0,Math.PI*2);ctx.fill();
    faceEyes(-.34,.19);ctx.fillStyle='#f8ab51';ctx.beginPath();ctx.moveTo(-.14,-.16);ctx.lineTo(.14,-.16);ctx.lineTo(0,.01);ctx.closePath();ctx.fill();
    ctx.fillStyle='#f6a34b';ctx.beginPath();ctx.ellipse(-.24,.77,.18,.075,-.1,0,Math.PI*2);ctx.ellipse(.24,.77,.18,.075,.1,0,Math.PI*2);ctx.fill();
    if(i===0){ctx.fillStyle='#ffd26e';ctx.beginPath();ctx.moveTo(-.32,-.67);ctx.quadraticCurveTo(0,-1.12,.32,-.67);ctx.lineTo(.27,-.58);ctx.lineTo(-.27,-.58);ctx.closePath();ctx.fill();ctx.fillStyle='#e89d48';ctx.fillRect(-.32,-.68,.64,.08);}
    ctx.strokeStyle='#ffffff70';ctx.lineWidth=.05;ctx.beginPath();ctx.arc(-.18,-.48,.18,3.5,5.1);ctx.stroke();
  }
  function drawSealModel() {
    const coat=ctx.createRadialGradient(-.22,-.43,.1,.08,.2,.95);coat.addColorStop(0,'#b4d8db');coat.addColorStop(.5,'#739eaa');coat.addColorStop(1,'#456c7b');
    ctx.fillStyle=coat;ctx.beginPath();ctx.ellipse(0,.2,.77,.47,-.04,0,Math.PI*2);ctx.fill();
    ctx.beginPath();ctx.ellipse(.43,-.19,.43,.39,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#d8e9e8';ctx.beginPath();ctx.ellipse(.62,-.02,.3,.2,0,0,Math.PI*2);ctx.fill();
    faceEyes(-.31,.2);ctx.fillStyle='#263f4a';ctx.beginPath();ctx.ellipse(.72,-.06,.1,.07,0,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='#8faeb4';ctx.lineWidth=.025;ctx.beginPath();ctx.moveTo(.7,.08);ctx.lineTo(.99,.13);ctx.moveTo(.66,.1);ctx.lineTo(.9,.24);ctx.stroke();
    ctx.fillStyle='#557e8c';ctx.beginPath();ctx.ellipse(-.28,.48,.33,.18,-.65,0,Math.PI*2);ctx.ellipse(.42,.49,.28,.16,.65,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='#e4f7f5aa';ctx.lineWidth=.05;ctx.beginPath();ctx.arc(-.12,.15,.45,3.7,5.5);ctx.stroke();
  }
  function drawBearModel() {
    const fur=ctx.createRadialGradient(-.24,-.52,.08,0,.15,.9);fur.addColorStop(0,'#fff');fur.addColorStop(.57,'#f0f6f4');fur.addColorStop(1,'#c6dce0');
    ctx.fillStyle=fur;ctx.beginPath();ctx.ellipse(0,.18,.63,.61,0,0,Math.PI*2);ctx.fill();
    ctx.beginPath();ctx.arc(0,-.37,.49,0,Math.PI*2);ctx.fill();
    ctx.beginPath();ctx.arc(-.35,-.7,.17,0,Math.PI*2);ctx.arc(.35,-.7,.17,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#eab5ad';ctx.beginPath();ctx.arc(-.35,-.7,.08,0,Math.PI*2);ctx.arc(.35,-.7,.08,0,Math.PI*2);ctx.fill();
    faceEyes(-.44,.19);ctx.fillStyle='#f9ffff';ctx.beginPath();ctx.ellipse(0,-.15,.25,.18,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#354954';ctx.beginPath();ctx.ellipse(0,-.2,.075,.06,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#e5eff0';ctx.beginPath();ctx.ellipse(-.42,.56,.22,.18,0,0,Math.PI*2);ctx.ellipse(.42,.56,.22,.18,0,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='#fff';ctx.lineWidth=.045;ctx.beginPath();ctx.arc(-.14,-.58,.25,3.5,5.2);ctx.stroke();
  }
  function drawFoxModel() {
    const coat=ctx.createRadialGradient(-.2,-.52,.05,.06,.1,.92);coat.addColorStop(0,'#fff');coat.addColorStop(.65,'#f0f4f2');coat.addColorStop(1,'#bfd5dd');
    ctx.fillStyle=coat;ctx.beginPath();ctx.ellipse(0,.2,.62,.56,0,0,Math.PI*2);ctx.fill();
    ctx.beginPath();ctx.arc(0,-.37,.48,0,Math.PI*2);ctx.fill();
    ctx.beginPath();ctx.moveTo(-.42,-.62);ctx.lineTo(-.55,-1.02);ctx.lineTo(-.17,-.79);ctx.closePath();ctx.fill();ctx.beginPath();ctx.moveTo(.42,-.62);ctx.lineTo(.55,-1.02);ctx.lineTo(.17,-.79);ctx.closePath();ctx.fill();
    ctx.fillStyle='#e8a5a5';ctx.beginPath();ctx.moveTo(-.4,-.72);ctx.lineTo(-.45,-.91);ctx.lineTo(-.26,-.77);ctx.closePath();ctx.fill();ctx.beginPath();ctx.moveTo(.4,-.72);ctx.lineTo(.45,-.91);ctx.lineTo(.26,-.77);ctx.closePath();ctx.fill();
    faceEyes(-.46,.2);ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(-.18,-.25);ctx.quadraticCurveTo(0,-.37,.18,-.25);ctx.lineTo(.1,-.02);ctx.quadraticCurveTo(0,.04,-.1,-.02);ctx.closePath();ctx.fill();ctx.fillStyle='#3a4e5c';ctx.beginPath();ctx.arc(0,-.12,.065,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#fff';ctx.beginPath();ctx.ellipse(.51,.45,.36,.13,.5,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#7bc8c9';ctx.beginPath();ctx.moveTo(-.43,.12);ctx.quadraticCurveTo(0,.28,.42,.1);ctx.lineTo(.4,.26);ctx.quadraticCurveTo(0,.43,-.4,.28);ctx.closePath();ctx.fill();
  }
  function appendPoint(event, minSpacing = 2.5) {
    const point = toNorm({x: event.clientX - drag.box.left, y: event.clientY - drag.box.top});
    const last = drag.points[drag.points.length - 1];
    if (!last || Math.hypot((point[0] - last[0]) * layout.w, (point[1] - last[1]) * layout.h) > minSpacing) {
      if (drag.points.length < 900) {
        drag.points.push(point);
        playStrokeScrape(drag, last, point);
      } else drag.tooLong = true;
    }
  }

  function playStrokeScrape(stroke, from, to) {
    const now = performance.now();
    if (!from || now < (stroke.nextScrape ?? 0)) return;
    if (!contains(poly, to)) { stroke.iceTravel = 0; return; }
    const distance = Math.hypot((to[0] - from[0]) * layout.w, (to[1] - from[1]) * layout.h);
    stroke.iceTravel = (stroke.iceTravel ?? 0) + distance;
    if (stroke.iceTravel < 10) return;
    stroke.iceTravel = 0;
    stroke.nextScrape = now + 82;
    audio.cue('scrape', audioPan(to[0]), Math.min(.72, .28 + distance * .015));
  }

  function onDown(event) {
    if (drag || lost || cutAnimation || breakup || adBusy || event.button !== 0) return;
    audio.wake();
    clearCutFeedback();
    keyboardCut = null;
    drag = {id: event.pointerId, points: [], box: canvas.getBoundingClientRect()};
    appendPoint(event);
    canvas.setPointerCapture(event.pointerId);
    $('board-hint').style.opacity = '0';
    if (undersideBoard && guideVisible) requestDraw();
  }

  function onMove(event) {
    if (drag?.id !== event.pointerId) return;
    for (const sample of event.getCoalescedEvents?.() ?? []) appendPoint(sample);
    appendPoint(event);
    requestDraw();
  }

  function onUp(event) {
    if (drag?.id !== event.pointerId) return;
    if (event.pointerType !== 'mouse') audio.wake();
    appendPoint(event, 0);
    const {points, tooLong} = drag;
    drag = null;
    if (tooLong) rejectCut('Make a shorter cut across the ice.');
    else if (points.length > 1) cut(points);
    requestDraw();
  }

  function cancelStroke(event) {
    if (drag?.id !== event.pointerId) return;
    drag = null;
    requestDraw();
  }

  function onCutKey(event) {
    if (lost || breakup || cutAnimation || drag || adBusy) return;
    const arrows = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]};
    const direction = arrows[event.key];
    const activate = event.key === ' ' || event.key === 'Enter';
    if (!direction && !activate && event.key !== 'Escape') return;
    event.preventDefault();
    if (event.key === 'Escape') {
      if (keyboardCut) keyboardCut.points = null;
      note('Cut cancelled.');
    } else {
      keyboardCut ||= {point: guidePath?.[0] || [0, .61], points: null};
      if (activate && !event.repeat) {
        audio.wake();
        if (keyboardCut.points) {
          const points = keyboardCut.points;
          keyboardCut.points = null;
          if (points.length >= 2) cut(points);
          else note('Move through the ice before finishing the cut.');
        } else {
          clearCutFeedback();
          keyboardCut.points = [keyboardCut.point];
          keyboardCut.iceTravel = 0;
          keyboardCut.nextScrape = 0;
          note('Use the arrow keys to draw. Hold Shift for smaller steps. Press Space in the water to cut.');
        }
      }
      if (direction && (keyboardCut.points?.length || 0) < 300) {
        const [x, y] = keyboardCut.point;
        const step = event.shiftKey ? .011 : .033;
        keyboardCut.point = [
          Math.max(-.045, Math.min(1.045, x + direction[0] * step)),
          Math.max(-.045, Math.min(1.045, y + direction[1] * step))
        ];
        if (keyboardCut.points) {
          keyboardCut.points.push(keyboardCut.point);
          playStrokeScrape(keyboardCut, [x, y], keyboardCut.point);
        }
      }
    }
    requestDraw();
  }

  function cutUnderside(stroke) {
    const before = undersideRules.snapshot(undersideBoard);
    const result = undersideRules.scrape(undersideBoard, stroke);
    if (result.error) { rejectCut(result.error); return; }
    previous = {poly, removed, cuts, score, underside: before};
    poly = undersideBoard.polygon;
    removed = undersideBoard.removed;
    cuts++;
    score += Math.max(25, Math.round(result.removed / originArea * 420));
    sideSupport = undersideRules.assess(undersideBoard);
    refreshGuide();
    updateHud();
    const center = centroid(result.discarded), retained = centroid(poly);
    const dx = center[0] - retained[0], dy = center[1] - retained[1];
    const length = Math.hypot(dx, dy) || 1;
    const lean = updateTiltTarget(true);
    updateHeave(removed / originArea, result.removed / originArea);
    spawnWaterRipple(center, .7 + result.removed / originArea * 1.4, .85);
    spawnWaterRipple([center[0], .18], .5 + result.removed / originArea * .9, .55);
    const wobble = sideSupport.reserve < .3;
    const motion = {
      polygon: result.discarded, center, direction: {x: dx / length, y: dy / length},
      sign: Math.sign(lean || dx) || 1, wobble, start: performance.now(), duration: 690,
      relativeSize: result.removed / originArea
    };
    if (!sideSupport.safe) {
      startBreakup(motion, sideSupport.reason || 'support', undersideBreakupPlan(sideSupport.weakX));
      return;
    }
    audio.cue('cut', audioPan(center[0]), .60);
    if (reducedMotion.matches) { finishSideCut(); return; }
    cutAnimation = motion;
    note(wobble ? 'The ice is thin under the crew.' : 'The trimmed piece is breaking away.');
  }

  function finishSideCut() {
    if (removed * 100 >= level().target * originArea) { win(); return; }
    if (cuts >= level().maxStrokes) { fail('underside-cuts'); return; }
    note(sideSupport.reserve < .3 ? 'The ice is thin at the amber marks. Leave more ice there.' :
      'The crew is steady. Take another piece from underneath.');
  }

  function startBreakup(motion, reason = 'tipping', undersidePlan = null) {
    const plan = undersidePlan || planBreakup(motion.sign);
    motion.breaking = true;
    breakup = {plan, motion, reason, start: performance.now(), phase: 'tilting', played: new Set()};
    note(undersideBoard || motion.stability?.reason === 'shelf'
      ? 'The support is giving way. Hold on!' : 'The ice is tilting. Hold on!');
    if (reducedMotion.matches) {
      breakup.start -= breakupScene.duration;
      audio.cue('crack', 0, .72);
    } else audio.cue('cut', audioPan(motion.center[0]), .66);
  }

  function cut(stroke) {
    if (undersideBoard) { cutUnderside(stroke); return; }
    const {pieces, error} = geometry.split(poly, stroke);
    if (error) return rejectCut(error);
    const keepIndex = pieces.findIndex((piece) => crew.every((animal) => contains(piece, animal)));
    if (keepIndex < 0) {
      const a0 = area(pieces[0]), a1 = area(pieces[1]);
      const keep = a0 >= a1 ? 0 : 1;
      const nextSplit = pieces[keep];
      const offSplit = pieces[1 - keep];
      previous = {poly, removed, cuts, score};
      poly = nextSplit;
      removed += area(offSplit);
      cuts++;
      const cOff = centroid(offSplit), cMain = centroid(nextSplit);
      const sdx = cOff[0] - cMain[0], sdy = cOff[1] - cMain[1], slen = Math.hypot(sdx, sdy) || 1;
      updateHud();
      startBreakup({
        polygon: offSplit,
        center: cOff,
        direction: {x: sdx / slen, y: sdy / slen},
        sign: sdx >= 0 ? 1 : -1,
        stability: {safe: false, reserve: 0},
        wobble: true,
        start: performance.now(),
        duration: 900,
        relativeSize: area(offSplit) / originArea
      }, 'split');
      return;
    }
    const next = pieces[keepIndex];
    const crowded = crew.findIndex((animal, index) => distanceToBoundary(next, animal) < surfaceCrew[cast[index]].clearance);
    if (crowded >= 0) return rejectCut(`Give the ${surfaceCrew[cast[crowded]].name} more room around the cut.`);
    if (area(next) < .08) return rejectCut('That cut would leave too little ice.');
    const detached = pieces[1 - keepIndex];
    const amount = area(detached);
    if (amount < originArea * .03) return rejectCut('Trim a larger piece of ice.');
    previous = {poly, removed, cuts, score};
    poly = next;
    removed += amount;
    cuts++;
    score += Math.max(25, Math.round(amount / originArea * 420));
    refreshGuide();
    updateHud();

    const center = centroid(detached), mainCenter = centroid(next);
    const dx = center[0] - mainCenter[0], dy = center[1] - mainCenter[1];
    const length = Math.hypot(dx, dy) || 1;
    const lean = updateTiltTarget(true);
    updateHeave(removed / originArea, amount / originArea);
    spawnWaterRipple(center, .8 + amount / originArea * 1.8, 1);
    spawnWaterRipple(mainCenter, .6 + amount / originArea * 1.0, .65);
    const remaining = stability(poly, crew);
    const wobble = remaining.reserve < .3;
    const motion = {
      polygon: detached,
      center,
      direction: {x: dx / length, y: dy / length},
      sign: Math.sign(lean || dx) || 1,
      stability: remaining,
      wobble,
      start: performance.now(),
      duration: wobble ? 1360 : 900,
      relativeSize: amount / originArea
    };
    if (!remaining.safe) {
      startBreakup(motion, remaining.reason === 'shelf' ? 'support' : 'tipping');
      return;
    }
    audio.cue('cut', audioPan(center[0]), .60);
    if (reducedMotion.matches) return finishCut();
    cutAnimation = motion;
    note(wobble ? 'The ice is rocking. The animals are bracing.' : 'The animals flinch as the ice breaks away.');
  }

  function finishCut() {
    const balance = stability(poly, crew);
    if (!balance.safe) { fail(balance.reason === 'shelf' ? 'support' : 'tipping'); return; }
    const steadyAdvice = balance.reserve < .3 ? 'The ice is wobbling. Leave a wider shelf around the crew.' :
      'The crew is steady. Keep trimming toward your goal.';
    const stage = level();
    const reachedGoal = removed / originArea >= stage.trim / 100;
    if (inTraining()) {
      if (!stage.requiresBreakup && reachedGoal && cuts >= stage.minCuts) { completeLesson(); return; }
      if (cuts >= surfaceCutLimit) { fail('cuts'); return; }
      if (stage.requiresBreakup) {
        note(guidePath ? 'The crew is still steady. Follow the gold guide closer to the crew.' :
          'The crew is still steady. Restart the lesson to trace the gold guide.');
      } else {
        note(reachedGoal ? 'Trim goal reached. Make one more small cut to finish the lesson.' :
          steadyAdvice);
      }
    } else {
      if (reachedGoal) { win(); return; }
      if (cuts >= surfaceCutLimit) { fail('cuts'); return; }
      note(steadyAdvice);
    }
  }
  function note(text) { $('status').textContent = text; }

  function clearCutFeedback() {
    clearTimeout(feedbackTimer);
    if (cutFeedback) cutFeedback.hidden = true;
  }

  function rejectCut(text) {
    note(text);
    if (!cutFeedback) return;
    clearCutFeedback();
    cutFeedback.textContent = text;
    cutFeedback.hidden = false;
    feedbackTimer = setTimeout(clearCutFeedback, 4200);
  }

  function completeLesson() {
    lost = true;
    signalGameplayStop();
    const finalLesson = trainingStep === training.length - 1;
    const next = finalLesson ? startCampaign : () => {
      trainingStep++;
      beginLevel();
    };
    if (finalLesson) {
      trainingDone = true;
      saveTraining();
    } else saveTraining(trainingStep + 1);
    $('dialog-icon').textContent = finalLesson ? '🐧' : '✓';
    $('dialog-eyebrow').textContent = finalLesson ? 'TRAINING COMPLETE' : 'LESSON COMPLETE';
    $('dialog-title').textContent = finalLesson ? 'Ready for open water' : 'Nicely done';
    $('dialog-copy').textContent = level().success;
    const action = button(finalLesson ? (levelIndex > 0 ? 'Resume campaign' : 'Play Level 1') : 'Next lesson', '', next);
    $('dialog-actions').replaceChildren(action);
    note(finalLesson ? 'Training complete.' : 'Lesson complete.');
    showResult(finalLesson ? 0 : 480);
  }

  function fail(kind) {
    lost = true;
    signalGameplayStop();
    const gaveWay = ['tipping', 'support', 'bridge', 'split'].includes(kind);
    if (!gaveWay) note('Cut limit reached.');
    $('dialog-icon').textContent = gaveWay ? '🌊' : '🧊';
    $('dialog-eyebrow').textContent = inTraining() ? 'TRAINING' : 'CREW REPORT';
    $('dialog-title').textContent = gaveWay ? 'The ice broke apart' : 'Out of cuts';
    const tips = {
      support: 'An animal ran out of support. Leave more ice beneath the crew on your next cut.',
      bridge: 'The shelf between the animals cracked. Leave a thicker connection under the crew.',
      split: 'The crew ended up on separate pieces. Keep the upper shelf connected.',
      'underside-cuts': 'The crew is safe. Take a larger piece from the lower edge on your next run.',
      tipping: 'The floe tilted too far. Trim opposite edges to keep the crew’s weight centered.',
      cuts: 'The crew is safe. Try taking larger pieces from opposite edges.'
    };
    $('dialog-copy').textContent = tips[kind];
    const actions = $('dialog-actions'); actions.replaceChildren();
    const now = Date.now();
    if (gaveWay && !reviveUsed && previous?.cuts > 0 && adsSupported() &&
        (!lastReviveOfferedAt || now - lastReviveOfferedAt >= reviveOfferInterval)) {
      lastReviveOfferedAt = now;
      try { sessionStorage.setItem(reviveOfferKey, String(now)); } catch { /* use the current game session */ }
      actions.append(button('▶  Watch ad to revive', 'ad-option', requestRevive));
    }
    actions.append(button(inTraining() ? 'Retry lesson' : inChallenge() ? 'Retry challenge' : 'Restart level', 'secondary', beginLevel));
    showResult();
  }
  function win() {
    lost = true;
    signalGameplayStop();
    const st = undersideBoard ? sideSupport : stability(poly, crew);
    const steady = st.reserve >= .3;
    const baseBonus = 600;
    const cutPenalty = cuts * 70;
    const precisionBonus = Math.round((1 - removed / originArea) * 220);
    const balanceBonus = steady ? 60 : 0;
    const gained = Math.max(100, baseBonus - cutPenalty + precisionBonus + balanceBonus);
    score += gained;
    const boosted = scoreBoost;
    if (scoreBoost) { score *= 2; scoreBoost = false; }
    const targetCuts = undersideBoard ? 2 : (levelIndex < 4 ? 2 : 3);
    const stars = cuts <= targetCuts && steady ? 3 : (cuts <= targetCuts || steady ? 2 : 1);
    const nextLevel = levelIndex === levels.length - 1 ? lastSideLevel : Math.min(levelIndex + 1, campaign.length - 1);
    if (!inChallenge()) {
      bestScore = Math.max(bestScore, score);
      levelStars[levelIndex] = Math.max(levelStars[levelIndex] || 0, stars);
      levelBestScores[levelIndex] = Math.max(levelBestScores[levelIndex] || 0, score);
      if (levelIndex === campaign.length - 1) campaignComplete = true;
      if (nextLevel < levels.length) highestTopUnlocked = Math.max(highestTopUnlocked, nextLevel);
      else highestSideUnlocked = Math.max(highestSideUnlocked, nextLevel);
      save(nextLevel);
    }
    updateHud();
    note('Goal reached.');
    $('dialog-icon').textContent = '🐧'; $('dialog-eyebrow').textContent = 'CREW REPORT'; $('dialog-title').textContent = 'Everyone afloat';
    const starsEl = $('dialog-stars');
    starsEl.hidden = false;
    starsEl.replaceChildren(...[1, 2, 3].map(n => {
      const s = document.createElement('span');
      s.textContent = '★';
      if (n <= stars) s.className = 'earned';
      return s;
    }));
    const breakdown = $('score-breakdown');
    breakdown.hidden = false;
    breakdown.innerHTML =
      `<span>Cuts <b>${cuts}</b></span>` +
      `<span>${undersideBoard ? 'Shelf' : 'Balance'} <b>${steady ? 'Steady +60' : 'Close'}</b></span>` +
      `<span>Precision <b>+${precisionBonus}</b></span>` +
      (boosted ? `<span>Boost <b>2×</b></span>` : '') +
      `<span>Total <b>${score}</b></span>`;
    const completedTopChapter = !inChallenge() && levelIndex === levels.length - 1;
    const completedAllLevels = !inChallenge() && levelIndex === campaign.length - 1;
    const dialogEl = $('overlay').querySelector('.dialog');
    dialogEl?.classList.toggle('grand-victory', completedAllLevels || completedTopChapter);
    const restNote = $('rest-note');
    if (completedAllLevels) {
      $('dialog-icon').textContent = '🏆';
      $('dialog-eyebrow').textContent = `SIDE VIEW COMPLETE · ${undersideLevels.length} / ${undersideLevels.length}`;
      $('dialog-title').textContent = 'Congratulations!';
      $('dialog-copy').textContent = `You cleared all ${undersideLevels.length} Side View icebergs! Ready to try Top View (Levels 1–${levels.length}) on shrinking floating floes?`;
      restNote.textContent = '🌿 Take some time to rest—stretch, sip some water, and give your eyes a well-earned break. Your progress and stars are safely saved whenever you want to replay!';
      restNote.hidden = false;
      spawnCelebration(true);
    } else if (completedTopChapter) {
      $('dialog-icon').textContent = '🏆';
      $('dialog-eyebrow').textContent = `TOP VIEW COMPLETE · ${levels.length} / ${levels.length}`;
      $('dialog-title').textContent = 'Try Side View!';
      $('dialog-copy').textContent = `You cleared all ${levels.length} Top View icebergs! Switch to Side View (Levels 1–${undersideLevels.length}) to carve ice from beneath the waterline.`;
      restNote.hidden = true;
      spawnCelebration(true);
    } else {
      $('dialog-copy').textContent = undersideBoard
        ? 'You removed enough ice from below and kept the shelf under the crew.'
        : 'You met the trim goal and kept everyone afloat.';
      restNote.hidden = true;
      spawnCelebration(false);
    }
    signalHappyTime();
    const actions = $('dialog-actions'); actions.replaceChildren();
    if (adsSupported()) actions.append(button('▶  Watch ad · double score, then retry', 'ad-option', requestScoreBoost));
    if (completedAllLevels) {
      actions.append(button(`Replay Side View ${undersideLevels.length}`, 'secondary', beginLevel));
      actions.append(button('Play Top View', '', () => {
        levelIndex = 0;
        beginLevel();
      }));
    } else if (completedTopChapter) {
      actions.append(button(`Replay Top View ${levels.length}`, 'secondary', beginLevel));
      actions.append(button('Play Side View', '', () => {
        levelIndex = levels.length;
        beginLevel();
      }));
    } else {
      actions.append(button('Retry level', 'secondary', beginLevel));
      actions.append(button('Next level', '', () => {
        levelIndex = nextLevel;
        beginLevel();
      }));
    }
    showResult(completedAllLevels ? 420 : 520);
  }

  function showResult(delayMs = 0) {
    clearTimeout(resultTimer);
    const open = () => {
      resultTimer = null;
      $('overlay').classList.remove('hidden');
      $('dialog-actions').lastElementChild?.focus({preventScroll: true});
    };
    if (delayMs > 0 && !reducedMotion.matches) {
      resultTimer = setTimeout(open, delayMs);
    } else {
      open();
    }
  }
  function button(text, cls, action) { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = text; b.addEventListener('click', action); return b; }
  function adsSupported() {
    return rewardedAdsEnabled && !rewardedAdsBlocked && !inTraining() && !inChallenge() &&
      sdkReady && typeof window.CrazyGames?.SDK?.ad?.requestAd === 'function' &&
      (!lastRewardAt || Date.now() - lastRewardAt >= rewardCooldown);
  }
  function suppressRewardedAds() {
    rewardedAdsBlocked = true;
    const offer = $('dialog-actions').querySelector('.ad-option');
    if (offer && offer === document.activeElement) offer.nextElementSibling?.focus({preventScroll: true});
    offer?.remove();
  }
  function requestAd(reward) {
    if (!adsSupported() || adBusy) return;
    adBusy = true;
    const actions = $('dialog-actions');
    [...actions.querySelectorAll('button')].forEach(button => button.disabled = true);
    $('sound').disabled = true;
    let ended = false;
    const finish = (ok, error) => {
      if (ended) return;
      ended = true;
      adBusy = false;
      adMuted = false;
      document.body.classList.remove('ad-playing');
      updateSoundButton();
      if (ok) {
        lastRewardAt = Date.now();
        try { sessionStorage.setItem('floe-keeper-last-reward', String(lastRewardAt)); } catch { /* session-only fallback */ }
        reward();
        return;
      }
      [...actions.querySelectorAll('button')].forEach(button => button.disabled = false);
      if (error?.code === 'adsDisabled' || error?.code === 'adblock') suppressRewardedAds();
      note(error?.code === 'adblock' ? 'An ad blocker is preventing rewarded ads. You can continue without one.' :
        'No ad is available right now. You can continue without one.');
    };
    try {
      window.CrazyGames.SDK.ad.requestAd('rewarded', {
        adStarted: () => {
          if (ended) return;
          adMuted = true;
          document.body.classList.add('ad-playing');
          updateSoundButton();
        },
        adFinished: () => finish(true),
        adError: error => finish(false, error)
      });
    } catch (error) { finish(false, error); }
  }
  function requestRevive() {
    requestAd(() => {
      reviveUsed = true; braceActive = true;
      breakup = null;
      audio.stop();
      if (previous) {
        poly = previous.poly; removed = previous.removed; cuts = previous.cuts; score = previous.score;
        if (undersideBoard) {
          undersideRules.restore(undersideBoard, previous.underside);
          poly = undersideBoard.polygon;
          sideSupport = undersideRules.assess(undersideBoard);
          refreshGuide();
        }
      }
      lost = false; $('overlay').classList.add('hidden'); note(undersideBoard ? 'The last cut was undone. Leave more ice beneath the crew.' :
        'Revived with one ice brace. Make your next cut more carefully.');
      canvas.focus({preventScroll: true});
      updateHud(); draw(); signalGameplayStart();
    });
  }
  function requestScoreBoost() {
    requestAd(() => {
      $('dialog-copy').textContent = `Your next retry has a 2× score multiplier. Keep your cuts neat and aim for a new best.`;
      $('dialog-actions').replaceChildren(button('Retry with 2× score', '', () => beginLevel(true)));
      showResult();
    });
  }
  function undoLastCut() {
    if (!previous || lost || breakup || adBusy) return;
    if (cutAnimation) {
      cutAnimation = null;
      audio.stop();
    }
    poly = previous.poly;
    removed = previous.removed;
    cuts = previous.cuts;
    score = previous.score;
    if (undersideBoard && previous.underside) {
      undersideRules.restore(undersideBoard, previous.underside);
      poly = undersideBoard.polygon;
      sideSupport = undersideRules.assess(undersideBoard);
    }
    previous = null;
    updateTiltTarget(0);
    updateHeave(removed / originArea, 0);
    waterRipples = [];
    refreshGuide();
    updateHud();
    note('Last cut undone.');
    requestDraw();
  }
  $('undo')?.addEventListener('click', undoLastCut);
  function openLevelsModal() {
    if (adBusy) return;
    const grid = $('level-grid');
    grid.replaceChildren();
    const addGroup = (title, start, end) => {
      const label = document.createElement('p');
      label.className = 'levels-group-label';
      label.textContent = title;
      grid.append(label);
      for (let i = start; i < end; i++) {
        const unlocked = i <= (i < levels.length ? highestTopUnlocked : highestSideUnlocked);
        const stars = levelStars[i] || 0;
        const best = levelBestScores[i] || 0;
        const tile = document.createElement('button');
        tile.type = 'button';
        tile.className = 'level-tile' + (!unlocked ? ' locked' : '') + (!inTraining() && !inChallenge() && i === levelIndex ? ' current' : '');
        tile.disabled = !unlocked;
        const num = document.createElement('span');
        num.className = 'tile-num';
        const displayNum = i < levels.length ? i + 1 : i - levels.length + 1;
        num.textContent = unlocked ? `LEVEL ${String(displayNum).padStart(2, '0')}` : `LOCKED ${String(displayNum).padStart(2, '0')}`;
        const name = document.createElement('span');
        name.className = 'tile-name';
        name.textContent = campaign[i].name;
        const meta = document.createElement('span');
        meta.className = 'tile-meta';
        meta.textContent = stars ? '★'.repeat(stars) + '☆'.repeat(3 - stars) : unlocked ? '☆☆☆' : '🔒';
        if (best > 0) {
          const b = document.createElement('span');
          b.className = 'tile-best';
          b.textContent = String(best);
          meta.append(b);
        }
        tile.append(num, name, meta);
        if (unlocked) {
          tile.addEventListener('click', () => {
            pausedSurface = null;
            challengeIndex = null;
            trainingDone = true;
            trainingStep = null;
            levelIndex = i;
            saveTraining();
            beginLevel();
          });
        }
        grid.append(tile);
      }
    };
    addGroup(`Top View · Surface (Levels 1–${levels.length})`, 0, levels.length);
    addGroup(`Side View · Underside (Levels 1–${undersideLevels.length})`, levels.length, campaign.length);
    $('levels-overlay').classList.remove('hidden');
    $('levels-close')?.focus({preventScroll: true});
  }
  $('levels-btn')?.addEventListener('click', openLevelsModal);
  $('levels-close')?.addEventListener('click', () => $('levels-overlay').classList.add('hidden'));
  $('levels-overlay')?.addEventListener('click', (event) => {
    if (event.target === $('levels-overlay')) $('levels-overlay').classList.add('hidden');
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !$('levels-overlay')?.classList.contains('hidden')) {
      $('levels-overlay').classList.add('hidden');
      $('levels-btn')?.focus({preventScroll: true});
    }
  });
  $('reset').addEventListener('click', () => { if (!adBusy) beginLevel(); });
  function savePausedSurface() {
    return !underneath() && !lost && !cutAnimation && !breakup
      ? {levelIndex, poly, removed, cuts, score, previous, reviveUsed, scoreBoost, braceActive, guideVisible,
        status: $('status').textContent, hintOpacity: $('board-hint').style.opacity}
      : null;
  }
  function restorePausedSurface(surface) {
    if (!surface || surface.levelIndex !== levelIndex) return;
    ({poly, removed, cuts, score, previous, reviveUsed, scoreBoost, braceActive, guideVisible} = surface);
    $('board-hint').style.opacity = surface.hintOpacity;
    refreshGuide();
    updateTiltTarget(0);
    tiltState.angle = tiltState.target;
    tiltState.velocity = 0;
    updateHud();
    note(surface.status);
    draw();
  }
  function switchCameraView(targetSide) {
    if (adBusy) return;
    const currentlySide = underneath();
    if (!inTraining() && currentlySide === targetSide) return;
    challengeIndex = null;
    if (targetSide) {
      if (!currentlySide && !inTraining()) pausedSurface = savePausedSurface();
      trainingDone = true;
      trainingStep = null;
      saveTraining();
      levelIndex = Math.max(levels.length, Math.min(campaign.length - 1, lastSideLevel));
      beginLevel();
      return;
    }
    const surface = pausedSurface;
    pausedSurface = null;
    trainingDone = true;
    trainingStep = null;
    saveTraining();
    levelIndex = Math.max(0, Math.min(levels.length - 1, lastTopLevel));
    beginLevel();
    restorePausedSurface(surface);
  }
  $('view-top')?.addEventListener('click', () => switchCameraView(false));
  $('view-side')?.addEventListener('click', () => switchCameraView(true));
  $('training-mode').addEventListener('click', () => {
    if (adBusy) return;
    if (inTraining()) {
      const surface = pausedSurface;
      pausedSurface = null;
      startCampaign();
      restorePausedSurface(surface);
    } else {
      pausedSurface = savePausedSurface();
      trainingStep = 0;
      beginLevel();
    }
  });
  $('guide-toggle').addEventListener('click', () => {
    if (adBusy) return;
    guideVisible = !guideVisible;
    refreshGuide();
    requestDraw();
  });
  function labelControl(id, label) {
    const button = $(id);
    button.title = label;
    button.querySelector('.control-label').textContent = label;
  }
  function updateSoundButton() {
    const effectiveMute = muted || platformMuted || adMuted;
    labelControl('sound', effectiveMute ? 'Sound off' : 'Sound on');
    $('sound').setAttribute('aria-pressed', String(!effectiveMute));
    $('sound').disabled = platformMuted || adBusy;
    audio.setMuted(effectiveMute);
  }
  $('sound').addEventListener('click', () => {
    if (platformMuted || adBusy) return;
    muted = !muted;
    updateSoundButton();
    if (!muted) audio.wake();
    try { localStorage.setItem('floe-sound', muted ? 'off' : 'on'); } catch { /* private browsing */ }
  });
  canvas.addEventListener('pointerdown', onDown); canvas.addEventListener('pointermove', onMove); canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', cancelStroke);
  canvas.addEventListener('lostpointercapture', cancelStroke);
  canvas.addEventListener('keydown', onCutKey);
  canvas.addEventListener('blur', requestDraw);
  $('overlay').addEventListener('keydown', (event) => {
    if (event.key !== 'Tab') return;
    const actions = [...$('dialog-actions').querySelectorAll('button:not(:disabled)')];
    if (!actions.length) { event.preventDefault(); return; }
    const edge = event.shiftKey ? actions[0] : actions.at(-1);
    if (document.activeElement !== edge) return;
    event.preventDefault();
    (event.shiftKey ? actions.at(-1) : actions[0]).focus();
  });
  animalCanvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    animalRenderer = null;
    animalCanvas.hidden = true;
    requestDraw();
  });
  animalCanvas.addEventListener('webglcontextrestored', () => {
    setupAnimalRenderer();
    requestDraw();
  });
  window.addEventListener('resize', fit);
  if (window.ResizeObserver) {
    const boardObserver = new ResizeObserver(([entry]) => {
      const {width, height} = entry.contentRect;
      if (Math.abs(width - fittedBoard.width) > .25 || Math.abs(height - fittedBoard.height) > .25) fit();
    });
    boardObserver.observe(canvas);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) audio.stop();
    const animation = breakup?.done ? null : breakup || cutAnimation;
    if (!animation) return;
    if (document.hidden) animation.pausedAt = performance.now();
    else if (animation.pausedAt !== undefined) {
      animation.start += performance.now() - animation.pausedAt;
      delete animation.pausedAt;
      requestDraw();
    }
  });
  $('best-score').textContent = String(bestScore);
  if (window.CrazyGames?.SDK) initSdk();
  else $('crazygames-sdk')?.addEventListener('load', initSdk, {once: true});
  updateSoundButton();
  setupAnimalRenderer();
  beginLevel();
  requestAnimationFrame(() => {
    startupFinished = true;
    $('game-shell').inert = false;
    $('game-shell').removeAttribute('aria-busy');
    $('startup-screen').classList.add('startup-ready');
    $('startup-screen').setAttribute('aria-hidden', 'true');
    if (sdkLoading) {
      try { window.CrazyGames.SDK.game.loadingStop?.(); } catch { /* Optional loading telemetry. */ }
    }
    signalGameplayStart();
  });
})();
