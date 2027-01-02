--!strict
local S = {} :: any
local window: any = nil
local mine: any = { items = {}, jobs = {} }
local ahead = 0
local at = ""
local function ask(topic: string, key: string, b: TextButton)
	S.net:Ask(topic, { key = key }, function(ok)
		if not ok then
			S.style:Act("deny", b)
			S.style:Shake(b)
		end
	end)
end
local function fill(body: ScrollingFrame)
	local dock = S.dock
	dock:List(body)
	local now = os.time() + ahead
	local n = 0
	for i, r in S.cfg.recipes do
		if at ~= "" and r.station ~= at then
			continue
		end
		n += 1
		local parts = {}
		local all = true
		for _, need in r.needs do
			local have = mine.items[need.item] or 0
			all = all and have >= need.amount
			table.insert(parts, `{S.look(S.looks, { kind = "item", key = need.item }).name} {have}/{need.amount}`)
		end
		if r.coins > 0 then
			table.insert(parts, `{S.short(r.coins)} {S.style:Words("coins")}`)
		end
		local face = S.look(S.looks, r.gives)
		local job = mine.jobs[r.key]
		local about = if job and job > now then `{S.style:Words("Ready in")} {S.clock(job - now)}` elseif job then S.style:Words("Ready") else table.concat(parts, ", ")
		local row = dock:Row(body, { order = i, title = r.name, about = about, icon = if r.icon ~= "" then r.icon else face.icon, color = Color3.fromHex(face.color) })
		if r.station ~= "" and at ~= r.station then
			-- Made at a place: the line says where instead of refusing later.
			for _, st in S.cfg.stations do
				if st.key == r.station then
					dock:Act(row, st.name, false, function()
						S.style:Shake(row)
					end)
				end
			end
		elseif not job or job <= now then
			local b: TextButton
			b = dock:Act(row, S.style:Words(if job then "Take it" else "Make"), if job then true else all, function()
				ask(if job then "craftdone" else "craft", r.key, b)
			end)
		end
	end
	if n == 0 then
		dock:Row(body, { order = 1, title = S.style:Words("Nothing to make here"), about = "", icon = "gear", side = 20 })
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.net = ctx.systems["core/net"]
	S.dock = ctx.systems["ui/dock"]
	S.style = ctx.systems["ui/style"]
	S.look = ctx.shared["economy/prizes"].look
	S.looks = ctx.systems["economy/prizes"].cfg.looks
	S.clock = ctx.shared["core/kit"].clock
	local hud = ctx.shared["ui/hud"]
	S.short = if hud and hud.short then hud.short else tostring
	S.net.Message:Connect(function(topic: string, d: any)
		if topic == "crafts" then
			mine, ahead = d, d.now - os.time()
			if window then
				window:Refresh()
			end
		elseif topic == "station" and window then
			at = d.key
			window:Open()
			at = ""
		end
	end)
end
function S:Start()
	window = S.dock:Window({ id = "Crafting", label = S.cfg.label, title = S.cfg.label, icon = "gear", order = 5, high = 460, fill = fill })
	local told = false
	while true do
		task.wait(1)
		if window.frame and not told then
			S.net:Request("craftlook", {})
		end
		told = window.frame ~= nil
		if window.frame and next(mine.jobs) then
			window:Refresh()
		end
	end
end
return S
