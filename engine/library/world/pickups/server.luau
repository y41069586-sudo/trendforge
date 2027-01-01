--!strict
-- Things that lie around. The server knows where each one is and who touches it.
local CollectionService = game:GetService("CollectionService")
local Players = game:GetService("Players")
local S = {} :: any
type Thing = { id: string, key: string, kind: any, at: Vector3, model: Model, gone: boolean, back: number, taken: { [Player]: number }, owner: Player?, ends: number?, once: boolean }
local all: { [string]: Thing } = {}
local kinds: { [string]: any } = {}
local reach: { [Player]: { [string]: number } } = {}
local runs: { [Player]: { n: number, last: number } } = {}
local made = 0
local dice = Random.new()
local function put(key: string, at: Vector3, once: boolean): Thing
	local kind = assert(kinds[key], "There is nothing to pick up called " .. key)
	made += 1
	local id = "c" .. made
	local model = S.kit:Make(kind.model, CFrame.new(at), kind.scale, false, S.folder)
	model.Name = "Pick_" .. key
	for name, value in { Pick = id, Key = key, Home = at } :: { [string]: any } do
		model:SetAttribute(name, value)
	end
	local thing: Thing = { id = id, key = key, kind = kind, at = at, model = model, gone = false, back = 0, taken = {}, once = once }
	all[id] = thing
	CollectionService:AddTag(model, "RisebrickPickup")
	return thing
end
local function away(thing: Thing)
	all[thing.id] = nil
	thing.model:Destroy()
end
--- A magnet or a longer arm: factor on the reach of a player under the name of its source, nil ends it.
function S:Reach(p: Player, source: string, factor: number?)
	local mine = reach[p] or {}
	reach[p] = mine
	mine[source] = factor :: any
end
local function far(p: Player): number
	local r = S.cfg.reach
	for _, factor in reach[p] or {} do
		r *= factor
	end
	return math.min(r, 120)
end
--- Lets something fall out of a thing, a chest or an enemy. With an owner only that player can have it.
function S:Drop(key: string, at: Vector3, options: any?): Thing
	local o = options or {}
	local ground = S.kit:Ground(at)
	local a, r = dice:NextNumber() * math.pi * 2, 1 + dice:NextNumber() * 2.5
	local thing = put(key, ground + Vector3.new(math.cos(a) * r, 1.5, math.sin(a) * r), true)
	thing.owner = o.owner
	thing.ends = os.clock() + (o.seconds or S.cfg.stay)
	thing.model:SetAttribute("From", at)
	if o.owner then
		thing.model:SetAttribute("Owner", (o.owner :: Player).UserId)
	end
	return thing
end
--- A whole field, with the fields of the settings or at = CFrame in place of a spot. :Remove() takes it away.
function S:Put(field: any): any
	local home: CFrame = field.at or S.kit:Spot(field.spot)
	local list: { Thing } = {}
	local mix = field.mix
	assert(#mix > 0, "A field of things to pick up needs a mix")
	for i = 1, field.count do
		local one = S.pick(mix, function(m: any): number
			return m.weight or 1
		end, dice:NextNumber())
		local off = S.rules.place(field.form or "scatter", i, field.count, field.radius or 0, field.turn or 0, function()
			return dice:NextNumber()
		end)
		local at = home.Position + home.Rotation * (off * Vector3.new(1, 0, 1))
		-- Lies on what is there, a field of a made level may hang in the air.
		local ground = if field.at then at else S.kit:Ground(at)
		if one then
			table.insert(list, put(one.key, ground + Vector3.new(0, off.Y + (field.height or 1.5), 0), false))
		end
	end
	return {
		list = list,
		Remove = function()
			for _, thing in list do
				if all[thing.id] then
					away(thing)
				end
			end
			table.clear(list)
		end,
	}
end
--- Everything that lies there now.
function S:List(): { any }
	local out = {}
	for _, thing in all do
		if not thing.gone then
			table.insert(out, thing)
		end
	end
	return out
end
--- Takes away all that was dropped.
function S:Clear()
	for _, thing in table.clone(all) do
		if thing.once then
			away(thing)
		end
	end
end
local function take(p: Player, thing: Thing)
	local now = os.clock()
	local run = runs[p] or { n = 0, last = -100 }
	runs[p] = run
	run.n, run.last = S.rules.streak(run.n, run.last, now, S.cfg.hold), now
	local kind = thing.kind
	if kind.own then
		thing.taken[p] = if kind.back > 0 then now + kind.back else math.huge
	elseif thing.once then
		away(thing)
	else
		thing.gone, thing.back = true, if kind.back > 0 then now + kind.back else math.huge
		thing.model:SetAttribute("Gone", true)
	end
	local more = S.rules.factor(run.n, S.cfg.streak, S.cfg.most)
	local rest = {}
	for _, prize in kind.gives do
		if prize.kind == "coins" then
			S.money:Earn(p, if prize.key == "" then "Coins" else prize.key, math.max(1, math.round(prize.amount * more)))
		else
			table.insert(rest, prize)
		end
	end
	if #rest > 0 then
		S.prizes:Give(p, rest, false)
	end
	S.net:Send(p, "picked", { id = thing.id, key = thing.key, at = thing.at, n = run.n, back = if kind.own and kind.back > 0 then kind.back else nil, own = kind.own })
	S.rewards:Count(p, "Pickups", 1)
	S.Taken:Fire(p, thing.key, thing.at, run.n)
end
local function look()
	local now = os.clock()
	for _, thing in all do
		if thing.gone and now >= thing.back then
			thing.gone = false
			thing.model:SetAttribute("Gone", nil)
		elseif thing.ends and now >= thing.ends then
			away(thing)
		end
	end
	for _, p in Players:GetPlayers() do
		local root = S.kit:Body(p)
		if not root then
			continue
		end
		local r, at = far(p), root.Position
		for _, thing in all do
			if thing.gone or (thing.owner and thing.owner ~= p) or now < (thing.taken[p] or 0) then
				continue
			end
			local way = thing.at - at
			if math.abs(way.X) <= r and math.abs(way.Z) <= r and way.Magnitude <= r then
				take(p, thing)
			end
		end
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["world/pickups"]
	S.pick = ctx.shared["core/kit"].pick
	S.kit = ctx.systems["core/kit"]
	S.net = ctx.systems["core/net"]
	S.money = ctx.systems["economy/currency"]
	S.prizes = ctx.systems["economy/prizes"]
	S.rewards = ctx.systems["economy/rewards"]
	S.Taken = ctx.shared["core/signal"].new()
	S.folder = Instance.new("Folder")
	S.folder.Name = "Pickups"
	S.folder.Parent = workspace
	for _, kind in cfg.kinds do
		kinds[kind.key] = kind
	end
	S.rewards:Track("Pickups")
	Players.PlayerRemoving:Connect(function(p)
		reach[p], runs[p] = nil, nil
		for _, thing in all do
			thing.taken[p] = nil
		end
	end)
end
function S:Start()
	for _, field in S.cfg.fields do
		S:Put(field)
	end
	S.kit:Every(0.1, look)
end
return S
