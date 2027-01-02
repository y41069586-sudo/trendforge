--!strict
-- Turns painted sheets into pictures of the interface. Where an experience does not
-- allow pictures at run time everything keeps its plain frames.
local AssetService = game:GetService("AssetService")
local S = {} :: any
local made: { [string]: any } = {}
local since = 0

function S:Init(_cfg: any, ctx: any)
	S.rules = ctx.shared["ui/paint"]
	S.baked = ctx.systems["core/baked"]
end
-- Lets the device breathe while a picture is painted.
function S.rest()
	if os.clock() - since > 0.004 then
		task.wait()
		since = os.clock()
	end
end
local function solid(sheet: any): any
	local size = Vector2.new(sheet.w, sheet.h)
	local image = assert(AssetService:CreateEditableImage({ Size = size }), "No memory for a picture")
	image:WritePixelsBuffer(Vector2.zero, size, sheet.px)
	local content = (Content :: any).fromObject(image)
	-- A fixed copy does not count against the small budget of the device.
	local ok, answer = pcall(function()
		return (AssetService :: any):CreateDataModelContentAsync(content)
	end)
	if ok and answer then
		image:Destroy()
		return answer
	end
	return content
end
-- The same picture is only painted once. Yields until it is there.
function S:Get(key: string, painter: () -> any): any
	while made[key] == "busy" do
		task.wait(0.03)
	end
	if made[key] == nil and not S.off then
		made[key] = "busy"
		since = os.clock()
		local ok, answer = pcall(function()
			return S.baked:Image("paint/" .. key, function()
				return solid(painter())
			end)
		end)
		if not ok then
			S.off = true
			S.reason = tostring(answer)
		end
		made[key] = if ok then answer else false
	end
	return made[key] or nil
end
function S:Label(parent: Instance, name: string): ImageLabel
	local l = Instance.new("ImageLabel")
	l.Name = name
	l.BackgroundTransparency = 1
	l.BorderSizePixel = 0
	l.Active = false
	l.Size = UDim2.fromScale(1, 1)
	l.Parent = parent
	return l
end
-- Puts a picture into a label as soon as it is painted. `done` hears about it.
function S:Fill(label: ImageLabel, key: string, painter: () -> any, done: ((boolean) -> ())?)
	task.spawn(function()
		local content = S:Get(key, painter)
		if content and label.Parent then
			(label :: any).ImageContent = content
		end
		if done then
			done(content ~= nil)
		end
	end)
end
-- Something that keeps moving: paint into .sheet, then :Show().
function S:Live(label: ImageLabel, width: number, height: number): any
	local size = Vector2.new(width, height)
	local ok, image = pcall(function()
		local fresh = assert(AssetService:CreateEditableImage({ Size = size }), "No memory for a picture")
		local sheet = S.rules.new(width, height)
		fresh:WritePixelsBuffer(Vector2.zero, size, sheet.px);
		(label :: any).ImageContent = (Content :: any).fromObject(fresh)
		return fresh
	end)
	if not ok then
		S.off = true
		S.reason = tostring(image)
		return nil
	end
	local live = { sheet = S.rules.new(width, height) }
	function live.Show()
		image:WritePixelsBuffer(Vector2.zero, size, live.sheet.px)
	end
	return live
end
return S
