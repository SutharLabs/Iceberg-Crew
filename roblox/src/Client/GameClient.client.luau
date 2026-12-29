--!strict
-- Polished client HUD (bottom dock, no CoreGui overlap), 3/4 arctic camera, live cut line & preview.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local StarterGui = game:GetService("StarterGui")
local UserInputService = game:GetService("UserInputService")

-- Hide default Roblox Chat / PlayerList / Backpack / Health so nothing overlaps the puzzle.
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

-- Dramatic, cozy 3/4 arctic diorama framing showing the glacier cliff & animals face-on.
camera.CameraType = Enum.CameraType.Scriptable
camera.FieldOfView = 42
camera.CFrame = CFrame.lookAt(Vector3.new(0, 17, 29), Vector3.new(0, -1.2, -1))

local gui = Instance.new("ScreenGui")
gui.Name = "IcebergCrewHUD"
gui.ResetOnSpawn = false
gui.IgnoreGuiInset = true
gui.Parent = player:WaitForChild("PlayerGui")

-- Compact top-right level badge (completely clear of Roblox's top-left menu button)
local badge = Instance.new("Frame")
badge.Size = UDim2.fromOffset(228, 46)
badge.AnchorPoint = Vector2.new(1, 0)
badge.Position = UDim2.new(1, -14, 0, 12)
badge.BackgroundColor3 = Color3.fromRGB(10, 34, 52)
badge.BackgroundTransparency = 0.14
badge.BorderSizePixel = 0
badge.Parent = gui
local bCorner = Instance.new("UICorner")
bCorner.CornerRadius = UDim.new(0, 12)
bCorner.Parent = badge
local bStroke = Instance.new("UIStroke")
bStroke.Color = Color3.fromRGB(145, 224, 236)
bStroke.Transparency = 0.65
bStroke.Parent = badge

local title = Instance.new("TextLabel")
title.Size = UDim2.new(1, -20, 1, 0)
title.Position = UDim2.fromOffset(10, 0)
title.BackgroundTransparency = 1
title.TextColor3 = Color3.fromRGB(238, 251, 255)
title.Font = Enum.Font.GothamBold
title.TextSize = 15
title.TextXAlignment = Enum.TextXAlignment.Center
title.Text = "Iceberg Crew"
title.Parent = badge

-- Bottom-anchored control dock so the entire iceberg & ocean stay unobstructed
local dock = Instance.new("Frame")
dock.Size = UDim2.new(1, -28, 0, 72)
dock.AnchorPoint = Vector2.new(0.5, 1)
dock.Position = UDim2.new(0.5, 0, 1, -14)
dock.BackgroundColor3 = Color3.fromRGB(10, 34, 52)
dock.BackgroundTransparency = 0.12
dock.BorderSizePixel = 0
dock.Parent = gui
local dCorner = Instance.new("UICorner")
dCorner.CornerRadius = UDim.new(0, 16)
dCorner.Parent = dock
local dStroke = Instance.new("UIStroke")
dStroke.Color = Color3.fromRGB(145, 224, 236)
dStroke.Transparency = 0.68
dStroke.Parent = dock

local stats = Instance.new("TextLabel")
stats.Size = UDim2.new(0.62, -20, 0, 24)
stats.Position = UDim2.fromOffset(16, 12)
stats.BackgroundTransparency = 1
stats.TextColor3 = Color3.fromRGB(214, 244, 250)
stats.Font = Enum.Font.GothamMedium
stats.TextSize = 13
stats.TextXAlignment = Enum.TextXAlignment.Left
stats.TextTruncate = Enum.TextTruncate.AtEnd
stats.Text = "Drag across the ice from water to water."
stats.Parent = dock

local meterTrack = Instance.new("Frame")
meterTrack.Size = UDim2.new(0.42, 0, 0, 8)
meterTrack.Position = UDim2.fromOffset(16, 46)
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
balanceLabel.Size = UDim2.fromOffset(96, 16)
balanceLabel.Position = UDim2.new(0.42, 24, 0, 42)
balanceLabel.BackgroundTransparency = 1
balanceLabel.TextColor3 = Color3.fromRGB(125, 231, 229)
balanceLabel.Font = Enum.Font.GothamBold
balanceLabel.TextSize = 11
balanceLabel.TextXAlignment = Enum.TextXAlignment.Left
balanceLabel.Text = "STEADY"
balanceLabel.Parent = dock

local previewPill = Instance.new("TextLabel")
previewPill.Size = UDim2.fromOffset(220, 30)
previewPill.AnchorPoint = Vector2.new(0.5, 1)
previewPill.BackgroundColor3 = Color3.fromRGB(7, 29, 41)
previewPill.TextColor3 = Color3.fromRGB(228, 255, 251)
previewPill.Font = Enum.Font.GothamBold
previewPill.TextSize = 13
previewPill.Visible = false
previewPill.Parent = gui
local ppCorner = Instance.new("UICorner")
ppCorner.CornerRadius = UDim.new(1, 0)
ppCorner.Parent = previewPill
local ppStroke = Instance.new("UIStroke")
ppStroke.Color = Color3.fromRGB(125, 231, 229)
ppStroke.Thickness = 1.5
ppStroke.Parent = previewPill

local function makeButton(text: string, xOffset: number): TextButton
	local b = Instance.new("TextButton")
	b.Size = UDim2.fromOffset(82, 38)
	b.AnchorPoint = Vector2.new(1, 0.5)
	b.Position = UDim2.new(1, xOffset, 0.5, 0)
	b.BackgroundColor3 = Color3.fromRGB(28, 76, 98)
	b.TextColor3 = Color3.fromRGB(228, 250, 254)
	b.Font = Enum.Font.GothamBold
	b.TextSize = 13
	b.Text = text
	b.Parent = dock
	local c = Instance.new("UICorner")
	c.CornerRadius = UDim.new(0, 10)
	c.Parent = b
	return b
end

local nextBtn = makeButton("Next", -12)
nextBtn.Visible = false
nextBtn.BackgroundColor3 = Color3.fromRGB(125, 231, 229)
nextBtn.TextColor3 = Color3.fromRGB(8, 36, 51)
local restartBtn = makeButton("Restart", -102)
local undoBtn = makeButton("Undo", -192)

undoBtn.Activated:Connect(function()
	requestAction:FireServer("undo")
end)
restartBtn.Activated:Connect(function()
	requestAction:FireServer("restart")
end)
nextBtn.Activated:Connect(function()
	requestAction:FireServer("next")
end)

local cutBeam = Instance.new("Part")
cutBeam.Name = "LiveCutLine"
cutBeam.Anchored = true
cutBeam.CanCollide = false
cutBeam.Material = Enum.Material.Neon
cutBeam.Color = Color3.fromRGB(168, 255, 236)
cutBeam.Size = Vector3.new(0.28, 0.14, 1)
cutBeam.Transparency = 1
cutBeam.Parent = workspace

local tiltAngle, tiltVel, tiltTarget = 0, 0, 0
local heaveOffset, heaveVel, heaveTarget = 0, 0, 0
local pivotModel: Model? = nil
local basePivot: CFrame? = nil
local currentPoly: { CutGeometry.Vec2 } = {}
local currentLevelIdx = 1
local currentMode = "campaign"
local clock = 0

local function getCurrentLevel(): Levels.LevelDef
	if currentMode == "training" then
		return Levels.Training[currentLevelIdx] or Levels.Training[1]
	end
	return Levels.Campaign[currentLevelIdx] or Levels.Campaign[1]
end

local function normToWorld(pt: CutGeometry.Vec2): Vector3
	return Vector3.new((pt[1] - 0.5) * BOARD_SIZE, BOARD_Y + 0.18, (pt[2] - 0.5) * BOARD_SIZE)
end

stateUpdated.OnClientEvent:Connect(function(payload)
	currentPoly = payload.poly or {}
	currentLevelIdx = payload.levelIndex or 1
	currentMode = payload.mode or "campaign"
	title.Text = string.format("%02d / %d · %s", currentLevelIdx, #Levels.Campaign, payload.levelName)
	stats.Text = string.format(
		"Trim %d%%/%d%%  ·  Cuts %d/%d  ·  Score %d  ·  %s",
		payload.removedPercent,
		payload.trimGoal,
		payload.cuts,
		payload.maxCuts,
		payload.score,
		payload.status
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
	local board = workspace:FindFirstChild("Board_" .. player.UserId)
	local model = board and board:FindFirstChild("SnowBlock") :: Model?
	pivotModel = model
	if model and model.PrimaryPart then
		basePivot = model:GetPivot()
	end
end)

RunService.RenderStepped:Connect(function(dt)
	local clampedDt = math.min(0.05, dt)
	clock += clampedDt
	tiltVel += ((tiltTarget - tiltAngle) * 16 - tiltVel * 4.0) * clampedDt
	tiltAngle += tiltVel * clampedDt
	heaveVel += ((heaveTarget - heaveOffset) * 14 - heaveVel * 3.4) * clampedDt
	heaveOffset += heaveVel * clampedDt

	-- Subtle living ocean bobbing so the iceberg feels genuinely buoyant
	local bobY = math.sin(clock * 1.45) * 0.16
	local bobRoll = math.sin(clock * 0.95) * 0.012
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
	local pieces = CutGeometry.splitLine(currentPoly, startPt, endPt)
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
	previewPill.Position = UDim2.fromOffset(screenPos.X, math.max(58, screenPos.Y - 18))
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
