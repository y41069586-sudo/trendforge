--!strict
local player = game:GetService("Players").LocalPlayer
local S = {} :: any
local cards: { [string]: any } = {}
local gui: ScreenGui? = nil
local shown = ""
local function close()
	if gui then
		gui:Destroy()
		gui = nil
	end
	shown = ""
end
local function open(d: any)
	local key = table.concat(d.offer, ",")
	if key == shown then
		return
	end
	close()
	shown = key
	local dock, style = S.dock, S.style
	local new = Instance.new("ScreenGui")
	new.Name = "Cards"
	new.ResetOnSpawn = false
	new.DisplayOrder = 40
	local camera = workspace.CurrentCamera
	local size = if camera then camera.ViewportSize else Vector2.new(1280, 720)
	local n = #d.offer
	local wide = math.min(190, (size.X - 40) / n - 12)
	local high = math.min(270, size.Y - 130)
	local head = dock:Label(new, "title", S.cfg.title, UDim2.new(1, 0, 0, 34), UDim2.new(0, 0, 0.5, -high / 2 - 44), 30)
	head.Name = "Title"
	for i, name in d.offer do
		local card = cards[name]
		local b = Instance.new("TextButton")
		b.Name = "Card" .. i
		b.Text = ""
		b.AnchorPoint = Vector2.new(0.5, 0.5)
		b.Position = UDim2.new(0.5, (i - (n + 1) / 2) * (wide + 12), 0.5, 0)
		b.Size = UDim2.fromOffset(wide, high)
		style:Button(b, false, Color3.fromHex(card.color))
		local face: any = (b :: any):FindFirstChild("Face") or b
		local view = S.icons:Make(face, card.icon, {})
		view.Size = UDim2.fromOffset(96, 96)
		view.Position = UDim2.new(0.5, -48, 0, 14)
		dock:Label(face, "title", card.name, UDim2.new(1, -16, 0, 44), UDim2.fromOffset(8, 114), 21)
		dock:Label(face, "body", card.about, UDim2.new(1, -20, 1, -190), UDim2.fromOffset(10, 160), 17)
		local have = d.have[name]
		if have then
			dock:Label(face, "soft", `{S.style:Words("You have")} {have}`, UDim2.new(1, -16, 0, 20), UDim2.new(0, 8, 1, -28), 15)
		end
		b.Activated:Connect(function()
			S.net:Request("runcard", { key = name })
		end)
		b.Parent = new
		style:Pop(b, 0.7)
	end
	new.Parent = player:WaitForChild("PlayerGui")
	gui = new
	style:Act("open", head)
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.net = ctx.systems["core/net"]
	S.dock = ctx.systems["ui/dock"]
	S.style = ctx.systems["ui/style"]
	S.icons = ctx.systems["ui/icon"]
	S.notify = ctx.systems["ui/notify"]
	for _, card in cfg.cards do
		cards[card.key] = card
	end
	S.net.Message:Connect(function(topic, d)
		if topic == "run" then
			if #(d :: any).offer > 0 then
				open(d :: any)
			else
				close()
			end
		elseif topic == "runend" and S.notify then
			S.notify:Show(`{if d.won then cfg.won else cfg.over} {d.score}, {cfg.best} {d.best}`, "chapter")
		end
	end)
end
return S
