--!strict
-- Orders on the bar, the mark where they go, and the shots of far ones.
local player = game:GetService("Players").LocalPlayer
local S = {} :: any
local slots: { [string]: any } = {}
S.Shots = 0
local function order(key: string, at: Vector3?)
	local root = S.kit:Body()
	local to = at or (if root then root.Position else Vector3.zero)
	S.net:Ask("squad", { order = key, x = to.X, y = to.Y, z = to.Z }, function(ok)
		S.style:Act(if ok then "good" else "deny")
		if ok and at then
			-- A ring where they were sent, it closes and is gone.
			local ring = S.kit:Part("Mark", Vector3.new(0.2, 7, 7), CFrame.new(at + Vector3.new(0, 0.2, 0)) * CFrame.Angles(0, 0, math.pi / 2), S.style.colors.accent)
			ring.Shape = Enum.PartType.Cylinder
			ring.Material = Enum.Material.Neon
			ring.Transparency = 0.4
			task.spawn(function()
				for i = 1, 10 do
					task.wait(0.05)
					ring.Size = Vector3.new(0.2, 7 - i * 0.6, 7 - i * 0.6)
				end
				ring:Destroy()
			end)
		end
	end)
end
local function light()
	for key, slot in slots do
		slot:Light(player:GetAttribute("SquadOrder") == key)
	end
end
-- Orders are only there for somebody who has an army.
local function bar()
	local has = ((player:GetAttribute("SquadSize") or 0) :: number) > 0
	if has == (next(slots) ~= nil) then
		return
	end
	if not has then
		for key, slot in table.clone(slots) do
			slot:Remove()
			slots[key] = nil
		end
		return
	end
	for i, one in { { "follow", "person" }, { "attack", "sword" }, { "go", "flag" } } do
		local key = one[1]
		slots[key] = S.bar:Slot({
			id = "Squad" .. key,
			name = S.cfg[key],
			icon = one[2],
			order = 40 + i,
			use = function(down: boolean)
				if down then
					order(key, if key == "go" then (S.kit:Aim(350)) else nil)
				end
			end,
		})
	end
	light()
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.kit = ctx.systems["core/kit"]
	S.net = ctx.systems["core/net"]
	S.bar = ctx.systems["ui/toolbar"]
	S.style = ctx.systems["ui/style"]
	S.feel = ctx.systems["fx/feel"]
	S.net.Message:Connect(function(topic: string, d: any)
		if topic == "squadshot" then
			local way: Vector3 = d.to - d.from
			if way.Magnitude < 0.5 then
				return
			end
			S.Shots += 1
			local line = S.kit:Part("Shot", Vector3.new(0.16, 0.16, way.Magnitude), CFrame.lookAt(d.from + way / 2, d.to), Color3.fromHex(d.color))
			line.Material = Enum.Material.Neon
			task.delay(0.08, function()
				line:Destroy()
			end)
			if S.feel then
				S.feel:Press(d.from, { kind = "click", body = "thud", note = 6, volume = 0.4 })
			end
		end
	end)
end
function S:Start()
	player:GetAttributeChangedSignal("SquadSize"):Connect(bar)
	player:GetAttributeChangedSignal("SquadOrder"):Connect(light)
	bar()
end
return S
