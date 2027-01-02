--!strict
-- Pictures as short lists of parts, about four studs tall. @1 and @2 take the
-- colour of the card and its darker twin, all other colours stay.
local M = {}
local S = "SmoothPlastic"
local function turned(count: number, line: (number) -> string): { string }
	local out = {}
	for i = 0, count - 1 do
		table.insert(out, line(i * 360 / count))
	end
	return out
end
local function join(...: { string }): { string }
	local out = {}
	for _, list in { ... } do
		table.move(list, 1, #list, #out + 1, out)
	end
	return out
end
local function ring(radius: number, angle: number): (string, string)
	local a = math.rad(angle)
	return string.format("%.2f", -math.sin(a) * radius), string.format("%.2f", 2 + math.cos(a) * radius)
end
local function stack(x: number, z: number, count: number): { string }
	local out = {}
	for i = 1, count do
		local y = 0.22 + (i - 1) * 0.44
		table.insert(out, `round|{x},{y},{z}|1.7,0.4,1.7|{if i % 2 == 0 then "ffd75a" else "f0a51e"}|{S}`)
	end
	return out
end
M.book = {
	coin = {
		`roundZ|0,2,0|3.7,3.7,0.7|e8950f|{S}`,
		`roundZ|0,2,-0.12|3.2,3.2,0.7|ffd24a|{S}`,
		`roundZ|0,2,-0.2|2.3,2.3,0.7|f3ac20|{S}`,
		`box|0,2,-0.3|0.62,1.5,0.7|ffe58a|{S}`,
	},
	coins = join(stack(-0.95, 0.4, 4), stack(0.95, 0.5, 7), stack(0.1, -0.9, 2), {
		`roundZ|-0.9,2.5,0|1.7,1.7,0.4|ffd75a|{S}|-20,0,14`,
	}),
	chest = {
		`box|0,0.85,0|3.6,1.7,2.4|8a4b22|{S}`,
		`roundX|0,1.75,0|3.6,2.4,2.4|a35c2b|{S}`,
		`box|0,1.75,0|3.7,0.26,2.5|ffcb45|{S}`,
		`roundX|-1.35,1.75,0|0.34,2.56,2.56|ffcb45|{S}`,
		`roundX|1.35,1.75,0|0.34,2.56,2.56|ffcb45|{S}`,
		`box|-1.35,0.85,0|0.34,1.72,2.52|ffcb45|{S}`,
		`box|1.35,0.85,0|0.34,1.72,2.52|ffcb45|{S}`,
		`box|0,1.6,-1.26|0.8,0.9,0.3|ffe79a|{S}`,
		`box|0,1.5,-1.42|0.2,0.42,0.1|4d2c14|{S}`,
	},
	shoe = {
		`box|0,0.3,0|3.9,0.5,1.5|ffffff|{S}`,
		`egg|-1.05,0.75,0|2.1,1.3,1.5|@1|{S}`,
		`egg|0.75,1.05,0|2.4,2,1.5|@1|{S}`,
		`round|1.15,1.8,0|1.4,1.1,1.3|@2|{S}`,
		`round|1.15,2.2,0|1.1,0.5,1|23262e|{S}`,
		`box|-0.25,1.35,0|0.22,0.5,1.4|ffffff|{S}|0,0,38`,
		`box|0.2,1.65,0|0.22,0.5,1.4|ffffff|{S}|0,0,38`,
		`egg|1.9,2.2,-0.7|1.7,0.55,0.25|ffffff|{S}|0,0,30`,
		`egg|1.95,1.75,-0.75|1.4,0.5,0.25|e4ebf5|{S}|0,0,18`,
		`egg|1.9,1.35,-0.78|1.1,0.45,0.25|cfd9e8|{S}|0,0,6`,
	},
	trail = {
		`egg|1.5,3,0|1.7,1.7,1.7|ffffff|Neon`,
		`egg|0.75,2.3,0.1|2.3,1.3,1.3|@1|Neon|0,0,42`,
		`egg|-0.3,1.4,0.2|2.3,0.95,0.95|@1|{S}|0,0,42`,
		`egg|-1.2,0.65,0.3|1.9,0.6,0.6|@2|{S}|0,0,42`,
		`box|-1.2,2.7,-0.3|0.5,0.5,0.5|ffe58a|Neon|45,0,45`,
		`box|0.9,0.8,-0.4|0.42,0.42,0.42|ffe58a|Neon|45,0,45`,
		`box|-0.3,3.5,0|0.32,0.32,0.32|ffffff|Neon|45,0,45`,
	},
	bag = {
		`egg|0,1.9,0.1|3,3.6,2|@1|{S}`,
		`box|0,1.4,0|2.7,2.4,1.7|@1|{S}`,
		`box|0,1.05,-0.95|2,1.3,0.6|@2|{S}`,
		`box|0,1.6,-1.05|2.1,0.3,0.6|ffd75a|{S}`,
		`box|0,1.4,-1.35|0.4,0.5,0.2|fff2c4|{S}`,
		`roundX|0,3.7,0|1.1,0.35,0.35|33363f|{S}`,
		`box|-1.1,3,0|0.35,1.2,0.4|33363f|{S}|0,0,-18`,
		`box|1.1,3,0|0.35,1.2,0.4|33363f|{S}|0,0,18`,
	},
	luck = {
		`egg|-0.95,2.95,0|1.9,1.9,0.8|35c24a|{S}`,
		`egg|0.95,2.95,0|1.9,1.9,0.8|49d95f|{S}`,
		`egg|-0.95,1.35,0|1.9,1.9,0.8|49d95f|{S}`,
		`egg|0.95,1.35,0|1.9,1.9,0.8|35c24a|{S}`,
		`ball|0,2.15,-0.2|0.8,0.8,0.8|a8f5a0|{S}`,
		`box|0.35,0.5,0.1|0.32,1.7,0.32|2a9a3c|{S}|0,0,20`,
	},
	flask = {
		`ball|0,1.5,0|3,3,3|@1|{S}`,
		`egg|0,2.05,-0.2|2.7,1,2.7|@2|{S}`,
		`round|0,3.1,0|1,1,1|dff2ff|{S}`,
		`round|0,3.55,0|1.35,0.25,1.35|ffffff|{S}`,
		`round|0,3.85,0|0.8,0.5,0.8|a8703c|{S}`,
		`egg|-0.8,2,-1.05|0.5,0.9,0.3|ffffff|{S}|0,0,-24`,
	},
	battery = {
		`round|0,1.7,0|2.1,3.1,2.1|2b2f39|{S}`,
		`round|0,2.75,0|2.2,1.05,2.2|@1|{S}`,
		`round|0,3.5,0|0.9,0.45,0.9|d7dce4|{S}`,
		`round|0,0.14,0|2.2,0.26,2.2|d7dce4|{S}`,
		`box|0.18,1.75,-1.05|0.36,0.9,0.2|ffe14d|Neon|0,0,-24`,
		`box|-0.18,1.05,-1.05|0.36,0.9,0.2|ffe14d|Neon|0,0,-24`,
	},
	torch = {
		`roundX|0.7,1.5,0|2.6,1,1|3a3f4b|{S}|0,0,-24`,
		`roundX|-0.85,2.2,0|1,1.7,1.7|@1|{S}|0,0,-24`,
		`roundX|-1.4,2.45,0|0.25,1.5,1.5|fff6c9|Neon|0,0,-24`,
		`box|0.4,2.15,0|0.6,0.2,0.4|ff6a4d|{S}|0,0,-24`,
		`roundX|1.85,0.98,0|0.3,1.1,1.1|22252d|{S}|0,0,-24`,
	},
	key = {
		`roundZ|0,3.05,0|1.9,1.9,0.5|f3ac20|{S}`,
		`roundZ|0,3.05,-0.05|0.95,0.95,0.52|5b3a10|{S}`,
		`box|0,1.35,0|0.5,2.5,0.42|ffd24a|{S}`,
		`box|0.5,0.4,0|0.7,0.42,0.42|ffd24a|{S}`,
		`box|0.45,1.1,0|0.55,0.38,0.42|ffd24a|{S}`,
	},
	heart = {
		`egg|-0.65,2.35,0|1.9,2.9,1.3|ff4258|{S}|0,0,38`,
		`egg|0.65,2.35,0|1.9,2.9,1.3|ff4258|{S}|0,0,-38`,
		`box|0,1.35,0|1.25,1.25,0.8|ff4258|{S}|0,0,45`,
		`egg|-0.95,2.9,-0.55|0.5,0.85,0.25|ffc2ca|{S}|0,0,38`,
	},
	bolt = {
		`box|0.3,2.95,0|1.05,2.1,0.7|ffd21f|{S}|0,0,26`,
		`box|0,2,0|1.9,0.6,0.7|ffd21f|{S}|0,0,12`,
		`box|-0.25,1.05,0|0.8,2.1,0.7|ffe45c|{S}|0,0,26`,
	},
	star = join(
		turned(5, function(a)
			local x, y = ring(0.85, a)
			return `egg|{x},{y},0|1.25,2.4,0.8|ffcf33|{S}|0,0,{a}`
		end),
		{ `egg|0,2,0|2,2,1|ffe173|{S}` }
	),
	crown = join({
		`round|0,0.7,0|3.3,1,3.3|f3ac20|{S}`,
		`round|0,0.75,0|2.9,1.02,2.9|7a2330|{S}`,
		`ball|0,0.75,-1.6|0.6,0.6,0.6|ff4258|{S}`,
	}, {
		`box|-1.4,1.75,-0.4|0.8,1.7,0.3|ffd24a|{S}|0,40,10`,
		`box|1.4,1.75,-0.4|0.8,1.7,0.3|ffd24a|{S}|0,-40,-10`,
		`box|0,1.95,-1.45|0.9,2,0.3|ffd24a|{S}`,
		`ball|-1.6,2.8,-0.4|0.6,0.6,0.6|6fd3ff|{S}`,
		`ball|1.6,2.8,-0.4|0.6,0.6,0.6|6fd3ff|{S}`,
		`ball|0,3.15,-1.45|0.7,0.7,0.7|ff4258|{S}`,
	}),
	magnet = {
		`round|-1.15,1.5,0|1.1,1.8,1.1|e5383b|{S}`,
		`round|1.15,1.5,0|1.1,1.8,1.1|e5383b|{S}`,
		`round|-1.15,0.35,0|1.12,0.7,1.12|e7ebf1|{S}`,
		`round|1.15,0.35,0|1.12,0.7,1.12|e7ebf1|{S}`,
		`roundX|0,3,0|1.6,1.1,1.1|e5383b|{S}`,
		`roundX|-0.95,2.65,0|1.1,1.1,1.1|e5383b|{S}|0,0,45`,
		`roundX|0.95,2.65,0|1.1,1.1,1.1|e5383b|{S}|0,0,-45`,
	},
	clock = {
		`roundZ|0,2,0|3.4,3.4,1|@1|{S}`,
		`roundZ|0,2,-0.15|2.8,2.8,1|fffaf0|{S}`,
		`box|0,2.5,-0.7|0.26,1.1,0.15|23262e|{S}`,
		`box|0.36,2,-0.7|0.85,0.24,0.15|e5383b|{S}`,
		`egg|-1.2,3.6,0|1.2,0.7,0.9|ffd24a|{S}|0,0,30`,
		`egg|1.2,3.6,0|1.2,0.7,0.9|ffd24a|{S}|0,0,-30`,
		`box|-1.1,0.4,0|0.35,0.9,0.35|@2|{S}|0,0,-28`,
		`box|1.1,0.4,0|0.35,0.9,0.35|@2|{S}|0,0,28`,
	},
	gift = {
		`box|0,1.2,0|2.9,2.4,2.9|@1|{S}`,
		`box|0,2.6,0|3.3,0.7,3.3|@1|{S}`,
		`box|0,1.5,0|0.7,3.02,3.36|ffe173|{S}`,
		`box|0,1.5,0|3.36,3.02,0.7|ffe173|{S}`,
		`egg|-0.75,3.4,0|1.5,0.9,0.7|ffe173|{S}|0,0,-24`,
		`egg|0.75,3.4,0|1.5,0.9,0.7|ffe173|{S}|0,0,24`,
		`ball|0,3.15,0|0.65,0.65,0.65|f3ac20|{S}`,
	},
	book = {
		`box|0,2,0|2.7,3.5,0.9|@1|{S}|0,24,0`,
		`box|0.2,2,0.02|2.6,3.2,0.6|fff6df|{S}|0,24,0`,
		`box|0,2,-0.05|2.72,3.52,0.3|@1|{S}|0,24,0`,
		`box|-0.05,2,-0.5|0.6,3.54,0.3|@2|{S}|0,24,0`,
		`box|-0.35,2.3,-0.42|0.95,0.95,0.12|ffe173|{S}|0,24,45`,
	},
	trade = {
		`box|-0.35,2.85,0|2.2,0.8,0.8|49c96a|{S}`,
		`box|1,2.85,0|1.15,1.15,0.8|49c96a|{S}|0,0,45`,
		`box|0.35,1.15,0|2.2,0.8,0.8|ff9f2e|{S}`,
		`box|-1,1.15,0|1.15,1.15,0.8|ff9f2e|{S}|0,0,45`,
	},
	gear = join(
		turned(8, function(a)
			local x, y = ring(1.45, a)
			return `box|{x},{y},0|0.75,0.8,0.8|@2|{S}|0,0,{a}`
		end),
		{ `roundZ|0,2,0|2.9,2.9,0.9|@1|{S}`, `roundZ|0,2,-0.1|1.15,1.15,0.9|23262e|{S}` }
	),
	shop = {
		`box|0,1.1,0.3|3.1,2.2,1.7|fff1d6|{S}`,
		`box|0,0.7,-0.65|3.3,1.4,0.5|a35c2b|{S}`,
		`box|0,1.45,-0.75|3.6,0.25,0.9|d98a45|{S}`,
		`box|-1.28,2.85,-0.4|0.66,0.4,2.4|ff4258|{S}|24,0,0`,
		`box|-0.64,2.85,-0.4|0.66,0.4,2.4|ffffff|{S}|24,0,0`,
		`box|0,2.85,-0.4|0.66,0.4,2.4|ff4258|{S}|24,0,0`,
		`box|0.64,2.85,-0.4|0.66,0.4,2.4|ffffff|{S}|24,0,0`,
		`box|1.28,2.85,-0.4|0.66,0.4,2.4|ff4258|{S}|24,0,0`,
		`ball|-0.7,1.9,-0.7|0.7,0.7,0.7|ffd24a|{S}`,
		`ball|0.65,1.95,-0.7|0.8,0.8,0.8|49c96a|{S}`,
	},
	medkit = {
		`box|0,1.6,0|3.4,2.5,1.5|f7f9fc|{S}`,
		`box|0,1.6,-0.7|0.75,1.8,0.2|e5383b|{S}`,
		`box|0,1.6,-0.7|1.8,0.75,0.2|e5383b|{S}`,
		`box|0,3.35,0|1.5,0.3,0.4|3a3f4b|{S}`,
		`box|-0.65,3.05,0|0.28,0.6,0.4|3a3f4b|{S}`,
		`box|0.65,3.05,0|0.28,0.6,0.4|3a3f4b|{S}`,
	},
	shield = {
		`box|0,2.6,0|3,2.2,0.7|@1|{S}`,
		`box|0,1.5,0|2.12,2.12,0.7|@1|{S}|0,0,45`,
		`box|0,2.2,-0.3|0.6,3,0.4|ffe173|{S}`,
		`box|0,2.7,-0.3|3.05,0.6,0.4|ffe173|{S}`,
		`ball|0,2.6,-0.5|0.9,0.9,0.9|fff6df|{S}`,
	},
	pickaxe = {
		`box|0.2,1.7,0|0.5,3.6,0.5|a35c2b|{S}|0,0,-34`,
		`box|0.95,2.95,0|0.8,0.8,0.8|6b7280|{S}|0,0,-34`,
		`egg|0.05,3.35,0|2.4,0.7,0.6|cfd6e2|{S}|0,0,8`,
		`egg|1.65,2.1,0|2.4,0.7,0.6|cfd6e2|{S}|0,0,-76`,
	},
	egg = {
		`egg|0,1.9,0|2.9,3.8,2.9|fff1d6|{S}`,
		`egg|-0.7,2.5,-1.02|0.9,0.9,0.4|@1|{S}|18,30,0`,
		`egg|0.65,1.6,-1.2|1.1,1.1,0.4|@1|{S}|-8,-26,0`,
		`egg|-0.55,1,-1.05|0.7,0.7,0.4|@2|{S}|-20,26,0`,
		`egg|0.4,3.05,-0.95|0.6,0.6,0.4|@2|{S}|34,-20,0`,
	},
	paw = {
		`egg|0,1.35,0|2.3,1.9,1|@1|{S}`,
		`egg|-1.45,2.4,0|0.95,1.3,0.9|@1|{S}|0,0,24`,
		`egg|-0.5,3.1,0|0.95,1.35,0.9|@1|{S}|0,0,8`,
		`egg|0.5,3.1,0|0.95,1.35,0.9|@1|{S}|0,0,-8`,
		`egg|1.45,2.4,0|0.95,1.3,0.9|@1|{S}|0,0,-24`,
	},
	apple = {
		`egg|-0.5,1.6,0|2.3,2.9,2.6|e5383b|{S}`,
		`egg|0.5,1.6,0|2.3,2.9,2.6|e5383b|{S}`,
		`box|0.1,3.2,0|0.25,0.9,0.25|6b3e1c|{S}|0,0,-14`,
		`egg|0.8,3.35,0|1.3,0.55,0.3|49c96a|{S}|0,0,22`,
		`egg|-0.95,2.2,-1|0.5,0.9,0.25|ffd0d2|{S}|0,20,-18`,
	},
	scroll = {
		`box|0,2,0|2.5,2.9,0.2|f2dcae|{S}`,
		`roundX|0,3.45,0|3.2,0.7,0.7|d9b877|{S}`,
		`roundX|0,0.55,0|3.2,0.7,0.7|d9b877|{S}`,
		`box|0,2.6,-0.12|1.7,0.18,0.1|8a6a3a|{S}`,
		`box|0,2.15,-0.12|1.7,0.18,0.1|8a6a3a|{S}`,
		`box|-0.3,1.7,-0.12|1.1,0.18,0.1|8a6a3a|{S}`,
		`roundZ|0.75,1.3,-0.15|0.75,0.75,0.2|c0272d|{S}`,
	},
	gem = {
		`box|0,2,0|2.3,2.3,2.3|@1|{S}|45,35,0`,
		`box|0,2,0|2.1,2.1,2.1|@2|{S}|0,45,45`,
		`box|-1.5,3.4,-0.4|0.35,0.35,0.35|ffffff|Neon|45,0,45`,
		`box|1.5,0.9,-0.4|0.28,0.28,0.28|ffffff|Neon|45,0,45`,
	},
	dumbbell = {
		`roundX|0,2,0|3.4,0.5,0.5|cfd6e2|{S}|0,24,20`,
		`roundX|-1.25,1.55,0.55|0.7,2.3,2.3|@1|{S}|0,24,20`,
		`roundX|1.25,2.45,-0.55|0.7,2.3,2.3|@1|{S}|0,24,20`,
		`roundX|-1.65,1.4,0.72|0.4,1.6,1.6|@2|{S}|0,24,20`,
		`roundX|1.65,2.6,-0.72|0.4,1.6,1.6|@2|{S}|0,24,20`,
	},
	crate = {
		`box|0,1.6,0|3,3,3|b87a3e|{S}`,
		`box|0,0.2,0|3.2,0.4,3.2|8a5527|{S}`,
		`box|0,3,0|3.2,0.4,3.2|8a5527|{S}`,
		`box|-1.4,1.6,-1.4|0.4,3,0.4|8a5527|{S}`,
		`box|1.4,1.6,-1.4|0.4,3,0.4|8a5527|{S}`,
		`box|1.4,1.6,1.4|0.4,3,0.4|8a5527|{S}`,
		`box|0,1.6,-1.52|0.45,3.4,0.12|9c6430|{S}|0,0,45`,
	},
	rocket = {
		`egg|0,2.3,0|1.6,3.6,1.6|f7f9fc|{S}`,
		`egg|0,3.55,0|1.1,1.3,1.1|e5383b|{S}`,
		`roundZ|0,2.5,-0.65|0.8,0.8,0.4|6fd3ff|{S}`,
		`box|-0.95,1.1,0|0.3,1.3,0.9|e5383b|{S}|0,0,-22`,
		`box|0.95,1.1,0|0.3,1.3,0.9|e5383b|{S}|0,0,22`,
		`egg|0,0.35,0|0.9,1.3,0.9|ffb12e|Neon`,
	},
	sword = {
		`box|0.45,2.65,0|0.7,3,0.25|e7ebf1|{S}|0,0,-34`,
		`box|0.4,2.65,-0.06|0.2,2.7,0.25|aeb8c8|{S}|0,0,-34`,
		`box|-0.5,1.25,0|1.7,0.4,0.5|f3ac20|{S}|0,0,-34`,
		`box|-0.9,0.65,0|0.4,1.1,0.4|7a4a22|{S}|0,0,-34`,
		`ball|-1.25,0.15,0|0.6,0.6,0.6|ffd24a|{S}`,
	},
	fish = {
		`egg|-0.3,2,0|3,1.9,1.1|@1|{S}`,
		`box|1.55,2,0|1.05,1.05,0.3|@2|{S}|0,0,45`,
		`egg|0,2.95,0|1.4,0.8,0.25|@2|{S}|0,0,-12`,
		`ball|-1.15,2.25,-0.42|0.5,0.5,0.3|ffffff|{S}`,
		`ball|-1.2,2.25,-0.56|0.25,0.25,0.2|14181f|{S}`,
	},
	wood = {
		`roundZ|-0.85,0.85,0|1.6,1.6,3|8a5527|{S}`,
		`roundZ|0.85,0.85,0|1.6,1.6,3|8a5527|{S}`,
		`roundZ|0,2.3,0|1.6,1.6,3|9c6430|{S}`,
		`roundZ|-0.85,0.85,-0.05|1.25,1.25,3|e8c48e|{S}`,
		`roundZ|0.85,0.85,-0.05|1.25,1.25,3|e8c48e|{S}`,
		`roundZ|0,2.3,-0.05|1.25,1.25,3|f0d09c|{S}`,
	},
	shell = join(
		turned(1, function()
			return `egg|0,0.6,0|1.5,0.9,1|f7c9b0|{S}`
		end),
		{
			`egg|-1.15,1.9,0|0.95,2.7,0.8|ffb59a|{S}|0,0,42`,
			`egg|-0.6,2.15,-0.1|0.95,3,0.85|ffd3c0|{S}|0,0,20`,
			`egg|0,2.25,-0.15|0.95,3.1,0.9|ffb59a|{S}`,
			`egg|0.6,2.15,-0.1|0.95,3,0.85|ffd3c0|{S}|0,0,-20`,
			`egg|1.15,1.9,0|0.95,2.7,0.8|ffb59a|{S}|0,0,-42`,
		}
	),
	flower = join(
		turned(6, function(a)
			local x, y = ring(1, a)
			return `egg|{x},{tonumber(y) :: number + 0.6},0|1.1,1.5,0.6|@1|{S}|0,0,{a}`
		end),
		{ `ball|0,2.6,-0.2|1.1,1.1,0.8|ffd24a|{S}`, `box|0,0.6,0.1|0.28,1.6,0.28|2a9a3c|{S}`, `egg|0.55,0.6,0|1.1,0.45,0.3|49c96a|{S}|0,0,24` }
	),
	ticket = {
		`box|0,2,0|3.6,1.9,0.35|@1|{S}|0,0,16`,
		`box|0,2,-0.05|3.1,1.45,0.35|@2|{S}|0,0,16`,
		`box|0,2,-0.2|0.9,0.9,0.2|ffe173|{S}|0,0,61`,
	},
	wheel = join(
		{ `roundZ|0,2,0|3.8,3.8,1.2|23262e|{S}`, `roundZ|0,2,-0.1|2.5,2.5,1.2|cfd6e2|{S}` },
		turned(5, function(a)
			local x, y = ring(0.75, a)
			return `box|{x},{y},-0.68|0.35,1.1,0.2|8d97a8|{S}|0,0,{a}`
		end),
		{ `ball|0,2,-0.6|0.8,0.8,0.6|@1|{S}` }
	),
	sock = {
		`round|0.45,2.6,0|1.5,2.6,1.3|@1|{S}`,
		`round|0.45,3.75,0|1.75,0.6,1.5|ffffff|{S}`,
		`round|0.45,2.85,0|1.54,0.35,1.34|ffffff|{S}`,
		`egg|0.35,1.1,0|1.7,1.7,1.35|@1|{S}`,
		`egg|-0.6,0.8,0|2.5,1.25,1.3|@1|{S}`,
		`egg|-1.35,0.78,0|1.2,1.2,1.34|@2|{S}`,
		`egg|0.8,1,0|1,1.2,1.38|@2|{S}`,
	},
	piggy = {
		`egg|0.1,1.9,0|3.2,2.5,2.4|ff9fb6|{S}`,
		`roundX|-1.6,1.8,-0.35|0.6,1,1|ff7d9b|{S}|0,-28,0`,
		`ball|-1.2,2.35,-0.95|0.35,0.35,0.35|23262e|{S}`,
		`egg|-0.7,3,-0.6|0.5,0.8,0.4|ff7d9b|{S}|0,0,20`,
		`round|-0.8,0.5,-0.6|0.6,1,0.6|ff7d9b|{S}`,
		`round|0.95,0.5,-0.6|0.6,1,0.6|ff7d9b|{S}`,
		`round|0.95,0.5,0.6|0.6,1,0.6|ff7d9b|{S}`,
		`box|0.25,3.1,0|0.9,0.15,0.3|7a2f45|{S}`,
		`roundZ|0.25,3.6,0|1.1,1.1,0.25|ffd24a|{S}`,
	},
	chip = {
		`roundZ|0,2,0|3.5,3.5,0.6|@1|{S}`,
		`box|0,2,-0.02|3.52,0.6,0.6|ffffff|{S}`,
		`box|0,2,-0.02|0.6,3.52,0.6|ffffff|{S}`,
		`roundZ|0,2,-0.1|2.4,2.4,0.6|@2|{S}`,
		`box|0,2,-0.25|0.9,0.9,0.6|ffd24a|{S}|0,0,45`,
	},
	core = {
		`ball|0,2,0|2,2,2|@1|Neon`,
		`box|0,3.45,0|2.6,0.6,2.6|3a4252|{S}`,
		`box|0,0.55,0|2.6,0.6,2.6|3a4252|{S}`,
		`box|-1.1,2,-1.1|0.3,2.4,0.3|8d97a8|{S}`,
		`box|1.1,2,-1.1|0.3,2.4,0.3|8d97a8|{S}`,
		`box|1.1,2,1.1|0.3,2.4,0.3|8d97a8|{S}`,
		`round|0,2,0|2.7,0.22,2.7|ffffff|{S}`,
	},
	wallet = {
		`box|0.1,3.1,0.1|2.7,0.9,0.5|49c96a|{S}|0,0,-6`,
		`box|0.2,3,0.35|2.7,0.9,0.4|38a755|{S}|0,0,5`,
		`box|0,1.6,0|3.5,2.5,0.9|8a4b22|{S}`,
		`box|0,1.6,-0.1|3.3,2.2,0.9|a35c2b|{S}`,
		`box|1.2,1.6,-0.35|1.3,0.9,0.6|8a4b22|{S}`,
		`roundZ|0.95,1.6,-0.6|0.5,0.5,0.3|ffd24a|{S}`,
	},
	ring = join(
		turned(12, function(a)
			local x, y = ring(1.15, a)
			return `box|{x},{(tonumber(y) or 0) - 0.6},0|0.68,0.4,0.6|ffd24a|{S}|0,0,{a}`
		end),
		{ `box|0,3.05,0|1.15,1.15,1.15|@1|{S}|45,35,0`, `box|0,2.62,0|1.1,0.35,0.9|f3ac20|{S}` }
	),
	locket = {
		`egg|0,1.6,0|2.4,2.8,0.8|cfd6e2|{S}`,
		`egg|0,1.6,-0.15|1.9,2.3,0.8|8d97a8|{S}`,
		`egg|0,1.6,-0.3|1.1,1.4,0.7|@1|{S}`,
		`roundZ|0,3.1,0|0.6,0.6,0.3|cfd6e2|{S}`,
		`box|-0.75,3.65,0|0.16,1.5,0.16|cfd6e2|{S}|0,0,58`,
		`box|0.75,3.65,0|0.16,1.5,0.16|cfd6e2|{S}|0,0,-58`,
	},
	case = {
		`box|0,1.6,0|3.6,2.5,1.1|@1|{S}`,
		`box|0,1.95,-0.05|3.64,0.22,1.1|@2|{S}`,
		`box|0,3.35,0|1.5,0.3,0.35|23262e|{S}`,
		`box|-0.65,3.05,0|0.3,0.6,0.35|23262e|{S}`,
		`box|0.65,3.05,0|0.3,0.6,0.35|23262e|{S}`,
		`box|-1.05,1.9,-0.55|0.45,0.6,0.2|ffd24a|{S}`,
		`box|1.05,1.9,-0.55|0.45,0.6,0.2|ffd24a|{S}`,
	},
	tag = {
		`box|0.25,1.9,0|2.7,1.9,0.35|@1|{S}|0,0,-24`,
		`box|-1.05,2.48,0|1.34,1.34,0.35|@1|{S}|0,0,21`,
		`roundZ|-1.15,2.52,-0.05|0.5,0.5,0.36|ffffff|{S}`,
		`ball|0.1,2.4,-0.15|0.5,0.5,0.35|ffffff|{S}`,
		`ball|0.85,1.45,-0.15|0.5,0.5,0.35|ffffff|{S}`,
		`box|0.48,1.92,-0.1|0.2,1.6,0.35|ffffff|{S}|0,0,-66`,
	},
	moneybag = {
		`egg|0,1.6,0|3.1,3,2.7|c98f4e|{S}`,
		`round|0,3.05,0|1.1,0.4,1.1|7a4a22|{S}`,
		`egg|0,3.55,0|1.7,0.9,1.3|c98f4e|{S}`,
		`roundZ|0,1.65,-1.3|1.35,1.35,0.3|ffd24a|{S}`,
		`box|0,1.65,-1.45|0.28,0.75,0.2|b9770f|{S}`,
	},
	map = {
		`box|-1.25,2,0|1.3,3,0.16|f3e3b8|{S}|0,24,0`,
		`box|0,2,0|1.3,3,0.16|ffefc6|{S}|0,-24,0`,
		`box|1.25,2,0|1.3,3,0.16|f3e3b8|{S}|0,24,0`,
		`box|-1.2,1.3,-0.2|0.8,0.7,0.16|7cc36a|{S}|0,24,0`,
		`box|0,2.4,-0.14|0.9,0.24,0.16|5aa9e0|{S}|0,-24,20`,
		`box|1.1,2.5,-0.26|0.9,0.24,0.16|@1|{S}|0,24,45`,
		`box|1.1,2.5,-0.26|0.9,0.24,0.16|@1|{S}|0,24,-45`,
	},
	photo = {
		`box|0,1.8,0|3.6,2.3,1.1|33363f|{S}`,
		`box|0,1.8,-0.03|3.64,0.9,1.12|@1|{S}`,
		`box|-0.1,3.1,0|1.5,0.5,0.9|33363f|{S}`,
		`round|1.3,3.05,0|0.5,0.35,0.5|d9534f|{S}`,
		`roundZ|0,1.8,-0.6|2,2,0.7|e6e9ef|{S}`,
		`roundZ|0,1.8,-0.75|1.5,1.5,0.7|23262e|{S}`,
		`ball|0,1.8,-0.95|1,1,0.5|5aa9e0|{S}`,
		`ball|-0.25,2.1,-1.15|0.3,0.3,0.2|ffffff|Neon`,
	},
	note = {
		`egg|-1,0.8,0|1.4,1.1,0.8|@1|{S}|0,0,20`,
		`egg|1.1,0.9,0|1.4,1.1,0.8|@1|{S}|0,0,20`,
		`box|-0.45,2.1,0|0.28,2.7,0.5|@2|{S}`,
		`box|1.65,2.2,0|0.28,2.7,0.5|@2|{S}`,
		`box|0.6,3.5,0|2.4,0.7,0.5|@1|{S}|0,0,3`,
	},
	glass = {
		`roundZ|-0.5,2.6,0|2.8,2.8,0.4|@1|{S}`,
		`roundZ|-0.5,2.6,-0.05|2.2,2.2,0.42|bfe6ff|{S}`,
		`box|-0.9,3,-0.3|0.7,0.24,0.1|ffffff|Neon|0,0,45`,
		`box|1.2,0.95,0|0.6,2,0.5|8a4b22|{S}|0,0,45`,
		`box|0.5,1.6,0|0.5,0.5,0.55|ffcb45|{S}|0,0,45`,
	},
	seal = join(
		turned(8, function(a)
			local x, y = ring(1.25, a)
			return `ball|{x},{(tonumber(y) or 0) + 0.4},0|1.1,1.1,0.6|b3202a|{S}`
		end),
		{
			`roundZ|0,2.4,0|2.9,2.9,0.65|c92f38|{S}`,
			`roundZ|0,2.4,-0.05|2,2,0.65|a01c25|{S}`,
			`box|0,2.4,-0.2|0.8,0.8,0.5|ffd24a|{S}|0,0,45`,
			`box|-0.6,0.6,0.1|0.7,1.5,0.2|ffd24a|{S}|0,0,-14`,
			`box|0.6,0.6,0.1|0.7,1.5,0.2|f3ac20|{S}|0,0,14`,
		}
	),
} :: { [string]: { string } }

-- The first line with a word that occurs in the text wins, so special things
-- stand above general ones.
local words: { { string } } = {
	{ "battery", "batter", "akku" },
	{ "torch", "torch", "flashlight", "lamp", "lantern", "taschenl", "fackel", "light", "licht" },
	{ "medkit", "medkit", "bandage", "first aid", "verband", "medi", "vitamin", "heilung" },
	{ "key", "key", "schlüssel", "lockpick", "dietrich", "keycard" },
	{ "sock", "sock", "socke" },
	{ "piggy", "piggy", "sparschwein" },
	{ "ring", "ring", "amulet", "amulett" },
	{ "locket", "locket", "medaillon", "necklace", "kette" },
	{ "chip", "chip", "processor", "chips" },
	{ "core", "core", "reactor", "reaktor", "overclock" },
	{ "wallet", "wallet", "geldbörse", "purse" },
	{ "seal", "seal", "siegel", "medal", "medaille" },
	{ "case", "business", "handshake", "briefcase", "koffer", "office" },
	{ "tag", "deal", "angebot", "discount", "rabatt", "sale" },
	{ "chest", "hoard", "hort" },
	{ "book", "ledger", "diary", "tagebuch" },
	{ "shoe", "shoe", "soles", "sandals", "sandalen", "sohlen", "boot", "sneaker", "schuh", "stiefel", "speed", "faster", "schnell", "run", "walk", "sprint", "legs", "tempo" },
	{ "trail", "trail", "spur", "comet", "glow", "schweif", "aura", "sparkle" },
	{ "bag", "bag", "backpack", "rucksack", "tasche", "carry", "storage", "beutel", "basket", "korb", "tragen" },
	{ "luck", "luck", "glück", "clover", "klee" },
	{ "dumbbell", "strength", "strong", "power", "kraft", "stark", "dumbbell", "hantel", "arm" },
	{ "magnet", "magnet" },
	{ "crown", "vip", "crown", "krone", "king", "queen", "royal" },
	{ "egg", "egg", "eier" },
	{ "chest", "chest", "truhe", "treasure", "schatz", "vault", "tresor" },
	{ "moneybag", "bundle", "handful", "payday" },
	{ "coins", "coin", "cash", "money", "münz", "geld", "gold", "income", "earn", "profit", "sell", "price", "verdien" },
	{ "heart", "heart", "health", "herz", "leben", "life", "lives", "revive" },
	{ "shield", "shield", "armor", "schild", "rüstung", "protect", "schutz" },
	{ "sword", "sword", "blade", "schwert", "knife", "messer", "damage", "attack" },
	{ "pickaxe", "pickaxe", "pick", "mine", "tool", "hammer", "spitzhacke", "axe", "werkzeug", "drill" },
	{ "flask", "potion", "trank", "drink", "elixir", "flask", "flasche", "bottle", "soda" },
	{ "bolt", "energy", "energie", "boost", "electric", "strom", "stamina", "ausdauer", "turbo" },
	{ "wheel", "wheel", "tire", "car", "reifen", "auto", "kart", "engine", "motor" },
	{ "rocket", "rocket", "rakete", "jet", "fly", "flug", "plane", "wing", "jump", "sprung" },
	{ "paw", "pet", "haustier", "animal", "tier", "dog", "cat", "hund", "katze" },
	{ "fish", "fish", "fisch", "angel", "rod", "bait" },
	{ "wood", "wood", "holz", "log", "campfire" },
	{ "shell", "shell", "muschel" },
	{ "flower", "flower", "seed", "plant", "blume", "samen", "pflanz", "garden", "garten" },
	{ "apple", "apple", "food", "fruit", "essen", "apfel", "snack", "bread", "brot", "pizza", "burger" },
	{ "scroll", "scroll", "map", "karte", "quest", "schriftrolle", "letter", "note" },
	{ "gem", "gem", "crystal", "diamond", "kristall", "diamant", "ruby", "jewel" },
	{ "book", "book", "buch", "index", "collection" },
	{ "clock", "time", "zeit", "clock", "uhr", "minute", "hour", "event" },
	{ "gift", "gift", "daily", "geschenk", "reward", "present" },
	{ "trade", "trade", "tausch", "swap" },
	{ "gear", "gear", "setting", "machine", "maschine", "upgrade", "worker", "auto" },
	{ "ticket", "ticket", "code", "pass", "skip" },
	{ "star", "star", "stern", "win", "best", "finish" },
}
-- Short words count only as whole words, "car" is not part of "scarf".
function M.guess(text: string): string
	local low = " " .. text:lower():gsub("[%p%d]", " ") .. " "
	for _, line in words do
		for i = 2, #line do
			local word = line[i]
			local from = 1
			while true do
				local a: any, b: any = low:find(word, from, true)
				if not a then
					break
				end
				local starts = low:sub(a - 1, a - 1) == " "
				local ends = low:sub(b + 1, b + 1) == " " or low:sub(b + 1, b + 2) == "s "
				if starts and (#word > 4 or ends) then
					return line[1]
				end
				from = b + 1
			end
		end
	end
	return "crate"
end
-- The name says most. Only when it says nothing, the description decides.
function M.face(name: string, about: string): string
	local first = M.guess(name)
	return if first == "crate" then M.guess(about) else first
end
function M.paint(lines: { string }, main: string, dark: string): { string }
	local out = {}
	for _, line in lines do
		table.insert(out, (line:gsub("@1", main):gsub("@2", dark)))
	end
	return out
end
return M
