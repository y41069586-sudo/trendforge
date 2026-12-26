--!strict
-- The figure walks through the game on its own and writes a report to copy.
-- Measures what cannot be known outside of Studio: physics, paths, frames,
-- sounds and errors. Only added to the test copy of a game.
local ContentProvider = game:GetService("ContentProvider")
local LogService = game:GetService("LogService")
local PathfindingService = game:GetService("PathfindingService")
local Players = game:GetService("Players")
local RunService = game:GetService("RunService")
local StatsService = game:GetService("Stats")
if not RunService:IsStudio() then
	return
end
local player = Players.LocalPlayer
local remote = game:GetService("ReplicatedStorage"):WaitForChild("RisebrickCheck", 60) :: RemoteFunction
local SECONDS = 150

local screen = Instance.new("ScreenGui")
screen.Name = "RisebrickCheck"
screen.DisplayOrder = 100000
screen.ResetOnSpawn = false
local button = Instance.new("TextButton")
button.Name = "Start"
button.AnchorPoint = Vector2.new(0.5, 1)
button.Position = UDim2.new(0.5, 0, 1, -12)
button.Size = UDim2.fromOffset(420, 44)
button.BackgroundColor3 = Color3.fromRGB(166, 255, 77)
button.TextColor3 = Color3.fromRGB(10, 20, 4)
button.Font = Enum.Font.GothamBold
button.TextSize = 18
button.Text = "Prüfung starten"
button.Parent = screen
screen.Parent = player:WaitForChild("PlayerGui")

local function body(): (Model?, Humanoid?, BasePart?)
	local character = player.Character
	local human = character and character:FindFirstChildOfClass("Humanoid")
	local root = character and character:FindFirstChild("HumanoidRootPart")
	if character and human and human.Health > 0 and root and root:IsA("BasePart") then
		return character, human, root
	end
	return nil, nil, nil
end
local function flat(a: Vector3, b: Vector3): number
	return Vector2.new(a.X - b.X, a.Z - b.Z).Magnitude
end

-- One stretch towards a point. False when the figure no longer gets closer.
local function step(human: Humanoid, root: BasePart, to: Vector3, near: number): boolean
	local best, since, tries = math.huge, os.clock(), 0
	while human.Health > 0 and root.Parent do
		local left = flat(root.Position, to)
		if left <= near then
			return true
		end
		if left < best - 0.5 then
			best, since = left, os.clock()
		elseif os.clock() - since > 1.5 then
			tries += 1
			if tries > 2 then
				return false
			end
			human.Jump = true
			since = os.clock()
		end
		human:MoveTo(to)
		task.wait(0.15)
	end
	return false
end
local function walk(to: Vector3): string
	local _, human, root = body()
	if not human or not root then
		return "keine Figur"
	end
	local path = PathfindingService:CreatePath({ AgentRadius = 2, AgentHeight = 5, AgentCanJump = true })
	local ok = pcall(function()
		path:ComputeAsync(root.Position, to)
	end)
	if not ok or path.Status ~= Enum.PathStatus.Success then
		return "kein Weg"
	end
	for _, point in path:GetWaypoints() do
		if point.Action == Enum.PathWaypointAction.Jump then
			human.Jump = true
		end
		if not step(human, root, point.Position, 3) then
			return if human.Health > 0 then "steckt fest" else "gestorben"
		end
	end
	return "ok"
end

local function run()
	local out: { string } = {}
	local function say(text: string)
		table.insert(out, text)
	end
	local first = remote:InvokeServer("start")
	local begun = os.clock()
	local frames: { number } = {}
	local place, slowest, slow = "Start", "", 0
	local connection = RunService.RenderStepped:Connect(function(dt)
		table.insert(frames, dt)
		if dt > slow and os.clock() - begun > 1 then
			slow, slowest = dt, place
		end
	end)
	local scripts = player:FindFirstChildOfClass("PlayerScripts")
	local module = scripts and scripts:FindFirstChild("PlayerModule")
	local controls = if module then (require :: any)(module):GetControls() else nil
	if controls then
		controls:Disable()
	end

	local character = body()
	local joints: { [string]: number } = {}
	for _, node in if character then character:GetDescendants() else {} do
		if node:IsA("Motor6D") or node.ClassName == "AnimationConstraint" then
			joints[node.ClassName] = (joints[node.ClassName] or 0) + 1
		end
	end

	local counts: { [string]: number } = {}
	local notes: { string } = {}
	local open = first.targets
	while #open > 0 and os.clock() - begun < SECONDS do
		local _, _, root = body()
		if not root then
			task.wait(1)
			continue
		end
		local pick, best = 1, math.huge
		for n, t in open do
			local d = (t.at - root.Position).Magnitude
			if d < best then
				pick, best = n, d
			end
		end
		local target = table.remove(open, pick) :: any
		place = target.label
		button.Text = `Prüfung läuft, noch {#open + 1} Orte. Bitte nichts drücken.`
		local _, _, before = body()
		local safe = if before then before.CFrame else nil
		local result = walk(target.at)
		counts[result] = (counts[result] or 0) + 1
		if result ~= "ok" then
			table.insert(notes, `{target.label}: {result}`)
			local model, _, now = body()
			if model and now then
				-- Look at the place anyway. It may be locked on purpose.
				model:PivotTo(CFrame.new(target.at + Vector3.new(0, 4, 0)))
				task.wait(1)
				if now.Parent and now.Position.Y < target.at.Y - 12 then
					table.insert(notes, `{target.label}: Figur fällt durch den Boden`)
					-- Below the map every way looks free, so go on from solid ground.
					if safe then
						model:PivotTo(safe)
					end
				end
			end
		end
	end
	connection:Disconnect()
	if controls then
		controls:Enable()
	end
	button.Text = "Töne und Fehler werden gelesen"

	local sounds, seen = {}, {}
	for _, root in { workspace, game:GetService("SoundService"), player } :: { Instance } do
		for _, node in root:GetDescendants() do
			if node:IsA("Sound") and node.SoundId ~= "" and not seen[node.SoundId] then
				seen[node.SoundId] = true
				table.insert(sounds, node)
			end
		end
	end
	local silent = {}
	pcall(function()
		ContentProvider:PreloadAsync(sounds, function(id, status)
			if status ~= Enum.AssetFetchStatus.Success then
				table.insert(silent, id)
			end
		end)
	end)
	local cut = {}
	for _, node in (player:FindFirstChildOfClass("PlayerGui") :: PlayerGui):GetDescendants() do
		if (node:IsA("TextLabel") or node:IsA("TextButton")) and node.Visible and node.Text ~= "" and not node.TextFits then
			table.insert(cut, node.Name .. " " .. node.Text:sub(1, 30))
		end
	end
	local last = remote:InvokeServer("end")

	table.sort(frames)
	local sum = 0
	for _, dt in frames do
		sum += dt
	end
	local size = workspace.CurrentCamera and workspace.CurrentCamera.ViewportSize or Vector2.zero
	local function list(title: string, items: { string })
		local unique, order = {} :: { [string]: number }, {}
		for _, text in items do
			-- The report leaves this computer, names do not.
			for _, name in { player.Name, player.DisplayName } do
				text = text:gsub((name:gsub("%p", "%%%0")), "Spieler")
			end
			text = text:sub(1, 220)
			if not unique[text] then
				table.insert(order, text)
			end
			unique[text] = (unique[text] or 0) + 1
		end
		say(`{title}: {#items}`)
		for n = 1, math.min(#order, 12) do
			say(`  {unique[order[n]]}x {order[n]}`)
		end
	end
	say("RISEBRICK-PRÜFUNG 1")
	say(`Spiel: {(game:GetService("ReplicatedStorage"):FindFirstChild("Trendforge") and (require :: any)((game :: any).ReplicatedStorage.Trendforge.Config).meta.title) or "?"}`)
	say(`Dauer: {math.floor(os.clock() - begun)} s, Fenster {math.floor(size.X)}x{math.floor(size.Y)}, Touch {game:GetService("UserInputService").TouchEnabled}`)
	say(`Teile: {first.parts}, Speicher {math.floor(StatsService:GetTotalMemoryUsageMb())} MB`)
	if #frames > 0 then
		local worst = frames[math.max(1, math.ceil(#frames * 0.99))]
		say(`Bilder pro Sekunde: Schnitt {math.floor(#frames / math.max(sum, 0.001))}, schlechtestes Prozent {math.floor(1 / math.max(worst, 0.001))}`)
		say(`Längster Ruckler: {math.floor(slow * 1000)} ms bei {slowest}`)
	end
	local rig = {}
	for name, n in joints do
		table.insert(rig, `{name} {n}`)
	end
	say(`Gelenke: {table.concat(rig, ", ")}`)
	say(`Wege: {counts.ok or 0} geschafft, {#open} aus Zeit nicht geprüft`)
	list("Auffällige Orte", notes)
	list("Herabgefallene Teile", last.fallen)
	list("Töne ohne Klang", silent)
	list("Abgeschnittene Texte", cut)
	list("Meldungen Server", last.lines)
	local mine = {}
	for _, line in LogService:GetLogHistory() do
		if line.messageType == Enum.MessageType.MessageError or line.messageType == Enum.MessageType.MessageWarning then
			table.insert(mine, line.message)
		end
	end
	list("Meldungen Spieler", mine)
	local text = table.concat(out, "\n")
	print(text)

	local box = Instance.new("TextBox")
	box.Name = "Report"
	box.AnchorPoint = Vector2.new(0.5, 0.5)
	box.Position = UDim2.fromScale(0.5, 0.45)
	box.Size = UDim2.fromScale(0.7, 0.75)
	box.BackgroundColor3 = Color3.fromRGB(12, 14, 17)
	box.TextColor3 = Color3.new(1, 1, 1)
	box.Font = Enum.Font.Code
	box.TextSize = 14
	box.TextXAlignment = Enum.TextXAlignment.Left
	box.TextYAlignment = Enum.TextYAlignment.Top
	box.TextWrapped = true
	box.MultiLine = true
	box.ClearTextOnFocus = false
	box.TextEditable = false
	box.Text = text
	box.Parent = screen
	button.Text = "In den Text klicken, Strg+A, Strg+C"
end

local busy = false
button.Activated:Connect(function()
	if busy then
		return
	end
	if player:GetAttribute("RisebrickTitle") then
		button.Text = "Drück zuerst PLAY, dann hier"
		return
	end
	busy = true
	local ok, problem = pcall(run)
	if not ok then
		button.Text = "Abgebrochen: " .. tostring(problem)
		warn("RISEBRICK-PRÜFUNG abgebrochen: " .. tostring(problem))
	end
end)
