--!strict
-- What the list of uploaded meshes, pictures and sounds says. Pure tables.
local M = {}
export type Mesh = { id: string, size: { number }, more: any }
export type Book = { mesh: { [string]: Mesh }, image: { [string]: string }, sound: { [string]: string } }

function M.uri(id: any): string?
	local number = tostring(id):match("^[1-9]%d*$")
	return if number then "rbxassetid://" .. number else nil
end
-- One broken line must not cost the whole game its look.
function M.read(list: any): Book
	local book: Book = { mesh = {}, image = {}, sound = {} }
	if type(list) ~= "table" then
		return book
	end
	for key, one in list.mesh or {} do
		if type(one) == "table" and M.uri(one.id) and type(one.size) == "table" and #one.size == 3 then
			book.mesh[key] = one
		end
	end
	for key, id in list.image or {} do
		if M.uri(id) then
			book.image[key] = id
		end
	end
	for key, id in list.sound or {} do
		if M.uri(id) then
			book.sound[key] = id
		end
	end
	return book
end
-- A figure is only shown from the list when none of its meshes is missing.
function M.all(book: Book, name: string, count: number): boolean
	for i = 1, count do
		if not book.mesh[`figure/{name}/{i}`] then
			return false
		end
	end
	return count > 0
end
return M
