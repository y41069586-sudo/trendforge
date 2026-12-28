--!strict
-- Whoever joins is a creature: the avatar stays what walks and touches, but nobody
-- sees it. Devices draw the body of the creature in its place.
local Players = game:GetService("Players")
local S = {} :: any
local now: { [Player]: string } = {}

local function veil(thing: Instance, on: boolean)
	if thing:IsA("BasePart") or thing:IsA("Decal") then
		local look = thing :: any
		if on and thing:GetAttribute("BeforeCreature") == nil then
			thing:SetAttribute("BeforeCreature", look.Transparency)
			look.Transparency = 1
		elseif not on and thing:GetAttribute("BeforeCreature") ~= nil then
			look.Transparency = thing:GetAttribute("BeforeCreature")
			thing:SetAttribute("BeforeCreature", nil)
		end
	end
end
-- What the game hangs on somebody, a tool or a load, stays visible.
local function own(thing: Instance): boolean
	return thing:GetAttribute("Load") == true or thing:FindFirstAncestorWhichIsA("Tool") ~= nil
end
local function dress(character: Model, on: boolean)
	for _, thing in character:GetDescendants() do
		if not own(thing) then
			veil(thing, on)
		end
	end
end
function S:Now(p: Player): string?
	return now[p]
end
-- "off" gives everybody their avatar back.
function S:Be(p: Player, name: string)
	local kind = S.rules.find(S.cfg.kinds, name)
	assert(kind or name == "off", "No creature " .. name)
	now[p] = if kind then name else nil
	p:SetAttribute("Creature", now[p])
	local character = p.Character
	if character then
		dress(character, kind ~= nil)
	end
	S.Changed:Fire(p, name)
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["player/creature"]
	S.Changed = ctx.shared["core/signal"].new()
	local first = cfg.kinds[1]
	local start = if cfg.start ~= "" then cfg.start elseif first then first.name else ""
	local function watch(p: Player)
		p.CharacterAdded:Connect(function(character)
			if now[p] then
				dress(character, true)
			end
			-- Hats and clothes arrive one after the other.
			character.DescendantAdded:Connect(function(thing)
				if now[p] and not own(thing) then
					veil(thing, true)
				end
			end)
		end)
		if start ~= "" and start ~= "none" then
			S:Be(p, start)
		end
	end
	Players.PlayerAdded:Connect(watch)
	for _, p in Players:GetPlayers() do
		watch(p)
	end
	Players.PlayerRemoving:Connect(function(p)
		now[p] = nil
	end)
end
return S
