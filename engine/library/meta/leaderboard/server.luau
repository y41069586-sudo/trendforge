--!strict
local S = {} :: any
local Players = game:GetService("Players")
local board: TextLabel?
local names: { [number]: string } = {}
local sent: { [Player]: number } = {}
local saved: { any } = {}
-- Roblox name for a UserId, cached for the server's lifetime; nothing is saved.
local function name(id: number): string?
	if names[id] then
		return names[id]
	end
	local online = Players:GetPlayerByUserId(id)
	if online then
		names[id] = online.DisplayName
		return names[id]
	end
	local ok, found = pcall(function()
		return Players:GetNameFromUserIdAsync(id)
	end)
	if ok and type(found) == "string" then
		names[id] = found
		return found
	end
	return nil
end
local function letters(parent: Instance, role: string): TextLabel
	local label = Instance.new("TextLabel")
	label.Name = role
	label.BackgroundTransparency = 1
	label.TextColor3 = Color3.fromRGB(250, 247, 240)
	label.Text = S.cfg.title
	label.Parent = parent
	S.style:Sign(label)
	return label
end
function S:Board(part: BasePart)
	-- On the face of a real board letters lie flat, a bare part gets a sign above it.
	local flat = part.Size.X > 4 and part.Size.Y > 3
	local gui: any
	if flat then
		gui = Instance.new("SurfaceGui")
		gui.Face = Enum.NormalId.Front
		gui.SizingMode = Enum.SurfaceGuiSizingMode.PixelsPerStud
		gui.PixelsPerStud = 40
		gui.LightInfluence = 0.3
	else
		gui = Instance.new("BillboardGui")
		gui.Size = UDim2.fromOffset(210, 240)
	end
	gui.Name = "Scores"
	gui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
	local label = letters(gui, "Lines")
	label.Size = UDim2.fromScale(0.9, 0.9)
	label.Position = UDim2.fromScale(0.05, 0.05)
	label.TextScaled = true
	if not flat then
		label.BackgroundTransparency = 0
		label.BackgroundColor3 = Color3.fromRGB(16, 19, 23)
	end
	gui.Parent = part
	board = label
end
function S:Submit(p: Player, score: number)
	return S.save:Best(p, score)
end
local function value(p: Player): number
	return if S.cfg.stat ~= "" and S.rewards then math.floor(S.rewards:Value(p, S.cfg.stat)) else 0
end
-- What stands on the board: saved bests of everybody, or who is here right now.
function S:Rows(): { any }
	local here = {}
	for _, p in Players:GetPlayers() do
		table.insert(here, { key = "u:" .. p.UserId, value = value(p) })
	end
	return if #saved > 0 then saved else S.rules.order(here, S.cfg.rows)
end
local function draw()
	local label = board
	if not label then
		return
	end
	local rows = S:Rows()
	local shown: { [number]: string } = {}
	if S.cfg.showNames ~= false then
		for i, row in rows do
			local id = S.rules.userId(tostring(row.key))
			local n = id and name(id)
			if n then
				shown[i] = n
			end
		end
	end
	label.Text = if #rows > 0 then S.rules.lines(rows, shown, S.cfg.title, S.short) else S.cfg.title .. "\nBe the first one here"
end
-- The player list of Roblox shows every number in a folder of this name.
local function columns(p: Player)
	if #S.cfg.list == 0 then
		return
	end
	local folder = Instance.new("Folder")
	folder.Name = "leaderstats"
	for _, column in S.cfg.list do
		local v = Instance.new("NumberValue")
		v.Name = column.name
		local function show()
			v.Value = math.floor(tonumber(p:GetAttribute(column.attribute)) or 0)
		end
		p:GetAttributeChangedSignal(column.attribute):Connect(show)
		show()
		v.Parent = folder
	end
	folder.Parent = p
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.save = ctx.systems["core/save"]
	S.style = ctx.systems["ui/style"]
	S.rewards = ctx.systems["economy/rewards"]
	S.rules = ctx.shared["meta/leaderboard"]
	local hud = ctx.shared["ui/hud"]
	S.short = if hud then hud.short else tostring
	if S.rewards and cfg.stat ~= "" then
		S.rewards:Track(cfg.stat)
	end
	Players.PlayerAdded:Connect(columns)
	for _, p in Players:GetPlayers() do
		columns(p)
	end
	Players.PlayerRemoving:Connect(function(p)
		sent[p] = nil
	end)
end
function S:Start()
	local map = workspace:FindFirstChild("Map")
	local face = map and map:FindFirstChild("Board_P0", true)
	if face and face:IsA("BasePart") and not board then
		S:Board(face)
	end
	-- The store is asked soon after the start and then rarely, every request counts.
	-- Until somebody is saved the board follows those who are here.
	local due = 4
	while true do
		local pause = if #saved > 0 then due else math.min(due, 5)
		task.wait(pause)
		due -= pause
		if due <= 0 then
			due = S.cfg.interval
			for _, p in Players:GetPlayers() do
				local now = value(p)
				if now > (sent[p] or 0) and S:Submit(p, now) then
					sent[p] = now
				end
			end
			saved = S.save:Ranks(S.cfg.rows) or saved
		end
		draw()
	end
end
return S
