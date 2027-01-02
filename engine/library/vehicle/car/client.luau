--!strict
local S = {} :: any
local actions = game:GetService("ContextActionService")
local player = game:GetService("Players").LocalPlayer
local held: { [string]: number } = {}
local buttons = {
	{ key = "Go", pc = Enum.KeyCode.W, alt = Enum.KeyCode.Up, pad = Enum.KeyCode.DPadUp },
	{ key = "Brake", pc = Enum.KeyCode.S, alt = Enum.KeyCode.Down, pad = Enum.KeyCode.DPadDown },
	{ key = "Left", pc = Enum.KeyCode.A, alt = Enum.KeyCode.Left, pad = Enum.KeyCode.DPadLeft },
	{ key = "Right", pc = Enum.KeyCode.D, alt = Enum.KeyCode.Right, pad = Enum.KeyCode.DPadRight },
	{ key = "Climb", pc = Enum.KeyCode.R, alt = Enum.KeyCode.PageUp, pad = Enum.KeyCode.ButtonR1 },
	{ key = "Dive", pc = Enum.KeyCode.F, alt = Enum.KeyCode.PageDown, pad = Enum.KeyCode.ButtonL1 },
}
local sent = ""
local lastSend = 0
-- Sends at once when the input changes, and as a heartbeat while held, so the
-- server's 0.7 s input timeout never cuts a long press.
local function send(force: boolean)
	local d = { gas = held.Go - held.Brake, turn = held.Right - held.Left, pitch = held.Climb - held.Dive }
	local key = `{d.gas},{d.turn},{d.pitch}`
	local now = os.clock()
	if not force and key == sent and now - lastSend < 0.25 then
		return
	end
	sent = key
	lastSend = now
	S.net:Request("drive", d)
end
-- What the hands do right now, for a wheel or stick that shall move along.
function S:Held(): (number, number, number)
	local h = held
	return (h.Go or 0) - (h.Brake or 0), (h.Right or 0) - (h.Left or 0), (h.Climb or 0) - (h.Dive or 0)
end
local function bind(enabled: boolean)
	for i, v in buttons do
		local key = tostring(v.key)
		local name = "Drive" .. key
		held[key] = 0
		if enabled then
			actions:BindAction(name, function(_, state)
				held[key] = if state == Enum.UserInputState.Begin then 1 else 0
				send(false)
				return Enum.ContextActionResult.Sink
			end, true, v.pc, v.alt, v.pad)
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
		task.wait(0.1)
		local character = player.Character
		local h = character and character:FindFirstChildOfClass("Humanoid")
		local seat = h and h.SeatPart
		local driving = seat ~= nil and seat:GetAttribute("Drive") == true
		if active ~= driving then
			active = driving
			bind(active)
		end
		if active then
			send(false)
		end
	end
end
return S
