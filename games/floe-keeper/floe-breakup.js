(() => {
  'use strict';

  const clamp = (t) => Math.max(0, Math.min(1, t));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => clamp(t) ** 2 * (3 - 2 * clamp(t));
  const duration = 3320;
  const splitAt = 1120;
  const slideDuration = 465;
  const slideEdgeFraction = .83;
  const approachFractions = Array.from({length: 11}, (_, i) => (i + 1) / 12);

  function faultLine(center, angle, phase) {
    const along = [Math.cos(angle), Math.sin(angle)];
    const across = [-along[1], along[0]];
    return Array.from({length: 46}, (_, i) => {
      const distance = i / 45 * 2.7 - 1.35;
      const bend = .027 * Math.sin(i * .73 + phase) + .012 * Math.sin(i * 2.14 + phase);
      return center.map((c, axis) => c + distance * along[axis] + bend * across[axis]);
    });
  }

  function splitFloe(polygon, preferred, angles, geometry, minRatio) {
    const total = geometry.area(polygon);
    for (const angle of angles) {
      for (const offset of [0, .06, -.06, .12, -.12]) {
        const center = [preferred[0] - Math.sin(angle) * offset, preferred[1] + Math.cos(angle) * offset];
        const {pieces, seam} = geometry.split(polygon, faultLine(center, angle, offset * 21));
        if (pieces?.every((piece) => geometry.area(piece) > total * minRatio)) return {pieces, seam};
      }
    }
    return null;
  }

  const cross = (a, b) => a[0] * b[1] - a[1] * b[0];
  const subtract = (a, b) => [a[0] - b[0], a[1] - b[1]];

  function alongSegment(a, b, t) {
    return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
  }

  function projection(a, b, point, aspect = 1) {
    const [x, y] = subtract(b, a), [px, py] = subtract(point, a);
    return clamp((px * x * aspect ** 2 + py * y) / (x * x * aspect ** 2 + y * y || 1));
  }

  function onFault(point, seams) {
    return seams.some((seam) => seam.slice(1).some((b, index) => {
      const a = seam[index];
      const nearest = alongSegment(a, b, projection(a, b, point));
      return Math.hypot(...subtract(nearest, point)) < 1e-6;
    }));
  }

  function landingPosition(point, chunk, transform, aspect) {
    const [x, y] = subtract(point, chunk.center);
    const cosine = Math.cos(transform.rotation), sine = Math.sin(transform.rotation);
    return [
      chunk.center[0] + transform.x + x * cosine - y * sine / aspect,
      chunk.center[1] + transform.y + transform.sink + x * sine * aspect + y * cosine
    ];
  }

  function iceAtLanding(chunks, time, aspect, depth) {
    return chunks.map((chunk) => {
      const transform = drift(chunk, time);
      const top = chunk.shape.map((point) => landingPosition(point, chunk, transform, aspect));
      const edge = [chunk.center[0] + depth * .118 / aspect, chunk.center[1] + depth];
      const offset = subtract(landingPosition(edge, chunk, transform, aspect),
        landingPosition(chunk.center, chunk, transform, aspect));
      const xs = top.map((point) => point[0]), ys = top.map((point) => point[1]);
      const bounds = [
        Math.min(...xs) + Math.min(0, offset[0]),
        Math.max(...xs) + Math.max(0, offset[0]),
        Math.min(...ys) + Math.min(0, offset[1]),
        Math.max(...ys) + Math.max(0, offset[1])
      ];
      return { top, offset, bounds };
    });
  }

  function coversPoint({ top, offset, bounds }, point, geometry) {
    const [x, y] = point;
    if (x < bounds[0] || x > bounds[1] || y < bounds[2] || y > bounds[3]) return false;
    // Sweep towards the top face by the thickness of the visible ice wall.
    const unshifted = subtract(point, offset);
    if (geometry.contains(top, point) || geometry.contains(top, unshifted)) return true;
    const sweep = subtract(unshifted, point);
    return top.some((a, index) => {
      const rim = subtract(top[(index + 1) % top.length], a);
      const relative = subtract(a, point);
      const denominator = cross(sweep, rim);
      if (Math.abs(denominator) < 1e-9) return false;
      const alongWall = cross(relative, sweep) / denominator;
      const alongSweep = cross(relative, rim) / denominator;
      return alongWall >= 0 && alongWall <= 1 && alongSweep >= 0 && alongSweep <= 1;
    });
  }

  function pathToWater(start, owner, chunks, seams, impact, aspect, depth, geometry) {
    const shape = owner.shape;
    const winding = Math.sign(shape.reduce((sum, a, i) => sum + cross(a, shape[(i + 1) % shape.length]), 0));
    const candidates = shape.flatMap((a, i) => {
      const b = shape[(i + 1) % shape.length];
      const [x, y] = subtract(b, a);
      const length = Math.hypot(x * aspect, y);
      if (length < 1e-7) return [];
      const nearest = Math.max(.08, Math.min(.92, projection(a, b, start, aspect)));
      const fault = onFault(alongSegment(a, b, .5), seams);
      const outward = [winding * y / length / aspect, -winding * x * aspect / length];
      return [nearest, .5].map((t) => {
        const edge = alongSegment(a, b, t);
        const [dx, dy] = subtract(edge, start);
        return { edge, outward, fault, distance: Math.hypot(dx * aspect, dy) };
      });
    }).sort((a, b) => Number(b.fault) - Number(a.fault) || a.distance - b.distance);

    const transform = drift(owner, impact);
    const landingTimes = impact < 2400 ? [impact, 2400] : [impact];
    const scene = landingTimes.flatMap((time) => iceAtLanding(chunks, time, aspect, depth));
    const otherChunks = chunks.filter((chunk) => chunk !== owner);
    const fallSamples = [.06, .20, .40, .60, .80].map((fraction) => {
      const time = impact - slideDuration * (1 - slideEdgeFraction) * (1 - fraction);
      return {
        fraction,
        transform: drift(owner, time),
        neighbors: otherChunks.map((chunk) => {
          const driftAtTime = drift(chunk, time);
          return chunk.shape.map((point) => landingPosition(point, chunk, driftAtTime, aspect));
        })
      };
    });
    const crossesOtherIce = (edge, exit) => fallSamples.some(({ fraction, transform, neighbors }) => {
      const point = landingPosition(alongSegment(edge, exit, fraction), owner, transform, aspect);
      return neighbors.some((piece) => geometry.contains(piece, point));
    });
    const route = (requireClearApproach, maximumStep) => {
      for (const { edge, outward } of candidates) {
        if (requireClearApproach && approachFractions
          .some((t) => !geometry.contains(shape, alongSegment(start, edge, t)))) continue;
        for (let distance = .035; distance <= maximumStep; distance += .012) {
          const exit = edge.map((coordinate, axis) => coordinate + outward[axis] * distance);
          const landing = landingPosition(exit, owner, transform, aspect);
          if (scene.some((piece) => coversPoint(piece, landing, geometry))) continue;
          if (!crossesOtherIce(edge, exit)) return { edge, exit };
        }
      }
      return null;
    };

    return route(true, .18) || route(false, .33) || {
      edge: candidates[0].edge,
      exit: candidates[0].edge.map((coordinate, axis) => coordinate + candidates[0].outward[axis] * .35)
    };
  }

  function plan({polygon, crew, sign, geometry, centroid, aspect = 1.5, depth = .105}) {
    const center = centroid(polygon);
    const crewY = crew.reduce((sum, point) => sum + point[1], 0) / crew.length;
    const first = splitFloe(polygon, [center[0], crewY + .072], [.04, -.23, .48, 1.48, 2.25], geometry, .15) ||
      splitFloe(polygon, center, [0, .52, 1.05, 1.57, 2.1, 2.62], geometry, .025);
    const regions = first ? first.pieces : [polygon];
    const seams = first ? [first.seam] : [];
    const largest = regions.reduce((biggest, region, index) =>
      geometry.area(region) > geometry.area(regions[biggest]) ? index : biggest, 0);
    const second = first && splitFloe(regions[largest], centroid(regions[largest]), [1.53, 1.12, 1.95, .2], geometry, .22);
    if (second) {
      regions.splice(largest, 1, ...second.pieces);
      seams.push(second.seam);
    }
    const chunks = regions.map((shape, index) => {
      const point = centroid(shape);
      const dx = point[0] - center[0], dy = point[1] - center[1];
      const length = Math.hypot(dx, dy) || 1;
      return {
        shape, center: point,
        dx: dx / length * .108, dy: dy / length * .162,
        rotation: (dx < 0 ? -1 : 1) * (.09 + index * .04)
      };
    });
    const paths = crew.map((start, index) => {
      const owner = chunks.find((chunk) => geometry.contains(chunk.shape, start)) || chunks[0];
      const impact = 2320 + index * 122;
      const { edge, exit } = pathToWater(start, owner, chunks, seams, impact, aspect, depth, geometry);
      return {start, edge, exit, owner, impact, sign: exit[0] < start[0] ? -1 : 1};
    });
    return {center, chunks, seams, paths, sign};
  }

  function tilt(plan, time) {
    const rock = Math.sin(time * .011) * .048 * Math.sin(Math.PI * clamp(time / 1250));
    return plan.sign * (.18 * smooth(time / 1250) + rock);
  }

  function drift(chunk, time) {
    const amount = smooth((time - splitAt) / 1280);
    return {x: chunk.dx * amount, y: chunk.dy * amount, rotation: chunk.rotation * amount, sink: amount * .023};
  }

  function animal(path, time) {
    const hold = smooth((time - 680) / 520);
    const startSlide = path.impact - slideDuration;
    const slide = clamp((time - startSlide) / slideDuration);
    const fall = clamp((time - path.impact + 135) / 135);
    const waterAge = time - path.impact;
    const skidding = .5 + Math.sin(time * .037) * .5;
    const grip = .21 * hold + .083 * skidding * hold;
    const gripping = alongSegment(path.start, path.edge, grip);
    const approach = alongSegment(gripping, path.edge, clamp(slide / slideEdgeFraction) ** 1.9);
    const point = alongSegment(approach, path.exit, clamp((slide - slideEdgeFraction) / (1 - slideEdgeFraction)));
    return {point, hold, slide, fall, waterAge};
  }

  window.FloeBreakup = {plan, animal, tilt, drift, duration, splitAt};
})();
