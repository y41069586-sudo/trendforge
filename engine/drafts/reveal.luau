--!strict
-- One timeline for a find that opens: things, camera, light and effects at any moment.
-- Pure numbers, no Roblox services, so the film and the game show the same.
-- Five grades. A stronger one is longer, darker before and louder after.
export type Frame = { number } -- x,y,z, degrees x,y,z, scale x,y,z

local Reveal = {}
local PI, TAU = math.pi, math.pi * 2

local function clamp(v: number, a: number, b: number): number
	return math.max(a, math.min(b, v))
end
local function lerp(a: number, b: number, t: number): number
	return a + (b - a) * t
end
local function smooth(a: number, b: number, v: number): number
	local t = clamp((v - a) / (b - a), 0, 1)
	return t * t * (3 - 2 * t)
end
local function chance(i: number, salt: number): number
	local v = math.sin(i * 127.1 + salt * 311.7) * 43758.5453
	return v - math.floor(v)
end
-- Shoots past the goal and swings in, like a spring.
local function spring(t: number, speed: number, calm: number): number
	if t <= 0 then
		return 0
	end
	return 1 - math.exp(-calm * t) * math.cos(speed * t)
end
Reveal.spring = spring

local GRADES = {
	{ bang = 2.2, after = 2.6, rise = 0, dark = 0, slow = 0, power = 1, colors = { "ffe27a", "ffffff" } },
	{ bang = 2.8, after = 2.9, rise = 0, dark = 0.12, slow = 0, power = 1.7, colors = { "ffa52e", "fff0a8" } },
	{ bang = 4, after = 3.4, rise = 1.6, dark = 0.66, slow = 0.4, power = 2.7, colors = { "39e6ff", "ff5fc4", "b04dff" } },
	{ bang = 5.4, after = 4.2, rise = 2.6, dark = 0.88, slow = 0.7, power = 4, colors = { "ffd23f", "ff8a2b", "fff6c4" } },
	{
		bang = 7.6,
		after = 5.6,
		rise = 3.4,
		dark = 0.96,
		slow = 0.9,
		power = 6,
		colors = { "ffd84a", "ff4fb0", "39e6ff", "8a5bff", "7dff9a" },
	},
}
-- What the light in the cracks passes through, so nobody knows how good it gets.
local STEPS = { "ffffff", "5fc4ff", "c46bff", "ffd23f", "ff4fb0" }
local FLOOR = 2.8

function Reveal.length(grade: number): number
	return GRADES[grade].bang + GRADES[grade].after
end

-- Time runs slowly right after the shell breaks.
local function warped(since: number, slow: number): number
	-- First the shell bursts at full speed, then it hangs in the air.
	local burst = 0.17
	if slow <= 0 or since <= burst then
		return since
	end
	local crawl, ramp = 0.1, 0.35
	local u = since - burst
	if u < slow then
		return burst + u * crawl
	end
	u -= slow
	if u < ramp then
		return burst + slow * crawl + crawl * u + (1 - crawl) * u * u / (2 * ramp)
	end
	return burst + slow * crawl + crawl * ramp + (1 - crawl) * ramp / 2 + (u - ramp)
end

-- How bones move without any recorded animation. since: seconds since it came out.
local function pose(moves: { any }, t: number, since: number, open: number): { [string]: Frame }
	local out: { [string]: Frame } = {}
	for _, m in moves do
		local f = out[m.bone] or { 0, 0, 0, 0, 0, 0, 1, 1, 1 }
		out[m.bone] = f
		local late = math.max(0, since - (m.late or 0))
		local v = 0
		if m.kind == "swing" then
			v = math.sin(t * m.speed + (m.phase or 0))
			-- Down fast, up slowly, that gives a wing weight.
			if m.weight then
				v = math.sin(t * m.speed + (m.phase or 0) + 0.45 * v)
			end
		elseif m.kind == "spin" then
			v = t * m.speed
		elseif m.kind == "open" then
			-- From folded to its place with a swing.
			v = 1 - spring(late, m.speed or 11, m.calm or 5)
		elseif m.kind == "cheer" then
			local beat = clamp(since * 1.1 - (m.at or 0.9), 0, 1)
			v = math.sin(beat * PI) * (1 + 0.3 * math.sin(since * 26))
		end
		v = v * lerp(1, m.wild or 1, open)
		if m.axis then
			f[3 + m.axis] += v * m.by
		end
		if m.move then
			f[m.move] += v * m.by
		end
		if m.grow then
			for i = 7, 9 do
				f[i] = math.max(0.02, f[i] + v * m.by)
			end
		end
	end
	return out
end
Reveal.pose = pose

-- find: { egg, creature, grade, size, height, float, moves, shells }
function Reveal.at(find: any, t: number): any
	local g = GRADES[find.grade]
	local grade, power, colors = find.grade, g.power, g.colors
	local p = clamp(t / g.bang, 0, 1)
	local since = t - g.bang
	local w = warped(since, g.slow)
	local broke = since >= 0
	local fx: { any } = {}
	local dark_ = if broke then g.dark else 0
	local tall = find.height * find.size
	local things: { any } = {}
	local lights: { any } = {}

	-- The egg: falls in, wobbles stronger and stronger, holds its breath.
	local fall = clamp(t / 0.34, 0, 1)
	local land = t - 0.34
	local eggY = FLOOR + (1 - fall * fall) * 13
	local squash = if land > 0 then math.exp(-land * 7) * math.cos(land * 26) * 0.24 else -0.12
	local lift = g.rise * smooth(0.3, 0.72, p)
	eggY += lift + (if lift > 0 then math.sin(t * 3) * 0.12 * smooth(0.4, 0.6, p) else 0)
	-- Shakes come in beats, the pauses get shorter.
	local beat = (p ^ 1.7) * (3 + grade * 1.6)
	local hit = beat - math.floor(beat)
	local jolt = if p > 0.16 then math.exp(-hit * 4.5) * smooth(0.1, 0.3, p) else 0
	local wild = jolt * (0.5 + p) + smooth(0.72, 0.97, p) * 0.55
	local tiltZ = math.sin(t * 31) * wild * (7 + grade * 1.6)
	local tiltX = math.cos(t * 27) * wild * (4 + grade)
	local breath = smooth(0.9, 0.99, p)
	local crack = smooth(0.34, 0.95, math.floor(beat + 0.12) / (3 + grade * 1.6)) * (0.6 + 0.4 * p)
	local gather = if grade >= 3 then smooth(0.55, 0.97, p) else 0
	local turn = if grade >= 3 then 200 * smooth(0.35, 1, p) ^ 2 * (grade - 1.5) else 0
	local middle = { 0, eggY + 2.6, 0 }
	local lightColor = colors[1]
	if grade >= 3 then
		lightColor = STEPS[math.max(1, math.min(grade, 1 + math.floor(p * grade * 1.04)))]
	end

	if not broke then
		local eggPose: { [string]: Frame } = {}
		for i = 0, find.shells do
			-- Every beat the pieces stand a little further apart.
			local a = (i - 0.5) / find.shells * TAU
			local far = crack * (0.1 + 0.05 * grade) * (0.6 + 0.4 * chance(i, 3)) + jolt * crack * 0.1
			if i == 0 then
				eggPose["Shell0"] = { 0, -far * 0.4, 0 }
			else
				eggPose["Shell" .. i] = {
					math.cos(a) * far,
					far * 0.75,
					math.sin(a) * far,
					math.sin(a) * crack * 5,
					0,
					-math.cos(a) * crack * 5,
				}
			end
		end
		local core = 1.02 + 0.05 * math.sin(t * 20) * crack
		eggPose["Core"] = { 0, 0, 0, 0, 0, 0, core, core, core }
		local press = squash + breath * 0.17 - jolt * 0.05
		local small = if grade == 5 then 1 - 0.42 * smooth(0.93, 1, p) else 1
		table.insert(things, {
			model = find.egg,
			root = {
				0,
				eggY,
				0,
				tiltX,
				turn,
				tiltZ,
				(1 + press * 0.6) * small,
				(1 - press) * small,
				(1 + press * 0.6) * small,
			},
			pose = eggPose,
		})
		if crack > 0.02 then
			table.insert(fx, { kind = "glow", at = middle, size = (6 + grade * 2.2) * (0.6 + crack), color = lightColor, clear = 0.22 + 0.3 * crack })
			table.insert(lights, { at = middle, color = lightColor, power = crack * (0.5 + 0.35 * grade) })
			-- Light breaks out of the cracks.
			for i = 1, 3 + grade * 3 do
				local on = smooth(i / (4 + grade * 3), i / (4 + grade * 3) + 0.1, crack)
				if on > 0 then
					local a = chance(i, 1) * TAU + t * (0.25 + chance(i, 2) * 0.5) * (if i % 2 == 0 then 1 else -1)
					local up = lerp(-0.55, 0.95, chance(i, 4))
					local c = math.sqrt(1 - up * up)
					table.insert(fx, {
						kind = "ray",
						at = middle,
						dir = { math.cos(a) * c, up, math.sin(a) * c },
						from = 1.7,
						long = (4 + grade * 2.4) * on * (0.8 + 0.3 * math.sin(t * 9 + i)),
						wide = (0.5 + 0.13 * grade) * (0.6 + chance(i, 5)),
						color = if i % 3 == 0 then "ffffff" else lightColor,
						clear = 0.55 * on,
					})
				end
			end
		end
		if gather > 0 then
			-- Everything around is drawn in.
			for i = 1, 14 + grade * 14 do
				local life = (t * (0.8 + chance(i, 6) * 0.8) + chance(i, 7)) % 1
				local far = (1 - life) ^ 0.7 * (8 + grade * 2.5)
				local a = chance(i, 8) * TAU + life * 2.6
				local up = (chance(i, 9) - 0.4) * 1.5
				table.insert(fx, {
					kind = "spark",
					at = { math.cos(a) * far, middle[2] + up * far * 0.7, math.sin(a) * far },
					size = (0.35 + 0.6 * chance(i, 10)) * gather,
					color = if i % 2 == 0 then lightColor else colors[1 + i % #colors],
					clear = math.sin(life * PI) * gather,
				})
			end
			for i = 1, grade - 1 do
				local s = (t * 0.9 + i / (grade - 1)) % 1
				table.insert(fx, {
					kind = "ring",
					at = { 0, FLOOR + 0.12, 0 },
					size = lerp(9 + grade * 2, 2.2, s),
					wide = 0.6 + s * 0.9,
					color = lightColor,
					clear = math.sin(s * PI) * 0.7 * gather,
				})
			end
			if grade >= 3 then
				-- Lightning between the ground and the egg, new every moment.
				local tick = math.floor(t * 15)
				for i = 1, grade - 1 do
					if chance(tick, i) < 0.3 + 0.5 * gather then
						local a = chance(tick, i + 20) * TAU
						local points = {}
						for k = 0, 6 do
							local s = k / 6
							local far = lerp(4.5 + grade, 1.8, s)
							local off = if k == 0 or k == 6 then 0 else (chance(tick + k, i + 40) - 0.5) * 1.8
							table.insert(points, {
								math.cos(a + off * 0.25) * far,
								lerp(FLOOR + 0.1, middle[2] + 1, s) + off * 0.6,
								math.sin(a + off * 0.25) * far,
							})
						end
						table.insert(fx, { kind = "bolt", points = points, wide = 0.3, color = lightColor, clear = 1 })
					end
				end
			end
			if grade >= 4 then
				table.insert(fx, {
					kind = "pillar",
					at = { 0, FLOOR, 0 },
					wide = 4.6 * gather * (1 + 0.08 * math.sin(t * 24)),
					high = 60,
					color = lightColor,
					clear = 0.3 * gather,
				})
			end
		end
		if land > 0 and land < 0.55 then
			table.insert(fx, { kind = "ring", at = { 0, FLOOR + 0.12, 0 }, size = 2.4 + land * 13, wide = 1.1, color = "ffffff", clear = 1 - land / 0.55 })
		end
	else
		-- The shell flies apart.
		local eggPose: { [string]: Frame } = {}
		for i = 0, find.shells do
			local a = (i - 0.5) / find.shells * TAU
			local fast = (5.5 + power * 2.6) * (0.75 + 0.5 * chance(i, 11))
			local out = if i == 0 then 0 else fast * w
			local up = if i == 0 then 0 else (7 + power * 1.7) * (0.7 + 0.6 * chance(i, 12)) * w - 17 * w * w
			local gone = clamp(1.25 - w * 0.62, 0.02, 1)
			if i == 0 then
				if grade == 1 then
					eggPose["Shell0"] = { 0, 0, 0, 0, 0, 0, 1 + 0.12 * math.exp(-w * 6) * math.cos(w * 20), 1, 1 }
				else
					local k = clamp(1.3 - w * 1.5, 0.02, 1)
					eggPose["Shell0"] = { 0, math.max(FLOOR - eggY, -12 * w * w - w * 3), w * 7, w * 130, 0, w * 40, k, k, k }
				end
			else
				local low = FLOOR - eggY - 1.6
				eggPose["Shell" .. i] = {
					math.cos(a) * out,
					math.max(low, up),
					math.sin(a) * out,
					w * 420 * (chance(i, 13) - 0.3),
					w * 300 * (chance(i, 14) - 0.5),
					w * 480 * (chance(i, 15) - 0.5),
					gone,
					gone,
					gone,
				}
			end
		end
		eggPose["Core"] = { 0, 0, 0, 0, 0, 0, 0.01, 0.01, 0.01 }
		if w < 1.95 or grade == 1 then
			table.insert(things, { model = find.egg, root = { 0, eggY, 0, 0, turn, 0 }, pose = eggPose })
		end

		-- Out comes the find: small and stretched, then too big, then right.
		local grow = 0.12 + 0.88 * spring(w, if grade >= 4 then 7.5 else 10, 5.2 - grade * 0.35)
		local jump = if find.float then 0 else math.max(0, math.sin(clamp(w / 0.62, 0, 1) * PI)) * (2 + power * 0.7)
		local ground = if grade == 1 then FLOOR + 1.1 else FLOOR
		local settle = smooth(0, 0.62, w)
		local y = lerp(eggY + 2.6 - tall * 0.5 * grow, ground + (find.float or 0), settle) + jump
		if find.float then
			y += math.sin(t * 2.1) * 0.35 * smooth(0.5, 1.3, w)
		end
		local down = w - 0.62
		local press = if find.float or down < 0 then -0.16 * (1 - settle) else math.exp(-down * 6.5) * math.cos(down * 21) * 0.22
		-- Small hops of joy.
		if not find.float and w > 1.35 then
			local h = ((w - 1.35) * 1.7) % 1
			y += math.sin(h * PI) * 0.75
			press += math.exp(-h * 9) * 0.13 - math.sin(h * PI) * 0.07
		end
		local size = find.size * grow
		local spinIn = (1 - smooth(0.26, 0.95, w)) * 360
		table.insert(things, {
			model = find.creature,
			root = {
				0,
				y,
				0,
				0,
				spinIn + math.sin(t * 1.3) * 9,
				math.sin(t * 1.9) * 2.5,
				size * (1 + press * 0.7),
				size * (1 - press),
				size * (1 + press * 0.7),
			},
			pose = pose(find.moves, t, w, 1 - smooth(0.5, 1.6, w)),
		})
		middle = { 0, y + find.height * find.size * 0.5, 0 }

		-- The bang: a ball of light, rings, rays, sparks, paper.
		local ball = math.exp(-w * 5)
		table.insert(fx, { kind = "glow", at = { 0, eggY + 2.6, 0 }, size = (9 + power * 7) * (0.5 + w * 2.2), color = "ffffff", clear = ball })
		table.insert(fx, { kind = "glow", at = middle, size = (6 + power * 3.4), color = colors[1], clear = 0.42 * smooth(0, 0.3, w) })
		table.insert(lights, { at = { 0, eggY + 3, 0 }, color = colors[1], power = ball * (2 + power) + 0.5 * power ^ 0.6 })
		-- A soft light from the front, so the find shines even at night.
		table.insert(lights, { front = true, at = { 0, middle[2] + 5, -(9 + find.height * find.size) }, color = "fff4e0", power = dark_ * (5.5 + 0.05 * tall * tall) })
		for i = 1, math.min(5, grade + (if grade >= 3 then 1 else 0)) do
			local s = w - (i - 1) * 0.13
			local life = s / (0.5 + 0.12 * grade)
			if life > 0 and life < 1 then
				table.insert(fx, {
					kind = "ring",
					at = { 0, if i % 2 == 1 then FLOOR + 0.14 else eggY + 2.6, 0 },
					tilt = if i % 2 == 0 then { 62, i * 47, 0 } else nil,
					size = 2 + (1 - (1 - life) ^ 2.4) * (6 + power * 6.5),
					wide = (0.8 + power * 0.42) * (1 - life * 0.6),
					color = colors[1 + (i - 1) % #colors],
					clear = (1 - life) ^ 0.8 * smooth(0, 0.25, life),
				})
			end
		end
		-- A wheel of rays turns behind the find for as long as it is shown.
		local rays = 6 + grade * 4
		local shown = smooth(0.02, 0.35, w)
		if grade >= 2 then
			for i = 1, rays do
				table.insert(fx, {
					kind = "fan",
					at = middle,
					angle = i / rays * TAU + t * 0.35 * (if i % 2 == 0 then 1 else -0.6),
					from = find.height * find.size * 0.28,
					long = (5 + power * 4.6) * shown * (0.75 + 0.35 * chance(i, 21)),
					wide = 26 / rays * (1 + power * 0.18),
					color = colors[1 + i % #colors],
					clear = 0.34 * shown,
				})
			end
		end
		for i = 1, math.floor(8 + power * 26) do
			local a, up = chance(i, 31) * TAU, lerp(-0.1, 1, chance(i, 32))
			local c = math.sqrt(1 - math.min(1, up * up) * 0.9)
			local far = (6 + power * 4.2) * (0.35 + chance(i, 33)) * (1 - math.exp(-w * 3.4))
			local life = 1 - w / (0.9 + 0.35 * power ^ 0.5 + chance(i, 34) * 0.9)
			if life > 0 then
				table.insert(fx, {
					kind = "spark",
					at = { math.cos(a) * c * far, eggY + 2.6 + up * far - 2.6 * w * w, math.sin(a) * c * far },
					size = (0.5 + 1.1 * chance(i, 35)) * (0.7 + power * 0.1) * (0.4 + life * 0.6),
					color = if i % 3 == 0 then "ffffff" else colors[1 + i % #colors],
					clear = math.min(1, life * 2) * (0.65 + 0.35 * math.sin(t * 22 + i)),
				})
			end
		end
		local paper = { "ff5a4d", "ffcf3a", "39c6ff", "7ddc4a", "ff6bd8", "ffffff" }
		for i = 1, math.floor(10 + power * 20) do
			local a = chance(i, 41) * TAU
			local far = (2 + power * 2.3) * (0.4 + chance(i, 42)) * (1 - math.exp(-w * 2.6))
			local top = (4 + power * 2) * (0.5 + chance(i, 43)) * (1 - math.exp(-w * 3.6))
			local py = eggY + 2.6 + top - math.max(0, w - 0.25) * (2.2 + chance(i, 44) * 1.6)
			if py > FLOOR - 2 then
				table.insert(fx, {
					kind = "paper",
					at = { math.cos(a) * far + math.sin(t * 3 + i) * 0.3, py, math.sin(a) * far },
					tilt = { t * 260 * chance(i, 45) + i * 40, i * 77, t * 330 * chance(i, 46) },
					size = 0.34 + 0.22 * chance(i, 47),
					color = if grade >= 3 and i % 2 == 0 then colors[1 + i % #colors] else paper[1 + i % #paper],
				})
			end
		end
		if grade >= 4 then
			table.insert(fx, {
				kind = "pillar",
				at = { 0, FLOOR, 0 },
				wide = 4 + power * 2.2 * math.exp(-w * 1.5),
				high = 90,
				color = colors[1],
				clear = 0.75 * math.exp(-w * 1.6),
			})
			-- Fireworks far behind it.
			for n = 1, grade * 2 - 3 do
				local start = 0.5 + n * 0.42
				local s = (w - start) / 1.1
				if s > 0 and s < 1 then
					local cx, cy, cz = (chance(n, 51) - 0.5) * 62, 21 + chance(n, 52) * 13, 26 + chance(n, 53) * 8
					for i = 1, 30 do
						local up = 1 - 2 * (i - 0.5) / 30
						local c, a = math.sqrt(1 - up * up), i * 2.4
						local far = 8.5 * (1 - (1 - s) ^ 3)
						table.insert(fx, {
							kind = "spark",
							at = { cx + math.cos(a) * c * far, cy + up * far - 3 * s * s, cz + math.sin(a) * c * far },
							size = 1.7 * (1 - s * 0.5),
							color = colors[1 + n % #colors],
							clear = (1 - s) ^ 0.7,
						})
					end
				end
			end
		end
	end

	-- Night comes, so the light counts. It gets day again behind the find.
	local dark = g.dark * smooth(0.18, 0.62, p)
	if broke then
		dark = g.dark * lerp(1, if grade == 5 then 0.95 else 0.85, smooth(0.2, 1.6, w))
	end
	if grade >= 4 and dark > 0.5 then
		for i = 1, 90 do
			local a, up = chance(i, 61) * PI, 0.12 + chance(i, 62) * 0.9
			table.insert(fx, {
				kind = "spark",
				at = { math.cos(a) * 170, up * 105, math.sin(a) * 170 },
				size = 1.4 + chance(i, 63) * 2.6,
				color = if i % 5 == 0 then colors[2] else "ffffff",
				clear = (dark - 0.5) * 1.8 * (0.6 + 0.4 * math.sin(t * 2.4 + i)),
			})
		end
	end

	-- The camera: creeps in, is thrown back by the bang, then goes around the find.
	local near = lerp(23, 15.5 - (if grade == 5 then 2 else 0), smooth(0.05, 0.95, p) ^ 1.3)
	local around = lerp(-0.34, 0.14, smooth(0, 1, p))
	local aimY = lerp(FLOOR + 2.8, eggY + 2.5, smooth(0.2, 0.7, p))
	local eyeY = aimY + lerp(3.4, 0.8, p)
	local fov = 40 - 6 * breath
	if broke then
		local back = spring(w, 7, 6)
		near = lerp(near, 13.5 + (tall + (find.float or 0)) * (if grade == 4 then 1.06 elseif grade == 5 then 1.22 else 1.4), back)
		around += math.sin(math.min(w, 2.8) * 0.62) * 0.42
		aimY = lerp(aimY, FLOOR + (find.float or 0) * 0.8 + tall * 0.55, smooth(0.15, 0.8, w))
		eyeY = lerp(eyeY, aimY + 0.5 + tall * 0.05, smooth(0, 0.7, w))
		fov = 34 + 6 * smooth(0, 0.4, w) + 9 * math.exp(-w * 5) * math.min(1, power / 3)
	end
	local shake = if broke then math.exp(-w * 4.2) * 0.11 * power else jolt * 0.035 * grade + gather * 0.03 * grade
	local sx = (math.sin(t * 71) + math.sin(t * 43 + 1)) * shake
	local sy = (math.sin(t * 67 + 2) + math.sin(t * 47)) * shake
	local eye = { math.sin(around) * near + sx, eyeY + sy, -math.cos(around) * near }

	local flash = if broke then math.exp(-since * (7.5 - grade * 0.7)) * math.min(1, 0.3 + power * 0.18) else 0
	-- At the very top all goes black for a heartbeat before the light.
	local black = if grade == 5 and not broke then smooth(0.955, 0.985, p) else 0
	local word = if broke then spring(w - 0.75, 13, 7) else 0
	return {
		things = things,
		fx = fx,
		lights = lights,
		eye = eye,
		look = { sx * 0.4, aimY + sy * 0.4, 0 },
		fov = fov,
		dark = dark,
		tint = lightColor,
		flash = flash,
		black = black,
		word = word,
	}
end

-- What moves on the finds of the test. For other models a recipe names its own.
local function pair(m: any): { any }
	local other = table.clone(m)
	m.bone, other.bone = m.bone .. "L", other.bone .. "R"
	if m.axis ~= 1 then
		other.by = -m.by
	end
	return { m, other }
end
local function all(...: { any }): { any }
	local out = {}
	for _, list in { ... } do
		for _, m in list do
			table.insert(out, m)
		end
	end
	return out
end

Reveal.finds = {
	{
		name = "Fluffball Chick",
		rarity = "Common",
		odds = "1 in 2",
		egg = "Egg1",
		creature = "Chick",
		grade = 1,
		size = 0.86,
		height = 6,
		shells = 7,
		moves = all(
			pair({ bone = "Wing", kind = "swing", axis = 3, by = 16, speed = 19, wild = 2.6 }),
			pair({ bone = "Wing", kind = "cheer", axis = 3, by = 62, at = 0.9 }),
			{
				{ bone = "Head", kind = "swing", axis = 3, by = 6, speed = 4.4 },
				{ bone = "Head", kind = "swing", axis = 1, by = 4, speed = 8.8 },
				{ bone = "Crest", kind = "swing", axis = 1, by = 12, speed = 8.8, phase = -1.2 },
				{ bone = "Crest", kind = "open", grow = true, by = -0.9, late = 0.2 },
				{ bone = "Tail", kind = "swing", axis = 2, by = 18, speed = 17 },
			}
		),
	},
	{
		name = "Toasty Crab",
		rarity = "Rare",
		odds = "1 in 25",
		egg = "Egg2",
		creature = "Crab",
		grade = 2,
		size = 1.02,
		height = 5,
		shells = 7,
		moves = all(
			pair({ bone = "Claw", kind = "swing", axis = 3, by = 13, speed = 7.6, wild = 2 }),
			pair({ bone = "Claw", kind = "cheer", axis = 3, by = 34, at = 0.8 }),
			pair({ bone = "Claw", kind = "open", axis = 2, by = -80, late = 0.12 }),
			pair({ bone = "Legs", kind = "swing", axis = 3, by = 7, speed = 15.2 }),
			pair({ bone = "Eye", kind = "swing", axis = 3, by = 6, speed = 7.6, phase = -0.9 }),
			pair({ bone = "Eye", kind = "open", move = 2, by = -1.5, late = 0.42, speed = 15 }),
			{
				{ bone = "Body", kind = "swing", move = 1, by = 0.32, speed = 7.6 },
				{ bone = "Shell", kind = "swing", axis = 3, by = 5, speed = 7.6, phase = -1.4 },
			}
		),
	},
	{
		name = "Pulsar Moth",
		rarity = "Epic",
		odds = "1 in 800",
		egg = "Egg3",
		creature = "Moth",
		grade = 3,
		size = 1.12,
		height = 7,
		float = 1.6,
		shells = 7,
		moves = all(
			pair({ bone = "Up", kind = "swing", axis = 2, by = 27, speed = 7, weight = true, wild = 1.4 }),
			pair({ bone = "Low", kind = "swing", axis = 2, by = 24, speed = 7, phase = -0.8, weight = true, wild = 1.4 }),
			pair({ bone = "Up", kind = "open", axis = 2, by = 92, speed = 8, calm = 4 }),
			pair({ bone = "Low", kind = "open", axis = 2, by = 92, speed = 7, calm = 4, late = 0.1 }),
			pair({ bone = "Horn", kind = "swing", axis = 3, by = 9, speed = 7, phase = -1.5 }),
			{
				{ bone = "Body", kind = "swing", move = 2, by = 0.32, speed = 7, phase = 2.4 },
				{ bone = "Head", kind = "swing", axis = 3, by = 6, speed = 3.5 },
			}
		),
	},
	{
		name = "Zeppelin Whale",
		rarity = "Legendary",
		odds = "1 in 40,000",
		egg = "Egg4",
		creature = "Whale",
		grade = 4,
		size = 1.6,
		height = 11,
		float = 1.4,
		shells = 7,
		moves = all(pair({ bone = "Fin", kind = "swing", axis = 3, by = 24, speed = 3.6, weight = true, wild = 1.7 }), {
			{ bone = "Tail", kind = "swing", axis = 1, by = 11, speed = 3.6, phase = -0.9 },
			{ bone = "Fluke", kind = "swing", axis = 1, by = 19, speed = 3.6, phase = -1.9 },
			{ bone = "Prop", kind = "spin", axis = 3, by = 1, speed = 760 },
			{ bone = "Flag", kind = "swing", axis = 2, by = 24, speed = 9 },
			{ bone = "Body", kind = "swing", axis = 1, by = 4, speed = 3.6, phase = 0.6 },
			{ bone = "Body", kind = "swing", axis = 2, by = 21, speed = 1.1, phase = 2.6 },
		}),
	},
	{
		name = "The First Chick",
		rarity = "Secret",
		odds = "1 in 5,000,000",
		egg = "Egg5",
		creature = "First",
		grade = 5,
		size = 1.5,
		height = 10.5,
		float = 1.2,
		shells = 7,
		moves = all(
			pair({ bone = "Wing", kind = "swing", axis = 3, by = 15, speed = 4.2, weight = true, wild = 1.4 }),
			pair({ bone = "Tip", kind = "swing", axis = 3, by = 19, speed = 4.2, phase = -1.1, weight = true }),
			pair({ bone = "Wing", kind = "open", axis = 2, by = 96, late = 0.42, speed = 6, calm = 3.4 }),
			pair({ bone = "Tip", kind = "open", axis = 2, by = 74, late = 0.55, speed = 6, calm = 3.4 }),
			pair({ bone = "Leg", kind = "swing", axis = 1, by = 7, speed = 4.2, phase = 1 }),
			{
				{ bone = "Halo", kind = "spin", axis = 3, by = 1, speed = 26 },
				{ bone = "Halo", kind = "open", grow = true, by = -0.97, late = 0.8, speed = 7, calm = 4 },
				{ bone = "Crown", kind = "open", move = 2, by = 9, late = 0.95, speed = 9, calm = 6 },
				{ bone = "Crown", kind = "swing", move = 2, by = 0.14, speed = 3.1 },
				{ bone = "Head", kind = "swing", axis = 3, by = 4, speed = 2.1 },
				{ bone = "Tail", kind = "swing", axis = 1, by = 9, speed = 4.2, phase = -1.6 },
				{ bone = "Tail", kind = "swing", axis = 2, by = 8, speed = 2.1 },
			}
		),
	},
} :: { any }

return Reveal
