--!strict
local Players = game:GetService("Players")
local CollectionService = game:GetService("CollectionService")
local S = {} :: any
local shown: { [Instance]: BillboardGui } = {}
local function sheet(part: BasePart, height: number, lines: { any }, name: string): BillboardGui
	local gui = Instance.new("BillboardGui")
	gui.Name = name
	gui.Adornee = part
	gui.Size = UDim2.fromScale(S.cfg.wide, #lines * 1.1)
	gui.StudsOffsetWorldSpace = Vector3.new(0, height, 0)
	gui.MaxDistance = S.cfg.range
	gui.LightInfluence = 0
	gui.ResetOnSpawn = false
	for i, line in lines do
		local text = Instance.new("TextLabel")
		text.Name = "Line" .. i
		text.Size = UDim2.fromScale(1, 1 / #lines)
		text.Position = UDim2.fromScale(0, (i - 1) / #lines)
		text.BackgroundTransparency = 1
		text.TextScaled = true
		S.style:Text(text, if i == 1 then "title" else "body")
		text.Text = line.text
		if line.tone and string.match(line.tone, "^#%x%x%x%x%x%x$") then
			text.TextColor3 = Color3.fromHex(line.tone)
		end
		text.Parent = gui
	end
	gui.Parent = Players.LocalPlayer:WaitForChild("PlayerGui")
	return gui
end
local function draw(thing: Instance)
	if shown[thing] then
		shown[thing]:Destroy()
		shown[thing] = nil :: any
	end
	local title = thing:GetAttribute("LabelTitle") :: string?
	local part: any = if thing:IsA("Model") then thing.PrimaryPart or thing:FindFirstChildWhichIsA("BasePart", true) else thing
	if not title or not part or not part:IsA("BasePart") then
		return
	end
	local lines: { any } = { { text = title, tone = thing:GetAttribute("LabelTone") } }
	local about = thing:GetAttribute("LabelAbout") :: string?
	if about and about ~= "" then
		table.insert(lines, { text = about })
	end
	local high = if thing:IsA("Model") then thing:GetExtentsSize().Y / 2 else part.Size.Y / 2
	shown[thing] = sheet(part, (thing:GetAttribute("LabelHeight") :: number?) or high + 1.6, lines, "Label")
end
local function watch(thing: Instance)
	local waiting = false
	-- Several words change together, one drawing is enough.
	local function soon()
		if not waiting then
			waiting = true
			task.defer(function()
				waiting = false
				draw(thing)
			end)
		end
	end
	for _, key in { "LabelTitle", "LabelAbout", "LabelTone", "LabelHeight" } do
		thing:GetAttributeChangedSignal(key):Connect(soon)
	end
	thing.Destroying:Once(function()
		if shown[thing] then
			shown[thing]:Destroy()
			shown[thing] = nil :: any
		end
	end)
	soon()
end
local function person(p: Player)
	local function redraw()
		if shown[p] then
			shown[p]:Destroy()
			shown[p] = nil :: any
		end
		local text = p:GetAttribute("Titles") :: string?
		local head = p.Character and p.Character:FindFirstChild("Head")
		if text and head and head:IsA("BasePart") then
			local lines = {}
			for _, row in string.split(text, "\n") do
				local cut = string.find(row, "|", 1, true) or 0
				table.insert(lines, { tone = string.sub(row, 1, cut - 1), text = string.sub(row, cut + 1) })
			end
			shown[p] = sheet(head, 2.2 + #lines * 0.5, lines, "Titles")
		end
	end
	p:GetAttributeChangedSignal("Titles"):Connect(redraw)
	p.CharacterAdded:Connect(function(character)
		character:WaitForChild("Head", 10)
		redraw()
	end)
	redraw()
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.style = ctx.systems["ui/style"]
end
function S:Start()
	CollectionService:GetInstanceAddedSignal("RisebrickLabel"):Connect(watch)
	for _, thing in CollectionService:GetTagged("RisebrickLabel") do
		watch(thing)
	end
	Players.PlayerAdded:Connect(person)
	Players.PlayerRemoving:Connect(function(p)
		if shown[p] then
			shown[p]:Destroy()
			shown[p] = nil :: any
		end
	end)
	for _, p in Players:GetPlayers() do
		person(p)
	end
end
return S
