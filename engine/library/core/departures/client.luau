--!strict
-- What somebody sees who waits for a group: a board above each place, and a card
-- with the others, the number of seats, inviting friends and starting now.
local Players = game:GetService("Players")
local SocialService = game:GetService("SocialService")
local TweenService = game:GetService("TweenService")
local player = Players.LocalPlayer
local S = {} :: any
local boards: { any } = {}
local ui: any = {}
local asked = 0

function S:Invite()
	if os.clock() - asked < 1.5 then
		return
	end
	asked = os.clock()
	if player:GetAttribute("Boarding") then
		-- Whoever asks for company does not leave before anybody can answer.
		S.net:Ask("depart-wait", {}, function() end)
	end
	task.spawn(function()
		local ok, can = pcall(function()
			return SocialService:CanSendGameInviteAsync(player)
		end)
		if ok and can then
			pcall(function()
				local options = Instance.new("ExperienceInviteOptions")
				options.PromptMessage = S.cfg.inviteMessage
				SocialService:PromptGameInvite(player, options)
			end)
			S.Invited:Fire(true)
		else
			S.Invited:Fire(false)
			S:Tell("Invites are switched off for this account. A friend can also join you from your profile.")
		end
	end)
end
function S:Tell(text: string)
	ui.note.Text = text
	ui.note.Visible = text ~= ""
end
local function board(part: BasePart)
	local gui = Instance.new("BillboardGui")
	gui.Name = "Departure"
	gui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
	gui.Size = UDim2.fromScale(11, 3.4)
	gui.StudsOffsetWorldSpace = Vector3.new(0, S.cfg.boardHeight, 0)
	gui.MaxDistance = 120
	gui.LightInfluence = 0
	gui.Adornee = part
	local function label(name: string, role: string, y: number, high: number): TextLabel
		local l = Instance.new("TextLabel")
		l.Name = name
		l.BackgroundTransparency = 1
		l.Position, l.Size = UDim2.fromScale(0, y), UDim2.fromScale(1, high)
		l.TextScaled = true
		l.Text = ""
		S.style:Loose(l, role)
		l.Parent = gui
		return l
	end
	local row = { part = part, gui = gui, name = label("Name", "title", 0, 0.5), state = label("State", "body", 0.52, 0.4) }
	gui.Parent = part
	table.insert(boards, row)
	-- Gates that stand side by side get narrower boards, one never covers another.
	for _, one in boards do
		local wide = 11
		for _, other in boards do
			if other ~= one then
				local d = other.part.Position - one.part.Position
				wide = math.min(wide, math.max(4.5, Vector3.new(d.X, 0, d.Z).Magnitude * 0.92))
			end
		end
		one.gui.Size = UDim2.fromScale(wide, 3.4)
	end
end
local function build()
	local gui = Instance.new("ScreenGui")
	gui.Name = "Boarding"
	gui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
	gui.ResetOnSpawn = false
	gui.DisplayOrder = 8
	gui.ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets
	gui.Enabled = false
	local card = Instance.new("Frame")
	card.Name = "Card"
	card.AnchorPoint = Vector2.new(0.5, 0)
	card.Position = UDim2.new(0.5, 0, 0, 14)
	card.Size = UDim2.fromOffset(372, 196)
	S.style:Panel(card, "main")
	card.Parent = gui
	local fit = Instance.new("UIScale")
	fit.Parent = card
	local function text(name: string, role: string, size: number, x: number, y: number, wide: number, high: number): TextLabel
		local l = Instance.new("TextLabel")
		l.Name = name
		l.BackgroundTransparency = 1
		l.Position, l.Size = UDim2.fromOffset(x, y), UDim2.fromOffset(wide, high)
		l.TextXAlignment = Enum.TextXAlignment.Left
		l.TextTruncate = Enum.TextTruncate.AtEnd
		l.Text = ""
		S.style:Text(l, role)
		l.TextSize = size
		l.Parent = card
		return l
	end
	local title = text("Title", "title", 22, 16, 10, 236, 28)
	local clock = text("Clock", "value", 20, 256, 10, 100, 28)
	clock.TextXAlignment = Enum.TextXAlignment.Right
	local names = text("Names", "body", 16, 16, 40, 340, 22)
	local seats = text("Seats", "soft", 15, 16, 72, 60, 32)
	seats.Text = "Seats"
	local sizes = {}
	for i = 1, S.cfg.most do
		local b = Instance.new("TextButton")
		b.Name = "Size" .. i
		b.Position, b.Size = UDim2.fromOffset(66 + (i - 1) * 46, 70), UDim2.fromOffset(40, 36)
		b.Text = tostring(i)
		b.TextSize = 18
		S.style:Button(b, false)
		b.Parent = card
		b.Activated:Connect(function()
			S.net:Ask("depart-size", { size = i }, function(ok)
				if not ok then
					S.style:Shake(b)
				end
			end)
		end)
		sizes[i] = b
	end
	local invite = Instance.new("TextButton")
	invite.Name = "Invite"
	invite.Position, invite.Size = UDim2.fromOffset(16, 126), UDim2.fromOffset(164, 48)
	invite.Text = S.style:Words("Invite friends")
	invite.TextSize = 18
	S.style:Button(invite, false)
	invite.Parent = card
	invite.Activated:Connect(function()
		S:Invite()
	end)
	local go = Instance.new("TextButton")
	go.Name = "Go"
	go.Position, go.Size = UDim2.fromOffset(192, 126), UDim2.fromOffset(164, 48)
	go.Text = S.style:Words(S.cfg.goText)
	go.TextSize = 18
	go.Modal = true
	S.style:Button(go, true)
	go.Parent = card
	go.Activated:Connect(function()
		S.net:Ask("depart-now", {}, function(ok)
			if not ok then
				S.style:Shake(go)
			end
		end)
	end)
	local note = text("Note", "soft", 14, 0, 202, 372, 40)
	note.TextWrapped = true
	note.TextXAlignment = Enum.TextXAlignment.Center
	note.Visible = false
	gui.Parent = player:WaitForChild("PlayerGui")
	ui = { gui = gui, title = title, clock = clock, names = names, seats = seats, sizes = sizes, go = go, note = note }
end
-- Whoever waits in a van or a lift would only see its walls from behind their
-- head. From the open side one sees who comes along.
local held: CFrame? = nil
local function outside(part: BasePart): CFrame?
	local people = {}
	for _, p in Players:GetPlayers() do
		if p.Character then
			table.insert(people, p.Character)
		end
	end
	local rules = RaycastParams.new()
	rules.FilterType = Enum.RaycastFilterType.Exclude
	rules.FilterDescendantsInstances = people
	-- Spots mark the middle of somebody who stands there.
	local at = part.Position + Vector3.new(0, 0.6, 0)
	local best: CFrame?, most = nil, 9
	for i = 0, 7 do
		local way = (part.CFrame * CFrame.Angles(0, math.rad(45 * i), 0)).LookVector * 17 + Vector3.new(0, 2.6, 0)
		local hit = workspace:Raycast(at, way, rules)
		local free = if hit then (hit.Position - at).Magnitude - 1 else way.Magnitude
		if free > most + 1 then
			best, most = CFrame.lookAt(at + way.Unit * free, at), free
		end
	end
	return best
end
local function watch(part: BasePart?)
	local camera = workspace.CurrentCamera
	if not camera then
		return
	end
	if part and not held and camera.CameraType ~= Enum.CameraType.Scriptable then
		local goal = outside(part)
		if goal then
			held = goal
			camera.CameraType = Enum.CameraType.Scriptable
			TweenService:Create(camera, TweenInfo.new(0.7, Enum.EasingStyle.Sine), { CFrame = goal }):Play()
		end
	elseif not part and held then
		held = nil
		-- A scene that began meanwhile keeps the camera, it gives it back itself.
		if not player:GetAttribute("Watching") then
			camera.CameraType = Enum.CameraType.Custom
		end
	end
end
local function refresh()
	local now = workspace:GetServerTimeNow()
	local mine = player:GetAttribute("Boarding")
	for _, row in boards do
		local taken, size = row.part:GetAttribute("Taken") or 0, row.part:GetAttribute("Seats") or S.cfg.most
		local leaves = row.part:GetAttribute("Leaves")
		row.name.Text = row.part:GetAttribute("Departure")
		row.state.Text = if row.part:GetAttribute("Note") == "busy"
			then S.cfg.busyText
			elseif leaves then `{taken}/{size}   {math.max(0, math.ceil(leaves - now))} s`
			else `{taken}/{size}   {S.cfg.emptyText}`
		if row.part:GetAttribute("Index") == mine then
			local leader = row.part:GetAttribute("Leader") == player.UserId
			ui.title.Text = row.name.Text
			ui.clock.Text = if leaves then `{math.max(0, math.ceil(leaves - now))} s` else ""
			local names = {}
			for _, p in Players:GetPlayers() do
				if p:GetAttribute("Boarding") == mine then
					table.insert(names, p.DisplayName)
				end
			end
			ui.names.Text = table.concat(names, ", ")
			for n, b in ui.sizes do
				b.Visible = leader or n == size
				b.BackgroundTransparency = if n == size then 0 else 0.55
				if not leader and n == size then
					b.Position = UDim2.fromOffset(66, 70)
				elseif leader then
					b.Position = UDim2.fromOffset(66 + (n - 1) * 46, 70)
				end
			end
			ui.go.Visible = leader
		end
	end
	local open = mine ~= nil and not player:GetAttribute("Covered")
	local place: BasePart? = nil
	for _, row in boards do
		place = if open and S.cfg.view and row.part:GetAttribute("Index") == mine then row.part else place
	end
	watch(place)
	-- The card says the same, one of them is enough.
	for _, row in boards do
		row.gui.Enabled = not (open and row.part:GetAttribute("Index") == mine)
	end
	if ui.gui.Enabled ~= open then
		ui.gui.Enabled = open
		S:Tell("")
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.net = ctx.systems["core/net"]
	S.style = ctx.systems["ui/style"]
	S.Invited = ctx.shared["core/signal"].new()
	S.net.Message:Connect(function(topic)
		if topic == "invite" then
			S:Invite()
		end
	end)
end
function S:Start()
	build()
	local map = workspace:WaitForChild("Map")
	for _, row in S.cfg.places do
		local part = map:FindFirstChild("Spot_" .. row.spot, true)
		if part and part:IsA("BasePart") then
			board(part)
		end
	end
	while true do
		refresh()
		task.wait(0.2)
	end
end
return S
