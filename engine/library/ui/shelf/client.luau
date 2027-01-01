--!strict
local S = {} :: any
local windows: { [string]: any } = {}
local function press(id: string, row: string, act: string, node: any)
	S.net:Ask("shelf", { id = id, row = row, act = act }, function(ok)
		S.style:Act(if ok then "good" else "deny", node)
		if not ok and node.Parent then
			S.style:Shake(node)
		end
	end)
end
local function fill(w: any, body: ScrollingFrame)
	local dock, style = S.dock, S.style
	dock:List(body)
	if #w.rows == 0 then
		dock:Row(body, { order = 1, title = style:Words("Nothing here yet"), about = w.empty, icon = w.icon, side = 20 })
	end
	for i, row in w.rows do
		local acts = row.acts or {}
		local line = dock:Row(body, { order = i * 10, title = row.title, about = row.about or "", icon = row.icon, color = if row.color then Color3.fromHex(row.color) else nil, side = if #acts == 0 then 20 else nil })
		line.Name = "Row_" .. row.key
		local function add(to: any, act: any)
			local b: TextButton
			b = dock:Act(to, style:Words(act.text), act.main ~= false, function()
				if not act.off then
					press(w.id, row.key, act.key, b)
				end
			end)
			b.Name = "Act_" .. act.key
			b.Active = not act.off
		end
		if acts[1] then
			add(line, acts[1])
		end
		if #acts > 1 then
			local touch = Instance.new("TextButton")
			touch.Name = "More"
			touch.Text = ""
			touch.BackgroundTransparency = 1
			touch.Size = UDim2.new(1, -146, 1, 0)
			touch.Activated:Connect(function()
				w.shown = if w.shown == row.key then nil else row.key
				w.window:Refresh()
			end)
			touch.Parent = line
			for k = 2, if w.shown == row.key then #acts else 1 do
				add(dock:Row(body, { order = i * 10 + k, title = style:Words(acts[k].title or acts[k].text), about = acts[k].about or "", icon = acts[k].icon }), acts[k])
			end
		end
	end
end
function S:Init(_cfg: any, ctx: any)
	S.net = ctx.systems["core/net"]
	S.dock = ctx.systems["ui/dock"]
	S.style = ctx.systems["ui/style"]
	S.net.Message:Connect(function(topic: string, d: any)
		if topic == "shelves" then
			for _, one in d.list do
				if not windows[one.id] then
					one.rows = {}
					windows[one.id] = one
					one.window = S.dock:Window({ id = one.id, label = one.label, icon = one.icon, title = one.title, order = one.order, high = one.high, fill = function(body: ScrollingFrame)
						fill(one, body)
					end })
				end
			end
		elseif topic == "shelf" and windows[d.id] then
			local one = windows[d.id]
			one.rows = d.rows
			one.window:Refresh()
			one.window:Badge(d.badge)
		elseif topic == "shelfopen" and windows[d.id] then
			windows[d.id].window:Open()
		end
	end)
end
function S:Start()
	S.net:Request("shelves", {})
end
return S
