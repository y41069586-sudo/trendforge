--!strict
-- Trees, ores, crates, vases: hit until they break, then they give something.
local S = {} :: any
type Thing = { model: Model, kind: any, home: CFrame, scale: number, last: number, by: { [Player]: number } }
local things: { [Model]: Thing } = {}
local kinds: { [string]: any } = {}
local tools: { [string]: any } = {}
local hand: { [Player]: string } = {}
local swung: { [Player]: number } = {}
local dice = Random.new()
function S:Tool(p: Player): any
	return tools[hand[p] or ""]
end
local function tell(p: Player)
	local d = S.save:Get(p)
	S.net:Send(p, "tools", { own = d and d.tools or {}, on = hand[p] or "" })
end
local function look(p: Player)
	local tool = S:Tool(p)
	if p:GetAttribute("ToolOut") and tool and tool.model ~= "" then
		S.kit:Grip(p, tool.model)
	elseif p:GetAttribute("ToolOut") == nil and p.Character and p.Character:FindFirstChild("Grip") and p:GetAttribute("ToolWas") then
		S.kit:Grip(p, nil)
	end
	p:SetAttribute("ToolWas", p:GetAttribute("ToolOut"))
end
--- Puts a breakable thing into the world. It grows back where it stood.
function S:Add(key: string, at: CFrame, scale: number?): Model
	local kind = kinds[key]
	assert(kind, "There is no breakable " .. key)
	local size = (scale or 1) * kind.scale
	local model = S.kit:Make(kind.model, at, size, kind.solid)
	model.Name = "Break_" .. key
	local thing: Thing = { model = model, kind = kind, home = at, scale = size, last = 0, by = {} }
	things[model] = thing
	S.targets:Add(model, { health = kind.health, team = "wild", name = kind.name })
	return model
end
local function broken(thing: Thing)
	local kind = thing.kind
	local all = 0
	for _, n in thing.by do
		all += n
	end
	for p, n in thing.by do
		-- Everybody who did a real part of the work gets the whole prize.
		if p.Parent and n >= all * 0.2 then
			if #kind.gives > 0 then
				S.prizes:Give(p, kind.gives, false)
			end
			if kind.loot ~= "" and S.loot then
				S.loot:Roll(p, kind.loot, kind.name)
			end
			S.rewards:Count(p, "Broken", 1)
			S.Broke:Fire(p, kind.key, thing.model)
		end
	end
	thing.by = {}
	local at = thing.model:GetPivot()
	S.net:Send("all", "broke", { at = at.Position, key = kind.key, size = thing.model:GetExtentsSize() })
	thing.model.Parent = nil
	if kind.back <= 0 then
		things[thing.model] = nil
		thing.model:Destroy()
		return
	end
	task.delay(kind.back * dice:NextNumber(0.85, 1.15), function()
		thing.model:PivotTo(thing.home)
		thing.model:SetAttribute("Cracks", nil)
		thing.model.Parent = S.kit.folder
		S.targets:Restore(thing.model)
	end)
end
--- One swing with the tool in the hand. True when something was hit.
function S:Swing(p: Player): boolean
	local tool, root = S:Tool(p), S.kit:Body(p)
	if not tool or not root or os.clock() < (swung[p] or 0) - 0.05 then
		return false
	end
	swung[p] = os.clock() + tool.rest
	S.motion:Play(p, "smash")
	local ahead = root.Position + root.CFrame.LookVector * tool.reach * 0.5
	local best: Thing?, far = nil, tool.reach
	for model, thing in things do
		if model.Parent and (model:GetAttribute("Health") :: number? or 0) > 0 then
			local size = model:GetExtentsSize()
			local d = ((model:GetPivot().Position - ahead) * Vector3.new(1, 0, 1)).Magnitude - math.max(size.X, size.Z) / 2
			if d < far and math.abs(model:GetPivot().Position.Y - root.Position.Y) < tool.reach + size.Y then
				best, far = thing, d
			end
		end
	end
	if not best then
		return false
	end
	local thing = best :: Thing
	local amount = S.rules.blow(tool.power, tool.tier, thing.kind.needs, 1)
	if amount <= 0 then
		S.kit:Say(p, S.cfg.weak)
		S.net:Send(p, "blunt", { at = thing.model:GetPivot().Position })
		return false
	end
	S.targets:Hurt(thing.model, amount, { by = p, kind = "tool" })
	return true
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["world/breakables"]
	S.pick = ctx.shared["core/kit"].pick
	S.net = ctx.systems["core/net"]
	S.kit = ctx.systems["core/kit"]
	S.save = ctx.systems["core/save"]
	S.money = ctx.systems["economy/currency"]
	S.targets = ctx.systems["core/targets"]
	S.prizes = ctx.systems["economy/prizes"]
	S.rewards = ctx.systems["economy/rewards"]
	S.motion = ctx.systems["player/motion"]
	S.loot = ctx.systems["economy/loot"]
	S.Broke = ctx.shared["core/signal"].new()
	for _, k in cfg.kinds do
		kinds[k.key] = k
	end
	for _, tool in cfg.tools do
		tools[tool.key] = tool
	end
	S.targets.Hurted:Connect(function(who: any, amount: number, by: any)
		local thing = things[who]
		if thing then
			if typeof(by) == "Instance" and (by :: any):IsA("Player") then
				thing.by[by] = (thing.by[by] or 0) + amount
			end
			who:SetAttribute("Cracks", S.rules.cracks(who:GetAttribute("Health") or 0, thing.kind.health))
			S.net:Send("all", "crack", { thing = who, at = who:GetPivot().Position, key = thing.kind.key })
		end
	end)
	S.targets.Fell:Connect(function(who: any)
		if things[who] then
			broken(things[who])
		end
	end)
	S.net:Bind("swing", {}, function(p: Player)
		return p:GetAttribute("ToolOut") == true and S:Swing(p)
	end, true)
	S.net:Bind("toolout", { on = { kind = "boolean" } }, function(p: Player, d: any)
		if not S:Tool(p) then
			return false
		end
		p:SetAttribute("ToolOut", if d.on then true else nil)
		look(p)
		return true
	end, true)
	S.net:Bind("tool", { key = { kind = "string", max = 24 } }, function(p: Player, d: any)
		local tool, have = tools[d.key], S.save:Get(p)
		if not tool or not have then
			return false
		end
		if tool.price > 0 and not (have.tools and have.tools[d.key]) and not S.money:Buy(p, "Coins", tool.price, function(draft: any): boolean
			draft.tools = draft.tools or {}
			draft.tools[d.key] = true
			return true
		end) then
			return false
		end
		hand[p] = d.key
		S.save:Update(p, function(draft: any): boolean
			draft.tool = d.key
			return true
		end)
		look(p)
		tell(p)
		return true
	end, true)
	S.save.Ready:Connect(function(p: Player)
		local d = S.save:Get(p)
		hand[p] = if d.tool and tools[d.tool] then d.tool else nil
		for _, tool in cfg.tools do
			hand[p] = hand[p] or (if tool.price <= 0 then tool.key else nil)
		end
		tell(p)
	end)
	game:GetService("Players").PlayerRemoving:Connect(function(p)
		hand[p], swung[p] = nil, nil
	end)
end
function S:Start()
	for _, field in S.cfg.fields do
		local middle = S.kit:Spot(field.spot)
		local all = {}
		for _, one in field.mix do
			table.insert(all, one)
		end
		for i = 1, field.count do
			local x, z = S.rules.place(i, field.count, field.radius)
			local one = S.pick(all, function(k: any): number
				return k.weight
			end, dice:NextNumber())
			local ground = S.kit:Ground((middle * CFrame.new(x, 0, z)).Position)
			S:Add(one.key, CFrame.new(ground) * CFrame.Angles(0, dice:NextNumber(0, math.pi * 2), 0), dice:NextNumber(0.88, 1.15))
		end
	end
	S.kit:Each(function(p: Player)
		p.CharacterAdded:Connect(function()
			p:SetAttribute("ToolOut", nil)
			p:SetAttribute("ToolWas", nil)
		end)
	end)
end
return S
