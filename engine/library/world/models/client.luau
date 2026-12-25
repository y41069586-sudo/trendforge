--!strict
local S = {} :: any
function S:Init(_cfg: any, ctx: any)
	S.rules = ctx.shared["world/models"]
	S.skin = ctx.systems["world/skin"]
	S.book = ctx.world and ctx.world.site and ctx.world.site.models or {}
end
function S:Make(name: string, options: any): Model
	local model = S.rules.build(assert(S.book[name], "Unknown model " .. name), options)
	S.skin:Mark(model, name, options)
	return model
end
-- A model as a small picture in a window. `flat` lays long things across it.
function S:Picture(parent: Instance, model: string, size: UDim2, at: UDim2, flat: boolean?)
	local view = Instance.new("ViewportFrame")
	view.Name = "Picture"
	view.Size = size
	view.Position = at
	view.BackgroundTransparency = 1
	view.Ambient = Color3.fromRGB(195, 198, 205)
	local camera = Instance.new("Camera")
	camera.FieldOfView = 34
	camera.Parent = view
	view.CurrentCamera = camera
	local thing = S:Make(model, { plain = true })
	local low, high = Vector3.new(99, 99, 99), Vector3.new(-99, -99, -99)
	for _, part in thing:GetChildren() do
		if part:IsA("BasePart") and part.Transparency < 1 then
			local half = part.Size / 2
			low = low:Min(part.Position - half)
			high = high:Max(part.Position + half)
		end
	end
	local middle, big = (low + high) / 2, (high - low).Magnitude
	camera.CFrame = CFrame.lookAt(middle + (if flat then Vector3.new(0.9, 0.35, 0.25) else Vector3.new(0.5, 0.25, -1)).Unit * big * 1.75, middle)
	if flat then
		camera.CFrame *= CFrame.Angles(0, 0, math.rad(-40))
	end
	thing.Parent = view
	view.Parent = parent
end
return S
