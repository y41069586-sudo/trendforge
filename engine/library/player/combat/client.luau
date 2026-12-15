--!strict
local S = {} :: any
function S:Init(cfg: any, ctx: any)
	S.net = ctx.systems["core/net"]
	S.cfg = cfg
end
-- Swing at whatever is in front; the server chooses and checks the target.
function S:Swing(ranged: boolean)
	S.net:Request("swing", { ranged = ranged })
end
function S:Start()
	if S.cfg.controls == false then
		return
	end
	local actions = game:GetService("ContextActionService")
	actions:BindAction("RisebrickAttack", function(_, state)
		if state == Enum.UserInputState.Begin then
			S:Swing(false)
		end
		return Enum.ContextActionResult.Pass
	end, true, Enum.UserInputType.MouseButton1, Enum.KeyCode.ButtonR2)
	actions:SetTitle("RisebrickAttack", "Attack")
	if S.cfg.ranged ~= false then
		actions:BindAction("RisebrickCast", function(_, state)
			if state == Enum.UserInputState.Begin then
				S:Swing(true)
			end
			return Enum.ContextActionResult.Pass
		end, true, Enum.KeyCode.R, Enum.KeyCode.ButtonL2)
		actions:SetTitle("RisebrickCast", "Cast")
	end
end
function S:Tag(id: number, ranged: boolean)
	S.net:Request("tag", { id = id, ranged = ranged })
end
return S
