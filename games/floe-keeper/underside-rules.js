(() => {
  'use strict';

  const geometry = window.FloeCuts;
  const epsilon = 1e-7;
  const protectedDepth = .025;
  const warningReserve = .3;
  const bridgeThicknessRatio = .70;
  const naturalBridgeFloor = .65;
  const supportRadius = {penguin: .022, fox: .027, seal: .033, bear: .037};

  const copy = (polygon) => polygon.map(([x, y]) => [x, y]);
  const range = (polygon) => polygon.reduce(([left, right], [x]) => [Math.min(left, x), Math.max(right, x)], [Infinity, -Infinity]);
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

  // Pair successive intersections to get each continuous column of solid ice.
  function verticalIntervals(polygon, x) {
    const intersections = [];
    for (let index = 0; index < polygon.length; index++) {
      const [ax, ay] = polygon[index];
      const [bx, by] = polygon[(index + 1) % polygon.length];
      if ((ax > x) === (bx > x)) continue;
      intersections.push(ay + (by - ay) * (x - ax) / (bx - ax));
    }
    intersections.sort((a, b) => a - b);
    const intervals = [];
    for (let index = 0; index + 1 < intersections.length; index += 2) {
      const top = intersections[index];
      const bottom = intersections[index + 1];
      if (bottom - top > epsilon) intervals.push({top, bottom});
    }
    return intervals;
  }

  function create(stage) {
    const polygon = copy(stage.points);
    const initialVolume = geometry.area(polygon);
    if (polygon.length < 3 || initialVolume <= epsilon) throw new Error('An underside level needs an ice outline.');
    if (!stage.crew.length || !(stage.minimumThickness > 0)) {
      throw new Error('An underside level needs animals and a positive support thickness.');
    }

    const supports = stage.crew.map((animal) => {
      const intervals = verticalIntervals(polygon, animal.x);
      const column = intervals.find(({top, bottom}) => animal.y >= top - .04 && animal.y < bottom - epsilon);
      if (!column) throw new Error('An underside animal must start on an ice ledge.');

      // Permit a seat exactly on the surface while testing containment just inside the ice.
      const anchor = [animal.x, clamp(animal.y + .003, column.top + .004, column.bottom - epsilon)];
      const radius = supportRadius[animal.kind] ?? .025;
      // Sample the loaded shelf on either side of the animal, using the original ledge as the datum.
      const footing = [-radius, -radius / 2, radius / 2, radius].flatMap((offset) => {
        const x = animal.x + offset;
        const ledge = verticalIntervals(polygon, x).find(({top, bottom}) =>
          Math.abs(top - column.top) < .04 && bottom > top + epsilon);
        if (!ledge) return [];
        const thickness = ledge.bottom - ledge.top;
        const minimum = Math.min(stage.minimumThickness * .88, thickness * .82);
        return [{x, top: ledge.top, thickness, minimum}];
      });
      return {anchor, initialTop: column.top, initialThickness: column.bottom - column.top, footing};
    });
    return {
      polygon,
      original: copy(polygon),
      originalRange: range(polygon),
      originalStations: [...new Set(polygon.map(([x]) => x))],
      ledgeFloor: Math.max(...supports.map((support) => support.initialTop)) + 2 * protectedDepth,
      initialVolume,
      removed: 0,
      stage,
      supports
    };
  }

  function cutsUpperShelf(board, seam) {
    const [left, right] = board.originalRange;
    function tooHigh(x, y) {
      const inset = clamp(x, left + epsilon, right - epsilon);
      const column = verticalIntervals(board.original, inset)[0];
      // A low overhang can be the first ice at its x without belonging to the upper ledge.
      return column && y < Math.min(column.top, board.ledgeFloor) + protectedDepth - epsilon;
    }
    for (let index = 0; index < seam.length - 1; index++) {
      const [ax, ay] = seam[index];
      const [bx, by] = seam[index + 1];
      if (tooHigh(ax, ay) || tooHigh(bx, by)) return true;
      // Between original vertices, both the shelf and the cut segment are linear in x.
      const low = Math.min(ax, bx);
      const high = Math.max(ax, bx);
      for (const x of board.originalStations) {
        if (x > low + epsilon && x < high - epsilon && tooHigh(x, ay + (by - ay) * (x - ax) / (bx - ax))) {
          return true;
        }
      }
    }
    return false;
  }

  function preview(board, stroke) {
    const {pieces, seam, error} = geometry.split(board.polygon, stroke);
    if (error) return {removed: 0, error};
    if (cutsUpperShelf(board, seam)) {
      return {removed: 0, error: 'Keep the upper ledge intact. Trace your cut farther below the crew.'};
    }
    const keepIndex = pieces.findIndex((piece) => board.supports.every(({anchor}) => geometry.contains(piece, anchor)));
    if (keepIndex < 0) {
      return {removed: 0, error: 'That cut crosses the crew’s ledge. Leave everyone on the same piece.'};
    }
    const discarded = pieces[1 - keepIndex];
    const removed = geometry.area(discarded);
    if (removed < board.initialVolume * .006) {
      return {removed: 0, error: 'Trace a little farther into the ice to chip away a visible piece.'};
    }
    return {removed, discarded, seam, polygon: pieces[keepIndex]};
  }

  function scrape(board, stroke) {
    const result = preview(board, stroke);
    if (!result.error) {
      board.polygon = result.polygon;
      board.removed = board.initialVolume - geometry.area(board.polygon);
    }
    return result;
  }

  function assessBridge(board) {
    const crewX = board.supports.map(({anchor}) => anchor[0]);
    const left = Math.min(...crewX), right = Math.max(...crewX);
    if (right - left <= epsilon) return null;
    const stations = [...new Set([left, right, ...board.originalStations, ...board.polygon.map(([x]) => x)])]
      .filter(x => x >= left && x <= right)
      .sort((a, b) => a - b);
    const minimum = board.stage.minimumThickness * bridgeThicknessRatio;
    let bridge = null;

    function section(x) {
      const original = verticalIntervals(board.original, x)[0];
      if (!original) return null;
      const column = verticalIntervals(board.polygon, x).find(({top, bottom}) =>
        top <= original.top + epsilon && bottom > original.top + epsilon);
      const initialThickness = original.bottom - original.top;
      const thickness = column ? column.bottom - original.top : 0;
      const required = Math.min(minimum, initialThickness * naturalBridgeFloor);
      const reserve = clamp((thickness - required) / Math.max(epsilon, initialThickness - required), 0, 1);
      const remaining = thickness - required;
      if (!bridge || reserve < bridge.reserve ||
          (reserve === bridge.reserve && remaining < bridge.remaining - epsilon)) {
        bridge = {
          x, y: original.top, bottomY: column?.bottom ?? original.top, reserve, remaining
        };
      }
      return initialThickness;
    }

    for (let i = 1; i < stations.length; i++) {
      const a = stations[i - 1], b = stations[i];
      if (b - a <= epsilon) continue;
      // A vertical contour can change the column instantaneously, so read both sides of each station.
      const inset = Math.min(epsilon * 4, (b - a) * .25);
      const start = a + inset, end = b - inset;
      const startThickness = section(start), endThickness = section(end);
      const turnover = minimum / naturalBridgeFloor;
      if (startThickness !== null && endThickness !== null &&
          (startThickness - turnover) * (endThickness - turnover) < 0) {
        // Between contour vertices the column thickness is linear. The cap can switch once there.
        section(start + (end - start) * (turnover - startThickness) / (endThickness - startThickness));
      }
    }
    return bridge;
  }

  function assess(board) {
    const minimum = board.stage.minimumThickness;
    let reason = null;
    let reserve = 1;
    let weakX = null;
    const supports = board.supports.map(({anchor: [x, anchorY], initialTop, initialThickness, footing}) => {
      const column = verticalIntervals(board.polygon, x).find(({top, bottom}) =>
        anchorY >= top - epsilon && anchorY <= bottom + epsilon);
      const y = column?.top ?? initialTop;
      const bottomY = column?.bottom ?? y;
      const thickness = bottomY - y;
      const baseline = Math.max(.16, initialThickness - minimum);
      let budget = (thickness - minimum) / baseline;
      let weakAt = x;
      if (!column) reason = 'split';
      for (const station of footing) {
        const ledge = verticalIntervals(board.polygon, station.x).find(({top, bottom}) =>
          top <= station.top + epsilon && bottom > station.top + epsilon);
        const depth = ledge ? ledge.bottom - station.top : 0;
        const footingReserve = (depth - station.minimum) / Math.max(.12, station.thickness - station.minimum);
        if (footingReserve < budget) {
          budget = footingReserve;
          weakAt = station.x;
        }
      }
      if (budget < -epsilon && reason !== 'split') reason = 'support';
      if (budget < reserve) weakX = weakAt;
      reserve = Math.min(reserve, budget);
      return {x, y, bottomY, danger: budget < warningReserve};
    });
    const span = assessBridge(board);
    let bridge = null;
    if (span) {
      bridge = {x: span.x, y: span.y, bottomY: span.bottomY, danger: span.reserve < warningReserve};
      if (!reason) {
        if (span.remaining < -epsilon) reason = 'bridge';
        if (reason === 'bridge' || span.reserve < reserve) weakX = span.x;
      }
      reserve = Math.min(reserve, span.reserve);
    }
    return {safe: reason === null, reserve: Math.max(0, reserve), reason, supports, bridge, weakX};
  }

  function snapshot(board) {
    return {polygon: copy(board.polygon), removed: board.removed};
  }

  function restore(board, state) {
    if (!Array.isArray(state?.polygon) || state.polygon.length < 3 ||
        state.polygon.some((point) => !Array.isArray(point) || point.length !== 2 || !point.every(Number.isFinite))) {
      return false;
    }
    const volume = geometry.area(state.polygon);
    if (volume <= epsilon || volume > board.initialVolume + epsilon) return false;
    board.polygon = copy(state.polygon);
    board.removed = Math.max(0, board.initialVolume - volume);
    return true;
  }

  function outline(board) {
    return copy(board.polygon);
  }

  window.FloeUndersideRules = {create, preview, scrape, assess, snapshot, restore, outline};
})();
