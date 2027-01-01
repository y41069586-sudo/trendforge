--!strict
-- The bubble over each guest: what it wants, and how long it still waits.
local CollectionService = game:GetService("CollectionService")
local S = {} :: any
S.Shown = 0
local function watch(model: Instance)
	local wish: any = nil
	local function again()
		if wish then
			wish:Destroy()
			wish = nil
			S.Shown -= 1
		end
		local name = model:GetAttribute("Wish") :: string?
		local core = model:IsA("Model") and model.PrimaryPart
		if name and core then
			local tall = S.models.rules.span(S.models.book[model:GetAttribute("Model") :: string]) * ((model:GetAttribute("Scale") or 1) :: number)
			wish = S.models:Wish(core, name, math.max(4, tall + 2))
			S.Shown += 1
		end
	end
	model:GetAttributeChangedSignal("Wish"):Connect(again)
	model:GetAttributeChangedSignal("Many"):Connect(again)
	model:GetAttributeChangedSignal("Share"):Connect(function()
		if wish then
			wish:Share((model:GetAttribute("Share") or 0) :: number)
		end
	end)
	model:GetAttributeChangedSignal("Mood"):Connect(function()
		local mood = model:GetAttribute("Mood")
		local core = model:IsA("Model") and model.PrimaryPart
		if S.feel and core and mood then
			S.feel:Cue(if mood == "happy" then "coins" else "deny", core.Position)
		end
	end)
	model.Destroying:Once(function()
		if wish then
			wish:Destroy()
			wish = nil
			S.Shown -= 1
		end
	end)
	again()
end
function S:Init(_cfg: any, ctx: any)
	S.models = ctx.systems["world/models"]
	S.feel = ctx.systems["fx/feel"]
end
function S:Start()
	CollectionService:GetInstanceAddedSignal("RisebrickWalker"):Connect(watch)
	for _, model in CollectionService:GetTagged("RisebrickWalker") do
		watch(model)
	end
end
return S
