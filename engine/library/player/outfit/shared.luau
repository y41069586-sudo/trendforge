--!strict
-- Which part of an avatar is what, for the old and the new body of Roblox.
local M = {}
M.top = { "Torso", "Left Arm", "Right Arm", "UpperTorso", "LowerTorso", "LeftUpperArm", "RightUpperArm", "LeftLowerArm", "RightLowerArm" }
M.bottom = { "Left Leg", "Right Leg", "LeftUpperLeg", "RightUpperLeg", "LeftLowerLeg", "RightLowerLeg" }
M.shoes = { "LeftFoot", "RightFoot" }
M.gloves = { "LeftHand", "RightHand" }
M.places = {
	head = { "Head" },
	body = { "UpperTorso", "Torso" },
	leftArm = { "LeftUpperArm", "Left Arm" },
	rightArm = { "RightUpperArm", "Right Arm" },
	leftHand = { "LeftHand", "Left Arm" },
	rightHand = { "RightHand", "Right Arm" },
} :: { [string]: { string } }
-- The size things are drawn for.
M.drawn = { head = { 1.2, 1.2, 1.2 }, body = { 2, 2, 1 }, leftArm = { 1, 2, 1 }, rightArm = { 1, 2, 1 }, leftHand = { 1, 1, 1 }, rightHand = { 1, 1, 1 } } :: { [string]: { number } }
-- How much larger or smaller a thing has to be on this body.
function M.fit(place: string, size: { number }): number
	local want = M.drawn[place]
	if not want then
		return 1
	end
	-- An old head is a wide box around a round mesh, its height is what counts.
	local k = if place == "head" then size[2] / want[2] else (size[1] / want[1] + size[2] / want[2]) / 2
	return math.clamp(k, 0.5, 1.8)
end
function M.find(outfits: { any }, name: string): any
	for _, o in outfits do
		if o.name == name then
			return o
		end
	end
	return nil
end
return M
