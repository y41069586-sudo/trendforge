--!strict
local S = {}
function S:Init(cfg: any, ctx: any)
	ctx.systems["core/net"].Message:Connect(function(key, data)
		if key ~= "scare" then
			return
		end
		local gui = Instance.new("ScreenGui")
		gui.DisplayOrder = 70
		gui.IgnoreGuiInset = true
		local image = Instance.new("ImageLabel")
		image.Image = "rbxassetid://" .. ctx.assets[data.image].id
		image.Size = UDim2.fromScale(1, 1)
		image.BackgroundTransparency = 0.55
		image.Parent = gui
		gui.Parent = game:GetService("Players").LocalPlayer:WaitForChild("PlayerGui")
		game:GetService("Debris"):AddItem(gui, cfg.duration)
		ctx.systems["camera/sequence"]:Shake(cfg.shake, cfg.duration)
		local audio = ctx.systems["audio/sound"]
		if audio then
			audio:Play(data.sound, nil, true)
		end
	end)
end
return S
