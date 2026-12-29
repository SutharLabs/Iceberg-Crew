--!strict
-- Pure Luau geometry & Center of Mass physics for Iceberg Crew.

local Levels = require(script.Parent.Levels)

export type Vec2 = { number }

local CutGeometry = {}
local EPS = 1e-7

local function cross(a: Vec2, b: Vec2): number
	return a[1] * b[2] - a[2] * b[1]
end

local function dist(a: Vec2, b: Vec2): number
	local dx, dy = b[1] - a[1], b[2] - a[2]
	return math.sqrt(dx * dx + dy * dy)
end

function CutGeometry.signedArea(poly: { Vec2 }): number
	local sum = 0
	local n = #poly
	for i = 1, n do
		local p = poly[i]
		local q = poly[(i % n) + 1]
		sum += cross(p, q)
	end
	return sum * 0.5
end

function CutGeometry.area(poly: { Vec2 }): number
	return math.abs(CutGeometry.signedArea(poly))
end

function CutGeometry.centroid(poly: { Vec2 }): Vec2
	local twiceA = 0
	local cx, cy = 0, 0
	local n = #poly
	for i = 1, n do
		local p = poly[i]
		local q = poly[(i % n) + 1]
		local c = cross(p, q)
		twiceA += c
		cx += (p[1] + q[1]) * c
		cy += (p[2] + q[2]) * c
	end
	if math.abs(twiceA) < EPS then
		return { 0.5, 0.5 }
	end
	return { cx / (3 * twiceA), cy / (3 * twiceA) }
end

function CutGeometry.distanceToSegment(a: Vec2, b: Vec2, pt: Vec2): number
	local dx, dy = b[1] - a[1], b[2] - a[2]
	local lenSq = dx * dx + dy * dy
	if lenSq <= EPS * EPS then
		return dist(a, pt)
	end
	local t = math.clamp(((pt[1] - a[1]) * dx + (pt[2] - a[2]) * dy) / lenSq, 0, 1)
	return dist(pt, { a[1] + dx * t, a[2] + dy * t })
end

function CutGeometry.distanceToBoundary(poly: { Vec2 }, pt: Vec2): number
	local best = math.huge
	local n = #poly
	for i = 1, n do
		best = math.min(best, CutGeometry.distanceToSegment(poly[i], poly[(i % n) + 1], pt))
	end
	return best
end

function CutGeometry.contains(poly: { Vec2 }, pt: Vec2): boolean
	local x, y = pt[1], pt[2]
	local inside = false
	local n = #poly
	for i = 1, n do
		local a = poly[i]
		local b = poly[(i % n) + 1]
		if (a[2] > y) ~= (b[2] > y) then
			if x < a[1] + (b[1] - a[1]) * (y - a[2]) / (b[2] - a[2]) then
				inside = not inside
			end
		end
	end
	return inside or CutGeometry.distanceToBoundary(poly, pt) <= EPS
end

local function segIntersect(a: Vec2, b: Vec2, c: Vec2, d: Vec2): (number?, number?)
	local r = { b[1] - a[1], b[2] - a[2] }
	local s = { d[1] - c[1], d[2] - c[2] }
	local denom = cross(r, s)
	if math.abs(denom) < EPS then
		return nil, nil
	end
	local u = cross({ c[1] - a[1], c[2] - a[2] }, r) / denom
	local t = cross({ c[1] - a[1], c[2] - a[2] }, s) / denom
	if t >= -EPS and t <= 1 + EPS and u >= -EPS and u <= 1 + EPS then
		return math.clamp(t, 0, 1), math.clamp(u, 0, 1)
	end
	return nil, nil
end

-- Softly rounds sharp iceberg corners using Chaikin corner-cutting.
function CutGeometry.roundPolygon(poly: { Vec2 }, iterations: number?): { Vec2 }
	local pts = poly
	local passes = iterations or 1
	for _ = 1, passes do
		local n = #pts
		if n < 3 or n >= 48 then
			break
		end
		local nextPts: { Vec2 } = {}
		for i = 1, n do
			local a = pts[i]
			local b = pts[(i % n) + 1]
			table.insert(nextPts, { a[1] * 0.78 + b[1] * 0.22, a[2] * 0.78 + b[2] * 0.22 })
			table.insert(nextPts, { a[1] * 0.22 + b[1] * 0.78, a[2] * 0.22 + b[2] * 0.78 })
		end
		pts = nextPts
	end
	return pts
end

-- Generates organic jagged fracture interior points between h1 and h2.
local function buildFractureSeam(pStart: Vec2, pEnd: Vec2): { Vec2 }
	local dx, dy = pEnd[1] - pStart[1], pEnd[2] - pStart[2]
	local len = math.sqrt(dx * dx + dy * dy)
	if len < 0.08 then
		return {}
	end
	local nx, ny = -dy / len, dx / len
	local steps = math.clamp(math.floor(len * 11), 3, 7)
	local amp = math.min(0.032, len * 0.075)
	local seed = pStart[1] * 31.7 + pStart[2] * 17.3 + pEnd[1] * 13.1 + pEnd[2] * 23.9
	local seam: { Vec2 } = {}
	for i = 1, steps - 1 do
		local t = i / steps
		local envelope = math.sin(t * math.pi)
		local jag = math.sin(seed + i * 2.71) * 0.65 + math.cos(seed * 0.7 + i * 4.13) * 0.35
		local offset = jag * amp * envelope
		table.insert(seam, {
			pStart[1] + dx * t + nx * offset,
			pStart[2] + dy * t + ny * offset,
		})
	end
	return seam
end

-- Splits a simple polygon along a line segment (a -> b) with realistic jagged ice fracture edges.
function CutGeometry.splitLine(poly: { Vec2 }, a: Vec2, b: Vec2, useJagged: boolean?): ({ { Vec2 } }?, string?)
	if CutGeometry.contains(poly, a) or CutGeometry.contains(poly, b) then
		return nil, "Start in water, draw across the ice, and release in water."
	end
	local hits: { { idx: number, t: number, pt: Vec2 } } = {}
	local n = #poly
	for i = 1, n do
		local p = poly[i]
		local q = poly[(i % n) + 1]
		local tLine, _ = segIntersect(a, b, p, q)
		if tLine then
			local hitPt = { a[1] + (b[1] - a[1]) * tLine, a[2] + (b[2] - a[2]) * tLine }
			local dup = false
			for _, h in ipairs(hits) do
				if dist(h.pt, hitPt) < 1e-4 then
					dup = true
					break
				end
			end
			if not dup then
				table.insert(hits, { idx = i, t = tLine, pt = hitPt })
			end
		end
	end

	if #hits < 2 then
		return nil, "Start in water, draw across the ice, and release in water."
	end
	if #hits > 2 then
		return nil, "Draw one continuous cut through the ice."
	end
	table.sort(hits, function(x, y)
		return x.t < y.t
	end)
	local h1, h2 = hits[1], hits[2]
	if h1.idx == h2.idx then
		return nil, "Draw all the way to another edge of the ice."
	end
	if h1.idx > h2.idx then
		h1, h2 = h2, h1
	end

	local seam = (useJagged ~= false) and buildFractureSeam(h1.pt, h2.pt) or {}
	local p1: { Vec2 } = { h1.pt }
	for i = h1.idx + 1, h2.idx do
		table.insert(p1, { poly[i][1], poly[i][2] })
	end
	table.insert(p1, h2.pt)
	for i = #seam, 1, -1 do
		table.insert(p1, seam[i])
	end

	local p2: { Vec2 } = { h2.pt }
	local cursor = (h2.idx % n) + 1
	while cursor ~= (h1.idx % n) + 1 do
		table.insert(p2, { poly[cursor][1], poly[cursor][2] })
		cursor = (cursor % n) + 1
	end
	table.insert(p2, h1.pt)
	for i = 1, #seam do
		table.insert(p2, seam[i])
	end

	if #p1 < 3 or #p2 < 3 then
		return nil, "Invalid cut geometry."
	end
	return { p1, p2 }, nil
end

function CutGeometry.computeMassProperties(poly: { Vec2 }, crew: { Levels.AnimalSpawn }, tide: number, isUnderside: boolean)
	local buoyancyCenter = CutGeometry.centroid(poly)
	local iceMass = math.max(0.01, CutGeometry.area(poly))
	local totalMass = iceMass
	local wx, wy = buoyancyCenter[1] * iceMass, buoyancyCenter[2] * iceMass

	for _, animal in ipairs(crew) do
		local spec = Levels.Species[animal.kind] or Levels.Species.penguin
		totalMass += spec.mass
		wx += animal.x * spec.mass
		wy += animal.y * spec.mass
	end

	local tideOffset = isUnderside and 0 or tide * 0.28
	local com: Vec2 = { wx / totalMass + tideOffset, wy / totalMass }
	local leverX = com[1] - buoyancyCenter[1]
	local torque = totalMass * leverX
	local stiffness = math.max(0.26, iceMass * (isUnderside and 2.8 or 2.35))
	local maxAngle = isUnderside and 0.16 or 0.22
	local targetTilt = math.clamp(torque / stiffness, -maxAngle, maxAngle)

	return {
		buoyancyCenter = buoyancyCenter,
		com = com,
		iceMass = iceMass,
		totalMass = totalMass,
		leverX = leverX,
		torque = torque,
		targetTilt = targetTilt,
	}
end

function CutGeometry.assessStability(poly: { Vec2 }, crew: { Levels.AnimalSpawn }, margin: number, tide: number)
	local props = CutGeometry.computeMassProperties(poly, crew, tide, false)
	local near = CutGeometry.contains(poly, props.com) and CutGeometry.distanceToBoundary(poly, props.com) or 0
	return {
		safe = near >= margin,
		reserve = math.clamp((near - margin) / 0.15, 0, 1),
		props = props,
	}
end

return CutGeometry
