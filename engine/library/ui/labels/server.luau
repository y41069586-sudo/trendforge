--!strict
-- Words over things and heads. They stand as attributes, so late players see them.
local CollectionService = game:GetService("CollectionService")
local S = {} :: any
--- words: title, about, tone (hex), height. nil takes the label away.
function S:Set(thing: Instance, words: any?)
	local w = words or {}
	thing:SetAttribute("LabelTitle", w.title)
	thing:SetAttribute("LabelAbout", w.about)
	thing:SetAttribute("LabelTone", w.tone)
	thing:SetAttribute("LabelHeight", w.height)
	if words then
		CollectionService:AddTag(thing, "RisebrickLabel")
	end
end
--- A line over the head of a player. Several blocks can add one, the lowest order on top.
function S:Title(p: Player, source: string, text: string?, tone: string?, order: number?)
	local mine = S.titles[p] or {}
	S.titles[p] = mine
	mine[source] = if text then { text = text, tone = tone, order = order or 5 } else nil
	local list = {}
	for _, one in mine do
		table.insert(list, one)
	end
	table.sort(list, function(a: any, b: any): boolean
		return if a.order == b.order then a.text < b.text else a.order < b.order
	end)
	local lines = {}
	for _, one in list do
		table.insert(lines, `{one.tone or ""}|{(string.gsub(one.text, "[|\n]", " "))}`)
	end
	p:SetAttribute("Titles", if #lines > 0 then table.concat(lines, "\n") else nil)
end
function S:Init()
	S.titles = setmetatable({}, { __mode = "k" }) :: any
end
return S
