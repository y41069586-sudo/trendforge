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
			{ "Light", Enum.KeyCode.F, Enum.KeyCode.ButtonY },
			{ "Sprint", Enum.KeyCode.LeftShift, Enum.KeyCode.ButtonL3 },
			{ "Crouch", Enum.KeyCode.C, Enum.KeyCode.ButtonB },
			{ "Dash", Enum.KeyCode.Q, Enum.KeyCode.ButtonR1 },
			{ "Jump", Enum.KeyCode.Space, Enum.KeyCode.ButtonA },
		}
	do
		local name = "Risebrick" .. v[1]
		actions:BindAction(name, function(_, state)
			if state == Enum.UserInputState.Begin then
				S:Toggle(v[1])
			end
			return Enum.ContextActionResult.Pass
		end, true, v[2], v[3])
		actions:SetTitle(name, v[1])
		actions:SetPosition(name, UDim2.fromOffset(-80 * ((i - 1) % 3), -85 * math.ceil(i / 3)))
	end
end
return S
