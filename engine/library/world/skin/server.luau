--!strict
local S = {} :: any
local CollectionService = game:GetService("CollectionService")
-- Marks a model that was built from text, players see it with a smooth skin.
function S:Mark(model: Model, name: string, options: any)
	local o = options or {}
	model:SetAttribute("Skin", name)
	model:SetAttribute("SkinCoat", o.coat)
	model:SetAttribute("SkinScale", o.scale or 1)
	CollectionService:AddTag(model, "Skin")
end
return S
