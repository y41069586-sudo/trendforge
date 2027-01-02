--!strict
-- The bar at the bottom: weapons, powers, tools. Keys 1 to 9, touch and controller.
local player = game:GetService("Players").LocalPlayer
local ContextActionService = game:GetService("ContextActionService")
local UserInputService = game:GetService("UserInputService")
local S = {} :: any
local slots: { any } = {}
local row: Frame? = nil
local digits = { "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine" }
local chosen: any = nil
local function place()
	table.sort(slots, function(a: any, b: any): boolean
		return if a.order == b.order then a.id < b.id else a.order < b.order
	end)
	for i, slot in slots do
		slot.at = i
		slot.frame.LayoutOrder = i
		slot.key.Text = if UserInputService.KeyboardEnabled then slot.letter or tostring(i) else ""
	end
	local frame = row
	if frame then
		frame.Visible = #slots > 0
		-- Everything stays on a phone, however many there are.
		local size = math.clamp(math.floor((S.width() - 24) / math.max(1, #slots)) - 6, 40, S.cfg.size)
		for _, slot in slots do
			slot.frame.Size = UDim2.fromOffset(size, size)
		end
	end
end
function S.width(): number
	local camera = workspace.CurrentCamera
	-- Left and right belong to the thumbs.
	return math.min(620, if camera then camera.ViewportSize.X * 0.6 else 620)
end
local function press(slot: any, down: boolean)
	if slot.gone or (down and os.clock() < slot.ready) then
		if down and not slot.gone then
			S.style:Act("deny", slot.frame)
		end
		return
	end
	if slot.pick then
		if down then
			S:Select(if chosen == slot then nil else slot)
		end
	elseif down or slot.hold then
		slot.use(down)
	end
end
--- Chooses one that stays in the hand, or none.
function S:Select(slot: any?)
	if chosen == slot then
		return
	end
	local old = chosen
	chosen = slot
	local function tell(one: any)
		one.mark.Visible = one == chosen or one.lit == true
		if not one.gone then
			one.use(one == chosen)
		end
	end
	if old then
		tell(old)
	end
	if slot then
		tell(slot)
	end
	S.Selected:Fire(slot and slot.id)
end
function S:Chosen(): string?
	return chosen and chosen.id
end
--- options: id, name, icon, order, color, letter (a key of its own), pick (stays chosen), hold (tells also the release), use(down).
function S:Slot(options: any): any
	local slot = table.clone(options)
	slot.order = slot.order or 5
	slot.ready, slot.gone = 0, false
	local frame = Instance.new("TextButton")
	frame.Name = slot.id
	frame.Text = ""
	S.style:Button(frame)
	local mark = Instance.new("UIStroke")
	mark.Thickness = 3
	mark.ApplyStrokeMode = Enum.ApplyStrokeMode.Border
	mark.Color = S.style.colors.accent
	local ring = Instance.new("Frame")
	ring.Name = "Mark"
	ring.BackgroundTransparency = 1
	ring.Size = UDim2.fromScale(1, 1)
	ring.Visible = false
	S.style:Round(ring, math.min(12, S.style.cfg.corner))
	mark.Parent = ring
	ring.Parent = frame
	if slot.icon then
		local view = S.icons:Make(frame, slot.icon, { color = if type(slot.color) == "string" then Color3.fromHex(slot.color) else slot.color })
		view.Size = UDim2.fromScale(0.86, 0.86)
		view.ZIndex = 3
		view.Position = UDim2.fromScale(0.07, 0.04)
	end
	local function word(name: string, at: UDim2, extent: UDim2, size: number): TextLabel
		local text = Instance.new("TextLabel")
		text.Name = name
		text.BackgroundTransparency = 1
		text.Position, text.Size = at, extent
		S.style:Text(text, "body")
		text.TextSize = size
		text.Text = ""
		text.ZIndex = 4
		text.Parent = frame
		return text
	end
	slot.key = word("Key", UDim2.fromOffset(3, 1), UDim2.fromOffset(18, 16), 13)
	slot.many = word("Many", UDim2.new(1, -36, 1, -18), UDim2.fromOffset(33, 16), 14)
	slot.many.TextXAlignment = Enum.TextXAlignment.Right
	local shade = Instance.new("Frame")
	shade.Name = "Shade"
	shade.AnchorPoint = Vector2.new(0, 1)
	shade.Position = UDim2.fromScale(0, 1)
	shade.Size = UDim2.fromScale(1, 0)
	shade.BorderSizePixel = 0
	shade.BackgroundColor3 = Color3.new(0, 0, 0)
	shade.BackgroundTransparency = 0.45
	shade.ZIndex = 3
	shade.Parent = frame
	local left = word("Left", UDim2.fromScale(0, 0.3), UDim2.fromScale(1, 0.4), 20)
	slot.frame, slot.mark = frame, ring
	frame.InputBegan:Connect(function(input)
		if input.UserInputType == Enum.UserInputType.Touch or input.UserInputType == Enum.UserInputType.MouseButton1 then
			press(slot, true)
		end
	end)
	frame.InputEnded:Connect(function(input)
		if input.UserInputType == Enum.UserInputType.Touch or input.UserInputType == Enum.UserInputType.MouseButton1 then
			press(slot, false)
		end
	end)
	--- Dark for so many seconds, then ready again.
	function slot.Cool(_: any, seconds: number)
		local from = os.clock()
		slot.ready = from + seconds
		task.spawn(function()
			while not slot.gone and slot.ready == from + seconds and os.clock() < slot.ready do
				local rest = slot.ready - os.clock()
				shade.Size = UDim2.fromScale(1, math.clamp(rest / seconds, 0, 1))
				left.Text = if rest >= 1 then tostring(math.ceil(rest)) else ""
				task.wait(0.05)
			end
			if slot.ready == from + seconds then
				shade.Size = UDim2.fromScale(1, 0)
				left.Text = ""
			end
		end)
	end
	function slot.Count(_: any, text: any?)
		slot.many.Text = if text == nil then "" else tostring(text)
	end
	-- Shows that something is running: flying, an engine, a shield.
	function slot.Light(_: any, on: boolean)
		slot.lit = on
		slot.mark.Visible = on or chosen == slot
	end
	function slot.Press(_: any, down: boolean)
		press(slot, down)
	end
	function slot.Remove(_: any)
		if chosen == slot then
			S:Select(nil)
		end
		slot.gone = true
		local at = table.find(slots, slot)
		if at then
			table.remove(slots, at)
		end
		if slot.letter then
			ContextActionService:UnbindAction("Slot " .. slot.id)
		end
		frame:Destroy()
		place()
	end
	if slot.letter then
		ContextActionService:BindAction("Slot " .. slot.id, function(_, state)
			if state == Enum.UserInputState.Begin or state == Enum.UserInputState.End then
				press(slot, state == Enum.UserInputState.Begin)
			end
			return Enum.ContextActionResult.Pass
		end, false, (Enum.KeyCode :: any)[slot.letter])
	end
	frame.Parent = row
	table.insert(slots, slot)
	place()
	return slot
end
function S:Slots(): { any }
	return slots
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.style = ctx.systems["ui/style"]
	S.icons = ctx.systems["ui/icon"]
	S.Selected = ctx.shared["core/signal"].new()
	local gui = Instance.new("ScreenGui")
	gui.Name = "Toolbar"
	gui.ResetOnSpawn = false
	gui.DisplayOrder = 3
	gui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
	gui.ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets
	local frame = Instance.new("Frame")
	frame.Name = "Row"
	frame.AnchorPoint = Vector2.new(0.5, 1)
	frame.Position = UDim2.new(0.5, 0, 1, -10)
	frame.Size = UDim2.fromOffset(620, cfg.size)
	frame.BackgroundTransparency = 1
	frame.Visible = false
	local list = Instance.new("UIListLayout")
	list.FillDirection = Enum.FillDirection.Horizontal
	list.HorizontalAlignment = Enum.HorizontalAlignment.Center
	list.VerticalAlignment = Enum.VerticalAlignment.Bottom
	list.SortOrder = Enum.SortOrder.LayoutOrder
	list.Padding = UDim.new(0, 6)
	list.Parent = frame
	frame.Parent = gui
	gui.Parent = player:WaitForChild("PlayerGui")
	row = frame
end
function S:Start()
	for i, name in digits do
		ContextActionService:BindAction("Slot" .. i, function(_, state)
			local slot = slots[i]
			if slot and (state == Enum.UserInputState.Begin or state == Enum.UserInputState.End) then
				press(slot, state == Enum.UserInputState.Begin)
			end
			return Enum.ContextActionResult.Pass
		end, false, (Enum.KeyCode :: any)[name])
	end
	-- A controller steps through what can be held.
	for name, step in { ButtonR1 = 1, ButtonL1 = -1 } :: { [string]: number } do
		ContextActionService:BindAction("Slot" .. name, function(_, state)
			if state == Enum.UserInputState.Begin and #slots > 0 then
				local at = if chosen then chosen.at else (if step > 0 then 0 else #slots + 1)
				for _ = 1, #slots do
					at = (at + step - 1) % #slots + 1
					if slots[at].pick then
						S:Select(slots[at])
						break
					end
				end
			end
			return Enum.ContextActionResult.Pass
		end, false, (Enum.KeyCode :: any)[name])
	end
	local camera = workspace.CurrentCamera
	if camera then
		camera:GetPropertyChangedSignal("ViewportSize"):Connect(place)
	end
end
return S
