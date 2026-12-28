--!strict
local M = {}
export type Piece = {
	x: number,
	y: number,
	z: number,
	w: number,
	h: number,
	d: number,
	c: string,
	shape: string?,
	solid: boolean?,
	rx: number?,
	ry: number?,
	rz: number?,
}
export type Needle = { shows: string, x: number, y: number, z: number, long: number, from: number, to: number }
local function p(x: number, y: number, z: number, w: number, h: number, d: number, c: string, shape: string?, solid: boolean?): Piece
	return { x = x, y = y, z = z, w = w, h = h, d = d, c = c, shape = shape, solid = solid }
end
local function turned(piece: Piece, rx: number?, ry: number?, rz: number?): Piece
	piece.rx, piece.ry, piece.rz = rx, ry, rz
	return piece
end
-- The same piece on both sides.
local function pair(into: { Piece }, x: number, y: number, z: number, w: number, h: number, d: number, c: string, shape: string?, solid: boolean?, rx: number?, ry: number?, rz: number?)
	for _, side in { -1, 1 } do
		table.insert(
			into,
			turned(p(x * side, y, z, w, h, d, c, shape, solid), rx, if ry then ry * side else nil, if rz then rz * side else nil)
		)
	end
end
-- A ring of short rods around the z axis, a rim one holds.
local function ring(into: { Piece }, radius: number, thick: number, c: string, n: number)
	for i = 1, n do
		local a = i / n * 2 * math.pi
		local long = 2 * radius * math.tan(math.pi / n) + thick * 0.4
		table.insert(into, turned(p(math.cos(a) * radius, math.sin(a) * radius, 0, long, thick, thick, c, "rod"), nil, nil, math.deg(a) + 90))
	end
end
-- A dial with a rim, a face and marks from its first to its last value.
local function dial(into: { Piece }, x: number, y: number, z: number, size: number)
	table.insert(into, turned(p(x, y, z, 0.1, size, size, "metal", "wheel"), nil, 90))
	table.insert(into, turned(p(x, y, z + 0.03, 0.1, size * 0.88, size * 0.88, "face", "wheel"), nil, 90))
	for i = 0, 8 do
		local a = math.rad(-130 + i * 32.5)
		local r = size * 0.36
		table.insert(
			into,
			turned(p(x + math.sin(a) * r, y + math.cos(a) * r, z + 0.09, 0.03, size * 0.1, 0.02, if i >= 7 then "warn" else "mark"), nil, nil, -math.deg(a))
		)
	end
end

-- A piece of a round hull, its axis runs from nose to tail.
local function round(y: number, z: number, long: number, size: number, c: string): Piece
	return turned(p(0, y, z, long, size, size, c, "wheel"), nil, 90)
end
-- Offsets from the seat. Vehicles face -Z. Only solid pieces touch the world,
-- so a car glides on one even floor plate and never catches a wheel on a seam.
local car: { Piece } = {
	p(0, -0.9, 0, 5.2, 0.9, 11.2, "body", nil, true),
	-- Bonnet with its slope, grille and bumper.
	p(0, 0.15, -3.9, 4.54, 1.38, 2.6, "body"),
	p(0, 0, -3.9, 5.08, 1.1, 2.6, "body"),
	p(0, 0.15, -5.75, 4.9, 1.2, 1.1, "body", "wedge"),
	p(0, 0.82, -3.9, 1.5, 0.1, 2.2, "trim"),
	p(0, -0.25, -6.05, 2.4, 0.35, 0.5, "dark"),
	p(0, -0.75, -6.1, 5.3, 0.45, 0.7, "dark"),
	-- Dashboard and the hood over the dials.
	p(0, 0.75, -2.35, 4.6, 1.1, 0.6, "leather"),
	turned(p(0, 1.32, -2.12, 2.7, 0.1, 0.75, "leather"), -8),
	-- Floor mat, seat and head rest.
	p(0, -0.42, -0.4, 4.2, 0.06, 3.6, "leather"),
	p(0, 0.05, 0, 1.9, 0.35, 1.9, "seat"),
	turned(p(0, 1.15, 1.1, 1.9, 2.1, 0.35, "seat"), 10),
	turned(p(0, 2.5, 1.38, 1, 0.6, 0.3, "seat"), 10),
	p(0, 0.2, -2.0, 0.25, 0.25, 1, "dark"),
	-- Roof, windscreen, rear window, deck and spoiler.
	turned(p(0, 2.45, -1.72, 4.3, 2.55, 0.08, "glass"), 28),
	p(0, 3.62, -1.05, 4.5, 0.22, 0.35, "body"),
	p(0, 3.72, 0.45, 4.3, 0.22, 3.1, "body"),
	p(0, 3.58, 0.45, 4.1, 0.08, 2.9, "leather"),
	turned(p(0, 2.6, 2.62, 4.1, 2.45, 0.08, "glass"), -34),
	p(0, 0.75, 4.35, 4.54, 1.88, 2.3, "body"),
	p(0, 0.6, 4.35, 5.08, 1.6, 2.3, "body"),
	p(0, 1.7, 4.4, 3.6, 0.06, 1.7, "dark"),
	p(0, 2.35, 5.2, 5.2, 0.18, 1, "trim"),
	p(0, -0.6, 5.75, 5.2, 0.55, 0.5, "dark"),
	p(0, 0.35, 5.55, 1.5, 0.5, 0.1, "trim"),
	-- Mirror under the roof.
	p(0, 3.3, -1.1, 1.1, 0.35, 0.12, "metal"),
}
-- Soft edges along bonnet, roof, deck and sills.
pair(car, 2.27, 0.58, -3.9, 2.6, 0.55, 0.55, "body", "rod", nil, nil, 90)
pair(car, 2.16, 3.66, 0.45, 3.1, 0.34, 0.34, "body", "rod", nil, nil, 90)
pair(car, 2.27, 1.42, 4.35, 2.3, 0.55, 0.55, "body", "rod", nil, nil, 90)
pair(car, 2.5, -0.62, 0, 4.8, 0.5, 0.5, "dark", "rod", nil, nil, 90)
table.insert(car, p(0, -0.75, -6.4, 5.1, 0.45, 0.45, "dark", "rod"))
table.insert(car, p(0, -0.6, 6, 5, 0.5, 0.5, "dark", "rod"))
table.insert(car, p(0, 1.45, 5.35, 4.4, 0.4, 0.4, "body", "rod"))
pair(car, 2.2, 2.45, -1.72, 0.2, 2.6, 0.22, "body", nil, nil, 28)
pair(car, 2.1, 2.6, 2.62, 0.25, 2.5, 0.25, "body", nil, nil, -34)
pair(car, 2.25, 1.6, 1.85, 0.3, 4, 0.5, "body")
pair(car, 2.35, 0.4, 2.75, 0.45, 1.9, 1.5, "body")
pair(car, 0.95, 1.05, 1.05, 0.25, 1.5, 0.5, "seat", nil, nil, 10)
pair(car, 1.75, 0.3, -5.95, 1, 0.5, 0.35, "light")
pair(car, 1.8, 0.75, 5.52, 1.1, 0.4, 0.1, "stop")
pair(car, 2, 2, 5.2, 0.16, 0.7, 0.7, "dark")
pair(car, 1.5, -0.85, 6, 0.3, 0.3, 0.5, "metal", "rod", nil, nil, 90)
pair(car, 2.95, 1.75, -1.75, 0.7, 0.45, 0.3, "body")
pair(car, 1.6, 0.95, -2.02, 0.75, 0.35, 0.06, "metal")
for _, z in { -3.7, 3.7 } do
	pair(car, 2.45, -0.45, z, 0.35, 2.5, 2.7, "dark", "wheel")
	pair(car, 2.6, -0.8, z, 0.75, 2.05, 2.05, "tire", "wheel")
	pair(car, 2.64, -0.8, z, 0.76, 1.3, 1.3, "metal", "wheel")
	pair(car, 2.68, -0.8, z, 0.76, 0.4, 0.4, "dark", "wheel")
end
dial(car, -0.62, 0.92, -2.02, 0.95)
dial(car, 0.62, 0.92, -2.02, 0.95)

local plane: { Piece } = {
	p(0, -1, 0, 3, 1.6, 15, "none", nil, true),
	-- Round hull: cowl, the tub one sits in, and the back that gets thinner.
	round(-0.25, -4.85, 4.3, 3.1, "body"),
	p(0, -0.9, -0.4, 3, 1.4, 4.7, "body"),
	round(-0.25, 2.6, 1.6, 3.1, "body"),
	round(-0.1, 4.1, 1.5, 2.65, "body"),
	round(0.05, 5.5, 1.4, 2.1, "body"),
	round(0.2, 6.75, 1.2, 1.45, "body"),
	round(0.25, 7.6, 0.6, 0.8, "trim"),
	round(-0.25, -6.6, 0.25, 3.18, "trim"),
	round(-0.25, 3.32, 0.2, 2.95, "trim"),
	p(0, -0.75, -1.4, 25, 0.45, 4.4, "trim", nil, true),
	-- Engine, cowl and the exhausts beside it.
	turned(p(0, -0.35, -7.35, 1.1, 3.1, 3.1, "dark", "wheel"), nil, 90),
	turned(p(0, -0.35, -7.7, 0.5, 2.2, 2.2, "metal", "wheel"), nil, 90),
	p(0, 1.3, -4.8, 0.5, 0.1, 3.6, "trim"),
	-- Panel with a shade over the dials.
	p(0, 0.75, -2.5, 2.9, 1.7, 0.5, "leather"),
	turned(p(0, 1.68, -2.25, 2.9, 0.1, 0.8, "leather"), -6),
	-- Floor, seat, head rest and the wall behind.
	p(0, -0.17, -0.5, 2.6, 0.06, 3.6, "dark"),
	p(0, 0.05, 0, 1.7, 0.35, 1.7, "seat"),
	turned(p(0, 1.15, 1, 1.7, 2.1, 0.35, "seat"), 10),
	turned(p(0, 2.45, 1.28, 0.9, 0.6, 0.3, "seat"), 10),
	p(0, 0.75, 1.75, 2.7, 1.7, 0.3, "leather"),
	-- Back of the hull with the tail.
	turned(p(0, 1.45, 2.75, 1.1, 0.9, 2, "body", "wedge"), nil, 180),
	p(0, 0.1, 6.4, 9, 0.3, 2.2, "trim"),
	p(0, 0.1, 7.65, 8.4, 0.18, 0.4, "body"),
	p(0, 1.9, 6.6, 0.35, 3.2, 1.8, "body"),
	p(0, 1.9, 7.65, 0.22, 2.9, 0.4, "trim"),
	turned(p(0, 2.2, 5.6, 0.35, 2.6, 1, "body", "wedge"), -20),
	-- Windscreen in its frame.
	turned(p(0, 2.5, -2, 2.7, 1.8, 0.08, "glass"), 32),
	turned(p(0, 3.25, -1.52, 2.9, 0.16, 0.16, "body"), 32),
}
pair(plane, 1.4, 2.5, -2, 0.15, 1.85, 0.16, "body", nil, nil, 32)
pair(plane, 1.42, 0.65, -0.35, 0.2, 1.7, 3.9, "body")
pair(plane, 1.42, 1.55, -0.35, 0.3, 0.14, 3.9, "leather")
pair(plane, 1.62, -0.1, -5.2, 0.35, 0.35, 1.6, "metal", "rod", nil, nil, 90)
pair(plane, 8, -0.72, 1, 7.5, 0.2, 0.6, "body")
pair(plane, 2.6, -0.47, -0.4, 1.9, 0.12, 2.6, "dark")
pair(plane, 1.3, -1.45, -0.4, 4.7, 0.5, 0.5, "body", "rod", nil, nil, 90)
pair(plane, 9.9, -0.75, -3.5, 5.2, 0.42, 0.42, "trim", "rod")
pair(plane, 4.4, -0.75, -3.5, 5.8, 0.42, 0.42, "trim", "rod")
pair(plane, 3, -1.35, -1.6, 0.3, 1.6, 0.4, "metal")
pair(plane, 1.1, 0.35, -1.1, 0.35, 0.25, 0.8, "leather")
table.insert(plane, p(-12.3, -0.65, -1.4, 0.6, 0.4, 0.9, "port"))
table.insert(plane, p(12.3, -0.65, -1.4, 0.6, 0.4, 0.9, "starboard"))
table.insert(plane, p(0, 3.6, 6.6, 0.3, 0.3, 0.5, "stop"))
pair(plane, 3, -2, -1.6, 0.7, 1.5, 1.5, "tire", "wheel", true)
pair(plane, 3, -2, -1.6, 0.74, 0.8, 0.8, "metal", "wheel")
table.insert(plane, p(0, -2, 5.6, 0.6, 1.5, 1.5, "tire", "wheel", true))
for _, x in { -0.95, 0, 0.95 } do
	dial(plane, x, 1.18, -2.22, 0.82)
end
pair(plane, 0.95, 0.35, -2.22, 0.7, 0.35, 0.06, "metal")

M.models = { car = car, plane = plane } :: { [string]: { Piece } }

-- What opens. `x` is the side one gets in from, `hinge` the edge it turns on and
-- `slide` the way it moves instead of turning.
local carDoor: { Piece } = {
	p(0, 0.45, 0, 0.22, 1.9, 3.3, "body"),
	p(-0.14, 0.5, 0, 0.08, 1.6, 3, "leather"),
	p(0, 2.35, 0.1, 0.07, 1.95, 2.9, "glass"),
	p(0.16, 0.95, 1.1, 0.12, 0.14, 0.7, "metal"),
	p(-0.24, 0.9, 0.2, 0.14, 0.16, 1.3, "metal"),
	p(0, 3.4, 0.1, 0.16, 0.16, 3, "body"),
}
local hood: { Piece } = {
	p(0, 3.32, 0.2, 2.4, 0.08, 3, "glass"),
	p(0, 3.38, 0.2, 0.18, 0.12, 3.1, "body"),
}
pair(hood, 1.28, 2.45, 0.2, 0.08, 1.7, 3, "glass", nil, nil, nil, nil, 8)
pair(hood, 1.4, 1.68, 0.2, 0.16, 0.16, 3.2, "body")
for _, z in { -1.4, 1.75 } do
	table.insert(hood, p(0, 3.32, z, 2.6, 0.16, 0.16, "body"))
	pair(hood, 1.3, 2.5, z, 0.16, 1.75, 0.16, "body", nil, nil, nil, nil, 8)
end
M.doors = {
	car = {
		{ side = -1, at = { -2.45, 0, -0.15 }, hinge = { 0, 0, -1.65 }, open = 62, slide = 0, pieces = carDoor },
		{ side = 1, at = { 2.45, 0, -0.15 }, hinge = { 0, 0, -1.65 }, open = 62, slide = 0, pieces = carDoor },
	},
	plane = {
		{ side = 0, at = { 0, 0, 0 }, hinge = { 0, 0, 0 }, open = 0, slide = 2.7, pieces = hood },
	},
} :: { [string]: { any } }
-- Where somebody stands who gets in or out, beside the seat.
M.beside = { car = 5, plane = 3.4 } :: { [string]: number }

-- What hands move and what turns by itself. The driver sees it follow at once.
local wheel: { Piece } = { turned(p(0, 0, 0.02, 0.2, 0.42, 0.42, "metal", "wheel"), nil, 90) }
ring(wheel, 0.72, 0.17, "leather", 14)
pair(wheel, 0.38, 0, 0, 0.6, 0.16, 0.08, "metal")
table.insert(wheel, p(0, -0.38, 0, 0.16, 0.6, 0.08, "metal"))
local stick: { Piece } = {
	p(0, 0.45, 0, 0.14, 0.9, 0.14, "metal"),
	p(0, 1.05, 0, 0.26, 0.55, 0.3, "leather"),
	p(0, 1.3, -0.12, 0.12, 0.1, 0.1, "stop"),
}
local lever: { Piece } = {
	p(0, 0.25, 0, 0.09, 0.5, 0.09, "metal"),
	p(0, 0.55, 0, 0.28, 0.28, 0.28, "stop", "ball"),
}
local blades: { Piece } = {
	p(0, 0, 0, 0.55, 7, 0.14, "dark"),
	turned(p(0, 0, 0, 0.55, 7, 0.14, "dark"), nil, nil, 90),
	p(0, 0, -0.1, 1, 1, 1.2, "trim", "ball"),
}
M.moving = {
	car = { { does = "wheel", at = { 0, 0.92, -1.45 }, tilt = -22, pieces = wheel } },
	plane = {
		{ does = "stick", at = { 0, -0.1, -1.15 }, tilt = 0, pieces = stick },
		{ does = "throttle", at = { -1.1, 0.45, -1.1 }, tilt = 0, pieces = lever },
		{ does = "spin", at = { 0, -0.35, -8.15 }, tilt = 0, pieces = blades },
	},
} :: { [string]: { any } }
M.needles = {
	car = {
		{ shows = "speed", x = -0.62, y = 0.92, z = -1.88, long = 0.36, from = 0, to = 220 },
		{ shows = "power", x = 0.62, y = 0.92, z = -1.88, long = 0.36, from = 0, to = 1 },
	},
	plane = {
		{ shows = "speed", x = -0.95, y = 1.18, z = -2.08, long = 0.31, from = 0, to = 300 },
		{ shows = "roll", x = 0, y = 1.18, z = -2.08, long = 0.62, from = -90, to = 90 },
		{ shows = "height", x = 0.95, y = 1.18, z = -2.08, long = 0.31, from = 0, to = 400 },
	},
} :: { [string]: { Needle } }
-- The angle of a needle, from the lower left over the top to the lower right.
function M.turn(row: Needle, value: number): number
	if row.shows == "roll" then
		-- A bar that stays level with the horizon while the plane banks.
		return math.clamp(value, -90, 90) + 90
	end
	return -130 + 260 * math.clamp((value - row.from) / (row.to - row.from), 0, 1)
end
-- Where the eyes of whoever steers are, and how far a camera behind stays away.
M.eyes = { car = { 0, 2.55, 0.15 }, plane = { 0, 2.6, 0.1 } } :: { [string]: { number } }
M.behind = { car = { 5.5, 16 }, plane = { 7, 26 } } :: { [string]: { number } }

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
