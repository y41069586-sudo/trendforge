--!strict
local RunService = game:GetService("RunService")
local CollectionService = game:GetService("CollectionService")
local S = {} :: any
local bodies: { [Instance]: any } = {}
local function add(model: Instance)
	local core = model:WaitForChild("Core", 10) :: any
	if not core or bodies[model] then
		return
	end
	local limbs = model:GetAttribute("Limbs") :: string
	local kind = { model = model:GetAttribute("Model"), name = model.Name, scale = model:GetAttribute("Scale"), limbs = if limbs == "" then "Body 1-200 0,0,0" else limbs }
	local body = S.body:Make(kind, core.Position, false)
	bodies[model] = { body = body, core = core, jump = model:GetAttribute("Jump") }
	local health = model:GetAttribute("Health") :: number?
	model:GetAttributeChangedSignal("State"):Connect(function()
		local state = model:GetAttribute("State")
		if state == "down" then
			bodies[model] = nil :: any
			S.body:Shatter(body)
		else
			body.state, body.since = state, os.clock()
		end
	end)
	model:GetAttributeChangedSignal("Health"):Connect(function()
		local now = model:GetAttribute("Health") :: number?
		if now and health and now < health then
			body.flash = os.clock() + 0.12
		end
		health = now
	end)
	model.Destroying:Once(function()
		if bodies[model] then
			bodies[model] = nil :: any
			body.model:Destroy()
		end
	end)
end
function S:Init(_cfg: any, ctx: any)
	S.body = ctx.systems["npc/body"]
end
function S:Start()
	CollectionService:GetInstanceAddedSignal("RisebrickWalker"):Connect(add)
	for _, model in CollectionService:GetTagged("RisebrickWalker") do
		task.spawn(add, model)
	end
	RunService.RenderStepped:Connect(function(dt)
		local now = os.clock()
		for model, one in bodies do
			local body = one.body
			local at = one.core.Position
			local jump = model:GetAttribute("Jump")
			if jump ~= one.jump then
				-- It was put somewhere else, nobody sees it fly there.
				one.jump = jump
				body.at = at
			end
			local moved = S.body:Move(body, at, dt, 9)
			S.body:Turn(body, if moved.Magnitude > 0.01 then moved else one.core.CFrame.LookVector, dt)
			if body.state == "rest" or body.state == "walk" then
				local state = if moved.Magnitude > 0.015 then "walk" else "rest"
				if state ~= body.state then
					body.state, body.since = state, now
				end
			end
			S.body:Draw(body, now)
		end
	end)
end
return S
