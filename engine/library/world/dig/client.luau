--!strict
local Debris = game:GetService("Debris")
local player = game:GetService("Players").LocalPlayer
local S = {} :: any
local window: any = nil
local level = 1
local digging, out = false, false
local function crumbs(at: Vector3, color: string, n: number)
	for _ = 1, if S.style:Still() then 2 else n do
		local c = S.kit:Part("Crumb", Vector3.one * (0.3 + math.random() * 0.4), CFrame.new(at), Color3.fromHex(color))
		c.Anchored = false
		c.AssemblyLinearVelocity = Vector3.new(math.random() - 0.5, 0.8, math.random() - 0.5) * 24
		Debris:AddItem(c, 0.7)
	end
end
local mark: SelectionBox? = nil
local function dig()
	while digging and out do
		local pick = S.cfg.picks[math.min(level, #S.cfg.picks)]
		local root = S.kit:Body()
		if root then
			-- A little further than what was hit is inside the cell.
			local hit, way = S.kit:Aim(S.cfg.reach * 3)
			local at = hit + way * 0.3
			if (at - root.Position).Magnitude < S.cfg.reach + S.cfg.cell then
				S.net:Request("dig", { x = at.X, y = at.Y, z = at.Z })
			end
		end
		task.wait(pick.rest)
	end
end
local function fill(body: ScrollingFrame)
	local dock, style = S.dock, S.style
	dock:List(body)
	for i, pick in S.cfg.picks do
		local row = dock:Row(body, { order = i, title = pick.name, about = pick.about, icon = "pickaxe", color = Color3.fromHex(pick.color) })
		if i <= level then
			dock:Label(row, "value", style:Words(if i == level then "In use" else "Yours"), UDim2.fromOffset(126, 24), UDim2.new(1, -136, 0.5, -12), 18)
		elseif i == level + 1 then
			local b: TextButton
			b = dock:Act(row, S.short(pick.price), true, function()
				S.net:Ask("pick", {}, function(ok)
					style:Act(if ok then "buy" else "deny", b)
					if not ok then
						style:Shake(b)
					end
				end)
			end)
		end
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.net = ctx.systems["core/net"]
	S.kit = ctx.systems["core/kit"]
	S.dock = ctx.systems["ui/dock"]
	S.style = ctx.systems["ui/style"]
	S.bar = ctx.systems["ui/toolbar"]
	S.feel = ctx.systems["fx/feel"]
	local hud = ctx.shared["ui/hud"]
	S.short = if hud and hud.short then hud.short else tostring
	S.net.Message:Connect(function(topic: string, d: any)
		if topic == "pick" then
			level = d.at
			if window then
				window:Refresh()
			end
		elseif topic == "dug" then
			crumbs(d.at, d.color, if d.left <= 0 then 7 else 2)
			if S.feel then
				S.feel:Press(d.at, { kind = if d.left <= 0 then "click" else "soft", pitch = 0.6, body = "thud" })
			end
			if d.part and mark then
				mark.Adornee = d.part
				mark.SurfaceTransparency = 0.4 + d.left * 0.5
			end
		end
	end)
end
function S:Start()
	local box = Instance.new("SelectionBox")
	box.LineThickness = 0.06
	box.Color3 = S.style.colors.accent
	box.SurfaceColor3 = Color3.new(0, 0, 0)
	box.SurfaceTransparency = 1
	box.Parent = player:WaitForChild("PlayerGui")
	mark = box
	S.bar:Slot({ id = "Pick", name = S.cfg.picks[1].name, icon = "pickaxe", order = 1, pick = true, use = function(on: boolean)
		out = on
		box.Adornee = nil
	end })
	if #S.cfg.picks > 1 then
		window = S.dock:Window({ id = "Picks", label = S.cfg.label, title = S.cfg.label, icon = "pickaxe", order = 4, high = 420, wallet = "Coins", fill = fill })
	end
	game:GetService("ContextActionService"):BindAction("RisebrickDig", function(_name: string, state: Enum.UserInputState)
		local was = digging
		digging = out and state == Enum.UserInputState.Begin
		if digging and not was then
			task.spawn(dig)
		end
		return Enum.ContextActionResult.Pass
	end, false, Enum.UserInputType.MouseButton1, Enum.UserInputType.Touch, Enum.KeyCode.ButtonR2)
end
return S
