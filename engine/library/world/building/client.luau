--!strict
-- Only the building somebody is in exists on their device, the others wait in
-- memory. That keeps large games with many buildings light on phones.
local Players = game:GetService("Players")
local S = {} :: any
local houses: { any } = {}

local function inside(h: any, at: Vector3, spare: number): boolean
	return math.abs(at.X - h.at.X) < h.size.X / 2 + spare and math.abs(at.Z - h.at.Z) < h.size.Z / 2 + spare
end
function S:Show(at: Vector3)
	for _, h in houses do
		local near = inside(h, at, S.cfg.reach)
		if near ~= h.shown then
			h.shown = near
			if not near then
				-- Somebody else may have hidden parts already, those stay hidden.
				h.mine = {}
				for _, part in h.parts do
					if part.LocalTransparencyModifier < 1 then
						table.insert(h.mine, part)
					end
				end
			end
			for _, part in h.mine do
				-- What a smooth figure covers stays hidden, also when it came later.
				if not part:GetAttribute("Covered") then
					part.LocalTransparencyModifier = if near then 0 else 1
				end
			end
			for _, light in h.lights do
				light:SetAttribute("Away", if near then nil else true)
				light.Brightness = if near then light:GetAttribute("Own") or light.Brightness else 0
			end
		end
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["world/building"]
	local feel = ctx.systems["fx/feel"]
	ctx.systems["core/net"].Message:Connect(function(topic, data)
		if topic == "door" and feel then
			feel:Press(data.at, { kind = "soft", body = "thud", note = if data.quick then -9 elseif data.open then -3 else -5 })
		end
	end)
end
function S:Start()
	local map = workspace:WaitForChild("Map")
	for _, model in map:GetChildren() do
		local text = model:FindFirstChild("Plan")
		local floor = model:FindFirstChild("Floor")
		if text and floor and floor:IsA("BasePart") then
			local h: any = { at = floor.Position, size = floor.Size, parts = {}, mine = {}, lights = {}, shown = true }
			for _, node in model:GetDescendants() do
				if node:IsA("BasePart") and node.Transparency < 1 then
					table.insert(h.parts, node)
				elseif node:IsA("Light") then
					node:SetAttribute("Own", node.Brightness)
					table.insert(h.lights, node)
				end
			end
			model.DescendantAdded:Connect(function(node)
				if node:IsA("MeshPart") then
					table.insert(h.parts, node)
					if not h.shown then
						table.insert(h.mine, node)
						node.LocalTransparencyModifier = 1
					end
				end
			end)
			table.insert(houses, h)
		end
	end
	if #houses == 0 then
		return
	end
	while true do
		local camera = workspace.CurrentCamera
		local character = Players.LocalPlayer.Character
		local root = character and character.PrimaryPart
		-- A scene may look into a building the player is not in.
		local at = if camera and camera.CameraType == Enum.CameraType.Scriptable then camera.CFrame.Position elseif root then root.Position else nil
		if at then
			S:Show(at)
		end
		task.wait(0.25)
	end
end
return S
