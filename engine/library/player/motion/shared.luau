--!strict
-- Motions as key poses. Angles in degrees around the right, up and back axis of
-- a joint. A raised arm is a positive pitch, a bent knee a negative one.
local M = {}
export type Pose = { [string]: { number } }
export type Key = { number | Pose }
export type Motion = { seconds: number, loop: boolean, keys: { { at: number, pose: Pose } } }

local function both(name: string, x: number, y: number, z: number): Pose
	return { ["Right" .. name] = { x, y, z }, ["Left" .. name] = { x, -y, -z } }
end
local function pose(...: Pose): Pose
	local out: Pose = {}
	for _, p in { ... } do
		for k, v in p do
			out[k] = v
		end
	end
	return out
end
local function motion(seconds: number, loop: boolean, keys: { { any } }): Motion
	local list = {}
	for _, k in keys do
		table.insert(list, { at = k[1] :: number, pose = k[2] :: Pose })
	end
	return { seconds = seconds, loop = loop, keys = list }
end
local wind: Pose = {
	RightShoulder = { -65, 0, 25 },
	RightElbow = { 70, 0, 0 },
	LeftShoulder = { 80, 0, -15 },
	Waist = { 14, -38, 0 },
	Neck = { 10, 30, 0 },
	RightHip = { -12, 0, 0 },
	LeftHip = { 24, 0, 0 },
	LeftKnee = { -14, 0, 0 },
}
local up = both("Shoulder", 168, 0, 14)
M.motions = {
	windup = motion(0.9, true, {
		{ 0, wind },
		{ 0.5, pose(wind, { RightShoulder = { -80, 0, 28 }, Waist = { 18, -44, 0 } }) },
		{ 1, wind },
	}),
	throw = motion(0.9, false, {
		{ 0, wind },
		{ 0.22, { RightShoulder = { 185, 0, 0 }, RightElbow = { 6, 0, 0 }, LeftShoulder = { -30, 0, -20 }, Waist = { 8, 18, 0 }, Neck = { 30, 0, 0 } } },
		{ 0.45, { RightShoulder = { 95, -20, 0 }, LeftShoulder = { -40, 0, -10 }, Waist = { -28, 34, 0 }, RightHip = { 20, 0, 0 }, LeftHip = { -14, 0, 0 } } },
		{ 1, {} },
	}),
	kick = motion(0.95, false, {
		{ 0, { RightHip = { -55, 0, 0 }, RightKnee = { -80, 0, 0 }, Waist = { 8, -20, 0 }, LeftShoulder = { 60, 0, -30 }, RightShoulder = { -40, 0, 30 } } },
		{ 0.25, { RightHip = { 105, 0, 0 }, RightKnee = { -4, 0, 0 }, Waist = { 22, 24, 0 }, LeftShoulder = { -50, 0, -40 }, RightShoulder = { 70, 0, 40 } } },
		{ 0.5, { RightHip = { 60, 0, 0 }, RightKnee = { -30, 0, 0 }, Waist = { 10, 10, 0 } } },
		{ 1, {} },
	}),
	cast = motion(1, false, {
		{ 0, pose(both("Shoulder", 200, 0, -8), { Waist = { 24, 0, 0 }, Neck = { 12, 0, 0 } }) },
		{ 0.3, pose(both("Shoulder", 78, 0, -14), { Waist = { -26, 0, 0 } }) },
		{ 0.7, pose(both("Shoulder", 62, 0, -14), { Waist = { -8, 0, 0 } }) },
		{ 1, {} },
	}),
	drop = motion(0.9, false, {
		{ 0, pose(both("Shoulder", 92, 0, -10), both("Elbow", 12, 0, 0)) },
		{ 0.25, pose(both("Shoulder", 88, 0, 46), { Waist = { -22, 0, 0 }, Neck = { -28, 0, 0 } }) },
		{ 1, {} },
	}),
	press = motion(0.7, false, {
		{ 0, { RightShoulder = { 150, 0, 0 }, RightElbow = { 30, 0, 0 } } },
		{ 0.25, { RightShoulder = { 62, 0, 0 }, Waist = { -24, 0, 0 } } },
		{ 1, {} },
	}),
	-- Blows. The first pose is the drawn back one, so every blow starts at once.
	slash = motion(0.42, false, {
		{ 0, { RightShoulder = { 105, 55, 0 }, RightElbow = { 40, 0, 0 }, Waist = { 4, -46, 0 }, Neck = { 0, 34, 0 }, LeftShoulder = { 30, 0, -24 }, LeftHip = { 18, 0, 0 }, RightHip = { -14, 0, 0 } } },
		{ 0.4, { RightShoulder = { 84, -50, 0 }, RightElbow = { 8, 0, 0 }, Waist = { -10, 40, 0 }, Neck = { 0, -26, 0 }, LeftShoulder = { -30, 0, -30 }, RightHip = { 22, 0, 0 }, LeftHip = { -16, 0, 0 } } },
		{ 1, {} },
	}),
	slashback = motion(0.42, false, {
		{ 0, { RightShoulder = { 84, -55, 0 }, RightElbow = { 34, 0, 0 }, Waist = { 0, 42, 0 }, Neck = { 0, -30, 0 }, LeftShoulder = { -20, 0, -24 }, RightHip = { 20, 0, 0 }, LeftHip = { -12, 0, 0 } } },
		{ 0.4, { RightShoulder = { 96, 50, 0 }, RightElbow = { 6, 0, 0 }, Waist = { -8, -44, 0 }, Neck = { 0, 30, 0 }, LeftShoulder = { 34, 0, -30 }, LeftHip = { 20, 0, 0 }, RightHip = { -14, 0, 0 } } },
		{ 1, {} },
	}),
	smash = motion(0.62, false, {
		{ 0, pose(both("Shoulder", 172, 0, -6), both("Elbow", 30, 0, 0), { Waist = { 24, 0, 0 }, Neck = { 12, 0, 0 }, RightHip = { -18, 0, 0 }, LeftHip = { 24, 0, 0 } }) },
		{ 0.35, pose(both("Shoulder", 34, 0, -8), { Waist = { -44, 0, 0 }, Neck = { 22, 0, 0 }, RightHip = { 30, 0, 0 }, LeftHip = { -10, 0, 0 }, RightKnee = { -34, 0, 0 } }) },
		{ 0.55, pose(both("Shoulder", 28, 0, -8), { Waist = { -40, 0, 0 }, Neck = { 20, 0, 0 }, RightHip = { 28, 0, 0 }, LeftHip = { -8, 0, 0 }, RightKnee = { -30, 0, 0 } }) },
		{ 1, {} },
	}),
	whirl = motion(0.7, false, {
		{ 0, pose(both("Shoulder", 88, 0, 62), { Waist = { 0, -60, 0 }, Neck = { 0, -30, 0 }, LeftHip = { 26, 0, 0 }, RightHip = { -20, 0, 0 } }) },
		{ 0.5, pose(both("Shoulder", 88, 0, 66), { Waist = { 0, 60, 0 }, Neck = { 0, 34, 0 }, LeftHip = { -20, 0, 0 }, RightHip = { 26, 0, 0 } }) },
		{ 1, {} },
	}),
	aim = motion(0.45, false, {
		{ 0, { LeftShoulder = { 92, 0, 0 }, RightShoulder = { 88, 34, 0 }, RightElbow = { 118, 0, 0 }, Waist = { 0, -26, 0 }, Neck = { 0, 22, 0 } } },
		{ 0.35, { LeftShoulder = { 98, 0, 0 }, RightShoulder = { 74, 62, 0 }, RightElbow = { 60, 0, 0 }, Waist = { 4, -30, 0 }, Neck = { 0, 26, 0 } } },
		{ 1, {} },
	}),
	lift = motion(1, true, {
		{ 0, pose(both("Shoulder", 34, 0, 16), both("Elbow", 128, 0, 0), both("Hip", 34, 0, 8), both("Knee", -52, 0, 0), { Waist = { -14, 0, 0 } }) },
		{ 0.45, pose(up, both("Elbow", 4, 0, 0), { Waist = { 6, 0, 0 }, Neck = { 12, 0, 0 } }) },
		{ 0.65, pose(up, both("Elbow", 8, 0, 0), { Waist = { 6, 0, 0 }, Neck = { 12, 0, 0 } }) },
		{ 1, pose(both("Shoulder", 34, 0, 16), both("Elbow", 128, 0, 0), both("Hip", 34, 0, 8), both("Knee", -52, 0, 0), { Waist = { -14, 0, 0 } }) },
	}),
	run = motion(0.5, true, {
		{ 0, { RightShoulder = { 62, 0, 0 }, LeftShoulder = { -52, 0, 0 }, RightElbow = { 82, 0, 0 }, LeftElbow = { 70, 0, 0 }, RightHip = { -34, 0, 0 }, LeftHip = { 58, 0, 0 }, RightKnee = { -28, 0, 0 }, LeftKnee = { -72, 0, 0 }, Waist = { -8, 8, 0 } } },
		{ 0.5, { RightShoulder = { -52, 0, 0 }, LeftShoulder = { 62, 0, 0 }, RightElbow = { 70, 0, 0 }, LeftElbow = { 82, 0, 0 }, RightHip = { 58, 0, 0 }, LeftHip = { -34, 0, 0 }, RightKnee = { -72, 0, 0 }, LeftKnee = { -28, 0, 0 }, Waist = { -8, -8, 0 } } },
		{ 1, { RightShoulder = { 62, 0, 0 }, LeftShoulder = { -52, 0, 0 }, RightElbow = { 82, 0, 0 }, LeftElbow = { 70, 0, 0 }, RightHip = { -34, 0, 0 }, LeftHip = { 58, 0, 0 }, RightKnee = { -28, 0, 0 }, LeftKnee = { -72, 0, 0 }, Waist = { -8, 8, 0 } } },
	}),
	carry = motion(1, true, { { 0, pose(up, both("Elbow", 12, 0, 0)) }, { 1, pose(up, both("Elbow", 12, 0, 0)) } }),
	-- Leaning into something heavy, step by step.
	push = motion(1.5, true, {
		{ 0, pose(both("Shoulder", 84, 0, 6), both("Elbow", 14, 0, 0), { Waist = { -26, 0, 0 }, Neck = { 18, 0, 0 }, RightHip = { 38, 0, 0 }, RightKnee = { -46, 0, 0 }, LeftHip = { -22, 0, 0 }, LeftKnee = { -8, 0, 0 } }) },
		{ 0.5, pose(both("Shoulder", 80, 0, 6), both("Elbow", 24, 0, 0), { Waist = { -31, 0, 0 }, Neck = { 22, 0, 0 }, RightHip = { -22, 0, 0 }, RightKnee = { -8, 0, 0 }, LeftHip = { 38, 0, 0 }, LeftKnee = { -46, 0, 0 } }) },
		{ 1, pose(both("Shoulder", 84, 0, 6), both("Elbow", 14, 0, 0), { Waist = { -26, 0, 0 }, Neck = { 18, 0, 0 }, RightHip = { 38, 0, 0 }, RightKnee = { -46, 0, 0 }, LeftHip = { -22, 0, 0 }, LeftKnee = { -8, 0, 0 } }) },
	}),
	-- Hanging on to a lever with the whole weight.
	haul = motion(1.2, true, {
		{ 0, pose(both("Shoulder", 112, 0, 4), both("Elbow", 30, 0, 0), both("Hip", 24, 0, 6), both("Knee", -34, 0, 0), { Waist = { 8, 0, 0 } }) },
		{ 0.55, pose(both("Shoulder", 78, 0, 4), both("Elbow", 52, 0, 0), both("Hip", 40, 0, 6), both("Knee", -62, 0, 0), { Waist = { -16, 0, 0 } }) },
		{ 1, pose(both("Shoulder", 112, 0, 4), both("Elbow", 30, 0, 0), both("Hip", 24, 0, 6), both("Knee", -34, 0, 0), { Waist = { 8, 0, 0 } }) },
	}),
	-- One arm out, slow and careful.
	reach = motion(2.4, true, {
		{ 0, { RightShoulder = { 92, 0, -6 }, RightElbow = { 12, 0, 0 }, Waist = { -14, -10, 0 }, Neck = { 8, 8, 0 } } },
		{ 0.5, { RightShoulder = { 95, 0, -4 }, RightElbow = { 16, 0, 0 }, Waist = { -16, -12, 0 }, Neck = { 10, 9, 0 } } },
		{ 1, { RightShoulder = { 92, 0, -6 }, RightElbow = { 12, 0, 0 }, Waist = { -14, -10, 0 }, Neck = { 8, 8, 0 } } },
	}),
	cheer = motion(0.8, true, {
		{ 0, pose(both("Shoulder", 150, 0, 24), both("Elbow", 40, 0, 0), both("Hip", 16, 0, 0), both("Knee", -30, 0, 0)) },
		{ 0.5, pose(both("Shoulder", 178, 0, 30), { Waist = { 10, 0, 0 }, Neck = { 14, 0, 0 } }) },
		{ 1, pose(both("Shoulder", 150, 0, 24), both("Elbow", 40, 0, 0), both("Hip", 16, 0, 0), both("Knee", -30, 0, 0)) },
	}),
	watch = motion(2, true, {
		{ 0, { Neck = { 34, 0, 0 }, Waist = { 10, 0, 0 }, RightShoulder = { 128, 0, -18 }, RightElbow = { 78, 0, 0 } } },
		{ 1, { Neck = { 34, 0, 0 }, Waist = { 10, 0, 0 }, RightShoulder = { 128, 0, -18 }, RightElbow = { 78, 0, 0 } } },
	}),
} :: { [string]: Motion }

local still = { 0, 0, 0 }
-- Joint angles at a time. Nil once a motion that plays once is over.
function M.sample(name: string, seconds: number): Pose?
	local m = assert(M.motions[name], "Unknown motion " .. name)
	local t = seconds / m.seconds
	if t > 1 then
		if not m.loop then
			return nil
		end
		t %= 1
	end
	local a, b = m.keys[1], m.keys[#m.keys]
	for i = 1, #m.keys - 1 do
		if t >= m.keys[i].at and t <= m.keys[i + 1].at then
			a, b = m.keys[i], m.keys[i + 1]
			break
		end
	end
	local k = (t - a.at) / math.max(1e-6, b.at - a.at)
	k = k * k * (3 - 2 * k)
	local out: Pose = {}
	for _, side in { a.pose, b.pose } do
		for joint in side do
			if not out[joint] then
				local p, q = a.pose[joint] or still, b.pose[joint] or still
				out[joint] = { p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k, p[3] + (q[3] - p[3]) * k }
			end
		end
	end
	return out
end
return M
