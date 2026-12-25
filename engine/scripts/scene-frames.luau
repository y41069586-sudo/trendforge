-- lune run scripts/scene-frames.luau <job.json> <frames.json>
-- Every moment of a scene as numbers, with the same code the game runs. For films
-- in Blender (scripts/film-scene.ts), never a Roblox recording.
local fs, process, serde = require("@lune/fs"), require("@lune/process"), require("@lune/serde")
local Scenes = require("../library/fx/scenes/shared") :: any
local Figures = require("../library/world/figures/shared") :: any
local job = serde.decode("json", fs.readFile(process.args[1]))
local scene = Scenes.ready(job.scene)
local info = job.info
local figures: { [string]: any } = {}
for name, packed in job.figures do
	local figure = Figures.read(Figures.bytes(packed.data), packed)
	local tall = 0.5
	for _, mesh in figure.meshes do
		for i = 2, #mesh.at, 3 do
			tall = math.max(tall, figure.bones[mesh.bone].at[2] + mesh.at[i])
		end
	end
	figures[name] = { figure = figure, tall = tall, way = Figures.way(figure.bones) }
end
local frames = {}
for i = 0, math.floor(scene.seconds * job.fps) do
	local t = i / job.fps
	local f = Scenes.grow(Scenes.at(scene, t, if scene.strength > 0 then scene.strength else info.strength or 3, info), info.scale or 1)
	for _, a in f.actors do
		a.model = if a.model ~= "" then a.model else info.model
		local figure = figures[a.model]
		if figure then
			a.pose = Figures.posed(figure.figure, figure.way, figure.tall * a.scale, a, t)
		end
	end
	frames[i + 1] = f
end
fs.writeFile(process.args[2], serde.encode("json", { fps = job.fps, frames = frames }))
print(#frames .. " frames")
