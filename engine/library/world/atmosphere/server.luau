--!strict
--[[
	world/atmosphere: lighting, fog, colour grading per preset.
	Runs on the server so the look replicates to every player.
]]

local Lighting = game:GetService("Lighting")

type Preset = {
	clockTime: number,
	brightness: number,
	ambient: Color3,
	outdoorAmbient: Color3,
	density: number,
	haze: number,
	glare: number,
	atmosphereColor: Color3,
	decay: Color3,
	saturation: number,
	contrast: number,
	exposure: number,
	-- Light that spills over the edge of glowing things.
	bloom: number,
	-- How much of the sky clouds take, how thick they are, and their colour.
	-- A sky of one flat colour looks like a wall.
	cover: number,
	thick: number,
	cloud: Color3,
}

local PRESETS: { [string]: Preset } = {
	day = {
		clockTime = 14,
		brightness = 3,
		ambient = Color3.fromRGB(70, 70, 80),
		outdoorAmbient = Color3.fromRGB(150, 152, 162),
		density = 0.3,
		haze = 0.5,
		glare = 0.2,
		atmosphereColor = Color3.fromRGB(199, 214, 230),
		decay = Color3.fromRGB(106, 122, 140),
		saturation = 0.05,
		contrast = 0.05,
		exposure = 0,
		bloom = 0.3,
		cover = 0.5,
		thick = 0.45,
		cloud = Color3.fromRGB(255, 255, 255),
	},
	-- Like a toy box: clear air, deep colours, a blue sky.
	vivid = {
		clockTime = 14.2,
		brightness = 3,
		ambient = Color3.fromRGB(88, 86, 96),
		outdoorAmbient = Color3.fromRGB(160, 162, 172),
		density = 0.16,
		haze = 0.1,
		glare = 0.1,
		atmosphereColor = Color3.fromRGB(140, 205, 255),
		decay = Color3.fromRGB(70, 130, 210),
		saturation = 0.32,
		contrast = 0.12,
		exposure = 0,
		bloom = 0.6,
		cover = 0.52,
		thick = 0.5,
		cloud = Color3.fromRGB(255, 255, 255),
	},
	-- The first light after a long night.
	dawn = {
		clockTime = 7.3,
		brightness = 2.8,
		ambient = Color3.fromRGB(104, 92, 96),
		outdoorAmbient = Color3.fromRGB(186, 168, 164),
		density = 0.34,
		haze = 1.4,
		glare = 0.5,
		atmosphereColor = Color3.fromRGB(255, 205, 168),
		decay = Color3.fromRGB(112, 128, 160),
		saturation = 0.04,
		contrast = 0.05,
		exposure = 0,
		bloom = 0.4,
		cover = 0.58,
		thick = 0.45,
		cloud = Color3.fromRGB(255, 226, 208),
	},
	dusk = {
		-- At a quarter to six the sun of Roblox no longer reaches the ground.
		clockTime = 16.9,
		brightness = 2.8,
		ambient = Color3.fromRGB(104, 86, 94),
		outdoorAmbient = Color3.fromRGB(188, 160, 156),
		density = 0.38,
		haze = 1.6,
		glare = 0.6,
		atmosphereColor = Color3.fromRGB(255, 180, 140),
		decay = Color3.fromRGB(120, 70, 90),
		saturation = 0.1,
		contrast = 0.08,
		exposure = 0,
		bloom = 0.45,
		cover = 0.6,
		thick = 0.5,
		cloud = Color3.fromRGB(255, 196, 170),
	},
	night = {
		clockTime = 0,
		brightness = 0.6,
		ambient = Color3.fromRGB(25, 30, 45),
		outdoorAmbient = Color3.fromRGB(112, 128, 172),
		density = 0.4,
		haze = 0.8,
		glare = 0,
		atmosphereColor = Color3.fromRGB(60, 75, 110),
		decay = Color3.fromRGB(20, 25, 40),
		saturation = -0.1,
		contrast = 0.04,
		exposure = 0,
		bloom = 0.7,
		cover = 0.55,
		thick = 0.4,
		cloud = Color3.fromRGB(104, 116, 148),
	},
	horror = {
		clockTime = 0.5,
		-- Dark enough for a flashlight, never so dark that a phone shows nothing.
		brightness = 0.5,
		ambient = Color3.fromRGB(18, 20, 27),
		outdoorAmbient = Color3.fromRGB(104, 116, 146),
		density = 0.62,
		haze = 2.4,
		glare = 0,
		atmosphereColor = Color3.fromRGB(40, 42, 46),
		decay = Color3.fromRGB(10, 10, 12),
		-- More contrast would swallow everything dark, and most of it is dark here.
		saturation = -0.28,
		contrast = 0.06,
		exposure = 0,
		bloom = 0.35,
		cover = 0.72,
		thick = 0.6,
		cloud = Color3.fromRGB(58, 62, 74),
	},
	space = {
		clockTime = 0,
		brightness = 1.2,
		ambient = Color3.fromRGB(40, 35, 70),
		outdoorAmbient = Color3.fromRGB(70, 60, 120),
		density = 0.05,
		haze = 0,
		glare = 0,
		atmosphereColor = Color3.fromRGB(90, 70, 160),
		decay = Color3.fromRGB(30, 20, 70),
		saturation = 0.15,
		contrast = 0.12,
		exposure = 0,
		bloom = 0.9,
		cover = 0,
		thick = 0,
		cloud = Color3.fromRGB(255, 255, 255),
	},
	underwater = {
		clockTime = 12,
		brightness = 1.4,
		ambient = Color3.fromRGB(20, 60, 80),
		outdoorAmbient = Color3.fromRGB(40, 110, 140),
		density = 0.55,
		haze = 2,
		glare = 0,
		atmosphereColor = Color3.fromRGB(40, 140, 170),
		decay = Color3.fromRGB(10, 60, 90),
		saturation = 0.1,
		contrast = 0.05,
		exposure = -0.1,
		bloom = 0.5,
		cover = 0,
		thick = 0,
		cloud = Color3.fromRGB(255, 255, 255),
	},
}

local System = {}

local config: { [string]: any } = {}

local function ensure<T>(className: string, name: string): T
	local existing = Lighting:FindFirstChild(name)
	if existing and existing.ClassName == className then
		return (existing :: any) :: T
	end
	local created = Instance.new(className)
	created.Name = name
	created.Parent = Lighting
	return (created :: any) :: T
end

-- Everything a preset sets, worked out with the choices of this game.
type Look = { [string]: any }
local function lookOf(presetName: string): Look?
	local preset = PRESETS[presetName]
	if not preset then
		warn(`[world/atmosphere] unbekanntes Preset {presetName}`)
		return nil
	end
	local brightness = config.brightness or 1
	local ambient = Color3.new():Lerp(preset.ambient, math.min(brightness, 1))
	local outdoor = Color3.new():Lerp(preset.outdoorAmbient, math.min(brightness, 1))
	if brightness > 1 then
		-- Brighter than the preset: the shadows open too, not only the moon.
		ambient = preset.ambient:Lerp(Color3.new(1, 1, 1), (brightness - 1) * 0.12)
		outdoor = preset.outdoorAmbient:Lerp(Color3.new(1, 1, 1), (brightness - 1) * 0.12)
	end
	-- The own colour of this game: as bright as the preset, in another tone.
	local air = Color3.fromHex(config.air or "#000000")
	local own = math.max(air.R, air.G, air.B) > 0.02
	-- It is the colour of the time this game plays in. A morning after a blue night
	-- keeps its own, only a breath of the night stays in it.
	local much = if presetName == config.preset then 1 else 0.15
	local function toned(base: Color3, amount: number): Color3
		return base:Lerp(Color3.new(System.rules.tone(base, air, amount)), much)
	end
	if own then
		ambient = toned(ambient, 0.6)
		outdoor = toned(outdoor, 0.75)
	end
	local density, haze = System.rules.fog(preset.density, preset.haze, config.fog or 0.5)
	-- The art direction says how painted or how natural everything is.
	local natural = System.rules.natural(config.depth or 0.5)
	return {
		clock = preset.clockTime,
		brightness = preset.brightness * brightness,
		ambient = ambient,
		outdoor = outdoor,
		exposure = preset.exposure,
		density = density,
		haze = haze * natural.haze,
		diffuse = natural.diffuse,
		glare = preset.glare,
		air = if own then toned(preset.atmosphereColor, 1.25) else preset.atmosphereColor,
		decay = if own then toned(preset.decay, 1) else preset.decay,
		-- A chosen colour is not washed out again.
		saturation = (if own then math.max(preset.saturation, -0.08) else preset.saturation) + natural.saturation,
		contrast = preset.contrast + natural.contrast,
		bloom = preset.bloom,
		cover = math.clamp(preset.cover * (config.clouds or 0.5) * 2, 0, 1),
		thick = preset.thick,
		cloud = if own then preset.cloud:Lerp(toned(preset.cloud, 1), 0.6) else preset.cloud,
	}
end
local function put(v: Look)
	Lighting.ClockTime = v.clock
	Lighting.Brightness = v.brightness
	Lighting.Ambient = v.ambient
	Lighting.OutdoorAmbient = v.outdoor
	Lighting.ExposureCompensation = v.exposure
	Lighting.GlobalShadows = true
	-- Metal and water show the sky, shadows get some of its light.
	Lighting.EnvironmentDiffuseScale, Lighting.EnvironmentSpecularScale = v.diffuse, 1
	Lighting.GeographicLatitude = 20

	local atmosphere = ensure("Atmosphere", "TrendforgeAtmosphere") :: Atmosphere
	atmosphere.Density, atmosphere.Haze = v.density, v.haze
	atmosphere.Glare = v.glare
	atmosphere.Color = v.air
	atmosphere.Decay = v.decay

	local grading = ensure("ColorCorrectionEffect", "TrendforgeGrading") :: ColorCorrectionEffect
	grading.Saturation = v.saturation
	grading.Contrast = v.contrast
	grading.TintColor = Color3.fromHex(config.tint or "#ffffff")

	local bloom = ensure("BloomEffect", "TrendforgeBloom") :: BloomEffect
	bloom.Intensity = v.bloom
	bloom.Size = 24
	-- Above 1 only glowing things spill, white walls stay calm.
	bloom.Threshold = 1.4

	local clouds = workspace.Terrain:FindFirstChildOfClass("Clouds")
	if not clouds then
		clouds = Instance.new("Clouds")
		clouds.Name = "TrendforgeClouds"
		clouds.Parent = workspace.Terrain
	end
	local sky = clouds :: Clouds
	sky.Cover = v.cover
	sky.Density = v.thick
	sky.Color = v.cloud
	sky.Enabled = sky.Cover > 0.02
end

--- Applies a preset; other systems call this for chapter or cutscene moods.
function System:Apply(presetName: string)
	local look = lookOf(presetName)
	if look then
		put(look)
	end
end

-- A sky between two presets, share 0 to 1. The sun only ever goes forwards.
function System:Blend(from: string, to: string, share: number)
	local a, b = lookOf(from), lookOf(to)
	if not a or not b then
		return
	end
	local s = math.clamp(share, 0, 1)
	local mixed: Look = {}
	for key, v in a do
		local w = b[key]
		if key == "clock" then
			mixed[key] = System.rules.hour(v, w, s)
		elseif type(v) == "number" then
			mixed[key] = v + (w - v) * s
		else
			mixed[key] = v:Lerp(w, s)
		end
	end
	put(mixed)
end

-- Back to the light this game begins with.
function System:Reset()
	self:Apply(config.preset)
end

function System:Init(cfg: { [string]: any }, _ctx: any)
	config = cfg
	System.rules = _ctx.shared["world/atmosphere"]
end

function System:Start()
	self:Apply(config.preset)
end

return System
