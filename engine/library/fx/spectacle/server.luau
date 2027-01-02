--!strict
-- Only the lengths matter here, so whatever follows a scene waits for its end.
local S = {} :: any
function S:Grade(odds: number, tier: number?): number
	return S.rules.grade(odds, tier)
end
function S:Wait(grade: number): number
	return S.rules.scene(grade).wait
end
function S:Hold(grade: number): number
	return S.rules.scene(grade).hold
end
function S:Init(_cfg: any, ctx: any)
	S.rules = ctx.shared["fx/spectacle"]
end
return S
