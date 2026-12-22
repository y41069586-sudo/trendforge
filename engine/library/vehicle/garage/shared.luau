--!strict
local M = {}
export type Piece = { x: number, y: number, z: number, w: number, h: number, d: number, c: string, shape: string?, solid: boolean? }
local function p(x: number, y: number, z: number, w: number, h: number, d: number, c: string, shape: string?, solid: boolean?): Piece
	return { x = x, y = y, z = z, w = w, h = h, d = d, c = c, shape = shape, solid = solid }
end
-- Offsets from the seat. Vehicles face -Z. Only solid pieces touch the world,
-- so a car glides on one even floor plate and never catches a wheel on a seam.
M.models = {
	car = {
		p(0, -0.9, 0, 5.4, 0.9, 11.4, "body", nil, true),
		p(0, -0.2, -3.9, 5, 0.9, 3.4, "body"),
		p(0, 0.1, 4.2, 5.2, 1.4, 3, "body"),
		p(0, 1.8, 5.2, 5.6, 0.3, 1.4, "trim"),
		p(-2, 1.1, 5.2, 0.3, 1.2, 0.8, "dark"),
		p(2, 1.1, 5.2, 0.3, 1.2, 0.8, "dark"),
		p(0, 0.9, -1.9, 4.4, 1.3, 0.25, "glass"),
		p(0, 0.5, 1.5, 3, 2, 0.6, "dark"),
		p(0, -0.7, -5.9, 5.8, 0.4, 0.9, "trim"),
		p(-1.8, -0.1, -5.65, 0.9, 0.5, 0.2, "light"),
		p(1.8, -0.1, -5.65, 0.9, 0.5, 0.2, "light"),
		p(-2.9, -0.9, -3.6, 0.9, 2, 2, "tire", "wheel"),
		p(2.9, -0.9, -3.6, 0.9, 2, 2, "tire", "wheel"),
		p(-2.9, -0.9, 3.8, 0.9, 2.2, 2.2, "tire", "wheel"),
		p(2.9, -0.9, 3.8, 0.9, 2.2, 2.2, "tire", "wheel"),
	},
	plane = {
		p(0, -1, 0, 3, 1.6, 15, "body", nil, true),
		p(0, -0.6, -1.4, 25, 0.5, 4.4, "trim", nil, true),
		p(0, 0.1, 6.4, 9, 0.4, 2.2, "trim"),
		p(0, 1.6, 6.4, 0.5, 3.4, 2.2, "body"),
		p(0, 0.7, -2.4, 2.4, 1.3, 0.25, "glass"),
		p(0, -0.7, -7.8, 2, 2, 1, "dark"),
		p(0, -0.7, -8.5, 6.4, 0.5, 0.2, "dark"),
		p(-12, -0.3, -1.4, 0.8, 0.5, 0.8, "light"),
		p(12, -0.3, -1.4, 0.8, 0.5, 0.8, "light"),
		p(-3, -2, -1.6, 0.7, 1.5, 1.5, "tire", "wheel", true),
		p(3, -2, -1.6, 0.7, 1.5, 1.5, "tire", "wheel", true),
		p(0, -2, 5.6, 0.6, 1.5, 1.5, "tire", "wheel", true),
	},
} :: { [string]: { Piece } }
-- Studs between the seat and the ground under the lowest solid piece.
function M.rest(kind: string): number
	local low = 0
	for _, piece in M.models[kind] do
		if piece.solid then
			low = math.min(low, piece.y - piece.h / 2)
		end
	end
	return -low
end
-- Two staggered columns behind the line. Side and distance back from it.
function M.slot(i: number, width: number, length: number): (number, number)
	local side = if i % 2 == 1 then -1 else 1
	return side * math.min(width / 4, 8), 8 + length / 2 + math.floor((i - 1) / 2) * (length + 5) + (if side > 0 then 4 else 0)
end
return M
