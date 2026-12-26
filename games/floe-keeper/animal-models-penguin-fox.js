(() => {
  'use strict';

  const models = window.FloeAnimalModels ||= {};
  const meshes = window.FloeAnimalMeshes ||= {};

  // A loft describes cross sections from the lower end to the upper end.
  // Each section gives height, width, depth and the forward offset.
  function interpolateProfile(profile, height) {
    let index = profile.findIndex((section, i) => i > 0 && section[0] >= height) - 1;
    if (index < 0) index = height <= profile[0][0] ? 0 : profile.length - 2;
    const before = profile[Math.max(0, index - 1)];
    const start = profile[index];
    const end = profile[index + 1];
    const after = profile[Math.min(profile.length - 1, index + 2)];
    const span = end[0] - start[0];
    const t = Math.max(0, Math.min(1, (height - start[0]) / span));
    return [1, 2, 3].map((column) => {
      const a = start[column], b = end[column];
      const tangentA = (b - before[column]) / (end[0] - before[0]);
      const tangentB = (after[column] - a) / (after[0] - start[0]);
      return a + t * (span * tangentA + t * (3 * (b - a) - span * (2 * tangentA + tangentB)
        + t * (2 * (a - b) + span * (tangentA + tangentB))));
    });
  }

  function loft(profile, {from = -1, to = 1, azimuth, raised = 0} = {}) {
    const bands = 24, segments = 28;
    const vertices = [], indices = [];
    const point = (height, angle) => {
      const [width, depth, forward] = interpolateProfile(profile, height);
      return [(Math.max(.003, width) + raised) * Math.cos(angle), height,
        forward + (Math.max(.003, depth) + raised) * Math.sin(angle)];
    };
    for (let band = 0; band <= bands; band++) {
      const t = band / bands;
      const height = from + (to - from) * t;
      const [start, end] = azimuth ? azimuth(t) : [0, Math.PI * 2];
      for (let segment = 0; segment <= segments; segment++) {
        const angle = start + (end - start) * segment / segments;
        const center = point(height, angle);
        const lower = point(Math.max(-1, height - .001), angle);
        const upper = point(Math.min(1, height + .001), angle);
        const left = point(height, angle - .001);
        const right = point(height, angle + .001);
        const tangent = upper.map((coordinate, i) => coordinate - lower[i]);
        const ring = right.map((coordinate, i) => coordinate - left[i]);
        const normal = [
          tangent[1] * ring[2] - tangent[2] * ring[1],
          tangent[2] * ring[0] - tangent[0] * ring[2],
          tangent[0] * ring[1] - tangent[1] * ring[0]
        ];
        const magnitude = Math.hypot(...normal) || 1;
        vertices.push(...center, ...normal.map((coordinate) => coordinate / magnitude));
        if (band === bands || segment === segments) continue;
        const i = band * (segments + 1) + segment, next = i + segments + 1;
        indices.push(i, next, i + 1, next, next + 1, i + 1);
      }
    }
    return {vertices, indices};
  }

  function marking(center, width, taper = .62) {
    return (t) => {
      const half = .035 + width * Math.sin(t * Math.PI) ** taper;
      return [center - half, center + half];
    };
  }

  const penguinBody = [
    [-1, .006, .034, .12], [-.89, .43, .43, .11], [-.65, .80, .83, .045],
    [-.23, 1, .98, 0], [.19, .93, .93, -.04], [.58, .71, .73, -.02],
    [.86, .48, .51, .045], [1, .14, .16, .095]
  ];
  const penguinHead = [
    [-1, .28, .34, .11], [-.76, .65, .65, .08], [-.37, .92, .88, .017],
    [.05, 1, .98, -.025], [.44, .89, .94, -.05], [.77, .62, .70, -.07],
    [1, .005, .025, -.085]
  ];
  const foxHead = [
    [-1, .045, .06, .36], [-.83, .42, .34, .38], [-.55, .76, .59, .31],
    [-.29, .94, .79, .29], [.01, 1, .84, .17],
    [.32, .89, .80, .026], [.67, .64, .66, -.07], [1, .008, .018, -.14]
  ];
  const foxTail = [
    [-1, .011, .014, -.68], [-.79, .35, .36, -.62], [-.47, .65, .65, -.48],
    [-.14, .94, .87, -.25], [.20, 1, .96, .04], [.52, .87, .86, .35],
    [.76, .58, .56, .63], [1, .01, .034, .79]
  ];
  Object.assign(meshes, {
    penguinBody: loft(penguinBody),
    penguinChest: loft(penguinBody, {from: -.95, to: .85, azimuth: marking(Math.PI / 2, 1.04), raised: .009}),
    penguinHead: loft(penguinHead),
    penguinLeftCheek: loft(penguinHead, {from: -.87, to: .46, azimuth: marking(Math.PI / 2 + .48, .57), raised: .008}),
    penguinRightCheek: loft(penguinHead, {from: -.87, to: .46, azimuth: marking(Math.PI / 2 - .48, .57), raised: .009}),
    penguinFlipper: loft([
      [-1, .018, .013, .30], [-.82, .42, .37, .25], [-.53, .73, .61, .10],
      [-.15, .94, .91, -.03], [.24, 1, 1, -.09], [.65, .82, .91, -.11], [1, .22, .25, -.08]
    ]),
    penguinBill: loft([
      [-1, .63, .55, .07], [-.69, .94, 1, 0], [-.33, 1, .90, .05],
      [.14, .75, .67, .12], [.60, .51, .43, .25], [.85, .34, .24, .43], [1, .026, .036, .54]
    ]),
    foxHead: loft(foxHead),
    foxThroat: loft(foxHead, {from: -.99, to: -.13, azimuth: marking(Math.PI / 2, 1.18, .43), raised: .009}),
    foxTail: loft(foxTail),
    foxTailTip: loft(foxTail, {from: .30, raised: .009}),
    foxEar: loft([
      [-1, .55, .54, -.08], [-.62, .94, .89, -.01], [-.26, .93, .83, .02],
      [.20, .71, .61, .08], [.54, .50, .42, .12], [.80, .25, .20, .18], [1, .016, .029, .23]
    ])
  });

  const head = 'head', eye = 'eye', left = 'left-limb', right = 'right-limb', tail = 'tail';
  const penguinFace = {at: [0, 1.206, .044], size: [.327, .325, .31], group: head, material: 'feather'};
  const foxFace = {at: [0, 1.034, .193], size: [.363, .291, .345], group: head, material: 'fur'};
  const foxBrush = {
    at: [.535, .219, -.206], size: [.156, .425, .252], rotation: [0, -.18, -1.33], group: tail, material: 'fur'
  };

  models.penguin = {
    height: 1.56,
    yaw: -.22,
    headPivot: [0, 1.03, .04],
    joints: {left: [-.30, .85, .012], right: [.30, .85, .012], tail: [0, .24, -.24]},
    parts: [
      {mesh: 'penguinBody', at: [0, .617, -.016], size: [.4, .54, .349], color: '#727c84', gloss: .09, material: 'feather'},
      {mesh: 'penguinChest', at: [0, .617, -.016], size: [.4, .54, .349], color: '#bcbdba', gloss: .07, material: 'feather'},
      {mesh: 'sphere', at: [0, .221, -.278], size: [.148, .092, .21], rotation: [.20, 0, 0], color: '#424a52', material: 'feather', group: tail},
      {mesh: 'penguinFlipper', at: [-.374, .59, -.045], size: [.098, .355, .102], rotation: [.22, -.18, -.23], color: '#525b65', gloss: .13, material: 'feather', group: left},
      {mesh: 'penguinFlipper', at: [.374, .59, -.045], size: [.098, .355, .102], rotation: [.22, .18, .23], color: '#525b65', gloss: .13, material: 'feather', group: right},
      {mesh: 'sphere', at: [-.157, .059, .135], size: [.124, .058, .189], rotation: [0, -.17, 0], color: '#57545b', gloss: .27, material: 'skin'},
      {mesh: 'sphere', at: [.157, .059, .135], size: [.124, .058, .189], rotation: [0, .17, 0], color: '#57545b', gloss: .27, material: 'skin'},
      ...[-1, 1].flatMap((side) => [-1, 0, 1].map((toe) => ({
        mesh: 'sphere', at: [side * .158 + toe * .054, .043, .231 - Math.abs(toe) * .014], size: [.036, .042, .101],
        rotation: [0, side * .12 + toe * .15, 0], color: '#5b5963', gloss: .32, material: 'skin'
      }))),
      {mesh: 'penguinHead', ...penguinFace, color: '#2d353e', gloss: .16},
      {mesh: 'penguinLeftCheek', ...penguinFace, color: '#e3e0d7', gloss: .09},
      {mesh: 'penguinRightCheek', ...penguinFace, color: '#e3e0d7', gloss: .09},
      {mesh: 'penguinBill', at: [0, 1.137, .37], size: [.069, .153, .062], rotation: [1.63, 0, 0], color: '#303137', gloss: .34, material: 'skin', group: head},
      {mesh: 'sphere', at: [0, 1.091, .421], size: [.055, .022, .093], rotation: [-.16, 0, 0], color: '#916045', gloss: .31, material: 'skin', group: head},
      ...[-1, 1].flatMap((side) => [
        {mesh: 'sphere', at: [side * .151, 1.262, .298], size: [.057, .057, .033], rotation: [0, side * .36, 0], color: '#313038', gloss: .24, material: 'skin', group: eye},
        {mesh: 'sphere', at: [side * .153, 1.262, .316], size: [.047, .049, .032], rotation: [0, side * .36, 0], color: '#423832', gloss: .72, material: 'eye', group: eye},
        {mesh: 'sphere', at: [side * .151, 1.263, .338], size: [.026, .031, .016], color: '#17161a', gloss: .9, material: 'eye', group: eye},
        {mesh: 'sphere', at: [side * .151 - .01, 1.276, .351], size: [.009, .010, .004], color: '#ffffff', gloss: .18, material: 'eye', group: eye}
      ])
    ]
  };

  models.fox = {
    height: 1.56,
    yaw: -.4,
    headPivot: [0, .88, .13],
    joints: {left: [-.15, .51, .22], right: [.15, .51, .22], tail: [.24, .20, -.30]},
    parts: [
      {mesh: 'foxTail', ...foxBrush, color: '#a9adb4', gloss: .08},
      {mesh: 'foxTailTip', ...foxBrush, color: '#e6e5dd', gloss: .06},
      {mesh: 'sphere', at: [0, .44, -.079], size: [.315, .366, .369], rotation: [.34, 0, 0], color: '#c6c8c5', gloss: .08, material: 'fur'},
      {mesh: 'sphere', at: [0, .579, .098], size: [.275, .303, .249], rotation: [-.30, 0, 0], color: '#dadbd4', gloss: .08, material: 'fur'},
      {mesh: 'sphere', at: [0, .554, .218], size: [.217, .259, .144], rotation: [-.16, 0, 0], color: '#e9e7db', gloss: .05, material: 'fur'},
      ...[-1, 1].flatMap((side) => {
        const group = side < 0 ? left : right;
        return [
          {mesh: 'sphere', at: [side * .218, .209, -.141], size: [.179, .207, .258], rotation: [-.38, 0, side * .16], color: '#cbcfcf', gloss: .08, material: 'fur'},
          {mesh: 'sphere', at: [side * .232, .077, .018], size: [.105, .077, .177], rotation: [0, side * .24, 0], color: '#cccfc9', gloss: .09, material: 'fur'},
          {mesh: 'sphere', at: [side * .148, .311, .223], size: [.091, .257, .095], rotation: [.12, 0, side * .115], color: '#ddddd6', gloss: .08, material: 'fur', group},
          {mesh: 'sphere', at: [side * .159, .071, .277], size: [.104, .071, .122], rotation: [0, side * .14, 0], color: '#d9d9d1', gloss: .09, material: 'fur', group}
        ];
      }),
      {mesh: 'foxHead', ...foxFace, color: '#dcdfda', gloss: .08},
      {mesh: 'foxThroat', ...foxFace, color: '#eeeae0', gloss: .055},
      {mesh: 'sphere', at: [0, .926, .541], size: [.145, .023, .064], rotation: [.2, 0, 0], color: '#8d8784', gloss: .11, material: 'skin', group: head},
      {mesh: 'sphere', at: [0, .968, .574], size: [.068, .050, .063], rotation: [.16, 0, 0], color: '#dedbd1', gloss: .08, material: 'fur', group: head},
      {mesh: 'sphere', at: [0, .98, .615], size: [.060, .041, .046], rotation: [.13, 0, 0], color: '#28282a', gloss: .67, material: 'skin', group: head},
      ...[-1, 1].flatMap((side) => [
        {mesh: 'foxEar', at: [side * .226, 1.343, .12], size: [.133, .216, .087], rotation: [0, side * .20, -side * .22], color: '#c3c7c6', gloss: .08, material: 'fur', group: head},
        {mesh: 'foxEar', at: [side * .231, 1.345, .163], size: [.082, .148, .047], rotation: [0, side * .20, -side * .22], color: '#9e7e7c', gloss: .10, material: 'skin', group: head},
        {mesh: 'sphere', at: [side * .17, 1.109, .435], size: [.068, .046, .024], rotation: [0, side * .33, -side * .18], color: '#63595b', gloss: .15, material: 'skin', group: eye},
        {mesh: 'sphere', at: [side * .169, 1.108, .454], size: [.058, .037, .022], rotation: [0, side * .33, -side * .18], color: '#705541', gloss: .75, material: 'eye', group: eye},
        {mesh: 'sphere', at: [side * .166, 1.109, .468], size: [.033, .032, .017], color: '#211b1a', gloss: .89, material: 'eye', group: eye},
        {mesh: 'sphere', at: [side * .166 - .009, 1.122, .482], size: [.009, .009, .004], color: '#ffffff', gloss: .15, material: 'eye', group: eye},
        {mesh: 'sphere', at: [side * .099, .977, .572], size: [.008, .007, .005], color: '#746e67', gloss: .08, material: 'skin', group: head},
        {mesh: 'sphere', at: [side * .135, .970, .551], size: [.008, .006, .005], color: '#8a8078', gloss: .08, material: 'skin', group: head},
        {mesh: 'sphere', at: [side * .155, .962, .526], size: [.008, .006, .005], color: '#938a81', gloss: .08, material: 'skin', group: head}
      ])
    ]
  };
})();
