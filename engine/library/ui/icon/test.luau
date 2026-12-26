--!strict
local M = require("./shared")
return function(t: any)
	t.test("every picture is made of whole lines and fits its frame", function()
		local count = 0
		for name, lines in M.book do
			count += 1
			t.expect(#lines >= 3 and #lines <= 24).toBe(true)
			for _, line in M.paint(lines, "ff0000", "880000") do
				local f = line:split("|")
				assert(#f == 5 or #f == 6, name .. ": " .. line)
				assert(#f[4] == 6 and not f[4]:find("%X"), name .. ": colour " .. f[4])
				local at, size = f[2]:split(","), f[3]:split(",")
				for i = 1, 3 do
					local v, s = tonumber(at[i]) :: number, tonumber(size[i]) :: number
					local middle = if i == 2 then 2 else 0
					assert(math.abs(v - middle) <= 2.4 and s > 0 and s <= 4, name .. ": " .. line)
				end
			end
		end
		t.expect(count >= 35).toBe(true)
	end)
	t.test("words find their picture in English and German", function()
		for text, name in
			{
				["Swift shoes"] = "shoe",
				["Schnelle Schuhe"] = "shoe",
				["Walk 15% faster"] = "shoe",
				["Double coins"] = "coins",
				["Big bag"] = "bag",
				["Kleine Batterie"] = "battery",
				["Lucky clover"] = "luck",
				["Taschenlampe"] = "torch",
				["Old scarf"] = "crate",
				["Fresh cars"] = "wheel",
				["Chest of coins"] = "chest",
				["Rubber piggy bank"] = "piggy",
				["Ember trail"] = "trail",
			}
		do
			t.expect(M.guess(text)).toBe(name)
		end
		t.expect(M.face("Cold wind", "2x coins for everybody")).toBe("coins")
		t.expect(M.face("Winged sandals", "Walk 40% faster")).toBe("shoe")
	end)
end
