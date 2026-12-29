(() => {
  'use strict';

  window.FloeUndersideLevels = [
    {
      name: 'First Shavings',
      instruction: 'Draw a shallow cut through the underside, from water to water.',
      target: 19,
      minimumThickness: .18,
      maxStrokes: 4,
      points: [
        [.058, .267], [.104, .211], [.187, .182], [.302, .170], [.412, .180],
        [.523, .164], [.653, .171], [.774, .179], [.896, .189], [.944, .233],
        [.970, .318], [.952, .464], [.918, .550], [.884, .626], [.822, .710],
        [.760, .741], [.686, .811], [.596, .848], [.481, .820], [.402, .835],
        [.310, .803], [.267, .747], [.188, .726], [.129, .670], [.092, .588],
        [.045, .480], [.025, .368]
      ],
      crew: [
        {x: .340, y: .190, kind: 'penguin'},
        {x: .640, y: .193, kind: 'seal'}
      ],
      guide: [
        [0, .543], [.102, .574], [.230, .621], [.365, .655], [.485, .680],
        [.627, .658], [.773, .629], [.897, .591], [1, .556]
      ]
    },
    {
      name: 'Thin Crossing',
      instruction: 'Trim each lobe separately. Leave ice under the seal.',
      target: 22,
      minimumThickness: .20,
      maxStrokes: 5,
      points: [
        [.058, .250], [.109, .189], [.213, .173], [.329, .184], [.455, .178],
        [.577, .174], [.699, .182], [.833, .169], [.943, .214], [.982, .307],
        [.979, .421], [.960, .574], [.920, .680], [.851, .808], [.764, .855],
        [.662, .792], [.585, .642], [.536, .462], [.503, .403], [.470, .409],
        [.428, .463], [.385, .609], [.305, .794], [.220, .841], [.133, .760],
        [.084, .655], [.044, .523], [.031, .378]
      ],
      crew: [
        {x: .235, y: .192, kind: 'penguin'},
        {x: .487, y: .193, kind: 'seal'},
        {x: .758, y: .193, kind: 'fox'}
      ]
    },
    {
      name: 'Blue Ice Basin',
      instruction: 'Trim the deep pockets. Keep a thick shelf beneath the crew.',
      target: 28,
      minimumThickness: .25,
      maxStrokes: 5,
      points: [
        [.044, .280], [.100, .207], [.208, .185], [.330, .178], [.442, .197],
        [.566, .176], [.700, .170], [.831, .176], [.951, .212], [.969, .304],
        [.952, .424], [.984, .510], [.967, .617], [.932, .741], [.851, .847],
        [.778, .812], [.703, .706], [.648, .606], [.590, .538], [.543, .549],
        [.494, .668], [.431, .784], [.365, .885], [.267, .880], [.218, .831],
        [.179, .746], [.113, .703], [.074, .658], [.045, .590], [.024, .455]
      ],
      crew: [
        {x: .254, y: .199, kind: 'penguin'},
        {x: .430, y: .214, kind: 'fox'},
        {x: .568, y: .198, kind: 'bear'},
        {x: .799, y: .194, kind: 'seal'}
      ]
    },
    {
      name: 'Glacier Arch',
      instruction: 'Rising swell beneath the arch. Carve carefully from the lower wings.',
      target: 30,
      minimumThickness: .22,
      maxStrokes: 5,
      tide: .05,
      points: [
        [.08, .27], [.15, .20], [.28, .18], [.42, .18], [.58, .17], [.72, .18],
        [.85, .20], [.92, .27], [.94, .40], [.90, .58], [.82, .75], [.70, .82],
        [.60, .70], [.52, .56], [.46, .56], [.38, .71], [.28, .82], [.17, .74],
        [.09, .57], [.06, .39]
      ],
      crew: [
        {x: .26, y: .195, kind: 'penguin'},
        {x: .50, y: .195, kind: 'seal'},
        {x: .73, y: .195, kind: 'fox'}
      ]
    },
    {
      name: 'Riptide Keel',
      instruction: 'Compact ice under stronger tide. Keep the bear and seal supported.',
      target: 32,
      minimumThickness: .24,
      maxStrokes: 5,
      tide: .085,
      points: [
        [.11, .28], [.19, .21], [.32, .185], [.48, .18], [.64, .185], [.79, .20],
        [.89, .26], [.91, .39], [.86, .57], [.76, .74], [.63, .82], [.49, .85],
        [.35, .80], [.23, .71], [.14, .56], [.09, .40]
      ],
      crew: [
        {x: .30, y: .20, kind: 'penguin'},
        {x: .50, y: .20, kind: 'bear'},
        {x: .71, y: .20, kind: 'seal'}
      ]
    },
    {
      name: 'Abyssal Shelf',
      instruction: 'Smallest keel and strongest swell. Leave a balanced bridge for all four.',
      target: 35,
      minimumThickness: .26,
      maxStrokes: 5,
      tide: .115,
      points: [
        [.14, .29], [.22, .21], [.35, .19], [.50, .185], [.65, .19], [.78, .21],
        [.86, .28], [.87, .41], [.81, .59], [.70, .75], [.57, .82], [.43, .83],
        [.30, .76], [.20, .61], [.13, .43]
      ],
      crew: [
        {x: .29, y: .21, kind: 'penguin'},
        {x: .43, y: .205, kind: 'fox'},
        {x: .57, y: .205, kind: 'bear'},
        {x: .72, y: .21, kind: 'seal'}
      ]
    }
  ];
  // Procedurally add 44 more progressively tighter, stormier Side View levels (50 Side View levels total, 1–50).
  const extraSideNames = [
    'Cold Current', 'Shatter Arch', 'Driftwood Notch', 'Frostbite Shelf', 'Polar Trench',
    'Sunken Spire', 'Deep Fjord', 'Twilight Keel', 'Crown of Ice', 'Brine Shelf',
    'Glacial Ridge', 'Ice Cavern', 'Hollow Keel', 'Arctic Basin', 'Rime Vault',
    'Frost Pocket', 'Dark Fathom', 'Subzero Arch', 'Blue Hollow', 'Shear Keel',
    'Storm Pocket', 'Deep Drift', 'Cold Spire', 'Tidal Notch', 'Seafloor Rim',
    'Frozen Arch', 'Polar Vault', 'Eddy Keel', 'Icy Cleft', 'Blizzard Keel',
    'North Trench', 'Shatter Basin', 'Icebound Shelf', 'Crystal Keel', 'White Fathom',
    'Gale Underbelly', 'Arctic Canyon', 'Deep Crest', 'Rime Trench', 'Twilight Arch',
    'Polar Spire', 'Frost Abyss', 'Final Fathom', 'Crown of the Deep'
  ];
  const extraSideCasts = [
    ['penguin', 'seal', 'fox'],
    ['penguin', 'bear', 'seal'],
    ['fox', 'bear', 'seal'],
    ['penguin', 'fox', 'bear', 'seal'],
    ['seal', 'penguin', 'bear', 'fox'],
    ['penguin', 'bear', 'fox', 'seal'],
    ['fox', 'seal', 'bear', 'penguin'],
    ['penguin', 'fox', 'bear', 'seal'],
    ['penguin', 'seal', 'fox', 'bear']
  ];
  extraSideNames.forEach((name, i) => {
    const t = i / (extraSideNames.length - 1);
    const left = .09 + t * .085;
    const right = .91 - t * .085;
    const width = right - left;
    const topY = .182 + t * .018;
    const depth = .84 - t * .085;
    const lobes = 1 + (i % 3);
    const points = [];
    // Flat-ish top shelf across the waterline (left -> right)
    for (let k = 0; k <= 6; k++) {
      const u = k / 6;
      const x = left + width * u;
      const shoulder = k === 0 || k === 6 ? .055 : k === 1 || k === 5 ? .012 : 0;
      const ripple = Math.sin(u * Math.PI * 2 + i) * .006;
      points.push([Number(x.toFixed(3)), Number((topY + shoulder + ripple).toFixed(3))]);
    }
    // Right rounded wall down into sculpted bottom keel (right -> left)
    points.push([Number((right + .018).toFixed(3)), Number((topY + .15).toFixed(3))]);
    points.push([Number((right - .01).toFixed(3)), Number((topY + .30).toFixed(3))]);
    for (let k = 10; k >= 0; k--) {
      const u = k / 10;
      const x = left + width * u;
      const arch = Math.sin(u * Math.PI);
      const lobe = Math.cos(u * Math.PI * lobes * 2 + i * .7) * (.04 + (i % 2) * .025);
      const y = Math.min(.88, Math.max(.46, topY + .28 + (depth - topY - .26) * (.45 + .55 * arch) + lobe * arch));
      points.push([Number(x.toFixed(3)), Number(y.toFixed(3))]);
    }
    points.push([Number((left + .01).toFixed(3)), Number((topY + .30).toFixed(3))]);
    points.push([Number((left - .018).toFixed(3)), Number((topY + .15).toFixed(3))]);
    const cast = extraSideCasts[i % extraSideCasts.length];
    const crew = cast.map((kind, ci) => {
      const u = (ci + .85) / (cast.length + .7);
      return { x: Number((left + width * (.14 + .72 * u)).toFixed(3)), y: Number((topY + .015).toFixed(3)), kind };
    });
    window.FloeUndersideLevels.push({
      name,
      instruction: i === extraSideNames.length - 1
        ? 'Final Side View iceberg! Carve smoothly beneath all four friends and celebrate.'
        : 'Compact keel under stronger swell. Keep the shelf solid beneath the crew.',
      target: Math.min(46, Math.round(33 + t * 13)),
      minimumThickness: Number((.21 + t * .05).toFixed(3)),
      maxStrokes: 5,
      tide: Number((.10 + t * .11).toFixed(3)),
      points,
      crew
    });
  });
})();
