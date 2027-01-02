--!strict
-- Meshes and pictures that came with the game as assets of Roblox. An uploaded
-- mesh needs no special setting, one that is made on the device does.
local AssetService = game:GetService("AssetService")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local S = {} :: any
-- What this device had to make itself, by its key.
S.made = {}

function S:Init(_cfg: any, ctx: any)
	S.rules = ctx.shared["core/baked"]
	local list = ReplicatedStorage:WaitForChild("Trendforge"):FindFirstChild("Baked")
	S.book = S.rules.read(if list and list:IsA("ModuleScript") then (require(list) :: any) else nil)
end
-- The part and what its maker wants to know about it. Yields.
function S:Mesh(key: string, maker: () -> (MeshPart?, any)): (MeshPart?, any)
	local one = S.book.mesh[key]
	if one then
		local ok, part = pcall(function()
			return AssetService:CreateMeshPartAsync((Content :: any).fromUri(S.rules.uri(one.id)), {
				CollisionFidelity = Enum.CollisionFidelity.Box,
			})
		end)
		if ok and part then
			-- The upload may bring its own measure, the game keeps the planned one.
			part.Size = Vector3.new(one.size[1], one.size[2], one.size[3])
			-- White lets the colours of the corners through.
			part.Color = Color3.new(1, 1, 1)
			return part, one.more
		end
		S.reason = tostring(part)
	end
	local fresh, more = maker()
	S.made[key] = if fresh then { mesh = fresh, more = more } else nil
	return fresh, more
end
function S:Image(key: string, maker: () -> any): any
	local id = S.book.image[key]
	if id then
		return (Content :: any).fromUri(S.rules.uri(id))
	end
	local fresh = maker()
	S.made[key] = if fresh then { image = fresh } else nil
	return fresh
end
-- The address of an uploaded sound. Nothing on the device can make one.
function S:Sound(key: string): string?
	return S.rules.uri(S.book.sound[key])
end
-- Is every mesh of this figure uploaded? Then nothing has to be unpacked.
function S:Whole(name: string, count: number): boolean
	return S.rules.all(S.book, name, count)
end
return S
