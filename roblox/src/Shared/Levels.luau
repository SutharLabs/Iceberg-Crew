--!strict
-- Iceberg Crew level definitions and species physics constants (mirrored from web build).

export type Vec2 = { number }
export type AnimalSpawn = { x: number, y: number, kind: string }
export type LevelDef = {
	id: string,
	name: string,
	mode: "training" | "surface" | "underside",
	trimPercent: number,
	margin: number,
	tide: number,
	maxCuts: number,
	minCuts: number?,
	requiresBreakup: boolean?,
	minimumThickness: number?,
	instruction: string,
	points: { Vec2 },
	crew: { AnimalSpawn },
}

local Levels = {}

Levels.Species = {
	penguin = { mass = 0.10, clearance = 0.024, name = "penguin" },
	fox = { mass = 0.11, clearance = 0.032, name = "fox" },
	seal = { mass = 0.16, clearance = 0.037, name = "seal" },
	bear = { mass = 0.23, clearance = 0.045, name = "polar bear" },
}

local function makeCrew(positions: { Vec2 }, cast: { string }): { AnimalSpawn }
	local out = {}
	for i, pos in ipairs(positions) do
		table.insert(out, { x = pos[1], y = pos[2], kind = cast[i] or "penguin" })
	end
	return out
end

Levels.Training = {
	{
		id = "first-slice",
		name = "First Slice",
		mode = "training",
		trimPercent = 14,
		margin = 0.105,
		tide = 0,
		maxCuts = 5,
		minCuts = 1,
		requiresBreakup = false,
		instruction = "Drag from water across an edge of the ice and back into water.",
		points = {
			{ 0.08, 0.35 }, { 0.16, 0.19 }, { 0.32, 0.13 }, { 0.53, 0.12 }, { 0.74, 0.15 }, { 0.88, 0.24 },
			{ 0.94, 0.48 }, { 0.86, 0.72 }, { 0.68, 0.85 }, { 0.42, 0.88 }, { 0.21, 0.81 }, { 0.09, 0.66 }, { 0.05, 0.50 },
		},
		crew = makeCrew({ { 0.42, 0.55 }, { 0.61, 0.53 } }, { "penguin", "seal" }),
	},
	{
		id = "keep-it-steady",
		name = "Keep It Steady",
		mode = "training",
		trimPercent = 25,
		margin = 0.14,
		tide = 0,
		maxCuts = 5,
		minCuts = 2,
		requiresBreakup = false,
		instruction = "Trim opposite edges in at least two cuts. Watch the balance.",
		points = {
			{ 0.10, 0.22 }, { 0.28, 0.115 }, { 0.52, 0.105 }, { 0.76, 0.14 }, { 0.91, 0.24 }, { 0.955, 0.50 },
			{ 0.89, 0.73 }, { 0.71, 0.86 }, { 0.49, 0.895 }, { 0.28, 0.865 }, { 0.11, 0.75 }, { 0.045, 0.49 },
		},
		crew = makeCrew({ { 0.44, 0.48 }, { 0.60, 0.53 } }, { "penguin", "fox" }),
	},
	{
		id = "make-it-tip",
		name = "Make It Tip",
		mode = "training",
		trimPercent = 0,
		margin = 0.148,
		tide = 0,
		maxCuts = 5,
		minCuts = 1,
		requiresBreakup = true,
		instruction = "Cut close to the crew to see how thin ice tips and breaks.",
		points = {
			{ 0.065, 0.40 }, { 0.15, 0.22 }, { 0.33, 0.125 }, { 0.57, 0.11 }, { 0.79, 0.16 }, { 0.92, 0.27 },
			{ 0.96, 0.52 }, { 0.85, 0.76 }, { 0.65, 0.86 }, { 0.39, 0.89 }, { 0.17, 0.81 }, { 0.08, 0.66 },
		},
		crew = makeCrew({ { 0.435, 0.525 }, { 0.578, 0.548 } }, { "penguin", "bear" }),
	},
} :: { LevelDef }

Levels.Campaign = {} :: { LevelDef }

-- Exact Top View parity with Web/Android (50 progressively harder, shrinking surface levels)
local rawTop = {
	{ name = "First Drift", trim = 22, margin = 0.105, tide = 0, cast = { "penguin", "seal" }, crew = { { 0.48, 0.53 }, { 0.56, 0.51 } }, points = { { 0.10, 0.16 }, { 0.88, 0.12 }, { 0.97, 0.48 }, { 0.88, 0.83 }, { 0.52, 0.91 }, { 0.12, 0.79 }, { 0.04, 0.44 } } },
	{ name = "Narrow Passage", trim = 27, margin = 0.12, tide = 0.025, cast = { "penguin", "fox" }, crew = { { 0.48, 0.49 }, { 0.55, 0.51 } }, points = { { 0.10, 0.10 }, { 0.87, 0.17 }, { 0.96, 0.42 }, { 0.87, 0.76 }, { 0.66, 0.91 }, { 0.22, 0.86 }, { 0.05, 0.54 } } },
	{ name = "Three Together", trim = 31, margin = 0.13, tide = 0.03, cast = { "penguin", "seal", "fox" }, crew = { { 0.43, 0.50 }, { 0.50, 0.53 }, { 0.57, 0.49 } }, points = { { 0.12, 0.12 }, { 0.86, 0.09 }, { 0.95, 0.37 }, { 0.89, 0.73 }, { 0.72, 0.91 }, { 0.19, 0.86 }, { 0.04, 0.54 } } },
	{ name = "Windward Edge", trim = 33, margin = 0.14, tide = 0.045, cast = { "penguin", "bear", "seal" }, crew = { { 0.46, 0.48 }, { 0.54, 0.52 }, { 0.50, 0.59 } }, points = { { 0.16, 0.08 }, { 0.90, 0.14 }, { 0.98, 0.51 }, { 0.86, 0.89 }, { 0.50, 0.94 }, { 0.12, 0.83 }, { 0.03, 0.45 } } },
	{ name = "Long Blue", trim = 35, margin = 0.145, tide = 0.05, cast = { "penguin", "fox", "seal" }, crew = { { 0.40, 0.49 }, { 0.48, 0.51 }, { 0.55, 0.53 } }, points = { { 0.06, 0.22 }, { 0.27, 0.08 }, { 0.84, 0.11 }, { 0.97, 0.38 }, { 0.89, 0.78 }, { 0.58, 0.92 }, { 0.12, 0.84 }, { 0.03, 0.53 } } },
	{ name = "Tide Turn", trim = 37, margin = 0.15, tide = 0.062, cast = { "penguin", "bear", "seal" }, crew = { { 0.45, 0.45 }, { 0.53, 0.48 }, { 0.48, 0.56 } }, points = { { 0.09, 0.10 }, { 0.76, 0.05 }, { 0.94, 0.22 }, { 0.98, 0.61 }, { 0.77, 0.90 }, { 0.26, 0.94 }, { 0.05, 0.68 } } },
	{ name = "Last Light", trim = 39, margin = 0.155, tide = 0.072, cast = { "penguin", "seal", "fox", "penguin" }, crew = { { 0.43, 0.48 }, { 0.51, 0.51 }, { 0.57, 0.48 }, { 0.50, 0.58 } }, points = { { 0.14, 0.07 }, { 0.91, 0.17 }, { 0.97, 0.46 }, { 0.87, 0.84 }, { 0.46, 0.93 }, { 0.10, 0.79 }, { 0.03, 0.43 } } },
	{ name = "Open Water", trim = 41, margin = 0.16, tide = 0.08, cast = { "penguin", "bear", "fox", "seal" }, crew = { { 0.42, 0.48 }, { 0.50, 0.51 }, { 0.57, 0.50 }, { 0.49, 0.59 } }, points = { { 0.08, 0.13 }, { 0.82, 0.06 }, { 0.96, 0.25 }, { 0.93, 0.72 }, { 0.72, 0.91 }, { 0.20, 0.90 }, { 0.04, 0.61 } } },
	{ name = "Shrinking Crest", trim = 42, margin = 0.162, tide = 0.09, cast = { "penguin", "fox", "seal" }, crew = { { 0.43, 0.49 }, { 0.51, 0.52 }, { 0.58, 0.49 } }, points = { { 0.11, 0.13 }, { 0.84, 0.10 }, { 0.95, 0.36 }, { 0.88, 0.76 }, { 0.62, 0.90 }, { 0.18, 0.84 }, { 0.05, 0.52 } } },
	{ name = "Cross Current", trim = 43, margin = 0.165, tide = 0.098, cast = { "bear", "seal", "fox" }, crew = { { 0.44, 0.47 }, { 0.52, 0.51 }, { 0.48, 0.57 } }, points = { { 0.10, 0.11 }, { 0.86, 0.13 }, { 0.96, 0.44 }, { 0.86, 0.82 }, { 0.52, 0.92 }, { 0.14, 0.80 }, { 0.05, 0.46 } } },
	{ name = "Pack Ice Squeeze", trim = 44, margin = 0.168, tide = 0.106, cast = { "penguin", "bear", "fox", "seal" }, crew = { { 0.43, 0.49 }, { 0.50, 0.52 }, { 0.57, 0.50 }, { 0.49, 0.58 } }, points = { { 0.12, 0.11 }, { 0.88, 0.11 }, { 0.96, 0.45 }, { 0.87, 0.84 }, { 0.50, 0.92 }, { 0.14, 0.82 }, { 0.05, 0.47 } } },
	{ name = "Gale Ridge", trim = 45, margin = 0.17, tide = 0.115, cast = { "seal", "bear", "penguin", "fox" }, crew = { { 0.44, 0.48 }, { 0.51, 0.51 }, { 0.57, 0.49 }, { 0.50, 0.57 } }, points = { { 0.10, 0.12 }, { 0.86, 0.09 }, { 0.95, 0.39 }, { 0.88, 0.80 }, { 0.54, 0.91 }, { 0.15, 0.83 }, { 0.05, 0.48 } } },
	{ name = "Whitecap Drift", trim = 46, margin = 0.172, tide = 0.122, cast = { "bear", "fox", "seal", "penguin" }, crew = { { 0.44, 0.49 }, { 0.51, 0.51 }, { 0.56, 0.50 }, { 0.49, 0.57 } }, points = { { 0.11, 0.12 }, { 0.85, 0.12 }, { 0.94, 0.46 }, { 0.85, 0.82 }, { 0.51, 0.90 }, { 0.16, 0.81 }, { 0.06, 0.48 } } },
	{ name = "Stormbreaker Floe", trim = 47, margin = 0.175, tide = 0.13, cast = { "penguin", "bear", "seal", "fox" }, crew = { { 0.44, 0.48 }, { 0.50, 0.52 }, { 0.56, 0.49 }, { 0.50, 0.58 } }, points = { { 0.12, 0.12 }, { 0.86, 0.10 }, { 0.94, 0.44 }, { 0.86, 0.82 }, { 0.52, 0.91 }, { 0.16, 0.82 }, { 0.06, 0.46 } } },
}

local extraSurfaceNames = {
	"Frost Margin", "Shear Ice", "Polar Eddy", "Icebow Bend", "Brine Channel",
	"Drift Arc", "Frozen Narrows", "North Gale", "Swell Crest", "Crystal Shelf",
	"Aurora Drift", "Rime Point", "Eddy Reef", "Glacial Spit", "White Squall",
	"Icefield Edge", "Breaker Ledge", "Tempest Floe", "Arctic Verge", "Frozen Horizon",
	"Polar Crown", "Icefall Bend", "Shatter Rim", "Bitter Swell", "Frostline Cut",
	"Driftspire", "Keel Shadow", "Cold Front", "Glacier Crest", "Tidal Drift",
	"Blizzard Shelf", "Sea Smoke", "Arctic Pinch", "Snowcap Spur", "Stormwatch",
	"Apex Floe",
}
local extraSurfaceCasts = {
	{ "penguin", "seal", "fox" }, { "penguin", "bear", "seal" }, { "fox", "bear", "seal", "penguin" },
	{ "penguin", "fox", "seal" }, { "bear", "seal", "fox", "penguin" }, { "penguin", "bear", "fox", "seal" },
}

for idx, name in ipairs(extraSurfaceNames) do
	local i = idx - 1
	local t = i / (#extraSurfaceNames - 1)
	local cast = extraSurfaceCasts[(i % #extraSurfaceCasts) + 1]
	local crew = (#cast == 3)
		and { { 0.44, 0.48 }, { 0.51, 0.52 }, { 0.57, 0.49 } }
		or { { 0.43, 0.48 }, { 0.50, 0.52 }, { 0.57, 0.49 }, { 0.49, 0.58 } }
	local sides = 7 + (i % 3)
	local points = {}
	for s = 0, sides - 1 do
		local ang = (s / sides) * math.pi * 2 + i * 0.23
		local rx = 0.42 + math.sin(s * 2.1 + i * 1.3) * 0.04
		local ry = 0.39 + math.cos(s * 1.7 + i * 0.9) * 0.038
		table.insert(points, { 0.5 + math.cos(ang) * rx, 0.51 + math.sin(ang) * ry })
	end
	table.insert(rawTop, {
		name = name,
		trim = math.min(56, math.floor(47 + t * 9 + 0.5)),
		margin = 0.176 + t * 0.024,
		tide = 0.132 + t * 0.078,
		cast = cast,
		crew = crew,
		points = points,
	})
end

local function shrinkIce(points: { Vec2 }, crew: { Vec2 }, scale: number): { Vec2 }
	if scale >= 0.999 then return points end
	local cx, cy = 0, 0
	for _, p in ipairs(crew) do cx += p[1]; cy += p[2] end
	cx /= #crew; cy /= #crew
	local out = {}
	for _, p in ipairs(points) do
		table.insert(out, { cx + (p[1] - cx) * scale, cy + (p[2] - cy) * scale })
	end
	return out
end

for idx, lvl in ipairs(rawTop) do
	local scale = 1 - ((idx - 1) / math.max(1, #rawTop - 1)) * 0.26
	local id = string.lower(string.gsub(lvl.name, " ", "-"))
	local inst = (idx == #rawTop)
		and "Final iceberg! Trim carefully under peak swell and celebrate."
		or string.format("Trim %d%% from the floating floe and keep everyone steady.", lvl.trim)
	table.insert(Levels.Campaign, {
		id = id,
		name = lvl.name,
		mode = "surface",
		trimPercent = lvl.trim,
		margin = lvl.margin,
		tide = lvl.tide,
		maxCuts = 5,
		instruction = inst,
		points = shrinkIce(lvl.points, lvl.crew, scale),
		crew = makeCrew(lvl.crew, lvl.cast),
	})
end

return Levels
