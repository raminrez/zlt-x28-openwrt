local lfs = require "lfs"
local fs = {}
function fs.readfile(path)
	local file = io.open(path, "rb")
	if not file then return nil end
	local value = file:read("*a")
	file:close()
	return value
end
function fs.writefile(path, value)
	local file = io.open(path, "wb")
	if not file then return false end
	file:write(value)
	file:close()
	return true
end
function fs.stat(path, kind)
	local mode = lfs.attributes(path, "mode")
	if not mode then return nil end
	if kind == "type" then return mode == "directory" and "dir" or mode == "file" and "reg" or mode end
	return { type = mode == "directory" and "dir" or "reg" }
end
function fs.access(path) return lfs.attributes(path) ~= nil end
function fs.mkdir(path) return lfs.mkdir(path) end
function fs.mkdirr(path)
	if lfs.attributes(path, "mode") == "directory" then return true end
	local parent = path:match("^(.*)/[^/]+$")
	if parent and parent ~= path then fs.mkdirr(parent) end
	return lfs.mkdir(path)
end
function fs.rmdir(path) return lfs.rmdir(path) end
fs.rename = os.rename
fs.unlink = os.remove
return fs
