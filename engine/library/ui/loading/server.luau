--!strict
-- Covers the screens of a group while something happens behind it: a change of
-- place, a new chapter, a new round.
local Players = game:GetService("Players")
local S = {} :: any
function S:Open(list: { Player }, card: any?)
	local c = card or {}
	for _, p in list do
		if p.Parent == Players then
			S.net:Send(p, "loading", { on = true, title = c.title, text = c.text, model = c.model, seconds = c.seconds or S.cfg.seconds })
			p:SetAttribute("Loading", true)
		end
	end
end
function S:Close(list: { Player })
	for _, p in list do
		if p.Parent == Players then
			p:SetAttribute("Loading", nil)
			S.net:Send(p, "loading", { on = false })
		end
	end
end
-- Shows a card, does the work when nobody sees it and waits at least as long as
-- the card says. Returns when the picture is free again.
function S:Cover(list: { Player }, card: any, work: () -> ())
	S:Open(list, card)
	task.wait(S.fade)
	local begin = os.clock()
	work()
	task.wait(math.max(0.2, (card.seconds or S.cfg.seconds) - (os.clock() - begin)))
	S:Close(list)
	task.wait(S.fade)
end
function S:Init(cfg: any, ctx: any)
	S.cfg = cfg
	S.net = ctx.systems["core/net"]
	S.fade = 0.5
end
return S
