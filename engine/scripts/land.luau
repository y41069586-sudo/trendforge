--!strict
-- The grown land of a map (world/land) as plain values for the pictures.
return function(map: any): any
	local kept = map and map:FindFirstChild("Land")
	if not kept then
		return nil
	end
	local function of(name: string): any
		return kept:GetAttribute(name)
	end
	return {
		x = of("X"),
		z = of("Z"),
		cell = of("Cell"),
		columns = of("Columns"),
		rows = of("Rows"),
		water = of("Water"),
		waves = of("Waves"),
		tint = (of("Tint") :: Color3):ToHex(),
		materials = of("Materials"),
		heights = kept.Heights.Value,
		stuff = kept.Stuff.Value,
	}
end
