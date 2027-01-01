--!strict
local RunService = game:GetService("RunService")
local CollectionService = game:GetService("CollectionService")
local S = {} :: any
type Row = { move: any, parts: { { part: BasePart, rest: CFrame, material: Enum.Material } } }
type Shown = { model: Model, rows: { Row }, slow: number, quiet: boolean, heard: boolean, wide: number }
local all: { [Instance]: Shown } = {}
local function add(model: Instance)
	local cfg: any = nil
	for _, one in S.cfg.machines do
		cfg = if one.key == model:GetAttribute("Machine") then one else cfg
	end
	if not cfg or not model:IsA("Model") then
		return
	end
	local home = model:GetPivot()
	local shown: Shown = { model = model, rows = {}, slow = 0.05, quiet = false, heard = model:GetAttribute("Runs") == true, wide = model:GetExtentsSize().Magnitude }
	for _, move in cfg.moves do
		local row: Row = { move = move, parts = {} }
		for _, i in S.rules.parts(move.parts) do
			local part = model:WaitForChild("P" .. i, 10)
			if part and part:IsA("BasePart") then
				table.insert(row.parts, { part = part, rest = home:ToObjectSpace(part.CFrame), material = part.Material })
			end
		end
		if S.rules.opens(move.kind) then
			shown.slow = math.max(shown.slow, move.seconds)
		end
		table.insert(shown.rows, row)
	end
	all[model] = shown
	model.Destroying:Once(function()
		all[model] = nil
	end)
end
local function draw()
	local camera = workspace.CurrentCamera
	local eye = if camera then camera.CFrame.Position else Vector3.zero
	local now = workspace:GetServerTimeNow()
	for model, one in all do
		local home = one.model:GetPivot()
		if (home.Position - eye).Magnitude > 220 + one.wide then
			continue
		end
		local runs = model:GetAttribute("Runs") == true
		local since = now - ((model:GetAttribute("Since") or now) :: number)
		if runs ~= one.heard then
			one.heard, one.quiet = runs, false
			if S.feel and (home.Position - eye).Magnitude < 60 then
				S.feel:Press(home.Position, { kind = "click", body = "thud", note = if runs then 0 else -5 })
			end
		end
		-- What has come to rest is not drawn again and again.
		if not runs and one.quiet then
			continue
		end
		one.quiet = not runs and since > math.max(1.3, one.slow)
		local ran = S.rules.ran((model:GetAttribute("Ran") or 0) :: number, runs, since, 1.2)
		local open = S.rules.open((model:GetAttribute("Open") or 0) :: number, runs, since, one.slow)
		for _, row in one.rows do
			if row.move.kind == "blink" then
				local lit = runs and S.rules.lit(row.move, ran)
				for _, p in row.parts do
					p.part.Material = if lit then Enum.Material.Neon else Enum.Material.SmoothPlastic
				end
				continue
			end
			if S.style:Still() and row.move.kind == "shake" then
				continue
			end
			local off = S.rules.move(row.move, ran, open)
			for _, p in row.parts do
				p.part.CFrame = home * off * p.rest
			end
		end
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["world/machines"]
	S.style = ctx.systems["ui/style"]
	S.feel = ctx.systems["fx/feel"]
end
function S:Start()
	CollectionService:GetInstanceAddedSignal("RisebrickMachine"):Connect(add)
	for _, model in CollectionService:GetTagged("RisebrickMachine") do
		task.spawn(add, model)
	end
	RunService.RenderStepped:Connect(draw)
end
return S
