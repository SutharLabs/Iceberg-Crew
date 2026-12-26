(() => {
  'use strict';

  const models = (window.FloeAnimalModels ||= {});
  const meshes = (window.FloeAnimalMeshes ||= {});
  const part = (mesh, at, size, color, options = {}) => ({ mesh, at, size, color, ...options });
  const sphere = (at, size, color, options) => part('sphere', at, size, color, options);
  const fur = (mesh, at, size, color, options = {}) => part(mesh, at, size, color, {
    material: 'fur', gloss: .1, ...options
  });

  function cross(a, b) {
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  }

  function normalized(v) {
    const length = Math.hypot(...v);
    return v.map(value => value / length);
  }

  // Sculpt the silhouette and recompute its normals in the deformed tangent plane.
  function sculpt(deform, bands = 22, slices = 32) {
    const vertices = [];
    const indices = [];
    const offset = .001;
    function tangent(point, direction) {
      const before = deform(point.map((value, i) => value - offset * direction[i]));
      const after = deform(point.map((value, i) => value + offset * direction[i]));
      return after.map((value, i) => value - before[i]);
    }
    for (let row = 0; row <= bands; row++) {
      const polar = row * Math.PI / bands;
      for (let column = 0; column <= slices; column++) {
        const azimuth = column * 2 * Math.PI / slices;
        const point = [
          Math.sin(polar) * Math.cos(azimuth), Math.cos(polar), Math.sin(polar) * Math.sin(azimuth)
        ];
        const axis = Math.abs(point[1]) < .9 ? [0, 1, 0] : [1, 0, 0];
        const u = normalized(cross(axis, point));
        const v = cross(point, u);
        const normal = normalized(cross(tangent(point, u), tangent(point, v)));
        vertices.push(...deform(point), ...normal);
        if (row < bands && column < slices) {
          const i = row * (slices + 1) + column;
          const next = i + slices + 1;
          indices.push(i, i + 1, next, next, i + 1, next + 1);
        }
      }
    }
    return { vertices, indices };
  }

  meshes.sealTorso = sculpt(([x, y, z]) => {
    const taper = (z + 1) / 2;
    return [x * (.55 + .56 * taper), y * (.55 + .61 * taper) + .37 * z, z];
  });
  meshes.sealSkull = sculpt(([x, y, z]) => {
    const front = Math.max(z, 0);
    return [x * (1 - .17 * front), y * (1 - .17 * front) - .19 * front, z];
  });
  meshes.sealFlipper = sculpt(([x, y, z]) => {
    const tip = (z + 1) / 2;
    return [x * (1.08 - tip * .35) + .16 * tip ** 2, y * (1.1 - .49 * tip) - .23 * tip, z];
  }, 14, 24);
  meshes.bearSkull = sculpt(([x, y, z]) => {
    const front = Math.max(z, 0);
    const jaw = Math.max(-y, 0);
    return [x * (1 - .24 * front - .07 * jaw), y * (1 - .1 * front) - .11 * front, z];
  });
  meshes.bearMuzzle = sculpt(([x, y, z]) => {
    const front = (z + 1) / 2;
    return [x * (1.12 - .38 * front), y * (1.13 - .38 * front) + .12 * front, z];
  });
  meshes.bearPaw = sculpt(([x, y, z]) => {
    const sole = y < 0 ? y * (.92 + .12 * y) : y;
    return [x * (1 + .08 * z), sole, z];
  }, 16, 24);

  function eye(side, x, y, z, size, seal) {
    const s = size * 1.18;
    const socket = seal ? '#5c6c72' : '#9a988e';
    const iris = seal ? '#222c30' : '#2e241f';
    const material = { group: 'eye', material: 'eye' };
    return [
      sphere([side * x, y, z], [s * 1.07, s * 1.01, s * .64], socket, {
        ...material, gloss: .20, rotation: [.16, side * .29, 0]
      }),
      sphere([side * x, y, z + s * .30], [s * .90, s * .86, s * .58], iris, {
        ...material, gloss: .74, rotation: [.16, side * .29, 0]
      }),
      sphere([side * x + s * .05, y - s * .01, z + s * .67], [s * .68, s * .72, s * .27], '#0f161a', {
        ...material, gloss: .88, rotation: [.17, side * .29, 0]
      }),
      sphere([side * x - s * .25, y + s * .30, z + s * .87], [s * .27, s * .25, s * .09], '#ffffff', {
        ...material, gloss: .35
      }),
      sphere([side * x + s * .22, y - s * .24, z + s * .85], [s * .13, s * .12, s * .06], '#e4f6ff', {
        ...material, gloss: .30
      })
    ];
  }

  function sealFlippers(side, limb) {
    const material = { material: 'skin', gloss: .21 };
    return [
      part('sealFlipper', [side * .42, .111, .228], [.145, .071, .274], '#8a999b', {
        ...material, group: limb, rotation: [.05, side * 1.13, side * .07]
      }),
      part('sealFlipper', [side * .15, .125, -.824], [.147, .076, .253], '#7a8b8d', {
        ...material, group: 'tail', rotation: [.03, side * 2.68, side * .06]
      })
    ];
  }

  function sealCheek(side) {
    return [
      fur('sphere', [side * .255, .79, .685], [.074, .042, .028], '#f4b0b0', {
        group: 'head', rotation: [0, side * .45, 0]
      }),
      fur('sphere', [side * .102, .686, .756], [.158, .112, .122], '#eceae0', {
        group: 'head', rotation: [0, side * .26, side * -.13]
      }),
      sphere([side * .159, .694, .856], [.018, .015, .009], '#8e9184', { group: 'head' }),
      sphere([side * .209, .679, .841], [.014, .013, .009], '#8e9184', { group: 'head' }),
      sphere([side * .265, .699, .824], [.157, .009, .008], '#efe7d7', {
        group: 'head', rotation: [0, side * .29, side * .17]
      }),
      sphere([side * .277, .669, .82], [.159, .008, .008], '#f0e9d9', {
        group: 'head', rotation: [0, side * .37, side * -.05]
      }),
      sphere([side * .254, .642, .812], [.135, .008, .007], '#f6edda', {
        group: 'head', rotation: [0, side * .33, side * -.31]
      })
    ];
  }

  models.seal = {
    height: 1.24,
    yaw: -.62,
    headPivot: [0, .71, .36],
    joints: { left: [-.28, .21, .27], right: [.28, .21, .27], tail: [0, .17, -.57] },
    parts: [
      fur('sealTorso', [0, .348, -.206], [.499, .361, .758], '#aeb8b8', {
        material: 'seal-fur', gloss: .16
      }),
      fur('sphere', [0, .407, .259], [.391, .350, .387], '#c5ccc6', { gloss: .13 }),
      ...sealFlippers(-1, 'left-limb'),
      ...sealFlippers(1, 'right-limb'),
      fur('sealSkull', [0, .845, .416], [.428, .398, .405], '#c9d1cb', {
        group: 'head', gloss: .18
      }),
      fur('bearMuzzle', [0, .699, .671], [.251, .175, .206], '#d5d6ca', { group: 'head' }),
      ...eye(-1, .205, .895, .714, .102, true),
      ...eye(1, .205, .895, .714, .102, true),
      sphere([0, .623, .784], [.125, .026, .053], '#77796f', { group: 'head' }),
      ...sealCheek(-1),
      ...sealCheek(1),
      sphere([0, .756, .867], [.099, .056, .075], '#344244', {
        group: 'head', gloss: .5, material: 'skin', rotation: [.14, 0, 0]
      }),
      sphere([-.046, .746, .924], [.030, .017, .014], '#152629', {
        group: 'head', gloss: .21, material: 'skin', rotation: [0, -.23, -.28]
      }),
      sphere([.046, .746, .924], [.030, .017, .014], '#152629', {
        group: 'head', gloss: .21, material: 'skin', rotation: [0, .23, .28]
      })
    ]
  };

  function bearForeleg(side, group) {
    return [
      fur('sphere', [side * .304, .413, .203], [.187, .365, .201], '#dedfd0', {
        group, rotation: [.19, 0, side * .14]
      }),
      fur('bearPaw', [side * .322, .116, .357], [.180, .139, .251], '#edebdd', {
        group, rotation: [.04, side * .14, 0]
      }),
      ...[-1, 0, 1].map(toe => sphere([side * .347 + toe * .046, .11, .578 - Math.abs(toe) * .014],
        [.027, .024, .028], '#6c6b5d', { material: 'skin', group, rotation: [-.22, side * .11, 0] }))
    ];
  }

  function bearEar(side) {
    return [
      fur('sphere', [side * .30, 1.478, .127], [.145, .151, .126], '#dce0d5', {
        group: 'head', rotation: [.10, side * -.23, side * -.15]
      }),
      fur('sphere', [side * .317, 1.498, .218], [.102, .098, .056], '#dfb0aa', {
        group: 'head', rotation: [0, side * -.26, side * -.20]
      })
    ];
  }

  models.bear = {
    height: 1.64,
    yaw: .31,
    headPivot: [0, 1.015, .184],
    joints: { left: [-.29, .65, .12], right: [.29, .65, .12], tail: [0, .37, -.47] },
    parts: [
      fur('sphere', [0, .59, -.163], [.467, .54, .58], '#e4e4d7'),
      fur('sphere', [0, .692, .146], [.397, .443, .363], '#e6e6da'),
      fur('sphere', [0, .338, -.653], [.108, .115, .145], '#d8dbd1', { group: 'tail' }),
      fur('sphere', [-.317, .284, -.32], [.244, .274, .376], '#d6dbcf', { rotation: [0, -.28, -.14] }),
      fur('sphere', [.317, .284, -.32], [.244, .274, .376], '#d6dbcf', { rotation: [0, .28, .14] }),
      ...bearForeleg(-1, 'left-limb'),
      ...bearForeleg(1, 'right-limb'),
      ...bearEar(-1),
      ...bearEar(1),
      fur('bearSkull', [0, 1.18, .227], [.438, .422, .452], '#f6f3e8', { group: 'head' }),
      fur('sphere', [-.268, 1.11, .515], [.082, .048, .032], '#f4b2b2', {
        group: 'head', rotation: [0, -.46, 0]
      }),
      fur('sphere', [.268, 1.11, .515], [.082, .048, .032], '#f4b2b2', {
        group: 'head', rotation: [0, .46, 0]
      }),
      ...eye(-1, .174, 1.221, .576, .074, false),
      ...eye(1, .174, 1.221, .576, .074, false),
      fur('bearMuzzle', [0, 1.055, .652], [.253, .168, .302], '#eae4d4', {
        group: 'head', rotation: [.19, 0, 0]
      }),
      fur('bearMuzzle', [0, .983, .639], [.182, .085, .251], '#ddd9c9', {
        group: 'head', rotation: [.05, 0, 0]
      }),
      sphere([-.084, 1.009, .816], [.104, .012, .032], '#776c61', {
        group: 'head', material: 'skin', rotation: [0, -.29, -.12]
      }),
      sphere([.084, 1.009, .816], [.104, .012, .032], '#776c61', {
        group: 'head', material: 'skin', rotation: [0, .29, .12]
      }),
      sphere([0, 1.078, .924], [.120, .071, .069], '#303839', {
        group: 'head', material: 'skin', gloss: .51, rotation: [.17, 0, 0]
      }),
      sphere([-.053, 1.077, .978], [.027, .017, .013], '#141e20', {
        group: 'head', material: 'skin', gloss: .22, rotation: [0, -.31, -.25]
      }),
      sphere([.053, 1.077, .978], [.027, .017, .013], '#141e20', {
        group: 'head', material: 'skin', gloss: .22, rotation: [0, .31, .25]
      })
    ]
  };
})();
