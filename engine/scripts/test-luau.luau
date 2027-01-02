--!strict
--[[
	Runs every library/<category>/<name>/test.luau with Lune.

	  lune run scripts/test-luau.luau [filter]

	A test file returns function(t) and registers cases with t.test(name, fn).
	Assertions: t.expect(v).toBe(x) / .toEqual(x) / .toBeCloseTo(x, eps?) /
	.toBeNil() / .toBeTruthy() / .toThrow(pattern?) (v must be a function).
	The last line is machine-readable for the engine gate:
	  TRENDFORGE_RESULTS {"passed":n,"failed":n,"failures":[...]}
]]

local fs = require("@lune/fs")
local process = require("@lune/process")
local serde = require("@lune/serde")

-- Roblox has `task` as a global; Lune only as a library. Shared modules
-- are pure Luau plus `task`, so this is all they need.
local env = getfenv(0)
env.task = require("@lune/task")
-- Rules about places and turns calculate with these three, they need no service.
local values = require("@lune/roblox") :: any
env.Vector3, env.Vector2, env.CFrame = values.Vector3, values.Vector2, values.CFrame

local filter = process.args[1]
local root = "library"
local passed, failed = 0, 0
local failures = {}

local function deepEqual(a: any, b: any): boolean
	if typeof(a) ~= typeof(b) then
		return false
	end
	if typeof(a) ~= "table" then
		return a == b
	end
	for k, v in a do
		if not deepEqual(v, b[k]) then
			return false
		end
	end
	for k in b do
		if a[k] == nil then
			return false
		end
	end
	return true
end

local function show(v: any): string
	if typeof(v) == "table" then
		local ok, encoded = pcall(serde.encode, "json", v)
		return if ok then encoded else tostring(v)
	end
	return tostring(v)
end

local function expect(actual: any)
	local api = {}
	function api.toBe(expected: any)
		if actual ~= expected then
			error(`erwartet {show(expected)}, war {show(actual)}`, 2)
		end
	end
	function api.toEqual(expected: any)
		if not deepEqual(actual, expected) then
			error(`erwartet {show(expected)}, war {show(actual)}`, 2)
		end
	end
	function api.toBeCloseTo(expected: number, eps: number?)
		if typeof(actual) ~= "number" or math.abs(actual - expected) > (eps or 1e-6) then
			error(`erwartet ≈{expected}, war {show(actual)}`, 2)
		end
	end
	function api.toBeNil()
		if actual ~= nil then
			error(`erwartet nil, war {show(actual)}`, 2)
		end
	end
	function api.toBeTruthy()
		if not actual then
			error(`erwartet wahr, war {show(actual)}`, 2)
		end
	end
	function api.toThrow(pattern: string?)
		local ok, err = pcall(actual)
		if ok then
			error("erwartet Fehler, lief aber durch", 2)
		end
		if pattern and not string.find(tostring(err), pattern, 1, true) then
			error(`Fehlertext ohne "{pattern}": {err}`, 2)
		end
	end
	return api
end

local function runFile(id: string, path: string)
	local ok, suite = pcall(require, path)
	if not ok or typeof(suite) ~= "function" then
		failed += 1
		local message = if ok then "test.luau muss eine Funktion zurückgeben" else tostring(suite)
		table.insert(failures, { system = id, test = "(laden)", error = message })
		print(`FEHLER {id}: {message}`)
		return
	end
	local cases: { { name: string, fn: () -> () } } = {}
	suite({
		test = function(name: string, fn: () -> ())
			table.insert(cases, { name = name, fn = fn })
		end,
		expect = expect,
	})
	for _, case in cases do
		local caseOk, err = pcall(case.fn)
		if caseOk then
			passed += 1
			print(`  ok   {id} · {case.name}`)
		else
			failed += 1
			table.insert(failures, { system = id, test = case.name, error = tostring(err) })
			print(`  FAIL {id} · {case.name}\n       {err}`)
		end
	end
end

local categories = fs.readDir(root)
table.sort(categories)
for _, category in categories do
	if not fs.isDir(`{root}/{category}`) then
		continue
	end
	local names = fs.readDir(`{root}/{category}`)
	table.sort(names)
	for _, name in names do
		local id = `{category}/{name}`
		local file = `{root}/{id}/test.luau`
		if fs.isFile(file) and (filter == nil or string.find(id, filter, 1, true)) then
			runFile(id, `../{root}/{id}/test`)
		end
	end
end

print(`\n{passed} bestanden, {failed} fehlgeschlagen`)
print("TRENDFORGE_RESULTS " .. serde.encode("json", { passed = passed, failed = failed, failures = failures }))
process.exit(if failed > 0 then 1 else 0)
