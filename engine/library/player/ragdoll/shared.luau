--!strict
local M = {}
-- How far each joint of a limp body may bend, in degrees.
M.limits = { Neck = 40, Waist = 30, RightShoulder = 100, LeftShoulder = 100, RightElbow = 70, LeftElbow = 70, RightHip = 80, LeftHip = 80, RightKnee = 70, LeftKnee = 70, RightWrist = 30, LeftWrist = 30, RightAnkle = 30, LeftAnkle = 30 } :: { [string]: number }
--- What a fall from that height does: nothing, going down, or also hurting.
function M.fall(height: number, from: number, hurt: number): (boolean, number)
	if from <= 0 or height < from then
		return false, 0
	end
	return true, (height - from) * hurt
end
return M
