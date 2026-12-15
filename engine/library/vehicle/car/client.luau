--!strict
local S = {} :: any
local actions = game:GetService("ContextActionService")
local player = game:GetService("Players").LocalPlayer
local held: { [string]: number } = {}
local buttons = {
	{ key = "Go", pc = Enum.KeyCode.Up, pad = Enum.KeyCode.DPadUp },
	{ key = "Brake", pc = Enum.KeyCode.Down, pad = Enum.KeyCode.DPadDown },
	{ key = "Left", pc = Enum.KeyCode.Left, pad = Enum.KeyCode.DPadLeft },
	{ key = "Right", pc = Enum.KeyCode.Right, pad = Enum.KeyCode.DPadRight },
	{ key = "Climb", pc = Enum.KeyCode.R, pad = Enum.KeyCode.ButtonR1 },
	{ key = "Dive", pc = Enum.KeyCode.F, pad = Enum.KeyCode.ButtonL1 },
}
local function bind(enabled: boolean)
	for i, v in buttons do
		local key = tostring(v.key)
		local name = "Drive" .. key
		held[key] = 0
		if enabled then
			actions:BindAction(name, function(_, state)
				held[key] = if state == Enum.UserInputState.Begin then 1 else 0
				return Enum.ContextActionResult.Sink
			end, true, v.pc, v.pad)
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
		local character = player.Character
		local h = character and character:FindFirstChildOfClass("Humanoid")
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
