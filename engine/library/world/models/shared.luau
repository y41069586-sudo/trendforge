--!strict
-- Reads models written as text and builds them. Only `build` needs Roblox.
local M = {}
export type Piece = {
	form: string,
	at: { number },
	size: { number },
	color: string,
	material: string,
	tilt: { number }?,
	clear: number,
}
local function three(text: string): { number }
	local out = {}
	for n in text:gmatch("[^,]+") do
		table.insert(out, tonumber(n) :: number)
	end
	assert(#out == 3, "A model line needs three numbers")
	return out
end
function M.parse(line: string): Piece
	local f = line:split("|")
	assert(#f == 5 or #f == 6, "Bad model line " .. line)
	local size = three(f[3])
	-- A thin flat pane of glass is a window, one looks through it.
	local side = { size[1], size[2], size[3] }
	table.sort(side)
	local pane = f[5] == "Glass" and (f[1] == "box" or f[1]:sub(1, 5) == "slope") and side[1] <= 0.2 and side[2] >= 0.6
	-- A sphere is only as large as its smallest side. Whoever writes a wide and flat
	-- ball means a cap or a cushion, that is an egg.
	local form = if f[1] == "ball" and side[3] > side[1] * 1.1 then "egg" else f[1]
	local tilt = if f[6] then three(f[6]) else nil
	-- Tiles are laid on floors and walls, a cup or a plate is glazed. Narrow boards
	-- that lean are the staves such a cup is bent from.
	local stave = tilt ~= nil and (tilt[1] ~= 0 or tilt[3] ~= 0) and side[2] <= 4
	local material = f[5]:gsub("%d", "")
	if material == "CeramicTiles" and (stave or form == "ball" or form == "egg" or form:sub(1, 5) == "round") then
		material = "SmoothPlastic"
	end
	return {
		form = form,
		at = three(f[2]),
		size = size,
		color = f[4],
		-- Glass70 is glass, 0.7 clear.
		material = material,
		clear = if pane then 0.72 else (tonumber(f[5]:match("%d%d$") or "0") :: number) / 100,
		tilt = tilt,
	}
end
-- A finish covers a whole model, so a lucky find stands out from afar.
function M.coat(piece: Piece, coat: string?, i: number, n: number): (string | number, string)
	-- Eyes and other very dark parts stay as they are, a face without eyes is none.
	local dark = true
	for k = 1, 5, 2 do
		dark = dark and (tonumber(piece.color:sub(k, k + 1), 16) or 255) < 72
	end
	local eye = piece.color == "ffffff" or dark
	if coat == nil or eye then
		return piece.color, piece.material
	elseif coat == "Golden" then
		if piece.material == "Neon" then
			return piece.color, piece.material
		end
		-- Light and dark of the model stay, so its drawing survives the gold.
		local light = 0
		for k, share in { 0.3, 0.59, 0.11 } do
			light += (tonumber(piece.color:sub(k * 2 - 1, k * 2), 16) or 255) / 255 * share
		end
		local golds = { "b8730f", "dc9414", "f0a81c", "ffc12e", "ffe794" }
		return golds[math.clamp(math.ceil(light * 5.4 - 0.4), 1, 5)], "Metal"
	elseif coat == "Crystal" then
		return if i % 3 == 0 then "e9fbff" else "8fe3ff", "Glass"
	elseif coat == "Midnight" then
		return if i % 4 == 0 then "b05cff" else "17102a", if i % 4 == 0 then "Neon" else "SmoothPlastic"
	end
	-- Prismatic: every part takes the next hue.
	return (i - 1) / math.max(1, n), "Neon"
end
-- Size and turn for a shape. Cylinders lie along their own X axis. An egg is a
-- block that shows a stretched ball.
function M.pose(piece: Piece): (string, { number }, number, number)
	local w, h, d = piece.size[1], piece.size[2], piece.size[3]
	local form = piece.form
	if form == "ball" then
		return "Ball", { w, h, d }, 0, 0
	elseif form == "round" then
		return "Cylinder", { h, w, d }, 0, 90
	elseif form == "roundX" then
		return "Cylinder", { w, h, d }, 0, 0
	elseif form == "roundZ" then
		return "Cylinder", { d, h, w }, 90, 0
	elseif form:sub(1, 5) == "slope" then
		local turn = tonumber(form:sub(6)) :: number
		return "Wedge", if turn % 2 == 1 then { d, h, w } else { w, h, d }, -90 * turn, 0
	end
	return "Block", { w, h, d }, 0, 0
end
-- Widest side of a model on the ground, tilts left out.
function M.span(lines: { string }): number
	local wide = 0
	for _, line in lines do
		local p = M.parse(line)
		wide = math.max(wide, math.abs(p.at[1]) * 2 + p.size[1], math.abs(p.at[3]) * 2 + p.size[3])
	end
	return wide
end
export type Options = { scale: number?, coat: string?, loose: boolean? }
-- Where a line of a model stands inside of it.
function M.rest(line: string): CFrame
	local piece = M.parse(line)
	local _, _, yaw, roll = M.pose(piece)
	local tilt = piece.tilt or { 0, 0, 0 }
	return CFrame.new(piece.at[1], piece.at[2], piece.at[3])
		* CFrame.fromEulerAnglesYXZ(math.rad(tilt[1]), math.rad(tilt[2]), math.rad(tilt[3]))
		* CFrame.Angles(0, math.rad(yaw), math.rad(roll))
end
-- The color a model is seen in: that of its biggest piece. The hidden middle wears it as
-- well, so whoever asks a model for its color never gets the grey of a bare part.
function M.tone(lines: { string }, coat: string?): (string | number)?
	local best, most = nil :: (string | number)?, 0
	for i, line in lines do
		local p = M.parse(line)
		local bulk = p.size[1] * p.size[2] * p.size[3]
		if p.clear < 0.5 and bulk > most then
			best, most = M.coat(p, coat, i, #lines), bulk
		end
	end
	return best
end
function M.build(lines: { string }, options: Options?): Model
	local o: Options = options or {}
	local k = o.scale or 1
	local model = Instance.new("Model")
	local root = Instance.new("Part")
	root.Name = "Root"
	root.Size = Vector3.new(1, 1, 1)
	root.Transparency = 1
	local tone = M.tone(lines, o.coat)
	if tone then
		root.Color = if type(tone) == "number" then Color3.fromHSV(tone, 0.6, 1) else Color3.fromHex(tone)
	end
	root.Anchored = true
	root.CanCollide = false
	root.CanQuery = false
	root.CanTouch = false
	root.Massless = true
	root.Parent = model
	model.PrimaryPart = root
	for i, line in lines do
		local piece = M.parse(line)
		local shape, size, yaw, roll = M.pose(piece)
		local color, material = M.coat(piece, o.coat, i, #lines)
		local tilt = piece.tilt or { 0, 0, 0 }
		local part = Instance.new("Part")
		part.Name = "P" .. i
		part.Shape = (Enum.PartType :: any)[shape]
		part.Size = Vector3.new(size[1], size[2], size[3]) * k
		part.CFrame = CFrame.new(piece.at[1] * k, piece.at[2] * k, piece.at[3] * k)
			* CFrame.fromEulerAnglesYXZ(math.rad(tilt[1]), math.rad(tilt[2]), math.rad(tilt[3]))
			* CFrame.Angles(0, math.rad(yaw), math.rad(roll))
		part.Color = if type(color) == "number" then Color3.fromHSV(color, 0.6, 1) else Color3.fromHex(color)
		part.Material = (Enum.Material :: any)[material]
		part.Transparency = piece.clear
		part.TopSurface = Enum.SurfaceType.Smooth
		part.BottomSurface = Enum.SurfaceType.Smooth
		part.CanCollide = false
		part.CanQuery = false
		part.CanTouch = false
		part.Massless = true
		part.Anchored = not o.loose
		if piece.form == "egg" then
			local mesh = Instance.new("SpecialMesh")
			mesh.MeshType = Enum.MeshType.Sphere
			mesh.Parent = part
		end
		part.Parent = model
		if o.loose then
			local weld = Instance.new("WeldConstraint")
			weld.Part0 = root
			weld.Part1 = part
			weld.Parent = part
		end
	end
	return model
end
-- A thread, rope, cable, hose or vine along a way: one line without cut ends, also
-- where it bends. The parts stand still and nobody bumps into them.
function M.strand(points: { Vector3 }, thick: number, color: Color3, material: Enum.Material): Model
	local model = Instance.new("Model")
	model.Name = "Strand"
	local function part(shape: Enum.PartType, size: Vector3, at: CFrame)
		local p = Instance.new("Part")
		p.Shape, p.Size, p.CFrame = shape, size, at
		p.Color, p.Material = color, material
		p.Anchored = true
		p.CanCollide, p.CanQuery, p.CanTouch = false, false, false
		p.TopSurface, p.BottomSurface = Enum.SurfaceType.Smooth, Enum.SurfaceType.Smooth
		p.Parent = model
	end
	for i, point in points do
		part(Enum.PartType.Ball, Vector3.new(thick, thick, thick), CFrame.new(point))
		local before = points[i - 1]
		local way = if before then point - before else Vector3.new(0, 0, 0)
		if before and way.Magnitude > 0.01 then
			local up = if math.abs(way.Unit.Y) > 0.95 then Vector3.new(1, 0, 0) else Vector3.new(0, 1, 0)
			part(Enum.PartType.Cylinder, Vector3.new(way.Magnitude, thick, thick), CFrame.lookAt((before + point) / 2, point, up) * CFrame.Angles(0, math.pi / 2, 0))
		end
	end
	return model
end
-- The bubble of a wish: paper at first, warm red when somebody has waited too long.
function M.wish(share: number): Color3
	return Color3.fromRGB(250, 244, 230):Lerp(Color3.fromRGB(240, 120, 84), math.floor(math.clamp(share, 0, 1) * 8) / 8)
end
return M
