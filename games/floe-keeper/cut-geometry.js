(() => {
  'use strict';

  const EPSILON = 1e-8;
  const SAMPLE_DISTANCE = .0008;
  const SNAP_DISTANCE = .015;
  const EDGE_INSTRUCTION = 'Start near the edge of the ice and draw all the way to another edge.';

  const cross = (a, b) => a[0] * b[1] - a[1] * b[0];
  const from = (a, b) => [b[0] - a[0], b[1] - a[1]];
  const distance = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const clampUnit = (value) => Math.max(0, Math.min(1, value));
  const interpolate = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

  function area(polygon) {
    let twiceArea = 0;
    for (let i = 0; i < polygon.length; i++) {
      twiceArea += cross(polygon[i], polygon[(i + 1) % polygon.length]);
    }
    return Math.abs(twiceArea) * .5;
  }

  function nearestBoundary(polygon, point) {
    let nearest = null;
    for (let i = 0; i < polygon.length; i++) {
      const a = polygon[i];
      const b = polygon[(i + 1) % polygon.length];
      const edge = from(a, b);
      const offset = from(a, point);
      const lengthSquared = edge[0] ** 2 + edge[1] ** 2;
      if (lengthSquared < EPSILON ** 2) continue;

      const t = clampUnit((offset[0] * edge[0] + offset[1] * edge[1]) / lengthSquared);
      const projection = interpolate(a, b, t);
      const gap = distance(point, projection);
      if (!nearest || gap < nearest.distance) nearest = { point: projection, distance: gap };
    }
    return nearest;
  }

  function distanceToBoundary(polygon, point) {
    return nearestBoundary(polygon, point)?.distance ?? Infinity;
  }

  function strictlyInside(polygon, [x, y]) {
    let inside = false;
    for (let i = 0; i < polygon.length; i++) {
      const a = polygon[i];
      const b = polygon[(i + 1) % polygon.length];
      if ((a[1] > y) === (b[1] > y)) continue;
      if (x < a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1])) inside = !inside;
    }
    return inside;
  }

  function contains(polygon, point) {
    return strictlyInside(polygon, point) || distanceToBoundary(polygon, point) <= EPSILON;
  }

  // Returns the parameters measured along the two finite segments.
  function intersection(a, b, c, d) {
    const stroke = from(a, b);
    const edge = from(c, d);
    const offset = from(a, c);
    const strokeLength = Math.hypot(...stroke);
    const edgeLength = Math.hypot(...edge);
    if (strokeLength < EPSILON || edgeLength < EPSILON) return null;

    const denominator = cross(stroke, edge);
    if (Math.abs(denominator) > EPSILON * strokeLength * edgeLength) {
      const alongStroke = cross(offset, edge) / denominator;
      const alongEdge = cross(offset, stroke) / denominator;
      if (alongStroke < -EPSILON || alongStroke > 1 + EPSILON || alongEdge < -EPSILON || alongEdge > 1 + EPSILON) return null;
      return { alongStroke: clampUnit(alongStroke), alongEdge: clampUnit(alongEdge) };
    }

    if (Math.abs(cross(offset, stroke)) > EPSILON * strokeLength) return null;
    const axis = Math.abs(stroke[0]) >= Math.abs(stroke[1]) ? 0 : 1;
    const t = (c[axis] - a[axis]) / stroke[axis];
    const u = (d[axis] - a[axis]) / stroke[axis];
    const start = Math.max(0, Math.min(t, u));
    const end = Math.min(1, Math.max(t, u));
    if (end < start - EPSILON) return null;
    if (end - start > EPSILON) return { overlap: true };

    const alongStroke = clampUnit((start + end) * .5);
    const intersectionPoint = a[axis] + stroke[axis] * alongStroke;
    const alongEdge = (intersectionPoint - c[axis]) / edge[axis];
    return { alongStroke, alongEdge: clampUnit(alongEdge) };
  }

  function sampleStroke(stroke) {
    const points = [stroke[0]];
    for (let i = 1; i < stroke.length; i++) {
      const spacing = i === stroke.length - 1 ? EPSILON : SAMPLE_DISTANCE;
      if (distance(points[points.length - 1], stroke[i]) > spacing) points.push(stroke[i]);
    }
    return points;
  }

  function snapEndpoints(polygon, points) {
    for (const atStart of [true, false]) {
      const point = points[atStart ? 0 : points.length - 1];
      if (!strictlyInside(polygon, point)) continue;
      const nearest = nearestBoundary(polygon, point);
      if (nearest.distance > SNAP_DISTANCE) return false;
      if (nearest.distance <= EPSILON) continue;
      if (atStart) points.unshift(nearest.point);
      else points.push(nearest.point);
    }
    return true;
  }

  function findBoundaryContacts(polygon, points) {
    const contacts = [];
    for (let i = 0; i < points.length - 1; i++) {
      for (let edge = 0; edge < polygon.length; edge++) {
        const a = polygon[edge];
        const b = polygon[(edge + 1) % polygon.length];
        const hit = intersection(points[i], points[i + 1], a, b);
        if (!hit) continue;
        if (hit.overlap) return null;
        const edgePosition = hit.alongEdge < EPSILON ? 0 : hit.alongEdge > 1 - EPSILON ? 1 : hit.alongEdge;
        contacts.push({
          strokePosition: i + hit.alongStroke,
          rimPosition: (edge + edgePosition) % polygon.length,
          point: interpolate(a, b, edgePosition)
        });
      }
    }
    contacts.sort((a, b) => a.strokePosition - b.strokePosition);
    return contacts.filter((hit, i) => i === 0 || hit.strokePosition - contacts[i - 1].strokePosition > EPSILON);
  }

  function pointAlongStroke(points, position) {
    const index = Math.floor(position);
    return interpolate(points[index], points[index + 1], position - index);
  }

  function interiorPasses(polygon, points, contacts) {
    const passes = [];
    for (let i = 1; i < contacts.length; i++) {
      const entry = contacts[i - 1];
      const exit = contacts[i];
      const middle = pointAlongStroke(points, (entry.strokePosition + exit.strokePosition) * .5);
      if (strictlyInside(polygon, middle)) passes.push({ entry, exit });
    }
    return passes;
  }

  function collectSeam(points, entry, exit) {
    const seam = [entry.point];
    for (let i = Math.floor(entry.strokePosition + EPSILON) + 1; i < exit.strokePosition - EPSILON; i++) {
      seam.push(points[i]);
    }
    seam.push(exit.point);
    return seam;
  }

  function crossesItself(seam) {
    for (let i = 0; i < seam.length - 1; i++) {
      for (let j = i + 1; j < seam.length - 1; j++) {
        const hit = intersection(seam[i], seam[i + 1], seam[j], seam[j + 1]);
        if (hit && (j > i + 1 || hit.overlap)) return true;
      }
    }
    return false;
  }

  function rimArc(polygon, start, end) {
    const points = [start.point];
    const wrap = start.rimPosition > end.rimPosition ? polygon.length : 0;
    const endPosition = end.rimPosition + wrap;
    for (let i = Math.floor(start.rimPosition + EPSILON) + 1; i < endPosition - EPSILON; i++) {
      points.push(polygon[i % polygon.length]);
    }
    points.push(end.point);
    return points;
  }

  function split(polygon, stroke) {
    if (stroke.length < 2) return { error: EDGE_INSTRUCTION };

    const points = sampleStroke(stroke);
    if (points.length < 2 || !snapEndpoints(polygon, points)) return { error: EDGE_INSTRUCTION };

    const contacts = findBoundaryContacts(polygon, points);
    if (!contacts) return { error: 'Draw through the ice without following its outer edge.' };

    const passes = interiorPasses(polygon, points, contacts);
    if (passes.length === 0) return { error: EDGE_INSTRUCTION };
    if (passes.length !== 1) return { error: 'Keep the cut on the ice until you reach the other edge.' };

    const { entry, exit } = passes[0];
    const seam = collectSeam(points, entry, exit);
    if (distance(entry.point, exit.point) < EPSILON || crossesItself(seam)) {
      return { error: 'Draw one continuous cut without crossing your own line.' };
    }

    const interior = seam.slice(1, -1);
    const first = rimArc(polygon, entry, exit).concat(interior.slice().reverse());
    const second = rimArc(polygon, exit, entry).concat(interior);
    const firstArea = area(first);
    const secondArea = area(second);
    if (firstArea < EPSILON || secondArea < EPSILON || Math.abs(firstArea + secondArea - area(polygon)) > EPSILON) {
      return { error: 'Draw through the ice to separate two pieces.' };
    }

    return { pieces: [first, second], seam };
  }

  window.FloeCuts = { split, contains, distanceToBoundary, area };
})();
