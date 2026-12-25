--!strict
local Players = game:GetService("Players")
local S = {} :: any
function S:Long(who: string, text: string): number
	local speaker = S.rules.find(S.cfg.speakers, who)
	return S.rules.long(text, if speaker then speaker.speed else 1)
end
-- Somebody speaks. Returns how long it takes. now: stops whoever speaks.
function S:Say(target: any, who: string, text: string, now: boolean?): number
	assert(S.rules.find(S.cfg.speakers, who), "Nobody is called " .. who)
	assert(#text <= 300, "A line has at most 300 letters")
	local data = { who = who, text = text, now = now == true }
	if target == "all" then
		S.net:Send("all", "voice", data)
	else
		for _, p in if typeof(target) == "Instance" then { target } else target do
			if p.Parent == Players then
				S.net:Send(p, "voice", data)
			end
		end
	end
	S.Said:Fire(who, text)
	return S:Long(who, text)
end
-- Lets devices fetch lines before they are needed.
function S:Ready(target: any, lines: { any })
	local list = {}
	for _, line in lines do
		if #list < 8 then
			table.insert(list, { who = line.who, text = line.text })
		end
	end
	for _, p in if target == "all" then Players:GetPlayers() else target do
		S.net:Send(p, "voice-ready", list)
	end
end
function S:Hush(target: any)
	for _, p in if target == "all" then Players:GetPlayers() else target do
		S.net:Send(p, "voice-hush", true)
	end
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.rules = ctx.shared["audio/voice"]
	S.net = ctx.systems["core/net"]
	S.Said = ctx.shared["core/signal"].new()
end
return S
