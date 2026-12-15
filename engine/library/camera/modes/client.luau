--!strict
local player = game:GetService("Players").LocalPlayer
local S = {} :: any
local connection: RBXScriptConnection?
function S:Init(cfg: any, ctx: any)
	S.distance = cfg.distance
	S.rules = ctx.shared["camera/modes"]
	S.seq = ctx.systems["camera/sequence"]
end
function S:Set(mode: string, arg: any)
	assert(S.rules.valid(mode, arg), "missing view target")
	if connection then
		connection:Disconnect()
		connection = nil
	end
	player.CameraMode = if mode == "first" then Enum.CameraMode.LockFirstPerson else Enum.CameraMode.Classic
	local h = player.Character and player.Character:FindFirstChildOfClass("Humanoid")
	if h then
		h.CameraOffset = if mode == "shoulder" then Vector3.new(2, 1, 0) else Vector3.zero
	end
	if not S.rules.scripted(mode) then
		local c = workspace.CurrentCamera
		if c then
			c.CameraType = Enum.CameraType.Custom
		end
		return
	end
	connection = game:GetService("RunService").RenderStepped:Connect(function()
		local c = workspace.CurrentCamera
		if not c or (S.seq and S.seq:IsPlaying()) then
			return
		end
		c.CameraType = Enum.CameraType.Scriptable
		if mode == "fixed" then
			c.CFrame = arg
		elseif mode == "vehicle" then
			if not arg.Parent then
				S:Set("default", nil)
				return
			end
			c.CFrame =
				CFrame.lookAt(arg.Position - arg.CFrame.LookVector * S.distance + Vector3.new(0, 5, 0), arg.Position)
		elseif player.Character then
			local center = player.Character:GetPivot().Position
			c.CFrame = CFrame.lookAt(center + Vector3.new(0, S.distance, 0.1), center)
		end
	end)
end
return S
