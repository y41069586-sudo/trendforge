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
}

local PRESETS: { [string]: Preset } = {
	day = {
		clockTime = 14,
		brightness = 3,
		ambient = Color3.fromRGB(70, 70, 80),
		outdoorAmbient = Color3.fromRGB(128, 128, 140),
		density = 0.3,
		haze = 0.5,
		glare = 0.2,
		atmosphereColor = Color3.fromRGB(199, 214, 230),
		decay = Color3.fromRGB(106, 122, 140),
		saturation = 0.05,
		contrast = 0.05,
		exposure = 0,
		bloom = 0.3,
	},
	-- Like a toy box: clear air, deep colours, a blue sky.
	vivid = {
		clockTime = 14.2,
		brightness = 3,
		ambient = Color3.fromRGB(88, 86, 96),
		outdoorAmbient = Color3.fromRGB(138, 138, 150),
		density = 0.16,
		haze = 0.1,
		glare = 0.1,
		atmosphereColor = Color3.fromRGB(140, 205, 255),
		decay = Color3.fromRGB(70, 130, 210),
		saturation = 0.32,
		contrast = 0.12,
		exposure = 0,
		bloom = 0.6,
	},
	dusk = {
		clockTime = 17.8,
		brightness = 2,
		ambient = Color3.fromRGB(80, 60, 70),
		outdoorAmbient = Color3.fromRGB(150, 110, 100),
		density = 0.38,
		haze = 1.6,
		glare = 0.6,
		atmosphereColor = Color3.fromRGB(255, 180, 140),
		decay = Color3.fromRGB(120, 70, 90),
		saturation = 0.1,
		contrast = 0.08,
		exposure = 0,
		bloom = 0.45,
	},
	night = {
		clockTime = 0,
		brightness = 0.6,
		ambient = Color3.fromRGB(25, 30, 45),
		outdoorAmbient = Color3.fromRGB(45, 55, 80),
		density = 0.4,
		haze = 0.8,
		glare = 0,
		atmosphereColor = Color3.fromRGB(60, 75, 110),
		decay = Color3.fromRGB(20, 25, 40),
		saturation = -0.1,
		contrast = 0.1,
		exposure = -0.2,
		bloom = 0.7,
	},
	horror = {
		clockTime = 0.5,
		brightness = 0.15,
		ambient = Color3.fromRGB(8, 8, 10),
		outdoorAmbient = Color3.fromRGB(18, 18, 22),
		density = 0.62,
		haze = 2.4,
		glare = 0,
		atmosphereColor = Color3.fromRGB(40, 42, 46),
		decay = Color3.fromRGB(10, 10, 12),
		saturation = -0.45,
		contrast = 0.25,
		exposure = -0.5,
		bloom = 0.35,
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

--- Applies a preset; other systems call this for chapter or cutscene moods.
function System:Apply(presetName: string)
	local preset = PRESETS[presetName]
	if not preset then
		warn(`[world/atmosphere] unbekanntes Preset {presetName}`)
		return
	end
	local brightness = config.brightness or 1
	local fog = config.fog or 0.5
	local tint = Color3.fromHex(config.tint or "#ffffff")

	Lighting.ClockTime = preset.clockTime
	Lighting.Brightness = preset.brightness * brightness
	Lighting.Ambient = preset.ambient
	Lighting.OutdoorAmbient = preset.outdoorAmbient
	Lighting.ExposureCompensation = preset.exposure
	Lighting.GlobalShadows = true

	local atmosphere = ensure("Atmosphere", "TrendforgeAtmosphere") :: Atmosphere
	atmosphere.Density, atmosphere.Haze = System.rules.fog(preset.density, preset.haze, fog)
	atmosphere.Glare = preset.glare
	atmosphere.Color = preset.atmosphereColor
	atmosphere.Decay = preset.decay

	local grading = ensure("ColorCorrectionEffect", "TrendforgeGrading") :: ColorCorrectionEffect
	grading.Saturation = preset.saturation
	grading.Contrast = preset.contrast
	grading.TintColor = tint

	local bloom = ensure("BloomEffect", "TrendforgeBloom") :: BloomEffect
	bloom.Intensity = preset.bloom
	bloom.Size = 24
	-- Above 1 only glowing things spill, white walls stay calm.
	bloom.Threshold = 1.4
end

function System:Init(cfg: { [string]: any }, _ctx: any)
	config = cfg
	System.rules = _ctx.shared["world/atmosphere"]
end

function System:Start()
	self:Apply(config.preset)
end

return System
