--!strict
-- Authoritative server-side Iceberg Crew game service for Roblox.

local DataStoreService = game:GetService("DataStoreService")
local Players = game:GetService("Players")
Players.CharacterAutoLoads = false
local ReplicatedStorage = game:GetService("ReplicatedStorage")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Levels = require(Shared:WaitForChild("Levels"))
local CutGeometry = require(Shared:WaitForChild("CutGeometry"))

local BOARD_SIZE = 28
local BOARD_Y = 0
local ICE_THICKNESS = 2.4

-- Remote setup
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

-- Build a cute stylized 3D animal rig using smooth Parts
local function createAnimalModel(kind: string, pos: Vector3): Model
	local model = Instance.new("Model")
	model.Name = "Crew_" .. kind

	local function ball(name: string, size: Vector3, offset: Vector3, color: Color3, material: Enum.Material?): Part
		local p = Instance.new("Part")
		p.Name = name
		p.Shape = Enum.PartType.Ball
		p.Size = size
		p.Color = color
		p.Material = material or Enum.Material.SmoothPlastic
		p.Anchored = true
		p.CanCollide = false
		p.Position = pos + offset
		p.Parent = model
		return p
	end

	local function addEyesAndBlush(headY: number, zOff: number, spread: number, eyeSize: number)
		for _, side in ipairs({ -1, 1 }) do
			ball("Eye", Vector3.new(eyeSize, eyeSize * 1.05, eyeSize * 0.65), Vector3.new(side * spread, headY + 0.12, zOff), Color3.fromRGB(22, 24, 30), Enum.Material.Glass)
			ball("Catchlight", Vector3.new(eyeSize * 0.35, eyeSize * 0.35, eyeSize * 0.15), Vector3.new(side * spread - 0.04, headY + 0.19, zOff + eyeSize * 0.28), Color3.new(1, 1, 1), Enum.Material.Neon)
			ball("Blush", Vector3.new(eyeSize * 0.9, eyeSize * 0.52, eyeSize * 0.3), Vector3.new(side * (spread + 0.18), headY - 0.08, zOff - 0.06), Color3.fromRGB(244, 176, 176))
		end
	end

	if kind == "penguin" then
		ball("Body", Vector3.new(1.5, 1.9, 1.35), Vector3.new(0, 1.05, 0), Color3.fromRGB(72, 86, 98))
		ball("Belly", Vector3.new(1.18, 1.5, 0.8), Vector3.new(0, 0.98, 0.34), Color3.fromRGB(238, 236, 230))
		ball("Head", Vector3.new(1.32, 1.25, 1.2), Vector3.new(0, 2.15, 0.05), Color3.fromRGB(48, 56, 66))
		ball("Bill", Vector3.new(0.42, 0.26, 0.52), Vector3.new(0, 2.02, 0.68), Color3.fromRGB(235, 157, 86))
		addEyesAndBlush(2.15, 0.58, 0.28, 0.28)
	elseif kind == "seal" then
		ball("Body", Vector3.new(1.9, 1.25, 2.4), Vector3.new(0, 0.72, -0.2), Color3.fromRGB(182, 192, 192))
		ball("Head", Vector3.new(1.48, 1.35, 1.35), Vector3.new(0, 1.38, 0.78), Color3.fromRGB(205, 212, 206))
		ball("Nose", Vector3.new(0.38, 0.24, 0.26), Vector3.new(0, 1.22, 1.48), Color3.fromRGB(52, 66, 68))
		addEyesAndBlush(1.42, 1.34, 0.34, 0.32)
	elseif kind == "fox" then
		ball("Body", Vector3.new(1.4, 1.4, 1.8), Vector3.new(0, 0.9, -0.15), Color3.fromRGB(214, 216, 212))
		ball("Head", Vector3.new(1.45, 1.22, 1.38), Vector3.new(0, 1.72, 0.55), Color3.fromRGB(232, 234, 228))
		ball("EarL", Vector3.new(0.46, 0.68, 0.32), Vector3.new(-0.46, 2.38, 0.38), Color3.fromRGB(220, 163, 162))
		ball("EarR", Vector3.new(0.46, 0.68, 0.32), Vector3.new(0.46, 2.38, 0.38), Color3.fromRGB(220, 163, 162))
		ball("Tail", Vector3.new(0.85, 0.85, 1.65), Vector3.new(0.68, 0.62, -1.05), Color3.fromRGB(236, 235, 228))
		ball("Nose", Vector3.new(0.28, 0.22, 0.24), Vector3.new(0, 1.56, 1.28), Color3.fromRGB(40, 40, 42))
		addEyesAndBlush(1.74, 1.15, 0.34, 0.29)
	else -- polar bear
		ball("Body", Vector3.new(2.35, 2.1, 2.75), Vector3.new(0, 1.18, -0.25), Color3.fromRGB(238, 236, 226))
		ball("Head", Vector3.new(1.76, 1.62, 1.72), Vector3.new(0, 2.25, 0.85), Color3.fromRGB(246, 243, 232))
		ball("EarL", Vector3.new(0.56, 0.56, 0.42), Vector3.new(-0.66, 2.95, 0.58), Color3.fromRGB(223, 176, 170))
		ball("EarR", Vector3.new(0.56, 0.56, 0.42), Vector3.new(0.66, 2.95, 0.58), Color3.fromRGB(223, 176, 170))
		ball("Nose", Vector3.new(0.44, 0.28, 0.32), Vector3.new(0, 2.08, 1.74), Color3.fromRGB(48, 56, 57))
		addEyesAndBlush(2.30, 1.62, 0.40, 0.30)
	end

	return model
end

-- Build the ocean & sky atmosphere once
local function ensureEnvironment()
	if workspace:FindFirstChild("ArcticOcean") then
		return
	end
	local ocean = Instance.new("Part")
	ocean.Name = "ArcticOcean"
	ocean.Anchored = true
	ocean.CanCollide = false
	ocean.Size = Vector3.new(320, 4, 320)
	ocean.Position = Vector3.new(0, BOARD_Y - 2.6, 0)
	ocean.Color = Color3.fromRGB(16, 62, 84)
	ocean.Material = Enum.Material.Glass
	ocean.Transparency = 0.12
	ocean.Parent = workspace

	local lighting = game:GetService("Lighting")
	lighting.Ambient = Color3.fromRGB(78, 118, 142)
	lighting.OutdoorAmbient = Color3.fromRGB(110, 152, 176)
	lighting.Brightness = 2.0
	lighting.ClockTime = 14.5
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
		local p1 = (a + b) * 0.5
		makeWedge(w1, CFrame.fromMatrix(p1, right, up, back))
	end
	local w2 = math.abs(ac:Dot(back))
	if w2 > 0.02 then
		local p2 = (a + c) * 0.5
		makeWedge(w2, CFrame.fromMatrix(p2, -right, up, -back))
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

	-- Invisible pivot at the buoyancy centroid for clean CoM tilt + heave rotation.
	local pivot = Instance.new("Part")
	pivot.Name = "Pivot"
	pivot.Anchored = true
	pivot.CanCollide = false
	pivot.Transparency = 1
	pivot.Size = Vector3.new(0.5, 0.5, 0.5)
	pivot.Position = Vector3.new(centerWorld.X, BOARD_Y - ICE_THICKNESS * 0.45, centerWorld.Z)
	pivot.Parent = iceModel
	iceModel.PrimaryPart = pivot

	-- Render the TRUE cut polygon as a crisp snow top cap + deep glacial-cyan ice skirt.
	local n = #st.poly
	local topCenter = Vector3.new(centerWorld.X, BOARD_Y - 0.35, centerWorld.Z)
	local iceCenter = Vector3.new(centerWorld.X, BOARD_Y - 1.55, centerWorld.Z)
	for i = 1, n do
		local wa = normToWorld(st.poly[i])
		local wb = normToWorld(st.poly[(i % n) + 1])
		addWedgeTriangle(
			iceModel,
			topCenter,
			Vector3.new(wa.X, BOARD_Y - 0.35, wa.Z),
			Vector3.new(wb.X, BOARD_Y - 0.35, wb.Z),
			0.7,
			Color3.fromRGB(236, 249, 255),
			Enum.Material.Snow
		)
		addWedgeTriangle(
			iceModel,
			iceCenter,
			Vector3.new(wa.X, BOARD_Y - 1.55, wa.Z),
			Vector3.new(wb.X, BOARD_Y - 1.55, wb.Z),
			1.9,
			Color3.fromRGB(92, 186, 214),
			Enum.Material.Ice
		)
	end

	-- Crisp frosted waterline bevel along each polygon edge
	for i = 1, n do
		local a = normToWorld(st.poly[i])
		local b = normToWorld(st.poly[(i % n) + 1])
		local edgeLen = (b - a).Magnitude
		if edgeLen > 0.1 then
			local mid = (a + b) * 0.5
			local seg = Instance.new("Part")
			seg.Name = "Rim_" .. i
			seg.Anchored = true
			seg.CanCollide = false
			seg.Material = Enum.Material.Ice
			seg.Color = Color3.fromRGB(190, 238, 252)
			seg.Size = Vector3.new(edgeLen + 0.15, 0.28, 0.36)
			seg.CFrame = CFrame.lookAt(Vector3.new(mid.X, BOARD_Y - 0.18, mid.Z), Vector3.new(b.X, BOARD_Y - 0.18, b.Z))
				* CFrame.Angles(0, math.pi * 0.5, 0)
			seg.Parent = iceModel
		end
	end

	-- Place the cute crew atop the snow surface
	for _, animal in ipairs(lvl.crew) do
		local wp = normToWorld({ animal.x, animal.y })
		local rig = createAnimalModel(animal.kind, Vector3.new(wp.X, BOARD_Y, wp.Z))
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
	if ok and type(data) == "table" then
		local savedUnlock = tonumber(data.highestUnlocked) or 1
		defaultData.highestUnlocked = math.clamp(math.floor(savedUnlock == savedUnlock and savedUnlock or 1), 1, #Levels.Campaign)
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
	return defaultData, ok
end

local function saveProgress(player: Player, st: PlayerState)
	local store = progressStore
	-- A failed read must not replace an existing cloud save with the session defaults.
	if not store or not st.canSaveProgress then
		return
	end
	pcall(function()
		store:SetAsync("u_" .. player.UserId, {
			highestUnlocked = st.highestUnlocked,
			bestScore = st.bestScore,
			levelStars = st.levelStars,
			levelBestScores = st.levelBestScores,
		})
	end)
end

local function nextCampaignLevel(st: PlayerState): number?
	if st.mode == "campaign" and st.won and st.levelIndex < st.highestUnlocked and st.levelIndex < #Levels.Campaign then
		return st.levelIndex + 1
	end
	return nil
end

local function pushState(player: Player, st: PlayerState, impulse: number?)
	local lvl = getLevel(st)
	local stability = CutGeometry.assessStability(st.poly, lvl.crew, lvl.margin, lvl.tide)
	local removedRatio = st.removed / math.max(0.01, st.originArea)
	local payload = {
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
		canAdvance = nextCampaignLevel(st) ~= nil,
		lost = st.lost,
		won = st.won,
		status = st.status,
		safe = stability.safe,
		reserve = stability.reserve,
		targetTilt = stability.props.targetTilt,
		heaveTarget = math.min(1.6, removedRatio * 2.4),
		impulse = impulse or 0,
		poly = st.poly,
	}
	stateUpdated:FireClient(player, payload)
end

local function beginLevel(player: Player, st: PlayerState, mode: "training" | "campaign", index: number)
	st.mode = mode
	local maxIdx = mode == "training" and #Levels.Training or #Levels.Campaign
	st.levelIndex = math.clamp(index, 1, maxIdx)
	local lvl = getLevel(st)
	st.poly = clonePoly(lvl.points)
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
	local saved, canSaveProgress = loadProgress(player)
	if player.Parent ~= Players or playerStates[player] then
		return
	end
	local st: PlayerState = {
		mode = "campaign",
		levelIndex = 1,
		highestUnlocked = saved.highestUnlocked,
		canSaveProgress = canSaveProgress,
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
	beginLevel(player, st, "campaign", saved.highestUnlocked)
end

local function cutPoint(value: any): CutGeometry.Vec2?
	if type(value) ~= "table" then
		return nil
	end
	local x, y = value[1], value[2]
	if type(x) ~= "number" or type(y) ~= "number" or not (math.abs(x) < math.huge and math.abs(y) < math.huge) then
		return nil
	end
	return { x, y }
end

requestCut.OnServerEvent:Connect(function(player: Player, pA: any, pB: any)
	local st = playerStates[player]
	if not st or st.lost or st.won then
		return
	end
	local a, b = cutPoint(pA), cutPoint(pB)
	if not a or not b then
		return
	end
	local lvl = getLevel(st)

	local pieces, err = CutGeometry.splitLine(st.poly, a, b)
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
		st.status = "Keep all the animals on the same piece of ice."
		pushState(player, st, 0)
		return
	end

	local nextPoly = pieces[keepIndex]
	local detached = pieces[3 - keepIndex]
	for _, animal in ipairs(lvl.crew) do
		local spec = Levels.Species[animal.kind] or Levels.Species.penguin
		if CutGeometry.distanceToSegment(a, b, { animal.x, animal.y }) < spec.clearance then
			st.status = "Give the " .. spec.name .. " more room around the cut."
			pushState(player, st, 0)
			return
		end
	end

	local cutAmount = CutGeometry.area(detached)
	if cutAmount < st.originArea * 0.03 then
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
	local impulse = cutAmount * (detachedCenter[1] - retainedCenter[1]) * 3.8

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
		local summary = st.mode == "campaign" and st.levelIndex == #Levels.Campaign and "Campaign complete!" or "Everyone afloat!"
		st.status = string.format("%s %d★ · %d pts", summary, stars, st.score)
	elseif st.cuts >= lvl.maxCuts then
		st.lost = true
		st.status = "Out of cuts. Try taking larger pieces from opposite edges."
	else
		st.status = stability.reserve < 0.3 and "The ice is wobbling! Watch the balance." or "Nice cut! Keep trimming toward your goal."
	end

	buildBoardFolder(player, st)
	pushState(player, st, impulse)
end)

requestAction.OnServerEvent:Connect(function(player: Player, action: any, arg: any)
	local st = playerStates[player]
	if not st then
		return
	end
	if action == "sync" then
		pushState(player, st)
	elseif action == "restart" then
		beginLevel(player, st, st.mode, st.levelIndex)
	elseif action == "next" then
		local nextIdx = nextCampaignLevel(st)
		if nextIdx then
			beginLevel(player, st, "campaign", nextIdx)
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
