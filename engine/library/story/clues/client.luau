--!strict
-- What is found is gone for whoever found it. Hidden things show only under the scanner.
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local CollectionService = game:GetService("CollectionService")
local player = Players.LocalPlayer
local S = {} :: any
local have: { [string]: boolean } = {}
local slot: any = nil
local nextBeep = 0
local light: PointLight? = nil
local function parts(thing: Instance): { BasePart }
	local out = {}
	if thing:IsA("BasePart") then
		table.insert(out, thing)
	end
	for _, part in thing:GetDescendants() do
		if part:IsA("BasePart") then
			table.insert(out, part)
		end
	end
	return out
end
local function paint(thing: Instance, mode: string)
	if thing:GetAttribute("ClueMode") == mode then
		return
	end
	thing:SetAttribute("ClueMode", mode)
	for _, part in parts(thing) do
		part.LocalTransparencyModifier = if mode == "gone" then 1 else 0
		local prompt = part:FindFirstChildOfClass("ProximityPrompt")
		if prompt then
			prompt.Enabled = mode ~= "gone"
		end
	end
	local glow = thing:FindFirstChild("ScanGlow")
	if mode == "scan" and not glow then
		local one = Instance.new("Highlight")
		one.Name = "ScanGlow"
		one.FillColor = Color3.fromHex(S.cfg.light)
		one.OutlineColor = Color3.fromHex(S.cfg.light)
		one.FillTransparency = 0.45
		one.DepthMode = Enum.HighlightDepthMode.Occluded
		one.Parent = thing
	elseif mode ~= "scan" and glow then
		glow:Destroy()
	end
end
local function step()
	local root = S.kit:Body()
	local scan = player:GetAttribute("Scanning") == true
	local near = math.huge
	local shown = 0
	for _, thing in CollectionService:GetTagged("Clue") do
		local key = thing:GetAttribute("Clue") :: string
		local hidden = thing:GetAttribute("ClueHidden") == true
		local at = (thing :: any):GetPivot().Position
		local far = if root then (at - root.Position).Magnitude else math.huge
		if have[key] then
			paint(thing, "gone")
		elseif not hidden then
			paint(thing, "here")
		else
			if scan then
				near = math.min(near, far)
			end
			local visible = scan and far < S.cfg.reach * 0.45
			shown += if visible then 1 else 0
			paint(thing, if visible then "scan" else "gone")
		end
	end
	S.Shown = shown
	if root and scan then
		local lamp = light
		if not lamp or lamp.Parent ~= root then
			lamp = Instance.new("PointLight")
			lamp.Color = Color3.fromHex(S.cfg.light)
			lamp.Range, lamp.Brightness = 16, 1.4
			lamp.Parent = root
			light = lamp
		end
		local gap = S.rules.beep(near, S.cfg.reach)
		if gap and os.clock() >= nextBeep then
			nextBeep = os.clock() + gap
			S.Beeps += 1
			if S.feel then
				S.feel:Note(math.floor(18 - gap * 10), 0.25)
			end
			if slot then
				slot:Count(tostring(math.ceil(near)))
			end
		end
	elseif light then
		light:Destroy()
		light = nil
	end
	local want = S.cfg.scanner or player:GetAttribute("Scanner") == true
	if want and not slot then
		slot = S.bar:Slot({ id = "Scanner", name = S.cfg.scan, icon = "glass", order = 9, use = function(down: boolean)
			if down then
				S.net:Request("scan", { on = player:GetAttribute("Scanning") ~= true })
			end
		end })
	elseif not want and slot then
		slot:Remove()
		slot = nil
	end
	if slot then
		slot:Light(scan)
		if not scan then
			slot:Count("")
		end
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["story/clues"]
	S.kit = ctx.systems["core/kit"]
	S.net = ctx.systems["core/net"]
	S.bar = ctx.systems["ui/toolbar"]
	S.feel = ctx.systems["fx/feel"]
	S.Shown, S.Beeps = 0, 0
	S.net.Message:Connect(function(topic: string, d: any)
		if topic == "clues" then
			have = {}
			for _, key in d.have do
				have[key] = true
			end
		end
	end)
end
function S:Start()
	local beat = 0
	RunService.Heartbeat:Connect(function(dt)
		beat += dt
		if beat > 0.1 then
			beat = 0
			step()
		end
	end)
end
return S
