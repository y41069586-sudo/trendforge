--!strict
-- Tells every device what to draw. Nothing here hurts anybody.
local S = {} :: any
--- kind burst, bolt, field, beam. data: at, to, size, seconds.
function S:Show(kind: string, element: string, data: any)
	local d = table.clone(data)
	d.kind, d.element = kind, element
	S.net:Send("all", "element", d)
end
--- Something wears an element as long as it is set, also for who comes later.
function S:Aura(thing: Instance, element: string?)
	thing:SetAttribute("Aura", element)
	if element then
		game:GetService("CollectionService"):AddTag(thing, "RisebrickAura")
	end
end
function S:Init(_cfg: any, ctx: any)
	S.net = ctx.systems["core/net"]
	local effects = ctx.systems["core/effects"]
	local looks = { burn = "fire", frozen = "ice", slow = "ice", poison = "poison", stun = "lightning", regen = "heart", haste = "wind", strong = "magic", shield = "light", immune = "light" }
	if effects then
		local function body(who: any): Instance?
			return if who:IsA("Player") then who.Character else who
		end
		effects.Began:Connect(function(who: any, key: string)
			local b = body(who)
			if b and looks[key] then
				b:SetAttribute("AuraOf", key)
				S:Aura(b, looks[key])
			end
		end)
		effects.Ended:Connect(function(who: any, key: string)
			local b = body(who)
			if b and b:GetAttribute("AuraOf") == key then
				b:SetAttribute("AuraOf", nil)
				S:Aura(b, nil)
			end
		end)
	end
end
return S
