--!strict
-- Poses for people who dance, wave and sit. Angles as in player/motion.
local M = {}
type Pose = { [string]: { number } }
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
local function move(seconds: number, loop: boolean, keys: { any }): any
	local list = {}
	for _, k in keys do
		table.insert(list, { at = k[1], pose = k[2] })
	end
	return { seconds = seconds, loop = loop, keys = list }
end
local bend = pose(both("Hip", 24, 0, 4), both("Knee", -44, 0, 0))
local function groove(side: number): Pose
	return pose(bend, { RightShoulder = { 60 + side * 40, 0, 20 }, LeftShoulder = { 60 - side * 40, 0, -20 }, RightElbow = { 80, 0, 0 }, LeftElbow = { 80, 0, 0 }, Waist = { 0, side * 22, side * 10 }, Neck = { 4, -side * 16, 0 } })
end
local function floss(side: number): Pose
	return { RightShoulder = { side * 18, 0, side * 44 }, LeftShoulder = { -side * 18, 0, side * 44 }, Waist = { 0, 0, -side * 16 }, RightHip = { 4, 0, side * 12 }, LeftHip = { 4, 0, side * 12 }, RightKnee = { -14, 0, 0 }, LeftKnee = { -14, 0, 0 } }
end
M.moves = ({
	wave = move(0.7, true, { { 0, { RightShoulder = { 165, 0, 10 }, RightElbow = { 10, 0, 18 } } }, { 0.5, { RightShoulder = { 165, 0, 34 }, RightElbow = { 10, 0, -14 } } }, { 1, { RightShoulder = { 165, 0, 10 }, RightElbow = { 10, 0, 18 } } } }),
	clap = move(0.45, true, { { 0, pose(both("Shoulder", 80, 0, 26), both("Elbow", 40, 0, 0)) }, { 0.5, pose(both("Shoulder", 84, 0, -12), both("Elbow", 30, 0, 0)) }, { 1, pose(both("Shoulder", 80, 0, 26), both("Elbow", 40, 0, 0)) } }),
	groove = move(1, true, { { 0, groove(-1) }, { 0.25, pose(groove(-0.2), both("Hip", 10, 0, 4), both("Knee", -16, 0, 0)) }, { 0.5, groove(1) }, { 0.75, pose(groove(0.2), both("Hip", 10, 0, 4), both("Knee", -16, 0, 0)) }, { 1, groove(-1) } }),
	floss = move(0.7, true, { { 0, floss(-1) }, { 0.5, floss(1) }, { 1, floss(-1) } }),
	robot = move(2, true, { { 0, { RightShoulder = { 90, 0, 0 }, RightElbow = { 90, 0, 0 }, LeftShoulder = { 0, 0, -10 }, LeftElbow = { 90, 0, 0 }, Neck = { 0, 30, 0 } } }, { 0.22, { RightShoulder = { 90, 0, 0 }, RightElbow = { 0, 0, 0 }, LeftShoulder = { 0, 0, -10 }, LeftElbow = { 90, 0, 0 }, Neck = { 0, 30, 0 } } }, { 0.5, { RightShoulder = { 0, 0, 10 }, RightElbow = { 90, 0, 0 }, LeftShoulder = { 90, 0, 0 }, LeftElbow = { 90, 0, 0 }, Neck = { 0, -30, 0 }, Waist = { 0, -20, 0 } } }, { 0.72, { RightShoulder = { 0, 0, 10 }, RightElbow = { 90, 0, 0 }, LeftShoulder = { 90, 0, 0 }, LeftElbow = { 0, 0, 0 }, Neck = { 0, -30, 0 }, Waist = { 0, -20, 0 } } }, { 1, { RightShoulder = { 90, 0, 0 }, RightElbow = { 90, 0, 0 }, LeftShoulder = { 0, 0, -10 }, LeftElbow = { 90, 0, 0 }, Neck = { 0, 30, 0 } } } }),
	headbang = move(0.6, true, { { 0, pose({ Neck = { 20, 0, 0 }, Waist = { 8, 0, 0 } }, both("Shoulder", 30, 0, 10), both("Elbow", 90, 0, 0)) }, { 0.5, pose({ Neck = { -45, 0, 0 }, Waist = { -24, 0, 0 } }, both("Shoulder", 30, 0, 10), both("Elbow", 90, 0, 0), bend) }, { 1, pose({ Neck = { 20, 0, 0 }, Waist = { 8, 0, 0 } }, both("Shoulder", 30, 0, 10), both("Elbow", 90, 0, 0)) } }),
	bow = move(1.6, false, { { 0, {} }, { 0.3, { Waist = { -60, 0, 0 }, Neck = { -20, 0, 0 }, RightShoulder = { 60, 0, -30 }, RightElbow = { 80, 0, 0 } } }, { 0.7, { Waist = { -60, 0, 0 }, Neck = { -20, 0, 0 }, RightShoulder = { 60, 0, -30 }, RightElbow = { 80, 0, 0 } } }, { 1, {} } }),
	laugh = move(0.5, true, { { 0, { Waist = { -14, 0, 0 }, Neck = { 18, 0, 0 }, RightShoulder = { 46, 0, -24 }, RightElbow = { 90, 0, 0 } } }, { 0.5, { Waist = { -24, 0, 0 }, Neck = { 26, 0, 0 }, RightShoulder = { 46, 0, -24 }, RightElbow = { 96, 0, 0 } } }, { 1, { Waist = { -14, 0, 0 }, Neck = { 18, 0, 0 }, RightShoulder = { 46, 0, -24 }, RightElbow = { 90, 0, 0 } } } }),
	point = move(2, true, { { 0, { RightShoulder = { 92, 0, 0 }, Waist = { 0, -14, 0 } } }, { 1, { RightShoulder = { 92, 0, 0 }, Waist = { 0, -14, 0 } } } }),
} :: any) :: { [string]: any }
--- "RightShoulder 160,0,20 LeftHip 20,0,0" as a pose, for dances of a game's own.
function M.read(text: string): Pose
	local out: Pose = {}
	for name, x, y, z in string.gmatch(text, "(%a+) (%-?[%d%.]+),(%-?[%d%.]+),(%-?[%d%.]+)") do
		out[name] = { tonumber(x) :: number, tonumber(y) :: number, tonumber(z) :: number }
	end
	return out
end
--- Adds the moves of a game to those player/motion knows.
function M.add(motions: { [string]: any }, emotes: { any })
	for name, one in M.moves do
		motions["emote_" .. name] = one
	end
	for _, emote in emotes do
		if #emote.keys > 1 then
			local keys = {}
			for _, k in emote.keys do
				table.insert(keys, { k.at, M.read(k.pose) })
			end
			motions["emote_" .. emote.key] = move(emote.seconds, emote.loop, keys)
		end
	end
end
return M
