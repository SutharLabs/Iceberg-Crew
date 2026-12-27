(() => {
  'use strict';

  window.FloeTraining = [
    {
      id: 'first-slice',
      name: 'First Slice',
      trim: 14,
      margin: .105,
      tide: 0,
      crew: [[.42, .55], [.61, .53]],
      cast: ['penguin', 'seal'],
      points: [
        [.08, .35], [.16, .19], [.32, .13], [.53, .12], [.74, .15], [.88, .24],
        [.94, .48], [.86, .72], [.68, .85], [.42, .88], [.21, .81], [.09, .66], [.05, .50]
      ],
      guide: [
        [.025, .212], [.136, .231], [.25, .265], [.375, .288], [.50, .298],
        [.625, .291], [.75, .271], [.864, .242], [.975, .213]
      ],
      instruction: 'Follow the dashed curve from water to water.',
      success: 'You trimmed the edge and kept both animals on stable ice.',
      minCuts: 1,
      requiresBreakup: false
    },
    {
      id: 'keep-it-steady',
      name: 'Keep It Steady',
      trim: 25,
      margin: .14,
      tide: 0,
      crew: [[.44, .48], [.60, .53]],
      cast: ['penguin', 'fox'],
      points: [
        [.10, .22], [.28, .115], [.52, .105], [.76, .14], [.91, .24], [.955, .50],
        [.89, .73], [.71, .86], [.49, .895], [.28, .865], [.11, .75], [.045, .49]
      ],
      guideVariants: [
        [
          [.025, .213], [.175, .232], [.34, .257], [.50, .265],
          [.66, .260], [.815, .238], [.975, .214]
        ],
        [
          [.025, .788], [.175, .766], [.34, .741], [.50, .730],
          [.66, .734], [.815, .756], [.975, .785]
        ]
      ],
      instruction: 'Trim opposite edges in at least two cuts. Check the balance after each.',
      success: 'You reached the trim goal with two or more safe cuts.',
      minCuts: 2,
      requiresBreakup: false
    },
    {
      id: 'make-it-tip',
      name: 'Make It Tip',
      trim: 0,
      margin: .148,
      tide: 0,
      crew: [[.435, .525], [.578, .548]],
      cast: ['penguin', 'bear'],
      points: [
        [.065, .40], [.15, .22], [.33, .125], [.57, .11], [.79, .16], [.92, .27],
        [.96, .52], [.85, .76], [.65, .86], [.39, .89], [.17, .81], [.08, .66]
      ],
      guide: [
        [.025, .245], [.145, .279], [.25, .345], [.357, .447], [.445, .484], [.52, .486],
        [.60, .477], [.693, .422], [.789, .354], [.881, .299], [.975, .263]
      ],
      instruction: 'Trace the gold guide to see how thin ice breaks.',
      success: 'The ice broke apart because the cut left too little support beneath the animals.',
      minCuts: 1,
      requiresBreakup: true
    }
  ];
})();
