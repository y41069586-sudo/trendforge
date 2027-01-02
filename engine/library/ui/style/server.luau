--!strict
-- Text in the world uses the same letters as the screen.
local S = {} :: any
-- The colour of a label nobody painted.
local plain = Instance.new("TextLabel").TextColor3
function S:Init(cfg: any, _ctx: any)
	S.cfg = cfg
end
function S:Sign(label: any)
	label.Font = (Enum.Font :: any)[S.cfg.title]
	-- Words that float over the world stand before grass, sky and walls alike.
	-- Nobody can read them without a bright colour and an edge.
	task.defer(function()
		if not label:FindFirstAncestorOfClass("BillboardGui") then
			return
		end
		if label.TextColor3 == plain then
			label.TextColor3 = Color3.fromRGB(250, 247, 240)
		end
		local c = label.TextColor3
		if label.TextStrokeTransparency == 1 and 0.21 * c.R + 0.72 * c.G + 0.07 * c.B > 0.3 then
			label.TextStrokeColor3 = Color3.fromRGB(20, 24, 31)
			label.TextStrokeTransparency = 0
		end
	end)
end
return S
