--!strict
local S = {} :: any
local actions = game:GetService("ContextActionService")
function S:Toggle(name: string)
	S.net:Request("ability", { key = name })
end
function S:Init(_cfg: any, ctx: any)
	S.net = ctx.systems["core/net"]
end
function S:Start()
	for i, v in
		{
			{ key = "Light", pc = Enum.KeyCode.F, pad = Enum.KeyCode.ButtonY },
			{ key = "Sprint", pc = Enum.KeyCode.LeftShift, pad = Enum.KeyCode.ButtonL3 },
			{ key = "Crouch", pc = Enum.KeyCode.C, pad = Enum.KeyCode.ButtonB },
			{ key = "Dash", pc = Enum.KeyCode.Q, pad = Enum.KeyCode.ButtonR1 },
			{ key = "Jump", pc = Enum.KeyCode.Space, pad = Enum.KeyCode.ButtonA },
		}
	do
		local name = "Risebrick" .. v.key
		actions:BindAction(name, function(_, state)
			if state == Enum.UserInputState.Begin then
				S:Toggle(v.key)
			end
			return Enum.ContextActionResult.Pass
		end, true, v.pc, v.pad)
		actions:SetTitle(name, v.key)
		actions:SetPosition(name, UDim2.fromOffset(-80 * ((i - 1) % 3), -85 * math.ceil(i / 3)))
	end
end
return S
