--!strict
local Lighting = game:GetService("Lighting")
local S = {} :: any
local lights: { [string]: any } = {}
local count = 0
function S:Register(id: string, marker: BasePart, brightness: number, radius: number)
	assert(not lights[id] and count < S.cfg.maxLights, "duplicate lamp or budget exceeded")
	local light = Instance.new("PointLight")
	light.Brightness = math.clamp(brightness, 0, 10)
	light.Range = math.clamp(radius, 1, 60)
	light.Shadows = true
	light.Parent = marker
	lights[id] = { lamp = light, marker = marker, on = true, stop = 0 }
	count += 1
end
function S:Power(id: string, on: boolean)
	lights[id].on = on
end
function S:Flicker(id: string, seconds: number)
	lights[id].stop = os.clock() + math.clamp(seconds, 0, 30)
end
function S:Lit(pos: Vector3): boolean
	local lamps = {}
	for _, v in lights do
		local distance = (v.marker.Position - pos).Magnitude
		table.insert(lamps, { enabled = v.lamp.Enabled, distance = distance, radius = v.lamp.Range })
	end
	return S.rules.lit(lamps)
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["world/lighting-zones"]
end
function S:Start()
	Lighting.GeographicLatitude = S.cfg.latitude
	Lighting.GlobalShadows = true
	local start = os.clock()
	while true do
		task.wait(0.2)
		local now = os.clock()
		local hour = S.rules.hour(S.cfg, now - start)
		if hour then
			Lighting.ClockTime = hour
		end
		for _, v in lights do
			local enabled = S.rules.enabled(v.on, v.stop, now)
			if enabled ~= v.lamp.Enabled then
				v.lamp.Enabled = enabled
			end
		end
	end
end
return S
