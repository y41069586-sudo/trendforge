--!strict
-- What a hand does, as pure numbers: which way, how near, how deep, how closed.
local M = {}
export type Three = { number }
-- near 0 below the picture, 1 on the thing. deep pushes into it, back pulls it away,
-- up lifts it, side slides along it, twist turns the wrist, curl closes the fingers.
export type Stroke = { near: number, deep: number, back: number, up: number, side: number, twist: number, curl: number, spread: number }
export type Way = { both: boolean?, turns: boolean?, palm: string, curl: number }
-- palm says where the palm looks: at the thing, down, inwards between both hands,
-- or a finger that points at it.
M.ways = {
	press = { palm = "finger", curl = 0.2 },
	pat = { palm = "at", curl = 0.12, turns = true },
	knead = { palm = "at", curl = 0.3, both = true },
	push = { palm = "at", curl = 0.05, both = true },
	turn = { palm = "at", curl = 0.8 },
	pull = { palm = "side", curl = 0.95 },
	take = { palm = "side", curl = 0.75 },
	fold = { palm = "over", curl = 0.35, both = true },
	lift = { palm = "inward", curl = 0.35, both = true },
	cut = { palm = "side", curl = 1 },
	stir = { palm = "side", curl = 0.95 },
	hold = { palm = "side", curl = 0.95, both = true },
} :: { [string]: Way }
local verbs = {
	turn = "turn switch flip shut wind crank dial screw set tune adjust",
	pull = "pull open drag raise lower haul yank tug unlock latch",
	take = "take grab pick collect steal catch keep eat drink get grow plant place put drop give hand serve throw feed read",
	lift = "lift carry hoist move heave load unload stack",
	push = "push shove press_against break barricade knock hide",
	cut = "cut saw slice chop carve scrape hammer hit free smash",
	knead = "knead roll stretch squeeze pump massage wash scrub clean wipe shape mould press_dough",
	pat = "pat pet slap beat flatten tap drum spread sprinkle",
	fold = "fold wrap close pack tie bend seal pinch",
	stir = "stir mix whisk paint sweep polish brush",
	hold = "hold climb hang steer ride sit",
}
-- A label begins with its verb. Unknown ones point a finger at it.
function M.way(label: string, long: number?): string
	local first = label:lower():match("%a+") or ""
	for way, list in verbs :: { [string]: string } do
		if (" " .. list .. " "):find(" " .. first .. " ", 1, true) then
			local both = M.ways[way].both
			if both and long and long < 1.6 then
				return if way == "lift" or way == "hold" then "take" elseif way == "knead" then "pat" else "press"
			end
			return way
		end
	end
	return "press"
end
M.reach = 0.15
M.stay = 1.1
local function soft(t: number): number
	t = math.clamp(t, 0, 1)
	return t * t * (3 - 2 * t)
end
local function swing(t: number): number
	return if t <= 0 or t >= 1 then 0 else math.sin(t ^ 0.8 * math.pi)
end
-- What the hand does while the thing is held, `work` seconds since it is there.
local function hold(way: string, work: number, out: Stroke)
	local slow = soft(work / 0.25)
	if way == "turn" then
		out.twist = 35 * (1 - math.exp(-work * 1.6)) + math.sin(work * 5) * 5 * slow
		out.deep = 0.03
	elseif way == "pull" then
		out.back = 0.3 * (1 - math.exp(-work * 1.4)) + math.sin(work * 14) * 0.018 * slow
	elseif way == "lift" then
		-- Weight: it gives way late and trembles.
		out.up = 0.45 * soft((work - 0.15) / 0.8) + math.sin(work * 17) * 0.015 * slow
	elseif way == "push" then
		out.deep = 0.1 + 0.16 * (1 - math.exp(-work)) + math.sin(work * 6) * 0.03 * slow
	elseif way == "cut" then
		out.side = math.sin(work * 13) * 0.3 * slow
		out.deep = 0.06 + math.min(0.14, work * 0.05)
	elseif way == "knead" then
		out.deep = 0.12 + math.sin(work * 7) * 0.12 * slow
		out.side = math.cos(work * 7) * 0.1 * slow
	elseif way == "fold" then
		-- Under the edge first, then over with it.
		out.side = -0.12 * slow
		out.up = 0.06 * slow
	elseif way == "stir" then
		out.side = math.sin(work * 7) * 0.28 * slow
		out.back = (1 - math.cos(work * 7)) * 0.2 * slow
	elseif way == "hold" then
		out.up = math.sin(work * 2.2) * 0.02
	else
		out.deep = 0.05 * slow
	end
end
-- `t` seconds since the hand set out, `hit` when it was done (nil while it is held),
-- `from` how near it was already, `pace` seconds between two presses.
function M.stroke(way: string, t: number, hit: number?, from: number, pace: number): Stroke
	local w = M.ways[way] or M.ways.press
	local out: Stroke = { near = 0, deep = 0, back = 0, up = 0, side = 0, twist = 0, curl = w.curl, spread = 0 }
	-- Who presses fast has a shorter way to go.
	local quick = math.clamp(pace / 0.45, 0.45, 1)
	local go = M.reach * quick
	out.near = from + (1 - from) * soft(t / go)
	-- Fingers close only when they are there.
	local there = soft((t - go * 0.6) / 0.1)
	out.curl = 0.15 + (w.curl - 0.15) * there
	local work = math.max(0, t - go)
	local after = if hit then t - math.max(hit, go) else -1
	hold(way, if hit then math.min(work, math.max(0, hit - go)) else work, out)
	if after < 0 then
		return out
	end
	local kept = table.clone(out)
	out.deep, out.back, out.up, out.side, out.twist = 0, 0, 0, 0, 0
	local long = 0.24 * quick
	local k = swing(after / long)
	if way == "turn" then
		out.twist = 35 + 45 * k
	elseif way == "pull" then
		out.back = 0.3 + 0.35 * k
	elseif way == "take" then
		-- It comes along.
		out.back = 0.8 * soft(after / 0.3)
		out.up = 0.25 * soft(after / 0.3)
	elseif way == "lift" then
		out.up = 0.45 + 0.3 * k
	elseif way == "cut" then
		out.deep, out.side = 0.3 * k, 0.25 * k
	elseif way == "push" then
		out.deep = 0.26 + 0.3 * k
	elseif way == "fold" then
		out.side, out.up, out.twist = -0.42 * k, 0.24 * math.sin(k * math.pi), 38 * k
		out.deep = 0.12 * k
	elseif way == "stir" then
		out.side, out.back = 0.3 * k, 0.2 * k
	else
		out.deep = 0.24 * k
	end
	-- Out of the hold into the stroke without a jump.
	local over = soft(after / 0.1)
	for _, key in { "deep", "back", "up", "side", "twist" } do
		(out :: any)[key] = (kept :: any)[key] * (1 - over) + (out :: any)[key] * over
	end
	-- Afterwards it stays over the thing for a moment, another press may come.
	local rest = after - long
	if rest > 0 then
		local up = soft(rest / 0.16) * (if way == "take" then 1 else 0.4)
		local gone = soft((rest - M.stay) / 0.35)
		out.near = 1 - up - (1 - up) * gone
		out.curl += (0.2 - out.curl) * soft(rest / 0.2)
	end
	return out
end
-- Pressed at the wrong moment: the hand slides off, fingers wide open.
function M.slip(t: number): Stroke
	local k = swing(t / 0.45)
	return {
		near = 1 - 0.45 * soft(t / 0.45) - 0.55 * soft((t - 0.6) / 0.3),
		deep = 0,
		back = 0.15 * k,
		up = 0.3 * k,
		side = 0.7 * soft(t / 0.3) + math.sin(t * 40) * 0.05 * (1 - soft(t / 0.5)),
		twist = 30 * k,
		curl = 0,
		spread = 1 - soft((t - 0.45) / 0.3),
	}
end
-- Two bones between a shoulder and a wrist, the elbow leaves towards `out`. An upper
-- arm may be longer than a real one, its end lies outside of the picture.
function M.elbow(shoulder: Three, wrist: Three, fore: number, out: Three): Three
	local d = { wrist[1] - shoulder[1], wrist[2] - shoulder[2], wrist[3] - shoulder[3] }
	local long = math.max(0.05, math.sqrt(d[1] ^ 2 + d[2] ^ 2 + d[3] ^ 2))
	local upper = math.max(1.15, long - fore + 0.25)
	local reach = math.min(long, upper + fore - 0.02)
	local along = math.clamp((upper * upper - fore * fore + reach * reach) / (2 * reach), -upper, upper)
	local high = math.sqrt(math.max(0, upper * upper - along * along))
	local n = { d[1] / long, d[2] / long, d[3] / long }
	local dot = out[1] * n[1] + out[2] * n[2] + out[3] * n[3]
	local side = { out[1] - n[1] * dot, out[2] - n[2] * dot, out[3] - n[3] * dot }
	local wide = math.max(1e-4, math.sqrt(side[1] ^ 2 + side[2] ^ 2 + side[3] ^ 2))
	local p = {}
	for i = 1, 3 do
		p[i] = shoulder[i] + n[i] * along + side[i] / wide * high
	end
	return p
end
-- Which hand goes: the one on that side of the picture, in turn at the same place.
function M.hand(x: number, last: number, again: boolean, way: string): number
	local w = M.ways[way]
	if again and w and w.turns then
		return -last
	elseif again then
		return last
	end
	return if x < -0.25 then -1 else 1
end
return M
