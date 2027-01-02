--!strict
--[[
	Reads what stands in a running game for a picture (Lune): parts, people, lamps,
	labels and, with a client, the screen. live.luau takes moments with it and
	check-story.luau films somebody who plays.
]]
local fs = require("@lune/fs")
local serde = require("@lune/serde")

export type Shot = { client: any, wide: number, tall: number, frame: any, fov: number, ahead: any, bare: boolean?, strides: { number }?, first: boolean?, film: boolean? }
return function(world: any, emulator: any)
	-- Where an attachment is: some set it in the part, some in the world.
	local function pointOf(a)
		local own, position = pcall(function()
			return a.Position
		end)
		if own and position then
			return (a.Parent.CFrame * emulator.roblox.CFrame.new(position)).Position
		end
		-- Nobody moved it yet, then it sits in the middle of its part.
		own, position = pcall(function()
			return a.WorldPosition
		end)
		return if own and position then position else a.Parent.Position
	end
	local printed: { any } = {}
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
	-- Meshes stay the same for a whole film: they lie once beside its pictures,
	-- a picture only names them. Otherwise every one would weigh 50 MB.
	local laid: { [string]: string } = {}
	local function shared(file: string, id: number): string
		local folder = file:match("^(.*)/[^/]*$") or "."
		local key = `{folder}/shapes/{id}.json`
		if not laid[key] then
			fs.writeDir(folder .. "/shapes")
			fs.writeFile(key, serde.encode("json", drawing(id)))
			laid[key] = `shapes/{id}.json`
		end
		return laid[key]
	end
	local map = world.workspace:FindFirstChild("Map")
	local people: { [string]: boolean } = {}
	for _, p in world.game:GetService("Players"):GetPlayers() do
		people[p.Name] = true
	end
	local function shape(item: any): string?
		local mesh = item:FindFirstChildWhichIsA("SpecialMesh")
		if mesh and mesh.MeshType.Name == "Brick" then
			return nil
		elseif mesh then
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
	-- `eye` is where the picture is taken from.
	-- How much of everybody the game hides from this camera.
	local veils = {}
	local function read(eye: any?): ({ any }, { any }, { any })
		local parts, bodies, tags, lights = {}, {}, {}, {}
		table.clear(veils)
		-- A button in the look of Roblox, for games that do not draw their own.
		local plain = if client then client.offer() else nil
		if plain and plain.Style == emulator.roblox.Enum.ProximityPromptStyle.Default then
			local at = plain.Parent.Position
			table.insert(tags, { at = { round(at.X), round(at.Y), round(at.Z) }, lines = { { text = `E  {plain.ActionText}`, color = "ffffff", size = 24 } }, w = 0, h = 0, pixels = { 260, 60 }, far = 0, top = true })
		end
		printed = {}
		local all = world.workspace:GetDescendants()
		local mine = if client then world.local_player:FindFirstChild("PlayerGui") else nil
		for _, gui in if mine then mine:GetChildren() else {} do
			if gui:IsA("BillboardGui") then
				table.insert(all, gui)
			end
		end
		for _, item in all do
			if item:IsA("BillboardGui") and item.Enabled then
				local on = item.Adornee or item.Parent
				local lines, plate = {}, false
				for _, l in item:GetDescendants() do
					if l:IsA("TextLabel") and l.Visible and l.Text ~= "" then
						plate = plate or l.BackgroundTransparency < 0.9
						table.insert(lines, { text = l.Text, color = l.TextColor3:ToHex(), edge = (if l:FindFirstChild("Letters") then l.Letters.Color else l.TextStrokeColor3 or l.TextColor3):ToHex(), size = if l.TextScaled then nil else l.TextSize })
					end
				end
				-- A sign with painted pictures is drawn the way it is built.
				local boxes = if client and item.Size.X.Scale == 0 then client.rects(item.Size.X.Offset, item.Size.Y.Offset, true, item) else {}
				-- A button on a thing is one as well, its key and its fill are no text.
				-- So is a word that stands on a plate of its own.
				local painted = (item.Name == "Touch" or plate) and #boxes > 0
				for _, b in boxes do
					painted = painted or b.sheet ~= nil or b.picture ~= nil
				end
				if on and (on:IsA("BasePart") or on:IsA("Attachment")) and (#lines > 0 or painted) then
					local at = (if on:IsA("Attachment") then pointOf(on) else on.Position) + item.StudsOffset + item.StudsOffsetWorldSpace
					table.insert(tags, { boxes = if painted then boxes else nil, at = { round(at.X), round(at.Y), round(at.Z) }, lines = lines, w = item.Size.X.Scale, h = item.Size.Y.Scale, pixels = { item.Size.X.Offset, item.Size.Y.Offset }, shift = if item.SizeOffset then { item.SizeOffset.X, item.SizeOffset.Y } else nil, far = item.MaxDistance, top = item.AlwaysOnTop or nil })
				end
				continue
			end
			local clear = if item:IsA("BasePart") then 1 - (1 - item.Transparency) * (1 - (item.LocalTransparencyModifier or 0)) else 0
			if not item:IsA("BasePart") or item:IsA("Terrain") or clear >= 1 and not item:FindFirstChildWhichIsA("SurfaceGui") then
				-- A lamp nobody sees still lights what stands around it.
				local light = if item:IsA("BasePart") then lamp(item) else nil
				if light and light.bright > 0 then
					table.insert(lights, { cframe = pose(item.CFrame), lamp = light })
				elseif item:IsA("Attachment") and item.Parent:IsA("BasePart") and lamp(item) then
					local at = pointOf(item)
					table.insert(lights, { cframe = pose(emulator.roblox.CFrame.new(at)), lamp = lamp(item) })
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
				-- Whoever looks out of their own head does not see it, Roblox hides it then.
				local head = item.Position + emulator.roblox.Vector3.new(0, 1.5, 0)
				local who = world.game:GetService("Players"):GetPlayerFromCharacter(item.Parent)
				-- Whoever is a creature is drawn by the game, not as an avatar.
				if item.Name == "HumanoidRootPart" and not (who and who:GetAttribute("Creature")) and (not eye or (head - eye).Magnitude > 2.2) then
					table.insert(bodies, pose(item.CFrame))
					table.insert(veils, round(item.LocalTransparencyModifier or 0))
				end
				-- What they hold belongs to the game, the avatar comes from Roblox.
				if item.Parent.Name ~= "Weapon" then
					continue
				end
			end
			local color = item.Color or emulator.roblox.Color3.new(1, 1, 1)
			local face = item:FindFirstChildWhichIsA("SurfaceGui")
			-- Print on small keys is painted in its own pixels, like a screen.
			if face and face.Name == "Print" and client then
				table.insert(printed, face)
				face = nil
			end
			local label = if face then face:FindFirstChildWhichIsA("TextLabel", true) else nil
			-- A block may be drawn larger than a part can be.
			local stretch = item:FindFirstChildWhichIsA("SpecialMesh")
			local wide = if stretch and stretch.MeshType.Name == "Brick" then stretch.Scale else emulator.roblox.Vector3.one
			table.insert(parts, {
				room = if owner then owner.Name else "",
				thing = thing,
				name = item.Name,
				size = { round(item.Size.X * wide.X), round(item.Size.Y * wide.Y), round(item.Size.Z * wide.Z) },
				cframe = pose(item.CFrame),
				color = if dark then { 0, 0, 0 } else { round(color.R), round(color.G), round(color.B) },
				material = if dark then "Neon" elseif item.Material then item.Material.Name else "Plastic",
				clear = if clear > 0 then round(clear) else nil,
				collide = item.CanCollide,
				lit = if item.CastShadow == false then true else nil,
				sign = if label then label.Text else nil,
				face = if face and face.Face.Name ~= "Front" then face.Face.Name else nil,
				ink = if label then label.TextColor3:ToHex() else nil,
				shape = shape(item),
				drawn = item:GetAttribute("Drawn"),
				lamp = lamp(item),
				-- Only what the running game lays on it, never what was planned.
				relief = if client and not item:FindFirstChild("Relief") then nil else item:GetAttribute("Relief"),
			})
		end
		return parts, bodies, tags, lights
	end
	-- Bytes of a painted picture as it looks right now, once per state.
	local stored: { [string]: boolean } = {}
	local function store(file: string, rect: any)
		local sheet = rect.sheet
		local own = sheet and client.pictures[sheet.id]
		if own then
			assert(not own.gone, "A label shows a picture that was thrown away")
			local name = `{(file:gsub("[^/]+$", ""))}sheet-{sheet.id}-{own.turn}-{own.size.X}.raw`
			-- One lying there from another game or an earlier build is not ours.
			if not stored[name] then
				stored[name] = true
				fs.writeFile(name, buffer.tostring(own.bytes))
			end
			sheet.file, sheet.w, sheet.h = name, own.size.X, own.size.Y
		end
	end
	local function write(file: string, shot: Shot): number
		client = shot.client
		local wide, tall, bare, frame, fov, ahead = shot.wide, shot.tall, shot.bare, shot.frame, shot.fov, shot.ahead
		-- The game makes glass of a roof between a player and their own camera.
		local models = client.system("world/models")
		local own_ = world.local_player and world.local_player.Character
		if models and own_ and own_.PrimaryPart and not shot.first then
			models:Clear(own_.PrimaryPart.Position + emulator.roblox.Vector3.new(0, 1.5, 0), shot.frame.Position, own_)
		end
		-- The nearest lamps shine, seen from where the picture is taken and not from
		-- where the player last stood. Without this far places came out pitch dark.
		local shining = client.system("world/lamps")
		if shining then
			shining:Settle(shot.frame.Position)
		end
		local parts, bodies, tags, lights = read(shot.frame.Position)
		local drawings = {}
		for _, p in parts do
			if p.drawn and not drawings[tostring(p.drawn)] then
				drawings[tostring(p.drawn)] = if shot.film then shared(file, p.drawn) else drawing(p.drawn)
			end
		end
		for _, t in tags do
			for _, rect in t.boxes or {} do
				store(file, rect)
			end
		end
		local screen = if bare then {} else client.rects(wide, tall, true)
		for _, rect in screen do
			store(file, rect)
			for _, p in if rect.picture then rect.picture.parts else {} do
				if p.drawn and not drawings[tostring(p.drawn)] then
					drawings[tostring(p.drawn)] = if shot.film then shared(file, p.drawn) else drawing(p.drawn)
				end
			end
		end
		-- Instruments that hang on a part of the world, painted in their own pixels.
		local panels = {}
		local own = if bare or not world.local_player then nil else world.local_player:FindFirstChild("PlayerGui")
		local hung = if own then own:GetChildren() else {}
		for _, gui in printed do
			table.insert(hung, gui)
		end
		for _, gui in hung do
			local on = if gui:IsA("SurfaceGui") then gui.Adornee else nil
			if on and on.Parent then
				local boxes = client.rects(gui.CanvasSize.X, gui.CanvasSize.Y, true, gui)
				for _, rect in boxes do
					store(file, rect)
				end
				table.insert(panels, { boxes = boxes, w = gui.CanvasSize.X, h = gui.CanvasSize.Y, at = pose(on.CFrame), size = { on.Size.X, on.Size.Y, on.Size.Z }, bright = gui.Brightness, taken = gui.LightInfluence })
			end
		end
		-- What one could use from here and really sees: where in the picture, how large.
		local uses = {}
		local focal = tall / 2 / math.tan(math.rad(fov) / 2)
		for _, one in if bare then {} else world.workspace:GetDescendants() do
			if not one:IsA("ProximityPrompt") or one.Enabled == false then
				continue
			end
			local holder = one.Parent
			local at = if holder:IsA("Attachment") then pointOf(holder) elseif holder:IsA("BasePart") then holder.Position else holder:GetPivot().Position
			local flat = frame:PointToObjectSpace(at)
			local far = -flat.Z
			if far < 3 or far > 90 then
				continue
			end
			local x, y, r = wide / 2 + flat.X / far * focal, tall / 2 - flat.Y / far * focal, 2.2 / far * focal
			if x < r or y < r or x > wide - r or y > tall - r then
				continue
			end
			local way = at - frame.Position
			local hit = world.workspace:Raycast(frame.Position, way)
			if not hit or (hit.Position - at).Magnitude < 4 or hit.Distance > way.Magnitude - 4 then
				table.insert(uses, { name = one.ActionText .. " " .. holder.Name, x = round(x / wide), y = round(y / tall), r = round(r / tall), far = round(far) })
			end
		end
		local light = world.game:GetService("Lighting")
		local blur = light:FindFirstChildOfClass("BlurEffect")
		local air = light:FindFirstChildOfClass("Atmosphere")
		local grade = light:FindFirstChildOfClass("ColorCorrectionEffect")
		local sky = light:FindFirstChildOfClass("Sky")
		local lid = world.workspace.Terrain:FindFirstChildOfClass("Clouds")
		local lean = if sky then sky.SkyboxOrientation else nil
		local studs = client.system("world/studs")
		-- Which figure a mesh belongs to: near and far it is another one (src/phone.ts).
		local baked, figures = client.system("core/baked"), {}
		for key, one in if baked then baked.made else {} do
			if one.mesh and key:find("^figure/") then
				figures[tostring(one.mesh:GetAttribute("Drawn"))] = key:sub(8)
			end
		end
		fs.writeFile(file, serde.encode("json", {
			-- Blocks of plastic without studs where the game draws none.
			sculpted = figures,
			smooth = if studs and studs.tile then nil else true,
			parts = parts,
			land = require("./land")(world.workspace:FindFirstChild("Map")),
			drawings = if next(drawings) then drawings else nil,
			people = if shot.first or #bodies == 0 then nil else bodies,
			veils = if #veils == 0 then nil else table.clone(veils),
			strides = if shot.first then nil else shot.strides,
			tags = if bare then {} else tags,
			lights = lights,
			view = { wide, tall },
			ahead = { ahead.X, ahead.Z },
			camera = { at = pose(frame), fov = fov },
			air = { lid = if lid and lid.Enabled ~= false then { color = lid.Color:ToHex(), cover = lid.Cover, much = math.min(1, lid.Density * 1.6) } else nil, density = if air then air.Density else nil, lean = if lean then { lean.X, lean.Y, lean.Z } else nil, color = if air then air.Color:ToHex() else "79c8ff", clock = light.ClockTime, saturation = grade and grade.Saturation or 0, inside = (light.Ambient.R + light.Ambient.G + light.Ambient.B) / 3, exposure = light.ExposureCompensation, contrast = grade and grade.Contrast or 0,
				bright = light.Brightness,
				-- What reaches every side under the sky, also away from sun and moon.
				room = light.Ambient:ToHex(),
				fill = light.OutdoorAmbient:ToHex(),
				-- How far shadows are open, measured against the colour of the air.
				open = if air then (light.OutdoorAmbient.R + light.OutdoorAmbient.G + light.OutdoorAmbient.B) / math.max(0.05, air.Color.R + air.Color.G + air.Color.B) else nil },
			screen = screen,
			panels = panels,
			uses = uses,
			stick = if client then client.service.TouchControlsEnabled else nil,
			blur = blur and blur.Size or 0,
		}))
		return #parts
	end
	return { read = read, write = write }
end
