-- Minimal UCI file adapter for isolated backend tests.
local M = {}
local Cursor = {}
Cursor.__index = Cursor
local function unquote(value)
	value = value or ""
	return value:match("^'(.*)'$") or value:match('^"(.*)"$') or value
end
local function quote(value)
	return "'" .. tostring(value):gsub("\\", "\\\\"):gsub("'", "\\'") .. "'"
end
function Cursor:load(config)
	local data, order, anonymous = {}, {}, 0
	local file = io.open(self.path .. "/" .. config)
	if not file then return data, order end
	local current
	for line in file:lines() do
		local kind, name = line:match("^%s*config%s+(%S+)%s*(.-)%s*$")
		local option, value = line:match("^%s*option%s+(%S+)%s+(.+)%s*$")
		if kind then
			name = unquote(name)
			if name == "" then anonymous = anonymous + 1 name = "cfg" .. tostring(anonymous) end
			current = name
			if not data[current] then data[current] = { [".name"] = current, [".type"] = kind } order[#order + 1] = current end
		elseif option and current then data[current][option] = unquote(value) end
	end
	file:close()
	return data, order
end
function Cursor:save(config)
	local cached = self:data(config)
	local data, order = cached.data, cached.order
	local file = assert(io.open(self.path .. "/" .. config .. ".tmp", "w"))
	for _, name in ipairs(order) do
		local section = data[name]
		file:write("config ", section[".type"])
		if not name:match("^cfg%d+$") then file:write(" ", quote(name)) end
		file:write("\n")
		local keys = {}
		for key in pairs(section) do if not key:match("^%.") then keys[#keys + 1] = key end end
		table.sort(keys)
		for _, key in ipairs(keys) do file:write("\toption ", key, " ", quote(section[key]), "\n") end
		file:write("\n")
	end
	file:close()
	assert(os.rename(self.path .. "/" .. config .. ".tmp", self.path .. "/" .. config))
	self.cache[config] = { data = data, order = order }
end
function Cursor:data(config)
	if not self.cache[config] then
		local data, order = self:load(config)
		self.cache[config] = { data = data, order = order }
	end
	return self.cache[config]
end
function Cursor:get(config, section, option)
	local data = self:data(config).data[section]
	return data and data[option] or nil
end
function Cursor:set(config, section, option, value)
	local cached = self:data(config)
	if not cached.data[section] then
		cached.data[section] = { [".name"] = section, [".type"] = option }
		cached.order[#cached.order + 1] = section
	else
		cached.data[section][option] = value
	end
	self:save(config)
	return true
end
function Cursor:add(config, kind)
	local cached = self:data(config)
	local name = "rule" .. tostring(#cached.order + 1)
	while cached.data[name] do name = name .. "x" end
	cached.data[name] = { [".name"] = name, [".type"] = kind }
	cached.order[#cached.order + 1] = name
	self:save(config)
	return name
end
function Cursor:delete(config, section)
	local cached = self:data(config)
	cached.data[section] = nil
	for index, name in ipairs(cached.order) do if name == section then table.remove(cached.order, index) break end end
	self:save(config)
	return true
end
function Cursor:add_list(config, section, option, value)
	local cached = self:data(config)
	if not cached.data[section] then
		cached.data[section] = { [".name"] = section, [".type"] = "dnsmasq" }
		cached.order[#cached.order + 1] = section
	end
	local current = cached.data[section][option]
	if type(current) ~= "table" then current = current and { current } or {} end
	current[#current + 1] = value
	cached.data[section][option] = current
	self:save(config)
	return true
end
function Cursor:commit() return true end
function Cursor:revert(config)
	self.cache[config] = nil
	return true
end
function Cursor:foreach(config, kind, callback)
	local cached = self:data(config)
	for _, name in ipairs(cached.order) do
		if cached.data[name][".type"] == kind then callback(cached.data[name]) end
	end
end
function M.cursor(path) return setmetatable({ path = path or "/etc/config", cache = {} }, Cursor) end
return M
