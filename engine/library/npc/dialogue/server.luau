--!strict
local S = {} :: any
local flags: { [Player]: any } = {}
local sessions: { [Player]: any } = {}
local function show(p: Player, s: any)
	local labels = {}
	local node = s.nodes[s.at]
	if node then
		for _, c in S.rules.options(node, s.flags) do
			table.insert(labels, c.label)
		end
		s.expires = os.clock() + S.timeout
	else
		sessions[p] = nil
	end
	S.net:Send(p, "line", { text = if node then node.text else "", labels = labels })
end
function S:Begin(p: Player, nodes: any, start: string)
	assert(nodes[start], "missing start")
	flags[p] = flags[p] or {}
	local s = { nodes = nodes, at = start, flags = flags[p] }
	sessions[p] = s
	show(p, s)
end
function S:Flag(p: Player, key: string)
	return flags[p] and flags[p][key] == true
end
function S:Init(cfg: any, ctx: any)
	S.net = ctx.systems["core/net"]
	S.timeout = cfg.timeout
	S.rules = ctx.shared["npc/dialogue"]
	S.Chosen = ctx.shared["core/signal"].new()
	game:GetService("Players").PlayerRemoving:Connect(function(p)
		flags[p] = nil
		sessions[p] = nil
	end)
	S.net:Bind("choice", { index = { kind = "integer", min = 1, max = 10 } }, function(p, data)
		local s = sessions[p]
		if not s then
			return false
		end
		local ok, flag = S.rules.choose(s, data.index, os.clock())
		if ok then
			show(p, s)
			S.Chosen:Fire(p, flag)
		end
		return ok
	end)
end
return S
