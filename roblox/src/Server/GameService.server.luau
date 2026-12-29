--!strict
-- Authoritative server-side Iceberg Crew game service for Roblox (polished arctic diorama).

local DataStoreService = game:GetService("DataStoreService")
local Lighting = game:GetService("Lighting")
local Players = game:GetService("Players")
Players.CharacterAutoLoads = false
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Levels = require(Shared:WaitForChild("Levels"))
local CutGeometry = require(Shared:WaitForChild("CutGeometry"))

local BOARD_SIZE = 28
local BOARD_Y = 0
local ICE_THICKNESS = 3.8

local remotes = ReplicatedStorage:FindFirstChild("Remotes") :: Folder?
if not remotes then
	remotes = Instance.new("Folder")
	remotes.Name = "Remotes"
	remotes.Parent = ReplicatedStorage
end

local function ensureRemote(name: string): RemoteEvent
	local ev = remotes:FindFirstChild(name) :: RemoteEvent?
	if not ev then
		ev = Instance.new("RemoteEvent")
		ev.Name = name
		ev.Parent = remotes
	end
	return ev
end

local requestCut = ensureRemote("RequestCut")
local requestAction = ensureRemote("RequestAction")
local stateUpdated = ensureRemote("StateUpdated")

local progressStore: GlobalDataStore? = nil
pcall(function()
	progressStore = DataStoreService:GetDataStore("IcebergCrewProgress_v1")
end)

type PlayerState = {
	mode: "training" | "campaign",
	levelIndex: number,
	highestUnlocked: number,
	canSaveProgress: boolean,
	bestScore: number,
	levelStars: { number },
	levelBestScores: { number },
	poly: { CutGeometry.Vec2 },
	originArea: number,
	removed: number,
	cuts: number,
	score: number,
	lost: boolean,
	won: boolean,
	previous: any?,
	status: string,
}

local playerStates: { [Player]: PlayerState } = {}

local function getLevel(st: PlayerState): Levels.LevelDef
	if st.mode == "training" then
		return Levels.Training[st.levelIndex] or Levels.Training[1]
	end
	return Levels.Campaign[st.levelIndex] or Levels.Campaign[1]
end

local function clonePoly(poly: { CutGeometry.Vec2 }): { CutGeometry.Vec2 }
	local copy = {}
	for i, p in ipairs(poly) do
		copy[i] = { p[1], p[2] }
	end
	return copy
end

local function normToWorld(pt: CutGeometry.Vec2): Vector3
	return Vector3.new((pt[1] - 0.5) * BOARD_SIZE, BOARD_Y, (pt[2] - 0.5) * BOARD_SIZE)
end

-- Cute detailed polar animal rigs scaled up & angled slightly toward the camera.
local function createAnimalModel(kind: string, pos: Vector3, yawDeg: number): Model
	local model = Instance.new("Model")
	model.Name = "Crew_" .. kind
	local baseCf = CFrame.new(pos) * CFrame.Angles(0, math.rad(yawDeg), 0)
	local scale = 1.42

	local function part(name: string, shape: Enum.PartType, size: Vector3, offset: Vector3, rot: Vector3, color: Color3, material: Enum.Material?): Part
		local p = Instance.new("Part")
		p.Name = name
		p.Shape = shape
		p.Size = size * scale
		p.Color = color
		p.Material = material or Enum.Material.SmoothPlastic
		p.Anchored = true
		p.CanCollide = false
		p.CastShadow = true
		p.CFrame = baseCf * CFrame.new(offset * scale) * CFrame.Angles(math.rad(rot.X), math.rad(rot.Y), math.rad(rot.Z))
		p.Parent = model
		return p
	end

	local function ball(name: string, size: Vector3, offset: Vector3, color: Color3, material: Enum.Material?): Part
		return part(name, Enum.PartType.Ball, size, offset, Vector3.zero, color, material)
	end

	local function addEyesAndBlush(headY: number, zOff: number, spread: number, eyeSize: number)
		for _, side in ipairs({ -1, 1 }) do
			ball("Eye", Vector3.new(eyeSize, eyeSize * 1.06, eyeSize * 0.65), Vector3.new(side * spread, headY + 0.12, zOff), Color3.fromRGB(18, 22, 28), Enum.Material.Glass)
			ball("CatchlightMain", Vector3.new(eyeSize * 0.38, eyeSize * 0.38, eyeSize * 0.18), Vector3.new(side * spread - 0.05, headY + 0.21, zOff + eyeSize * 0.28), Color3.new(1, 1, 1), Enum.Material.Neon)
			ball("CatchlightSub", Vector3.new(eyeSize * 0.19, eyeSize * 0.19, eyeSize * 0.12), Vector3.new(side * spread + 0.05, headY + 0.05, zOff + eyeSize * 0.27), Color3.fromRGB(220, 245, 255), Enum.Material.Neon)
			ball("Blush", Vector3.new(eyeSize * 0.92, eyeSize * 0.50, eyeSize * 0.28), Vector3.new(side * (spread + 0.22), headY - 0.09, zOff - 0.06), Color3.fromRGB(246, 174, 178))
		end
	end

	if kind == "penguin" then
		ball("Body", Vector3.new(1.55, 1.95, 1.38), Vector3.new(0, 1.06, 0), Color3.fromRGB(64, 78, 92))
		ball("Belly", Vector3.new(1.24, 1.56, 0.84), Vector3.new(0, 1.00, 0.34), Color3.fromRGB(244, 242, 236))
		part("FlipperL", Enum.PartType.Ball, Vector3.new(0.32, 1.12, 0.52), Vector3.new(-0.82, 1.05, 0.02), Vector3.new(0, 0, -24), Color3.fromRGB(52, 64, 76))
		part("FlipperR", Enum.PartType.Ball, Vector3.new(0.32, 1.12, 0.52), Vector3.new(0.82, 1.05, 0.02), Vector3.new(0, 0, 24), Color3.fromRGB(52, 64, 76))
		ball("FootL", Vector3.new(0.48, 0.22, 0.68), Vector3.new(-0.34, 0.12, 0.24), Color3.fromRGB(232, 148, 72))
		ball("FootR", Vector3.new(0.48, 0.22, 0.68), Vector3.new(0.34, 0.12, 0.24), Color3.fromRGB(232, 148, 72))
		ball("Head", Vector3.new(1.42, 1.34, 1.28), Vector3.new(0, 2.22, 0.04), Color3.fromRGB(46, 54, 66))
		ball("FaceMask", Vector3.new(1.12, 0.96, 0.72), Vector3.new(0, 2.15, 0.42), Color3.fromRGB(244, 242, 236))
		part("Bill", Enum.PartType.Ball, Vector3.new(0.46, 0.26, 0.56), Vector3.new(0, 2.04, 0.76), Vector3.new(10, 0, 0), Color3.fromRGB(240, 158, 82))
		addEyesAndBlush(2.22, 0.66, 0.30, 0.30)
	elseif kind == "seal" then
		part("Body", Enum.PartType.Ball, Vector3.new(1.95, 1.28, 2.48), Vector3.new(0, 0.68, -0.22), Vector3.new(-6, 0, 0), Color3.fromRGB(184, 198, 200))
		ball("Belly", Vector3.new(1.52, 0.88, 1.85), Vector3.new(0, 0.52, -0.05), Color3.fromRGB(232, 236, 232))
		part("FlipperL", Enum.PartType.Ball, Vector3.new(0.75, 0.24, 0.46), Vector3.new(-1.02, 0.28, 0.42), Vector3.new(0, -25, -14), Color3.fromRGB(132, 148, 152))
		part("FlipperR", Enum.PartType.Ball, Vector3.new(0.75, 0.24, 0.46), Vector3.new(1.02, 0.28, 0.42), Vector3.new(0, 25, 14), Color3.fromRGB(132, 148, 152))
		ball("Head", Vector3.new(1.58, 1.44, 1.44), Vector3.new(0, 1.42, 0.82), Color3.fromRGB(214, 222, 218))
		ball("Muzzle", Vector3.new(0.92, 0.56, 0.62), Vector3.new(0, 1.18, 1.38), Color3.fromRGB(242, 240, 232))
		ball("Nose", Vector3.new(0.38, 0.24, 0.26), Vector3.new(0, 1.26, 1.66), Color3.fromRGB(48, 60, 64))
		addEyesAndBlush(1.48, 1.44, 0.36, 0.34)
	elseif kind == "fox" then
		ball("Body", Vector3.new(1.46, 1.42, 1.88), Vector3.new(0, 0.90, -0.15), Color3.fromRGB(224, 228, 226))
		ball("Chest", Vector3.new(1.16, 1.12, 0.92), Vector3.new(0, 0.94, 0.56), Color3.fromRGB(246, 244, 238))
		ball("Head", Vector3.new(1.56, 1.32, 1.46), Vector3.new(0, 1.78, 0.58), Color3.fromRGB(240, 242, 236))
		part("EarL", Enum.PartType.Ball, Vector3.new(0.48, 0.78, 0.34), Vector3.new(-0.48, 2.48, 0.38), Vector3.new(0, 0, -18), Color3.fromRGB(230, 234, 232))
		part("EarR", Enum.PartType.Ball, Vector3.new(0.48, 0.78, 0.34), Vector3.new(0.48, 2.48, 0.38), Vector3.new(0, 0, 18), Color3.fromRGB(230, 234, 232))
		part("EarInnerL", Enum.PartType.Ball, Vector3.new(0.28, 0.50, 0.16), Vector3.new(-0.48, 2.46, 0.50), Vector3.new(0, 0, -18), Color3.fromRGB(228, 168, 170))
		part("EarInnerR", Enum.PartType.Ball, Vector3.new(0.28, 0.50, 0.16), Vector3.new(0.48, 2.46, 0.50), Vector3.new(0, 0, 18), Color3.fromRGB(228, 168, 170))
		part("Tail", Enum.PartType.Ball, Vector3.new(0.88, 0.88, 1.72), Vector3.new(0.76, 0.62, -1.05), Vector3.new(14, -30, 0), Color3.fromRGB(240, 240, 234))
		ball("Nose", Vector3.new(0.30, 0.22, 0.24), Vector3.new(0, 1.62, 1.34), Color3.fromRGB(36, 38, 42))
		addEyesAndBlush(1.80, 1.24, 0.36, 0.31)
	else -- polar bear
		ball("Body", Vector3.new(2.38, 2.12, 2.75), Vector3.new(0, 1.18, -0.25), Color3.fromRGB(242, 240, 232))
		ball("Head", Vector3.new(1.88, 1.72, 1.82), Vector3.new(0, 2.30, 0.86), Color3.fromRGB(248, 246, 238))
		ball("Muzzle", Vector3.new(1.06, 0.66, 0.82), Vector3.new(0, 2.02, 1.62), Color3.fromRGB(244, 240, 228))
		ball("EarL", Vector3.new(0.60, 0.60, 0.44), Vector3.new(-0.70, 3.04, 0.58), Color3.fromRGB(240, 238, 230))
		ball("EarR", Vector3.new(0.60, 0.60, 0.44), Vector3.new(0.70, 3.04, 0.58), Color3.fromRGB(240, 238, 230))
		ball("EarInnerL", Vector3.new(0.36, 0.36, 0.22), Vector3.new(-0.70, 3.04, 0.74), Color3.fromRGB(228, 178, 174))
		ball("EarInnerR", Vector3.new(0.36, 0.36, 0.22), Vector3.new(0.70, 3.04, 0.74), Color3.fromRGB(228, 178, 174))
		ball("Nose", Vector3.new(0.46, 0.30, 0.34), Vector3.new(0, 2.12, 1.98), Color3.fromRGB(44, 52, 56))
		addEyesAndBlush(2.38, 1.68, 0.42, 0.32)
	end

	return model
end

-- Rich arctic ocean + distant floating icebergs + crisp atmosphere
local function ensureEnvironment()
	if workspace:FindFirstChild("ArcticOcean") then
		return
	end
	local env = Instance.new("Folder")
	env.Name = "ArcticEnvironment"
	env.Parent = workspace

	local ocean = Instance.new("Part")
	ocean.Name = "ArcticOcean"
	ocean.Anchored = true
	ocean.CanCollide = false
	ocean.Size = Vector3.new(600, 6, 600)
	ocean.Position = Vector3.new(0, BOARD_Y - 4.4, 0)
	ocean.Color = Color3.fromRGB(11, 48, 70)
	ocean.Material = Enum.Material.SmoothPlastic
	ocean.Reflectance = 0.22
	ocean.Parent = workspace

	-- Subtle shallow turquoise caustic pool right beneath the main iceberg
	local pool = Instance.new("Part")
	pool.Name = "CausticPool"
	pool.Shape = Enum.PartType.Cylinder
	pool.Anchored = true
	pool.CanCollide = false
	pool.Size = Vector3.new(0.15, 34, 34)
	pool.CFrame = CFrame.new(0, BOARD_Y - 1.38, 0) * CFrame.Angles(0, 0, math.pi * 0.5)
	pool.Color = Color3.fromRGB(42, 146, 176)
	pool.Material = Enum.Material.Neon
	pool.Transparency = 0.78
	pool.Parent = env

	-- Distant decorative icebergs for depth and scale
	local bergs = {
		{ pos = Vector3.new(-38, -1.2, -32), size = Vector3.new(18, 6.5, 11), rot = 18 },
		{ pos = Vector3.new(34, -1.0, -38), size = Vector3.new(22, 8.0, 13), rot = -22 },
		{ pos = Vector3.new(-46, -1.3, 6), size = Vector3.new(12, 3.8, 9), rot = 35 },
		{ pos = Vector3.new(44, -1.2, -4), size = Vector3.new(14, 4.2, 10), rot = -15 },
		{ pos = Vector3.new(2, -1.1, -56), size = Vector3.new(34, 11.5, 16), rot = 8 },
	}
	for i, b in ipairs(bergs) do
		local berg = Instance.new("Part")
		berg.Name = "DistantBerg_" .. i
		berg.Anchored = true
		berg.CanCollide = false
		berg.Material = Enum.Material.Snow
		berg.Color = Color3.fromRGB(200, 232, 245)
		berg.Size = b.size
		berg.CFrame = CFrame.new(b.pos) * CFrame.Angles(0, math.rad(b.rot), 0)
		berg.Parent = env
	end

	-- Crisp sunlit arctic atmosphere
	Lighting.Ambient = Color3.fromRGB(92, 134, 158)
	Lighting.OutdoorAmbient = Color3.fromRGB(118, 164, 188)
	Lighting.Brightness = 2.4
	Lighting.ClockTime = 13.8
	Lighting.ColorShift_Top = Color3.fromRGB(255, 248, 232)
	Lighting.ColorShift_Bottom = Color3.fromRGB(48, 122, 154)

	if not Lighting:FindFirstChildOfClass("Atmosphere") then
		local atmo = Instance.new("Atmosphere")
		atmo.Density = 0.28
		atmo.Offset = 0.15
		atmo.Color = Color3.fromRGB(132, 192, 214)
		atmo.Decay = Color3.fromRGB(32, 78, 106)
		atmo.Glare = 0.18
		atmo.Haze = 1.6
		atmo.Parent = Lighting
	end
	if not Lighting:FindFirstChildOfClass("ColorCorrectionEffect") then
		local cc = Instance.new("ColorCorrectionEffect")
		cc.Saturation = 0.14
		cc.Contrast = 0.08
		cc.Brightness = 0.03
		cc.Parent = Lighting
	end
end

local function addWedgeTriangle(parent: Instance, a: Vector3, b: Vector3, c: Vector3, thickness: number, color: Color3, material: Enum.Material)
	local ab, ac, bc = b - a, c - a, c - b
	local abd, acd, bcd = ab:Dot(ab), ac:Dot(ac), bc:Dot(bc)
	if abd > acd and abd > bcd then
		c, a = a, c
	elseif acd > bcd and acd > abd then
		a, b = b, a
	end
	ab, ac, bc = b - a, c - a, c - b
	local right = ac:Cross(ab).Unit
	local up = bc:Cross(right).Unit
	local back = bc.Unit
	local height = math.abs(ab:Dot(up))
	if height < 0.02 then
		return
	end

	local function makeWedge(wLen: number, cf: CFrame)
		if wLen < 0.02 then
			return
		end
		local w = Instance.new("WedgePart")
		w.Anchored = true
		w.CanCollide = false
		w.CastShadow = true
		w.Material = material
		w.Color = color
		w.Size = Vector3.new(thickness, height, wLen)
		w.CFrame = cf
		w.Parent = parent
	end

	local w1 = math.abs(ab:Dot(back))
	if w1 > 0.02 then
		makeWedge(w1, CFrame.fromMatrix((a + b) * 0.5, right, up, back))
	end
	local w2 = math.abs(ac:Dot(back))
	if w2 > 0.02 then
		makeWedge(w2, CFrame.fromMatrix((a + c) * 0.5, -right, up, -back))
	end
end

local function buildBoardFolder(player: Player, st: PlayerState)
	local existing = workspace:FindFirstChild("Board_" .. player.UserId)
	if existing then
		existing:Destroy()
	end
	local folder = Instance.new("Folder")
	folder.Name = "Board_" .. player.UserId
	folder.Parent = workspace

	local lvl = getLevel(st)
	local centroid = CutGeometry.centroid(st.poly)
	local centerWorld = normToWorld(centroid)

	local iceModel = Instance.new("Model")
	iceModel.Name = "SnowBlock"
	iceModel.Parent = folder

	local pivot = Instance.new("Part")
	pivot.Name = "Pivot"
	pivot.Anchored = true
	pivot.CanCollide = false
	pivot.Transparency = 1
	pivot.Size = Vector3.new(0.5, 0.5, 0.5)
	pivot.Position = Vector3.new(centerWorld.X, BOARD_Y - ICE_THICKNESS * 0.4, centerWorld.Z)
	pivot.Parent = iceModel
	iceModel.PrimaryPart = pivot

	local n = #st.poly
	local topCenter = Vector3.new(centerWorld.X, BOARD_Y - 0.36, centerWorld.Z)
	local midCenter = Vector3.new(centerWorld.X, BOARD_Y - 1.55, centerWorld.Z)
	local deepCenter = Vector3.new(centerWorld.X, BOARD_Y - 2.95, centerWorld.Z)
	for i = 1, n do
		local wa = normToWorld(st.poly[i])
		local wb = normToWorld(st.poly[(i % n) + 1])
		-- Crisp frosted snow top layer
		addWedgeTriangle(iceModel, topCenter, Vector3.new(wa.X, BOARD_Y - 0.36, wa.Z), Vector3.new(wb.X, BOARD_Y - 0.36, wb.Z), 0.72, Color3.fromRGB(240, 250, 255), Enum.Material.Snow)
		-- Luminous turquoise mid-glacier band
		addWedgeTriangle(iceModel, midCenter, Vector3.new(wa.X, BOARD_Y - 1.55, wa.Z), Vector3.new(wb.X, BOARD_Y - 1.55, wb.Z), 1.68, Color3.fromRGB(96, 198, 224), Enum.Material.Ice)
		-- Deep abyssal ice keel layer for authentic 3D thickness
		addWedgeTriangle(iceModel, deepCenter, Vector3.new(wa.X, BOARD_Y - 2.95, wa.Z), Vector3.new(wb.X, BOARD_Y - 2.95, wb.Z), 1.25, Color3.fromRGB(36, 118, 152), Enum.Material.Ice)
	end

	-- Soft foam waterline rim around each outer edge
	for i = 1, n do
		local a = normToWorld(st.poly[i])
		local b = normToWorld(st.poly[(i % n) + 1])
		local edgeLen = (b - a).Magnitude
		if edgeLen > 0.1 then
			local mid = (a + b) * 0.5
			local seg = Instance.new("Part")
			seg.Name = "Foam_" .. i
			seg.Anchored = true
			seg.CanCollide = false
			seg.Material = Enum.Material.SmoothPlastic
			seg.Color = Color3.fromRGB(204, 246, 255)
			seg.Transparency = 0.25
			seg.Size = Vector3.new(edgeLen + 0.25, 0.22, 0.55)
			seg.CFrame = CFrame.lookAt(Vector3.new(mid.X, BOARD_Y - 1.32, mid.Z), Vector3.new(b.X, BOARD_Y - 1.32, b.Z))
				* CFrame.Angles(0, math.pi * 0.5, 0)
			seg.Parent = iceModel
		end
	end

	-- Place cute crew angled warmly toward the camera
	for i, animal in ipairs(lvl.crew) do
		local wp = normToWorld({ animal.x, animal.y })
		local yaw = (i % 2 == 0) and -16 or 14
		local rig = createAnimalModel(animal.kind, Vector3.new(wp.X, BOARD_Y, wp.Z), yaw)
		rig.Parent = iceModel
	end
end

local function loadProgress(player: Player)
	local defaultData = {
		highestUnlocked = 1,
		bestScore = 0,
		levelStars = table.create(#Levels.Campaign, 0),
		levelBestScores = table.create(#Levels.Campaign, 0),
	}
	local store = progressStore
	if not store then
		return defaultData, false
	end
	local ok, data = pcall(function()
		return store:GetAsync("u_" .. player.UserId)
	end)
	if not ok then
		return defaultData, false
	end
	if type(data) == "table" then
		defaultData.highestUnlocked = math.clamp(tonumber(data.highestUnlocked) or 1, 1, #Levels.Campaign)
		defaultData.bestScore = math.max(0, tonumber(data.bestScore) or 0)
		if type(data.levelStars) == "table" then
			for i = 1, #Levels.Campaign do
				defaultData.levelStars[i] = math.clamp(tonumber(data.levelStars[i]) or 0, 0, 3)
			end
		end
		if type(data.levelBestScores) == "table" then
			for i = 1, #Levels.Campaign do
				defaultData.levelBestScores[i] = math.max(0, tonumber(data.levelBestScores[i]) or 0)
			end
		end
	end
	return defaultData, true
end

local function saveProgress(player: Player, st: PlayerState)
	if not progressStore or not st.canSaveProgress then
		return
	end
	pcall(function()
		progressStore:SetAsync("u_" .. player.UserId, {
			highestUnlocked = st.highestUnlocked,
			bestScore = st.bestScore,
			levelStars = st.levelStars,
			levelBestScores = st.levelBestScores,
		})
	end)
end

local function pushState(player: Player, st: PlayerState, impulse: number?, detachedPoly: { CutGeometry.Vec2 }?, detachedDir: { number }?)
	local lvl = getLevel(st)
	local stability = CutGeometry.assessStability(st.poly, lvl.crew, lvl.margin, lvl.tide)
	local removedRatio = st.removed / math.max(0.01, st.originArea)
	stateUpdated:FireClient(player, {
		mode = st.mode,
		levelIndex = st.levelIndex,
		levelName = lvl.name,
		instruction = lvl.instruction,
		trimGoal = lvl.trimPercent,
		removedPercent = math.floor(removedRatio * 100),
		cuts = st.cuts,
		maxCuts = lvl.maxCuts,
		score = st.score,
		bestScore = st.bestScore,
		highestUnlocked = st.highestUnlocked,
		levelStars = st.levelStars,
		levelBestScores = st.levelBestScores,
		canUndo = st.previous ~= nil and not st.lost and not st.won,
		lost = st.lost,
		won = st.won,
		status = st.status,
		safe = stability.safe,
		reserve = stability.reserve,
		targetTilt = stability.props.targetTilt,
		com = stability.props.com,
		buoyancyCenter = stability.props.buoyancyCenter,
		leverX = stability.props.leverX,
		heaveTarget = math.min(1.6, removedRatio * 2.4),
		impulse = impulse or 0,
		poly = st.poly,
		detachedPoly = detachedPoly,
		detachedDir = detachedDir,
	})
end

local function beginLevel(player: Player, st: PlayerState, mode: "training" | "campaign", index: number)
	st.mode = mode
	local maxIdx = mode == "training" and #Levels.Training or #Levels.Campaign
	st.levelIndex = math.clamp(index, 1, maxIdx)
	local lvl = getLevel(st)
	st.poly = CutGeometry.roundPolygon(clonePoly(lvl.points), 2)
	st.originArea = CutGeometry.area(st.poly)
	st.removed = 0
	st.cuts = 0
	st.score = 0
	st.lost = false
	st.won = false
	st.previous = nil
	st.status = lvl.instruction
	buildBoardFolder(player, st)
	pushState(player, st, 0)
end

local function onPlayerAdded(player: Player)
	ensureEnvironment()
	local saved, canSave = loadProgress(player)
	local st: PlayerState = {
		mode = "campaign",
		levelIndex = 1,
		highestUnlocked = saved.highestUnlocked,
		canSaveProgress = canSave,
		bestScore = saved.bestScore,
		levelStars = saved.levelStars,
		levelBestScores = saved.levelBestScores,
		poly = {},
		originArea = 1,
		removed = 0,
		cuts = 0,
		score = 0,
		lost = false,
		won = false,
		previous = nil,
		status = "",
	}
	playerStates[player] = st
	beginLevel(player, st, "campaign", 1)
end

requestCut.OnServerEvent:Connect(function(player: Player, pA: any, pB: any)
	local st = playerStates[player]
	if not st or st.lost or st.won then
		return
	end
	if type(pA) ~= "table" or type(pB) ~= "table" then
		return
	end
	local a: CutGeometry.Vec2 = { tonumber(pA[1]) or 0, tonumber(pA[2]) or 0 }
	local b: CutGeometry.Vec2 = { tonumber(pB[1]) or 0, tonumber(pB[2]) or 0 }
	local lvl = getLevel(st)

	local pieces, err = CutGeometry.splitLine(st.poly, a, b, true)
	if not pieces then
		st.status = err or "Invalid cut."
		pushState(player, st, 0)
		return
	end

	local keepIndex = nil
	for i, piece in ipairs(pieces) do
		local allInside = true
		for _, animal in ipairs(lvl.crew) do
			if not CutGeometry.contains(piece, { animal.x, animal.y }) then
				allInside = false
				break
			end
		end
		if allInside then
			keepIndex = i
			break
		end
	end
	if not keepIndex then
		-- Actually split the iceberg, capsize & drop the crew into the water, and fail the run!
		local a1 = CutGeometry.area(pieces[1])
		local a2 = CutGeometry.area(pieces[2])
		local keep = (a1 >= a2) and 1 or 2
		local nextSplit = pieces[keep]
		local offSplit = pieces[3 - keep]
		local cOff = CutGeometry.centroid(offSplit)
		local cMain = CutGeometry.centroid(nextSplit)
		local sdx, sdy = cOff[1] - cMain[1], cOff[2] - cMain[2]
		local sLen = math.max(0.001, math.sqrt(sdx * sdx + sdy * sdy))
		local splitDir = { sdx / sLen, sdy / sLen }
		st.previous = {
			poly = clonePoly(st.poly),
			removed = st.removed,
			cuts = st.cuts,
			score = st.score,
		}
		st.poly = nextSplit
		st.removed += CutGeometry.area(offSplit)
		st.cuts += 1
		st.lost = true
		st.status = "You split the crew! Keep everyone on the same piece of ice."
		buildBoardFolder(player, st)
		pushState(player, st, sdx * 0.45, offSplit, splitDir)
		return
	end

	local nextPoly = pieces[keepIndex]
	local detached = pieces[3 - keepIndex]
	for _, animal in ipairs(lvl.crew) do
		local spec = Levels.Species[animal.kind] or Levels.Species.penguin
		if CutGeometry.distanceToBoundary(nextPoly, { animal.x, animal.y }) < math.min(0.015, spec.clearance) then
			st.status = "Give the " .. spec.name .. " more room around the cut."
			pushState(player, st, 0)
			return
		end
	end

	local cutAmount = CutGeometry.area(detached)
	if cutAmount < st.originArea * 0.01 then
		st.status = "Trim a larger piece of ice."
		pushState(player, st, 0)
		return
	end

	st.previous = {
		poly = clonePoly(st.poly),
		removed = st.removed,
		cuts = st.cuts,
		score = st.score,
	}

	local detachedCenter = CutGeometry.centroid(detached)
	local retainedCenter = CutGeometry.centroid(nextPoly)
	local dx, dy = detachedCenter[1] - retainedCenter[1], detachedCenter[2] - retainedCenter[2]
	local dLen = math.max(0.001, math.sqrt(dx * dx + dy * dy))
	local detachedDir = { dx / dLen, dy / dLen }
	local impulse = cutAmount * dx * 3.8

	st.poly = nextPoly
	st.removed += cutAmount
	st.cuts += 1
	st.score += math.max(25, math.floor(cutAmount / st.originArea * 420 + 0.5))

	local stability = CutGeometry.assessStability(st.poly, lvl.crew, lvl.margin, lvl.tide)
	local removedPct = math.floor(st.removed * 100 / st.originArea)
	if not stability.safe then
		st.lost = true
		st.status = "The ice broke apart! Leave a wider shelf around the crew."
	elseif removedPct >= lvl.trimPercent then
		st.won = true
		local steady = stability.reserve >= 0.3
		local gained = math.max(100, math.floor(600 - st.cuts * 70 + (1 - st.removed / st.originArea) * 220 + (steady and 60 or 0)))
		st.score += gained
		local targetCuts = (lvl.mode == "underside" or st.levelIndex <= 4) and 2 or 3
		local stars = (st.cuts <= targetCuts and steady) and 3 or ((st.cuts <= targetCuts or steady) and 2 or 1)
		if st.mode == "campaign" then
			st.bestScore = math.max(st.bestScore, st.score)
			st.levelStars[st.levelIndex] = math.max(st.levelStars[st.levelIndex] or 0, stars)
			st.levelBestScores[st.levelIndex] = math.max(st.levelBestScores[st.levelIndex] or 0, st.score)
			st.highestUnlocked = math.max(st.highestUnlocked, math.min(st.levelIndex + 1, #Levels.Campaign))
			saveProgress(player, st)
		end
		st.status = string.format("Everyone afloat! %d★ · %d pts", stars, st.score)
	elseif st.cuts >= lvl.maxCuts then
		st.lost = true
		st.status = "Out of cuts. Try taking larger pieces from opposite edges."
	else
		st.status = stability.reserve < 0.3 and "The ice is wobbling! Watch the balance." or "Nice cut! Keep trimming toward your goal."
	end

	buildBoardFolder(player, st)
	pushState(player, st, impulse, detached, detachedDir)
end)

requestAction.OnServerEvent:Connect(function(player: Player, action: any, arg: any)
	local st = playerStates[player]
	if not st then
		return
	end
	if action == "restart" then
		beginLevel(player, st, st.mode, st.levelIndex)
	elseif action == "next" then
		if st.levelIndex < #Levels.Campaign then
			beginLevel(player, st, "campaign", st.levelIndex + 1)
		end
	elseif action == "select" and type(arg) == "number" then
		local idx = math.clamp(math.floor(arg), 1, #Levels.Campaign)
		if idx <= st.highestUnlocked then
			beginLevel(player, st, "campaign", idx)
		end
	elseif action == "undo" and st.previous and not st.lost and not st.won then
		st.poly = st.previous.poly
		st.removed = st.previous.removed
		st.cuts = st.previous.cuts
		st.score = st.previous.score
		st.previous = nil
		st.status = "Last cut undone."
		buildBoardFolder(player, st)
		pushState(player, st, 0)
	end
end)

Players.PlayerAdded:Connect(onPlayerAdded)
Players.PlayerRemoving:Connect(function(player: Player)
	playerStates[player] = nil
	local board = workspace:FindFirstChild("Board_" .. player.UserId)
	if board then
		board:Destroy()
	end
end)
for _, player in ipairs(Players:GetPlayers()) do
	onPlayerAdded(player)
end
