--!strict
-- Client input, HUD, spring-damper CoM tilt + buoyancy heave for Iceberg Crew on Roblox.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local UserInputService = game:GetService("UserInputService")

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

-- Camera setup (elevated 3/4 arctic diorama framing)
camera.CameraType = Enum.CameraType.Scriptable
camera.CFrame = CFrame.lookAt(Vector3.new(0, 34, 24), Vector3.new(0, -1, 0))

-- Minimal crisp HUD
local gui = Instance.new("ScreenGui")
gui.Name = "IcebergCrewHUD"
gui.ResetOnSpawn = false
gui.Parent = player:WaitForChild("PlayerGui")

local topBar = Instance.new("Frame")
topBar.Size = UDim2.new(1, -24, 0, 74)
topBar.Position = UDim2.fromOffset(12, 12)
topBar.BackgroundColor3 = Color3.fromRGB(11, 35, 52)
topBar.BackgroundTransparency = 0.14
topBar.BorderSizePixel = 0
topBar.Parent = gui

local corner = Instance.new("UICorner")
corner.CornerRadius = UDim.new(0, 14)
corner.Parent = topBar

local title = Instance.new("TextLabel")
title.Size = UDim2.new(0.55, -16, 0, 28)
title.Position = UDim2.fromOffset(14, 8)
title.BackgroundTransparency = 1
title.TextColor3 = Color3.fromRGB(235, 250, 255)
title.Font = Enum.Font.GothamBold
title.TextSize = 20
title.TextXAlignment = Enum.TextXAlignment.Left
title.Text = "Iceberg Crew"
title.Parent = topBar

local stats = Instance.new("TextLabel")
stats.Size = UDim2.new(0.6, -16, 0, 24)
stats.Position = UDim2.fromOffset(14, 40)
stats.BackgroundTransparency = 1
stats.TextColor3 = Color3.fromRGB(145, 218, 228)
stats.Font = Enum.Font.GothamMedium
stats.TextSize = 14
stats.TextXAlignment = Enum.TextXAlignment.Left
stats.Text = "Loading..."
stats.Parent = topBar

local function makeButton(text: string, xOffset: number): TextButton
	local b = Instance.new("TextButton")
	b.Size = UDim2.fromOffset(88, 38)
	b.AnchorPoint = Vector2.new(1, 0.5)
	b.Position = UDim2.new(1, xOffset, 0.5, 0)
	b.BackgroundColor3 = Color3.fromRGB(28, 76, 98)
	b.TextColor3 = Color3.fromRGB(220, 248, 252)
	b.Font = Enum.Font.GothamBold
	b.TextSize = 13
	b.Text = text
	b.Parent = topBar
	local c = Instance.new("UICorner")
	c.CornerRadius = UDim.new(0, 10)
	c.Parent = b
	return b
end

local nextBtn = makeButton("Next", -12)
nextBtn.Visible = false
local restartBtn = makeButton("Restart", -108)
local undoBtn = makeButton("Undo", -204)

undoBtn.Activated:Connect(function()
	requestAction:FireServer("undo")
end)
restartBtn.Activated:Connect(function()
	requestAction:FireServer("restart")
end)
nextBtn.Activated:Connect(function()
	requestAction:FireServer("next")
end)

-- Physics state mirrored locally for smooth 60 FPS spring-damper rocking + heave
local tiltAngle, tiltVel, tiltTarget = 0, 0, 0
local heaveOffset, heaveVel, heaveTarget = 0, 0, 0
local pivotModel: Model? = nil
local basePivot: CFrame? = nil

stateUpdated.OnClientEvent:Connect(function(payload)
	title.Text = string.format("Level %02d · %s", payload.levelIndex, payload.levelName)
	stats.Text = string.format(
		"Trim: %d%% / %d%%   ·   Cuts: %d / %d   ·   Score: %d   ·   %s",
		payload.removedPercent,
		payload.trimGoal,
		payload.cuts,
		payload.maxCuts,
		payload.score,
		payload.status
	)
	undoBtn.AutoButtonColor = payload.canUndo
	undoBtn.BackgroundTransparency = payload.canUndo and 0 or 0.55
	nextBtn.Visible = payload.canAdvance
	tiltTarget = payload.targetTilt or 0
	heaveTarget = payload.heaveTarget or 0
	if payload.impulse and payload.impulse ~= 0 then
		tiltVel = math.clamp(tiltVel + payload.impulse * 2.2, -2.5, 2.5)
		heaveVel = math.clamp(heaveVel + 1.8, -6, 6)
	end
end)
requestAction:FireServer("sync")

RunService.RenderStepped:Connect(function(dt)
	local clampedDt = math.min(0.05, dt)
	tiltVel += ((tiltTarget - tiltAngle) * 16 - tiltVel * 4.0) * clampedDt
	tiltAngle += tiltVel * clampedDt
	heaveVel += ((heaveTarget - heaveOffset) * 14 - heaveVel * 3.4) * clampedDt
	heaveOffset += heaveVel * clampedDt

	local board = workspace:FindFirstChild("Board_" .. player.UserId)
	local model = board and board:FindFirstChild("SnowBlock") :: Model?
	if model and model.PrimaryPart then
		if model ~= pivotModel then
			pivotModel = model
			basePivot = model:GetPivot()
		end
		if basePivot then
			model:PivotTo(basePivot * CFrame.new(0, heaveOffset, 0) * CFrame.Angles(0, 0, -tiltAngle))
		end
	end
end)

-- Raycast pointer onto y = BOARD_Y plane and convert to normalized [0..1] coordinates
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

UserInputService.InputBegan:Connect(function(input, processed)
	if processed then
		return
	end
	if input.UserInputType == Enum.UserInputType.MouseButton1 or input.UserInputType == Enum.UserInputType.Touch then
		dragStart = pointerToNorm(Vector2.new(input.Position.X, input.Position.Y))
	end
end)

UserInputService.InputEnded:Connect(function(input, processed)
	if processed or not dragStart then
		return
	end
	if input.UserInputType == Enum.UserInputType.MouseButton1 or input.UserInputType == Enum.UserInputType.Touch then
		local dragEnd = pointerToNorm(Vector2.new(input.Position.X, input.Position.Y))
		local startPt = dragStart
		dragStart = nil
		if dragEnd and startPt then
			requestCut:FireServer(startPt, dragEnd)
		end
	end
end)
