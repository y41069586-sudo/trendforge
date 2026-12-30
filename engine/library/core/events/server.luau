--!strict
local S = {} :: any
local function apply(event: any, on: boolean)
	local factor = if on then event.factor else 1
	local systems = S.systems
	if event.effect == "coins" and systems["economy/currency"] then
		systems["economy/currency"]:Boost("all", "event", factor)
	elseif event.effect == "luck" and (systems["economy/collection"] or systems["economy/rolls"]) then
		for _, id in { "economy/collection", "economy/rolls" } do
			if systems[id] then
				systems[id]:Luck(factor)
			end
		end
	elseif event.effect == "power" and systems["player/training"] then
		systems["player/training"]:Boost(factor)
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.systems = ctx.systems
	S.rules = ctx.shared["core/events"]
	S.Began, S.Ended = ctx.shared["core/signal"].new(), ctx.shared["core/signal"].new()
end
function S:Now(): any
	return S.running
end
function S:Start()
	local root = game:GetService("ReplicatedStorage"):WaitForChild("Trendforge")
	while true do
		local slot = S.rules.at(os.time(), S.cfg.every, S.cfg.minutes, #S.cfg.list)
		local event = S.cfg.list[slot.index]
		root:SetAttribute("EventEnds", slot.ends)
		root:SetAttribute("EventNext", slot.starts)
		root:SetAttribute("EventText", S.rules.text(event))
		root:SetAttribute("EventTitle", event.name)
		root:SetAttribute("EventColor", event.color)
		if S.running and (not slot.active or S.running ~= event) then
			local over = S.running
			S.running = nil
			apply(over, false)
			root:SetAttribute("EventName", nil)
			S.Ended:Fire(over)
		end
		if slot.active then
			if S.running ~= event then
				S.running = event
				S.Began:Fire(event)
				root:SetAttribute("EventName", event.name)
			end
			-- Again every second, so players who just joined have it too.
			apply(event, true)
		end
		task.wait(1)
	end
end
return S
