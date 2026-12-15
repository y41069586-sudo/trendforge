--!strict
local S = {} :: any
local pools: { [string]: any } = {}
function S:Init(cfg: any, ctx: any)
	S.live = ctx.shared["world/spawner"].new(cfg.limit)
	S.cap = cfg.pool
	S.Spawned = ctx.shared["core/signal"].new()
end
function S:Register(key: string, template: Model | BasePart, reset: any)
	assert(not pools[key], "duplicate pool")
	pools[key] = { template = template, reset = reset, free = {} }
end
function S:Spawn(key: string, pose: CFrame)
	local pool = pools[key]
	if not pool or S.live.full() then
		return nil
	end
	local obj = table.remove(pool.free) or pool.template:Clone()
	pool.reset(obj)
	if not S.live.add(obj, key) then
		obj:Destroy()
		return nil
	end
	obj:PivotTo(pose)
	obj.Parent = workspace
	S.Spawned:Fire(obj, key)
	return obj
end
function S:Recycle(obj: Model | BasePart, seconds: number?)
	local key = S.live.remove(obj)
	if not key then
		return
	end
	local pose = obj:GetPivot()
	obj.Parent = nil
	local pool = pools[key]
	if #pool.free < S.cap then
		table.insert(pool.free, obj)
	else
		obj:Destroy()
	end
	if seconds then
		task.delay(math.max(0.1, seconds), function()
			S:Spawn(key, pose)
		end)
	end
end
return S
