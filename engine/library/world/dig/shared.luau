--!strict
local M = {}
--- What a cell of the ground is made of: its layer, or something rare inside it.
--- The same seed always gives the same ground.
function M.what(cfg: any, depth: number, x: number, z: number, seed: number, hash: (number, number?, number?) -> number): any
	local layer = cfg.layers[1]
	for _, one in cfg.layers do
		if depth >= one.from then
			layer = one
		end
	end
	local roll = hash(x * 131 + seed, depth * 7, z * 53)
	for _, ore in cfg.ores do
		if depth >= ore.from and (ore.till <= 0 or depth <= ore.till) then
			roll -= ore.chance
			if roll < 0 then
				return ore
			end
		end
	end
	return layer
end
function M.key(x: number, y: number, z: number): string
	return `{x},{y},{z}`
end
M.beside = { { 1, 0, 0 }, { -1, 0, 0 }, { 0, 1, 0 }, { 0, -1, 0 }, { 0, 0, 1 }, { 0, 0, -1 } }
return M
