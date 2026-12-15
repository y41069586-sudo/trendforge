--!strict
local S = {} :: any
local actions = game:GetService("ContextActionService")
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
function S:Toggle(name: string)
	S.net:Request("ability", { key = name })
end
function S:Init(_cfg: any, ctx: any)
	S.net = ctx.systems["core/net"]
end
function S:Start()
	for i, v in
		{
			{ key = "Light", pc = Enum.KeyCode.F, pad = Enum.KeyCode.ButtonY },
			{ key = "Sprint", pc = Enum.KeyCode.LeftShift, pad = Enum.KeyCode.ButtonL3 },
			{ key = "Crouch", pc = Enum.KeyCode.C, pad = Enum.KeyCode.ButtonB },
			{ key = "Dash", pc = Enum.KeyCode.Q, pad = Enum.KeyCode.ButtonR1 },
			{ key = "Jump", pc = Enum.KeyCode.Space, pad = Enum.KeyCode.ButtonA },
		}
	do
		local name = "Risebrick" .. v.key
		actions:BindAction(name, function(_, state)
			if state == Enum.UserInputState.Begin then
				S:Toggle(v.key)
			elseif v.key == "Sprint" and (state == Enum.UserInputState.End or state == Enum.UserInputState.Cancel) then
				S:Toggle("Walk")
			end
			return Enum.ContextActionResult.Pass
		end, true, v.pc, v.pad)
		actions:SetTitle(name, v.key)
		actions:SetPosition(name, UDim2.fromOffset(-80 * ((i - 1) % 3), -85 * math.ceil(i / 3)))
	end
	-- The local player's flashlight points where the camera looks. Others
	-- see the server lamp on the body; it is muted here to avoid a double beam.
	local me = Players.LocalPlayer
	local holder = Instance.new("Part")
	holder.Name = "RisebrickFlashlight"
	holder.Anchored = true
	holder.CanCollide = false
	holder.CanQuery = false
	holder.CanTouch = false
	holder.CastShadow = false
	holder.Transparency = 1
	holder.Size = Vector3.new(0.2, 0.2, 0.2)
	local beam = Instance.new("SpotLight")
	beam.Angle = 55
	beam.Brightness = 3
	beam.Range = 40
	beam.Shadows = true
	beam.Face = Enum.NormalId.Front
	beam.Parent = holder
	RunService.RenderStepped:Connect(function()
		local camera = workspace.CurrentCamera
		local character = me.Character
		local root = character and character:FindFirstChild("HumanoidRootPart")
		local on = me:GetAttribute("Light") == true and root ~= nil and camera ~= nil
		beam.Enabled = on
		if not camera or not root or not character then
			return
		end
		holder.Parent = camera
		holder.CFrame = camera.CFrame * CFrame.new(0.6, -0.6, -1)
		local lamp = root:FindFirstChild("RisebrickLamp")
		if lamp and lamp:IsA("SpotLight") and lamp.Enabled then
			lamp.Enabled = false
		end
		local h = character:FindFirstChildOfClass("Humanoid")
		if h then
			local low = if me:GetAttribute("Crouching") == true then -1.6 else 0
			h.CameraOffset = h.CameraOffset:Lerp(Vector3.new(0, low, 0), 0.2)
		end
	end)
end
return S
