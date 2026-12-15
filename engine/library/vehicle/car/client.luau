--!strict
local S = {} :: any
local actions = game:GetService("ContextActionService")
local player = game:GetService("Players").LocalPlayer
local held: { [string]: number } = {}
local buttons = {
	{ "Go", Enum.KeyCode.Up, Enum.KeyCode.DPadUp },
	{ "Brake", Enum.KeyCode.Down, Enum.KeyCode.DPadDown },
	{ "Left", Enum.KeyCode.Left, Enum.KeyCode.DPadLeft },
	{ "Right", Enum.KeyCode.Right, Enum.KeyCode.DPadRight },
	{ "Climb", Enum.KeyCode.R, Enum.KeyCode.ButtonR1 },
	{ "Dive", Enum.KeyCode.F, Enum.KeyCode.ButtonL1 },
}
local function bind(enabled: boolean)
	for i, v in buttons do
		local key = tostring(v[1])
		local name = "Drive" .. key
		held[key] = 0
		if enabled then
			actions:BindAction(name, function(_, state)
				held[key] = if state == Enum.UserInputState.Begin then 1 else 0
				return Enum.ContextActionResult.Sink
			end, true, v[2], v[3])
			actions:SetTitle(name, key)
			actions:SetPosition(name, UDim2.fromOffset(-80 * ((i - 1) % 3), -85 * math.ceil(i / 3)))
		else
			actions:UnbindAction(name)
		end
	end
end
function S:Init(_cfg: any, ctx: any)
	S.net = ctx.systems["core/net"]
end
function S:Start()
	local active = false
	while true do
		task.wait(0.15)
		local h = player.Character and player.Character:FindFirstChildOfClass("Humanoid")
		local seat = h and h.SeatPart
		local driving = seat ~= nil and seat:GetAttribute("Drive") == true
		if active ~= driving then
			active = driving
			bind(active)
		end
		if active then
			S.net:Request(
				"drive",
				{ gas = held.Go - held.Brake, turn = held.Right - held.Left, pitch = held.Climb - held.Dive }
			)
		end
	end
end
return S
