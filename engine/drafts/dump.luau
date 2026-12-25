-- lune run drafts/dump.luau <grade> <fps> <out.json>
local fs, process, serde = require("@lune/fs"), require("@lune/process"), require("@lune/serde")
local Reveal = require("./reveal") :: any
local grade, fps = tonumber(process.args[1]) :: number, tonumber(process.args[2]) :: number
local find = Reveal.finds[grade]
local frames = {}
for i = 0, math.floor(Reveal.length(grade) * fps) do
	table.insert(frames, Reveal.at(find, i / fps))
end
fs.writeFile(process.args[3], serde.encode("json", {
	frames = frames,
	name = find.name,
	rarity = find.rarity,
	odds = find.odds,
	grade = grade,
}))
print(#frames .. " frames")
