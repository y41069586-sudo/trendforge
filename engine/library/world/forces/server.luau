--!strict
-- Pads and fields. What they do to a body happens on its own device, this side
-- builds them and keeps the list for everybody.
local S = {} :: any
local count = 0
--- Puts a field into the world, also while the game runs. Returns its part.
function S:Add(field: any, at: CFrame): Part
	count += 1
	local size = Vector3.new(field.size[1], field.size[2], field.size[3])
	local flat = field.kind == "jump" or field.kind == "boost"
	local part = S.kit:Part("Force" .. count, if flat then Vector3.new(size.X, 0.5, size.Z) else size, at * CFrame.Angles(0, math.rad(field.turn), 0) * CFrame.new(0, if flat then 0.25 else size.Y / 2, 0), Color3.fromHex(field.color), S.folder)
	part.Material = if flat then Enum.Material.Neon else Enum.Material.ForceField
	part.Transparency = if flat then 0.1 elseif field.seen then 0.75 else 1
	part:SetAttribute("Kind", field.kind)
	part:SetAttribute("Power", field.power)
	part:SetAttribute("Turn", field.turn)
	part:SetAttribute("Box", size)
	return part
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.kit = ctx.systems["core/kit"]
	local folder = Instance.new("Folder")
	folder.Name = "Forces"
	folder.Parent = workspace
	S.folder = folder
end
function S:Start()
	for _, field in S.cfg.fields do
		local part = S:Add(field, S.kit:Spot(field.spot) * CFrame.new(0, field.height, 0))
		if field.model ~= "" then
			S.kit:Make(field.model, part.CFrame * CFrame.new(0, -part.Size.Y / 2, 0), field.scale, false)
			part.Transparency = 1
		end
	end
end
return S
