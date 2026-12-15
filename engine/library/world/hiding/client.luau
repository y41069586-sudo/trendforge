--!strict
local S = {}
function S:Init(_cfg: any, ctx: any)
	ctx.systems["core/net"].Message:Connect(function(topic, pose)
		if topic ~= "hiding" then
			return
		end
		local camera = workspace.CurrentCamera
		if camera then
			camera.CameraType = if pose then Enum.CameraType.Scriptable else Enum.CameraType.Custom
			if pose then
				camera.CFrame = pose
			end
		end
	end)
end
return S
