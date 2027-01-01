--!strict
-- Which wave it is and how many are left.
local player = game:GetService("Players").LocalPlayer
local S = {} :: any
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.style = ctx.systems["ui/style"]
end
function S:Start()
	local root = game:GetService("ReplicatedStorage"):WaitForChild("Trendforge")
	local gui = Instance.new("ScreenGui")
	gui.Name = "Waves"
	gui.ResetOnSpawn = false
	gui.ScreenInsets = Enum.ScreenInsets.CoreUISafeInsets
	local plate = Instance.new("Frame")
	plate.Name = "Plate"
	plate.AnchorPoint = Vector2.new(0.5, 0)
	plate.Position = UDim2.new(0.5, 0, 0, 8)
	plate.Size = UDim2.fromOffset(210, 34)
	S.style:Panel(plate, "main")
	plate.Parent = gui
	local text = Instance.new("TextLabel")
	text.Name = "Text"
	text.Size = UDim2.fromScale(1, 1)
	text.BackgroundTransparency = 1
	S.style:Text(text, "value")
	text.TextSize = 18
	text.Parent = plate
	local function draw()
		local wave = (root:GetAttribute("Wave") :: number?) or 0
		plate.Visible = wave > 0
		text.Text = `{S.style:Words(S.cfg.word)} {wave}   {root:GetAttribute("WaveLeft") or 0} {S.style:Words("left")}`
	end
	for _, key in { "Wave", "WaveLeft" } do
		root:GetAttributeChangedSignal(key):Connect(draw)
	end
	draw()
	gui.Parent = player:WaitForChild("PlayerGui")
end
return S
