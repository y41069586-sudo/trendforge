--!strict
-- Windows with rows and buttons, told from the server: no screen code needed.
local Players = game:GetService("Players")
local S = {} :: any
type Window = { id: string, options: { [string]: any }, answer: (Player, string, string) -> any, rows: { [Player]: any } }
local windows: { [string]: Window } = {}
local here: { [Player]: boolean } = {}
local function tell(p: Player, one: Window)
	if here[p] then
		local mark = one.options.badge :: any
		local text: string? = nil
		if mark then
			text = (mark :: (Player) -> string?)(p)
		end
		S.net:Send(p, "shelf", { id = one.id, rows = one.rows[p] or {}, badge = text })
	end
end
--- A window with a button of its own. options: label, icon, title, order, high, empty
--- (words when nothing is in it), badge(player) for a mark on the button.
--- answer(player, row, button) is called for a button and returns true when it was done.
function S:Window(id: string, options: any, answer: (Player, string, string) -> any)
	windows[id] = { id = id, options = options, answer = answer, rows = {} }
	for p in here do
		S:Greet(p)
	end
end
--- What somebody sees in a window: rows {key, title, about, icon, color, acts = {{key, text, main, off}}}.
--- The first button stands on the row, the others come when the row is touched.
function S:Fill(p: Player, id: string, rows: { any })
	local one = windows[id]
	one.rows[p] = rows
	tell(p, one)
end
--- Opens a window for somebody, like at a stand in the world.
function S:Open(p: Player, id: string)
	S.net:Send(p, "shelfopen", { id = id })
end
function S:Greet(p: Player)
	local list = {}
	for id, one in windows do
		local o = one.options
		table.insert(list, { id = id, label = o.label, icon = o.icon, title = o.title or o.label, order = o.order or 20, high = o.high or 420, empty = o.empty or "" })
	end
	S.net:Send(p, "shelves", { list = list })
	for _, one in windows do
		tell(p, one)
	end
end
function S:Init(_cfg: any, ctx: any)
	S.net = ctx.systems["core/net"]
	S.net:Bind("shelves", {}, function(p: Player)
		here[p] = true
		S:Greet(p)
		return true
	end, true)
	S.net:Bind("shelf", { id = { kind = "string", max = 30 }, row = { kind = "string", max = 60 }, act = { kind = "string", max = 30 } }, function(p: Player, d: any)
		local one = windows[d.id]
		for _, row in if one then one.rows[p] or {} else {} do
			if row.key == d.row then
				for _, act in row.acts or {} do
					if act.key == d.act and not act.off then
						return one.answer(p, d.row, d.act) == true
					end
				end
			end
		end
		return false
	end, true)
	Players.PlayerRemoving:Connect(function(p)
		here[p] = nil
		for _, one in windows do
			one.rows[p] = nil
		end
	end)
end
return S
