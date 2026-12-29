--!strict
-- Polished Iceberg Crew Roblox client: Fredoka display fonts, logo banner, soft HUD dock,
-- real drifting jagged offcut animation, expanding water ripples & spring-damper CoM tilt.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local StarterGui = game:GetService("StarterGui")
local UserInputService = game:GetService("UserInputService")

-- Hide default Roblox CoreGui clutter so nothing overlaps the diorama
task.spawn(function()
	for _ = 1, 8 do
		local ok = pcall(function()
			StarterGui:SetCoreGuiEnabled(Enum.CoreGuiType.Chat, false)
			StarterGui:SetCoreGuiEnabled(Enum.CoreGuiType.PlayerList, false)
			StarterGui:SetCoreGuiEnabled(Enum.CoreGuiType.Backpack, false)
			StarterGui:SetCoreGuiEnabled(Enum.CoreGuiType.Health, false)
		end)
		if ok then
			break
		end
		task.wait(0.25)
	end
end)

local Shared = ReplicatedStorage:WaitForChild("Shared")
local CutGeometry = require(Shared:WaitForChild("CutGeometry"))
local Levels = require(Shared:WaitForChild("Levels"))

local player = Players.LocalPlayer
local function getCamera(): Camera
	while true do
		local current = workspace.CurrentCamera
		if current then
			return current
		end
		workspace:GetPropertyChangedSignal("CurrentCamera"):Wait()
	end
end
local camera = getCamera()
local remotes = ReplicatedStorage:WaitForChild("Remotes")
local requestCut = remotes:WaitForChild("RequestCut") :: RemoteEvent
local requestAction = remotes:WaitForChild("RequestAction") :: RemoteEvent
local stateUpdated = remotes:WaitForChild("StateUpdated") :: RemoteEvent

local BOARD_SIZE = 28
local BOARD_Y = 0

camera.CameraType = Enum.CameraType.Scriptable
camera.FieldOfView = 42
camera.CFrame = CFrame.lookAt(Vector3.new(0, 17.5, 31), Vector3.new(0, -0.8, 0))

local gui = Instance.new("ScreenGui")
gui.Name = "IcebergCrewHUD"
gui.ResetOnSpawn = false
gui.IgnoreGuiInset = true
gui.Parent = player:WaitForChild("PlayerGui")

-- Branded top-right game logo banner (completely clear of Roblox menu button)
local logoCard = Instance.new("Frame")
logoCard.Name = "LogoBanner"
logoCard.Size = UDim2.fromOffset(246, 56)
logoCard.AnchorPoint = Vector2.new(1, 0)
logoCard.Position = UDim2.new(1, -14, 0, 12)
logoCard.BackgroundColor3 = Color3.fromRGB(9, 34, 52)
logoCard.BackgroundTransparency = 0.08
logoCard.BorderSizePixel = 0
logoCard.Parent = gui
local lcCorner = Instance.new("UICorner")
lcCorner.CornerRadius = UDim.new(0, 14)
lcCorner.Parent = logoCard
local lcStroke = Instance.new("UIStroke")
lcStroke.Color = Color3.fromRGB(130, 232, 240)
lcStroke.Thickness = 1.6
lcStroke.Transparency = 0.45
lcStroke.Parent = logoCard

local crest = Instance.new("TextLabel")
crest.Size = UDim2.fromOffset(40, 40)
crest.Position = UDim2.fromOffset(8, 8)
crest.BackgroundColor3 = Color3.fromRGB(22, 76, 102)
crest.Text = "🐧"
crest.TextSize = 24
crest.Font = Enum.Font.FredokaOne
crest.Parent = logoCard
local crCorner = Instance.new("UICorner")
crCorner.CornerRadius = UDim.new(0, 10)
crCorner.Parent = crest

local brandTitle = Instance.new("TextLabel")
brandTitle.Size = UDim2.new(1, -58, 0, 26)
brandTitle.Position = UDim2.fromOffset(54, 7)
brandTitle.BackgroundTransparency = 1
brandTitle.TextColor3 = Color3.fromRGB(238, 252, 255)
brandTitle.Font = Enum.Font.FredokaOne
brandTitle.TextSize = 20
brandTitle.TextXAlignment = Enum.TextXAlignment.Left
brandTitle.Text = "ICEBERG CREW"
brandTitle.Parent = logoCard

local brandSub = Instance.new("TextLabel")
brandSub.Size = UDim2.new(1, -58, 0, 16)
brandSub.Position = UDim2.fromOffset(54, 33)
brandSub.BackgroundTransparency = 1
brandSub.TextColor3 = Color3.fromRGB(128, 224, 232)
brandSub.Font = Enum.Font.GothamBold
brandSub.TextSize = 10
brandSub.TextXAlignment = Enum.TextXAlignment.Left
brandSub.Text = "BY SUTHARLABS · CARVE & BALANCE"
brandSub.Parent = logoCard

-- Sleek bottom-anchored control dock
local dock = Instance.new("Frame")
dock.Size = UDim2.new(1, -28, 0, 78)
dock.AnchorPoint = Vector2.new(0.5, 1)
dock.Position = UDim2.new(0.5, 0, 1, -14)
dock.BackgroundColor3 = Color3.fromRGB(9, 32, 50)
dock.BackgroundTransparency = 0.08
dock.BorderSizePixel = 0
dock.Parent = gui
local dCorner = Instance.new("UICorner")
dCorner.CornerRadius = UDim.new(0, 16)
dCorner.Parent = dock
local dStroke = Instance.new("UIStroke")
dStroke.Color = Color3.fromRGB(145, 224, 236)
dStroke.Transparency = 0.58
dStroke.Parent = dock

local levelTitle = Instance.new("TextLabel")
levelTitle.Size = UDim2.new(1, -330, 0, 26)
levelTitle.Position = UDim2.fromOffset(16, 7)
levelTitle.BackgroundTransparency = 1
levelTitle.TextColor3 = Color3.fromRGB(244, 252, 255)
levelTitle.Font = Enum.Font.FredokaOne
levelTitle.TextSize = 19
levelTitle.TextXAlignment = Enum.TextXAlignment.Left
levelTitle.Text = "Level 01 · First Drift"
levelTitle.Parent = dock

local stats = Instance.new("TextLabel")
stats.Size = UDim2.new(1, -330, 0, 20)
stats.Position = UDim2.fromOffset(16, 33)
stats.BackgroundTransparency = 1
stats.TextColor3 = Color3.fromRGB(178, 230, 240)
stats.Font = Enum.Font.GothamBold
stats.TextSize = 12
stats.TextXAlignment = Enum.TextXAlignment.Left
stats.TextTruncate = Enum.TextTruncate.AtEnd
stats.Text = "Trim 0% / 22%  ·  Cuts 0 / 5  ·  Score 0"
stats.Parent = dock

local meterTrack = Instance.new("Frame")
meterTrack.Size = UDim2.new(0.42, 0, 0, 8)
meterTrack.Position = UDim2.fromOffset(16, 59)
meterTrack.BackgroundColor3 = Color3.fromRGB(5, 20, 30)
meterTrack.BorderSizePixel = 0
meterTrack.Parent = dock
local mCorner = Instance.new("UICorner")
mCorner.CornerRadius = UDim.new(1, 0)
mCorner.Parent = meterTrack

local meterFill = Instance.new("Frame")
meterFill.Size = UDim2.new(1, 0, 1, 0)
meterFill.BackgroundColor3 = Color3.fromRGB(125, 231, 229)
meterFill.BorderSizePixel = 0
meterFill.Parent = meterTrack
local mfCorner = Instance.new("UICorner")
mfCorner.CornerRadius = UDim.new(1, 0)
mfCorner.Parent = meterFill

local balanceLabel = Instance.new("TextLabel")
balanceLabel.Size = UDim2.fromOffset(110, 16)
balanceLabel.Position = UDim2.new(0.42, 24, 0, 55)
balanceLabel.BackgroundTransparency = 1
balanceLabel.TextColor3 = Color3.fromRGB(125, 231, 229)
balanceLabel.Font = Enum.Font.FredokaOne
balanceLabel.TextSize = 12
balanceLabel.TextXAlignment = Enum.TextXAlignment.Left
balanceLabel.Text = "STEADY"
balanceLabel.Parent = dock

local previewPill = Instance.new("TextLabel")
previewPill.Size = UDim2.fromOffset(230, 32)
previewPill.AnchorPoint = Vector2.new(0.5, 1)
previewPill.BackgroundColor3 = Color3.fromRGB(7, 29, 41)
previewPill.TextColor3 = Color3.fromRGB(228, 255, 251)
previewPill.Font = Enum.Font.FredokaOne
previewPill.TextSize = 14
previewPill.Visible = false
previewPill.Parent = gui
local ppCorner = Instance.new("UICorner")
ppCorner.CornerRadius = UDim.new(1, 0)
ppCorner.Parent = previewPill
local ppStroke = Instance.new("UIStroke")
ppStroke.Color = Color3.fromRGB(125, 231, 229)
ppStroke.Thickness = 1.6
ppStroke.Parent = previewPill

local function makeButton(text: string, xOffset: number): TextButton
	local b = Instance.new("TextButton")
	b.Size = UDim2.fromOffset(84, 40)
	b.AnchorPoint = Vector2.new(1, 0.5)
	b.Position = UDim2.new(1, xOffset, 0.5, 0)
	b.BackgroundColor3 = Color3.fromRGB(26, 74, 96)
	b.TextColor3 = Color3.fromRGB(234, 252, 255)
	b.Font = Enum.Font.FredokaOne
	b.TextSize = 15
	b.Text = text
	b.Parent = dock
	local c = Instance.new("UICorner")
	c.CornerRadius = UDim.new(0, 11)
	c.Parent = b
	local st = Instance.new("UIStroke")
	st.Color = Color3.fromRGB(145, 224, 236)
	st.Transparency = 0.65
	st.Parent = b
	return b
end

local nextBtn = makeButton("Next", -12)
nextBtn.Visible = false
nextBtn.BackgroundColor3 = Color3.fromRGB(125, 231, 229)
nextBtn.TextColor3 = Color3.fromRGB(8, 36, 51)
local restartBtn = makeButton("Restart", -104)
local undoBtn = makeButton("Undo", -196)

undoBtn.Activated:Connect(function()
	requestAction:FireServer("undo")
end)
restartBtn.Activated:Connect(function()
	requestAction:FireServer("restart")
end)
nextBtn.Activated:Connect(function()
	requestAction:FireServer("next")
end)

-- 3D glowing drag cut line
local cutBeam = Instance.new("Part")
cutBeam.Name = "LiveCutLine"
cutBeam.Anchored = true
cutBeam.CanCollide = false
cutBeam.Material = Enum.Material.Neon
cutBeam.Color = Color3.fromRGB(168, 255, 236)
cutBeam.Size = Vector3.new(0.28, 0.14, 1)
cutBeam.Transparency = 1
cutBeam.Parent = workspace

-- Local helper to build & animate a drifting jagged offcut + expanding ripple ring
local function normToWorld(pt: CutGeometry.Vec2): Vector3
	return Vector3.new((pt[1] - 0.5) * BOARD_SIZE, BOARD_Y + 0.95, (pt[2] - 0.5) * BOARD_SIZE)
end

local function addWedge(parent: Instance, a: Vector3, b: Vector3, c: Vector3, thickness: number, color: Color3, material: Enum.Material)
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
	local function wedge(wLen: number, cf: CFrame)
		if wLen < 0.02 then
			return
		end
		local w = Instance.new("WedgePart")
		w.Anchored = true
		w.CanCollide = false
		w.Material = material
		w.Color = color
		w.Size = Vector3.new(thickness, height, wLen)
		w.CFrame = cf
		w.Parent = parent
	end
	local w1 = math.abs(ab:Dot(back))
	if w1 > 0.02 then
		wedge(w1, CFrame.fromMatrix((a + b) * 0.5, right, up, back))
	end
	local w2 = math.abs(ac:Dot(back))
	if w2 > 0.02 then
		wedge(w2, CFrame.fromMatrix((a + c) * 0.5, -right, up, -back))
	end
end

local function spawnOffcutAnimation(poly: { CutGeometry.Vec2 }, dir: { number })
	if not poly or #poly < 3 then
		return
	end
	local center = CutGeometry.centroid(poly)
	local cw = normToWorld(center)
	local model = Instance.new("Model")
	model.Name = "DetachedOffcut"
	local pivot = Instance.new("Part")
	pivot.Anchored = true
	pivot.CanCollide = false
	pivot.Transparency = 1
	pivot.Size = Vector3.new(0.4, 0.4, 0.4)
	pivot.Position = Vector3.new(cw.X, BOARD_Y - 0.5, cw.Z)
	pivot.Parent = model
	model.PrimaryPart = pivot
	local n = #poly
	local topC = Vector3.new(cw.X, BOARD_Y - 0.36, cw.Z)
	local iceC = Vector3.new(cw.X, BOARD_Y - 1.45, cw.Z)
	for i = 1, n do
		local wa = normToWorld(poly[i])
		local wb = normToWorld(poly[(i % n) + 1])
		addWedge(model, topC, Vector3.new(wa.X, BOARD_Y - 0.36, wa.Z), Vector3.new(wb.X, BOARD_Y - 0.36, wb.Z), 0.72, Color3.fromRGB(210, 232, 244), Enum.Material.Snow)
		addWedge(model, iceC, Vector3.new(wa.X, BOARD_Y - 1.45, wa.Z), Vector3.new(wb.X, BOARD_Y - 1.45, wb.Z), 1.5, Color3.fromRGB(68, 178, 212), Enum.Material.Glacier)
	end
	model.Parent = workspace

	-- Expanding translucent icy water ripple ring
	local ripple = Instance.new("Part")
	ripple.Shape = Enum.PartType.Cylinder
	ripple.Anchored = true
	ripple.CanCollide = false
	ripple.Material = Enum.Material.Neon
	ripple.Color = Color3.fromRGB(186, 242, 255)
	ripple.Transparency = 0.35
	ripple.Size = Vector3.new(0.12, 3, 3)
	ripple.CFrame = CFrame.new(cw.X, BOARD_Y - 1.25, cw.Z) * CFrame.Angles(0, 0, math.pi * 0.5)
	ripple.Parent = workspace

	local baseCf = model:GetPivot()
	local start = os.clock()
	local duration = 1.15
	local dirX, dirZ = dir[1] or 1, dir[2] or 0
	local parts = {}
	for _, d in ipairs(model:GetDescendants()) do
		if d:IsA("BasePart") and d ~= pivot then
			table.insert(parts, d)
		end
	end
	task.spawn(function()
		while true do
			local t = (os.clock() - start) / duration
			if t >= 1 then
				break
			end
			local ease = 1 - (1 - t) ^ 2.3
			local bob = math.sin(t * math.pi * 3.0) * (1 - t) * 0.55
			local sink = -ease * 1.45
			local roll = dirX * ease * 0.32 + math.sin(t * math.pi * 2.1) * (1 - t) * 0.08
			model:PivotTo(baseCf * CFrame.new(dirX * ease * 8.5, bob + sink, dirZ * ease * 8.5) * CFrame.Angles(dirZ * ease * 0.25, 0, -roll))
			local fade = math.clamp(t * 1.25, 0, 1)
			for _, p in ipairs(parts) do
				p.Transparency = fade
			end
			local rSize = 3 + ease * 16
			ripple.Size = Vector3.new(0.12, rSize, rSize)
			ripple.Transparency = 0.35 + t * 0.65
			RunService.RenderStepped:Wait()
		end
		model:Destroy()
		ripple:Destroy()
	end)
end

-- Physics & state mirrored locally
local tiltAngle, tiltVel, tiltTarget = 0, 0, 0
local heaveOffset, heaveVel, heaveTarget = 0, 0, 0
local pivotModel: Model? = nil
local basePivot: CFrame? = nil
local currentPoly: { CutGeometry.Vec2 } = {}
local currentLevelIdx = 1
local currentMode = "campaign"

local function getCurrentLevel(): Levels.LevelDef
	if currentMode == "training" then
		return Levels.Training[currentLevelIdx] or Levels.Training[1]
	end
	return Levels.Campaign[currentLevelIdx] or Levels.Campaign[1]
end

stateUpdated.OnClientEvent:Connect(function(payload)
	currentPoly = payload.poly or {}
	currentLevelIdx = payload.levelIndex or 1
	currentMode = payload.mode or "campaign"
	levelTitle.Text = string.format("Level %02d / %d · %s", currentLevelIdx, #Levels.Campaign, payload.levelName)
	stats.Text = string.format(
		"Trim %d%% / %d%%  ·  Cuts %d / %d  ·  Score %d",
		payload.removedPercent,
		payload.trimGoal,
		payload.cuts,
		payload.maxCuts,
		payload.score
	)
	local wobbly = (payload.reserve or 1) < 0.3
	local col = not payload.safe and Color3.fromRGB(255, 141, 125) or (wobbly and Color3.fromRGB(255, 207, 114) or Color3.fromRGB(125, 231, 229))
	meterFill.Size = UDim2.new(math.clamp(0.06 + (payload.reserve or 0) * 0.94, 0.06, 1), 0, 1, 0)
	meterFill.BackgroundColor3 = col
	balanceLabel.Text = not payload.safe and "TIPPING" or (wobbly and "WOBBLY" or "STEADY")
	balanceLabel.TextColor3 = col

	undoBtn.AutoButtonColor = payload.canUndo
	undoBtn.BackgroundTransparency = payload.canUndo and 0 or 0.55
	nextBtn.Visible = payload.won
	tiltTarget = payload.targetTilt or 0
	heaveTarget = payload.heaveTarget or 0
	if payload.impulse and payload.impulse ~= 0 then
		tiltVel = math.clamp(tiltVel + payload.impulse * 2.2, -2.5, 2.5)
		heaveVel = math.clamp(heaveVel + 1.8, -6, 6)
	end
	if payload.detachedPoly and payload.detachedDir then
		spawnOffcutAnimation(payload.detachedPoly, payload.detachedDir)
	end
	local board = workspace:FindFirstChild("Board_" .. player.UserId)
	local model = board and board:FindFirstChild("SnowBlock") :: Model?
	pivotModel = model
	if model and model.PrimaryPart then
		basePivot = model:GetPivot()
	end
end)

RunService.RenderStepped:Connect(function(dt)
	local clampedDt = math.min(0.05, dt)
	tiltVel += ((tiltTarget - tiltAngle) * 16 - tiltVel * 4.0) * clampedDt
	tiltAngle += tiltVel * clampedDt
	heaveVel += ((heaveTarget - heaveOffset) * 14 - heaveVel * 3.4) * clampedDt
	heaveOffset += heaveVel * clampedDt

	local bobY = math.sin(os.clock() * 1.45) * 0.16
	local bobRoll = math.sin(os.clock() * 0.95) * 0.012
	if pivotModel and pivotModel.Parent and pivotModel.PrimaryPart and basePivot then
		pivotModel:PivotTo(basePivot * CFrame.new(0, heaveOffset + bobY, 0) * CFrame.Angles(0, 0, -tiltAngle + bobRoll))
	end
end)

local function pointerToNorm(pos: Vector2): { number }?
	local ray = camera:ViewportPointToRay(pos.X, pos.Y)
	if math.abs(ray.Direction.Y) < 1e-4 then
		return nil
	end
	local t = (BOARD_Y - ray.Origin.Y) / ray.Direction.Y
	if t <= 0 then
		return nil
	end
	local hit = ray.Origin + ray.Direction * t
	return { hit.X / BOARD_SIZE + 0.5, hit.Z / BOARD_SIZE + 0.5 }
end

local dragStart: { number }? = nil

local function updateLivePreview(startPt: { number }, endPt: { number }, screenPos: Vector2)
	local wa = normToWorld(startPt)
	local wb = normToWorld(endPt)
	local len = (wb - wa).Magnitude
	if len > 0.2 then
		cutBeam.Size = Vector3.new(0.28, 0.14, len)
		cutBeam.CFrame = CFrame.lookAt((wa + wb) * 0.5, wb)
		cutBeam.Transparency = 0.05
	end

	local lvl = getCurrentLevel()
	local originArea = CutGeometry.area(lvl.points)
	local pieces = CutGeometry.splitLine(currentPoly, startPt, endPt, false)
	if not pieces then
		previewPill.Visible = false
		cutBeam.Color = Color3.fromRGB(220, 248, 255)
		return
	end
	local keepIdx = nil
	for i, piece in ipairs(pieces) do
		local ok = true
		for _, animal in ipairs(lvl.crew) do
			if not CutGeometry.contains(piece, { animal.x, animal.y }) then
				ok = false
				break
			end
		end
		if ok then
			keepIdx = i
			break
		end
	end
	previewPill.Position = UDim2.fromOffset(screenPos.X, math.max(76, screenPos.Y - 18))
	previewPill.Visible = true
	if not keepIdx then
		previewPill.Text = "Splits crew!"
		ppStroke.Color = Color3.fromRGB(255, 141, 125)
		cutBeam.Color = Color3.fromRGB(255, 141, 125)
		return
	end
	local nextPoly = pieces[keepIdx]
	local detached = pieces[3 - keepIdx]
	local pct = math.max(1, math.floor(CutGeometry.area(detached) * 100 / math.max(0.01, originArea) + 0.5))
	local stab = CutGeometry.assessStability(nextPoly, lvl.crew, lvl.margin, lvl.tide)
	local lean = math.abs(stab.props.targetTilt) > 0.025 and (stab.props.targetTilt < 0 and " · Leans left" or " · Leans right") or ""
	if not stab.safe then
		previewPill.Text = string.format("+%d%% · Tipping!", pct)
		ppStroke.Color = Color3.fromRGB(255, 141, 125)
		cutBeam.Color = Color3.fromRGB(255, 141, 125)
	elseif stab.reserve < 0.3 then
		previewPill.Text = string.format("+%d%% · Wobbly%s", pct, lean)
		ppStroke.Color = Color3.fromRGB(255, 207, 114)
		cutBeam.Color = Color3.fromRGB(255, 207, 114)
	else
		previewPill.Text = string.format("+%d%% · Steady%s", pct, lean)
		ppStroke.Color = Color3.fromRGB(125, 231, 229)
		cutBeam.Color = Color3.fromRGB(150, 255, 234)
	end
end

UserInputService.InputBegan:Connect(function(input, processed)
	if processed then
		return
	end
	if input.UserInputType == Enum.UserInputType.MouseButton1 or input.UserInputType == Enum.UserInputType.Touch then
		dragStart = pointerToNorm(Vector2.new(input.Position.X, input.Position.Y))
	end
end)

UserInputService.InputChanged:Connect(function(input)
	if not dragStart then
		return
	end
	if input.UserInputType == Enum.UserInputType.MouseMovement or input.UserInputType == Enum.UserInputType.Touch then
		local screenPos = Vector2.new(input.Position.X, input.Position.Y)
		local pt = pointerToNorm(screenPos)
		if pt then
			updateLivePreview(dragStart, pt, screenPos)
		end
	end
end)

UserInputService.InputEnded:Connect(function(input)
	if not dragStart then
		return
	end
	if input.UserInputType == Enum.UserInputType.MouseButton1 or input.UserInputType == Enum.UserInputType.Touch then
		local dragEnd = pointerToNorm(Vector2.new(input.Position.X, input.Position.Y))
		local startPt = dragStart
		dragStart = nil
		cutBeam.Transparency = 1
		previewPill.Visible = false
		if dragEnd and startPt then
			requestCut:FireServer(startPt, dragEnd)
		end
	end
end)
