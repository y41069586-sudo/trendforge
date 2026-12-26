--!strict
--[[
	Reads what stands in a running game for a picture (Lune): parts, people, lamps,
	labels and, with a client, the screen. live.luau takes moments with it and
	check-story.luau films somebody who plays.
]]
local fs = require("@lune/fs")
local serde = require("@lune/serde")

export type Shot = { client: any, wide: number, tall: number, frame: any, fov: number, ahead: any, bare: boolean?, strides: { number }?, first: boolean? }
return function(world: any, emulator: any)
	local client: any = nil
	local function round(n: number): number
		return math.round(n * 1e4) / 1e4
	end
	-- A lamp in a part: color, how far it reaches, how bright it is.
	local function lamp(item: any): any
		local light = item:FindFirstChildWhichIsA("PointLight") or item:FindFirstChildWhichIsA("SpotLight")
		if not light or light.Enabled == false then
			return nil
		end
		return { color = light.Color:ToHex(), range = light.Range, bright = light.Brightness, shadows = light.Shadows, angle = if light:IsA("SpotLight") then light.Angle else nil }
	end
	local function pose(cf: any): { number }
		local out = {}
		for i, n in { cf:GetComponents() } do
			out[i] = round(n)
		end
		return out
	end
	-- The points of a sculpted mesh, moved to the size of a cube from -0.5 to 0.5.
	local function drawing(id: number): any
		local shape = client.meshes[id]
		local far = emulator.roblox.Vector3.new(0.01, 0.01, 0.01)
		for _, v in shape.points do
			far = far:Max(emulator.roblox.Vector3.new(math.abs(v.X), math.abs(v.Y), math.abs(v.Z)))
		end
		local out = { at = {}, normal = {}, color = {}, faces = {} }
		local function add(list: { number }, a: number, b: number, c: number)
			table.insert(list, math.round(a * 1e4) / 1e4)
			table.insert(list, math.round(b * 1e4) / 1e4)
			table.insert(list, math.round(c * 1e4) / 1e4)
		end
		for n, v in shape.points do
			add(out.at, v.X / far.X / 2, v.Y / far.Y / 2, v.Z / far.Z / 2)
			add(out.normal, shape.normals[n].X, shape.normals[n].Y, shape.normals[n].Z)
			add(out.color, shape.colors[n].R, shape.colors[n].G, shape.colors[n].B)
		end
		for _, f in shape.faces do
			add(out.faces, f[1] - 1, f[2] - 1, f[3] - 1)
		end
		return out
	end
	local map = world.workspace:FindFirstChild("Map")
	local people: { [string]: boolean } = {}
	for _, p in world.game:GetService("Players"):GetPlayers() do
		people[p.Name] = true
	end
	local function shape(item: any): string?
		local mesh = item:FindFirstChildWhichIsA("SpecialMesh")
		if mesh then
			return "Egg"
		elseif item:IsA("Part") and item.Shape.Name ~= "Block" then
			return item.Shape.Name
		end
		return nil
	end
	local named: { [any]: number }, counted: { [string]: number } = {}, {}
	local function number(name: string): number
		counted[name] = (counted[name] or 0) + 1
		return counted[name]
	end
	-- What the client added to the world is only there for one player.
	local function read(): ({ any }, { any }, { any })
		local parts, bodies, tags, lights = {}, {}, {}, {}
		for _, item in world.workspace:GetDescendants() do
			if item:IsA("BillboardGui") and item.Enabled then
				local on = item.Adornee or item.Parent
				local lines = {}
				for _, l in item:GetDescendants() do
					if l:IsA("TextLabel") and l.Visible and l.Text ~= "" then
						table.insert(lines, { text = l.Text, color = l.TextColor3:ToHex(), size = if l.TextScaled then nil else l.TextSize })
					end
				end
				if on and on:IsA("BasePart") and #lines > 0 then
					local at = on.Position + item.StudsOffset + item.StudsOffsetWorldSpace
					table.insert(tags, { at = { round(at.X), round(at.Y), round(at.Z) }, lines = lines, w = item.Size.X.Scale, h = item.Size.Y.Scale, pixels = { item.Size.X.Offset, item.Size.Y.Offset }, far = item.MaxDistance, top = item.AlwaysOnTop or nil })
				end
				continue
			end
			local clear = if item:IsA("BasePart") then 1 - (1 - item.Transparency) * (1 - (item.LocalTransparencyModifier or 0)) else 0
			if not item:IsA("BasePart") or item:IsA("Terrain") or clear >= 1 and not item:FindFirstChildWhichIsA("SurfaceGui") then
				-- A lamp nobody sees still lights what stands around it.
				local light = if item:IsA("BasePart") then lamp(item) else nil
				if light and light.bright > 0 then
					table.insert(lights, { cframe = pose(item.CFrame), lamp = light })
				end
				continue
			end
			local owner = item.Parent
			local body, dark = false, false
			-- Outside of the map the model that stands in the world, like a car.
			local thing = nil
			local inner = nil
			while owner and owner.Parent ~= map do
				if owner.Parent == world.workspace and owner ~= map then
					-- A folder is no thing, what lies in it is. Three planes are three things.
					local own = if inner and owner:IsA("Folder") then inner else owner
					named[own] = named[own] or number(own.Name)
					thing = `{own.Name}#{named[own]}`
				end
				inner = owner
				body = body or people[owner.Name] == true and owner.Parent == world.workspace
				local edge = owner:FindFirstChildOfClass("Highlight")
				dark = dark or edge ~= nil and (edge.FillTransparency or 0.5) < 0.5
				owner = owner.Parent
			end
			if body then
				if item.Name == "HumanoidRootPart" then
					table.insert(bodies, pose(item.CFrame))
				end
				-- What they hold belongs to the game, the avatar comes from Roblox.
				if item.Parent.Name ~= "Weapon" then
					continue
				end
			end
			local color = item.Color or emulator.roblox.Color3.new(1, 1, 1)
			local face = item:FindFirstChildWhichIsA("SurfaceGui")
			local label = if face then face:FindFirstChildWhichIsA("TextLabel", true) else nil
			table.insert(parts, {
				room = if owner then owner.Name else "",
				thing = thing,
				name = item.Name,
				size = { round(item.Size.X), round(item.Size.Y), round(item.Size.Z) },
				cframe = pose(item.CFrame),
				color = if dark then { 0, 0, 0 } else { round(color.R), round(color.G), round(color.B) },
				material = if dark then "Neon" else item.Material.Name,
				clear = if clear > 0 then round(clear) else nil,
				collide = item.CanCollide,
				lit = if item.CastShadow == false then true else nil,
				sign = if label then label.Text else nil,
				face = if face and face.Face.Name ~= "Front" then face.Face.Name else nil,
				ink = if label then label.TextColor3:ToHex() else nil,
				shape = shape(item),
				drawn = item:GetAttribute("Drawn"),
				lamp = lamp(item),
				relief = item:GetAttribute("Relief"),
			})
		end
		return parts, bodies, tags, lights
	end
	local function write(file: string, shot: Shot): number
		client = shot.client
		local wide, tall, bare, frame, fov, ahead = shot.wide, shot.tall, shot.bare, shot.frame, shot.fov, shot.ahead
		local parts, bodies, tags, lights = read()
		local drawings = {}
		for _, p in parts do
			if p.drawn and not drawings[tostring(p.drawn)] then
				drawings[tostring(p.drawn)] = drawing(p.drawn)
			end
		end
		local screen = if bare then {} else client.rects(wide, tall, true)
		for _, rect in screen do
			for _, p in if rect.picture then rect.picture.parts else {} do
				if p.drawn and not drawings[tostring(p.drawn)] then
					drawings[tostring(p.drawn)] = drawing(p.drawn)
				end
			end
		end
		local light = world.game:GetService("Lighting")
		local air = light:FindFirstChildOfClass("Atmosphere")
		local grade = light:FindFirstChildOfClass("ColorCorrectionEffect")
		fs.writeFile(file, serde.encode("json", {
			parts = parts,
			drawings = if next(drawings) then drawings else nil,
			people = if shot.first or #bodies == 0 then nil else bodies,
			strides = if shot.first then nil else shot.strides,
			tags = if bare then {} else tags,
			lights = lights,
			view = { wide, tall },
			ahead = { ahead.X, ahead.Z },
			camera = { at = pose(frame), fov = fov },
			air = { color = if air then air.Color:ToHex() else "79c8ff", clock = light.ClockTime, saturation = grade and grade.Saturation or 0, exposure = light.ExposureCompensation, contrast = grade and grade.Contrast or 0,
				-- How far shadows are open, measured against the colour of the air.
				open = if air then (light.OutdoorAmbient.R + light.OutdoorAmbient.G + light.OutdoorAmbient.B) / math.max(0.05, air.Color.R + air.Color.G + air.Color.B) else nil },
			screen = screen,
		}))
		return #parts
	end
	return { read = read, write = write }
end
