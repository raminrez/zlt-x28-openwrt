return {
	uptime = function()
		local file = io.open("/proc/uptime")
		if not file then return os.clock() end
		local value = tonumber(file:read("*l"):match("^%S+")) or 0
		file:close()
		return value
	end
}
