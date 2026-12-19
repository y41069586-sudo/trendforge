--!strict
local S = {}
function S:Init(_cfg: any, ctx: any)
	local map: any = workspace:WaitForChild("Map")
	local sys = ctx.systems
	local trigger = sys["world/triggers"]
	local doors = sys["world/doors"]
	local goals = sys["story/objectives"]
	for _, room in ctx.world.rooms do
		local m = map[room.id]
		sys["world/lighting-zones"]:Register(room.id, m.Lamp, room.light, 24)
		local key = room.pickup
		if key then
			local card = m.Card
			trigger:Prompt(card, "Take access card", function(p: Player)
				if goals:Record("Take" .. key) then
					doors:Give(p, key)
					card:Destroy()
				end
			end, 7, 0.2)
		else
			trigger:Watch(room.id, m.Zone, "repeat")
			trigger.Entered:Connect(function(id: string)
				if id == room.id and goals:Record("Arrive") then
					sys["ui/notify"]:Send("all", "Route complete · " .. room.sign, "chapter")
				end
			end)
		end
	end
	for _, link in ctx.world.links do
		for _, part in map[link.from]:GetChildren() do
			if string.match(part.Name, "Door$") then
				doors:Register(link.lock, part, { key = link.lock })
			end
		end
	end
	doors.Opened:Connect(function(id: string)
		goals:Record("Open" .. id)
	end)
	goals:Begin(ctx.story)
end
return S
