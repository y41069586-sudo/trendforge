--!strict
-- A body belongs to its device, so a push from the server is done here.
local player = game:GetService("Players").LocalPlayer
local S = {} :: any
--- My own body, or nothing while I have none.
function S:Body(): (BasePart?, Humanoid?)
	local character = player.Character
	local human = character and character:FindFirstChildOfClass("Humanoid")
	local root = character and character:FindFirstChild("HumanoidRootPart")
	if human and human.Health > 0 and root and root:IsA("BasePart") then
		return root, human
	end
	return nil, nil
end
--- Where the finger, the mouse or the middle of the screen points, in the world.
function S:Aim(range: number, screen: Vector2?): (Vector3, Vector3)
	local camera = workspace.CurrentCamera :: Camera
	local at = screen or camera.ViewportSize / 2
	local ray = camera:ViewportPointToRay(at.X, at.Y)
	local params = RaycastParams.new()
	params.FilterType = Enum.RaycastFilterType.Exclude
	params.FilterDescendantsInstances = if player.Character then { player.Character } else {}
	local hit = workspace:Raycast(ray.Origin, ray.Direction.Unit * range, params)
	return if hit then hit.Position else ray.Origin + ray.Direction.Unit * range, ray.Direction.Unit
end
--- A quiet block only this device sees: it stands still and is in nobody's way.
function S:Part(name: string, size: Vector3, at: CFrame, color: Color3, parent: Instance?): Part
	if not S.folder then
		S.folder = Instance.new("Folder")
		S.folder.Name = "Own"
		S.folder.Parent = workspace
	end
	local part = Instance.new("Part")
	part.Name = name
	part.Anchored = true
	part.CanCollide, part.CanTouch, part.CanQuery = false, false, false
	part.Size = size
	part.CFrame = at
	part.Color = color
	part.Material = Enum.Material.SmoothPlastic
	part.TopSurface, part.BottomSurface = Enum.SurfaceType.Smooth, Enum.SurfaceType.Smooth
	part.Parent = parent or S.folder
	return part
end
function S:Init(_cfg: any, ctx: any)
	ctx.systems["core/net"].Message:Connect(function(topic, data)
		if topic == "push" then
			local root = S:Body()
			if root then
				root.AssemblyLinearVelocity = if data.add then root.AssemblyLinearVelocity + data.v else data.v
			end
		end
	end)
end
return S
