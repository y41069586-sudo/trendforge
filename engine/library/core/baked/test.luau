--!strict
local M = require("./shared")
return function(t: any)
	t.test("only numbers of Roblox become an address", function()
		t.expect(M.uri("123") == "rbxassetid://123").toBe(true)
		t.expect(M.uri(45) == "rbxassetid://45").toBe(true)
		t.expect(M.uri("0") == nil and M.uri("12 3") == nil and M.uri("http://x") == nil and M.uri(nil) == nil).toBe(true)
	end)
	t.test("a broken line is left out, the others stay", function()
		local book = M.read({
			mesh = { good = { id = "7", size = { 1, 2, 3 } }, bad = { id = "x", size = { 1, 2, 3 } }, flat = { id = "8", size = { 1 } } },
			image = { good = "9", bad = "" },
			sound = { good = "11", bad = "0" },
		})
		t.expect(book.mesh.good and not book.mesh.bad and not book.mesh.flat).toBe(true)
		t.expect(book.image.good == "9" and book.image.bad == nil).toBe(true)
		t.expect(book.sound.good == "11" and book.sound.bad == nil).toBe(true)
		t.expect(next(M.read(nil).mesh) == nil).toBe(true)
	end)
	t.test("a figure counts only when it is whole", function()
		local book = M.read({ mesh = { ["figure/Cat/1"] = { id = "1", size = { 1, 1, 1 } } } })
		t.expect(M.all(book, "Cat", 1) and not M.all(book, "Cat", 2) and not M.all(book, "Dog", 1) and not M.all(book, "Dog", 0)).toBe(true)
	end)
end
