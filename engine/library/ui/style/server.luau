--!strict
-- Text in the world uses the same letters as the screen.
local S = {} :: any
function S:Init(cfg: any, _ctx: any)
	S.cfg = cfg
end
function S:Sign(label: any)
	label.Font = (Enum.Font :: any)[S.cfg.title]
end
return S
