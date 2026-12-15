--!strict
local S = {} :: any
local keys: { [Player]: any } = {}
local doors: { [string]: any } = {}
local levers: { [string]: boolean } = {}
local last: { [Player]: number } = {}
function S:Give(p: Player, key: string)
	keys[p] = keys[p] or {}
	keys[p][key] = true
end
function S:Lever(part: BasePart, name: string)
	S.zones:Prompt(part, "Activate", function()
		levers[name] = true
	end, S.range, 0)
end
function S:Try(p: Player, id: string, code: string): boolean
	local d = doors[id]
	if not d or not S.zones:Near(p, d.part, S.range) or os.clock() < (last[p] or 0) then
		return false
	end
	last[p] = os.clock() + S.cooldown
	if not S.rules.unlock(d, keys[p] or {}, levers, code) then
		return false
	end
	d.part.CanCollide = false
	d.part.CanQuery = false
	d.part.Transparency = 1
	d.prompt.Enabled = false
	S.Opened:Fire(id, p)
	return true
end
function S:Register(id: string, part: BasePart, lock: any)
	assert(not doors[id], "duplicate door")
	local d: any = table.clone(lock)
	d.part = part
	d.alpha = part.Transparency
	d.query = part.CanQuery
	d.prompt = S.zones:Prompt(part, "Open", function(p)
		S:Try(p, id, "")
	end, S.range, 0)
	doors[id] = d
end
function S:Close(id: string)
	local d = doors[id]
	d.open = false
	d.part.CanQuery = d.query
	d.part.CanCollide = true
	d.part.Transparency = d.alpha
	d.prompt.Enabled = true
end
function S:Init(cfg: any, ctx: any)
	S.zones = ctx.systems["world/triggers"]
	S.range = cfg.range
	S.cooldown = cfg.cooldown
	S.rules = ctx.shared["world/doors"]
	S.Opened = ctx.shared["core/signal"].new()
	game:GetService("Players").PlayerRemoving:Connect(function(p)
		keys[p] = nil
		last[p] = nil
	end)
	ctx.systems["core/net"]:Bind(
		"unlock",
		{ id = { kind = "string", max = 60 }, code = { kind = "string", max = 16 } },
		function(p, data)
			return S:Try(p, data.id, data.code)
		end
	)
end
return S
