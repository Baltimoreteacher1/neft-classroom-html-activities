-- Draws one WIDA 1-6 ladder from LadderVM. Presentation only: it places the numbers it is given and never
-- derives a statistic. No text is drawn. Insets are mirrored in access-teacher/predictive/rive/ladders.css.
local LEFT, RIGHT, TOP, BOTTOM = 18, 6, 9, 9

type Ladder = { context: Context?, size: Vector }

local NAVY = Color.rgb(23, 50, 77)
local DEEP = Color.rgb(16, 28, 44)
local MODEL = Color.rgb(13, 122, 128)
local AMBER = Color.rgb(184, 121, 26)
local AMBER_BG = Color.rgb(253, 241, 211)
local TARGET = Color.rgb(125, 84, 16)
local LINE = Color.rgb(229, 219, 198)
local SOFT = Color.rgb(79, 91, 108)
local PAPER = Color.rgb(255, 253, 248)
local DOMAINS: { [string]: Color } = {
	listening = Color.rgb(13, 122, 128),
	reading = Color.rgb(43, 95, 158),
	speaking = Color.rgb(192, 69, 42),
	writing = Color.rgb(165, 103, 10),
}

local function num(vm: ViewModel, name: string): number
	local p = vm:getNumber(name)
	return if p then p.value else 0
end

local function flag(vm: ViewModel, name: string): boolean
	local p = vm:getBoolean(name)
	return if p then p.value else false
end

local function stroke(color: Color, width: number): Paint
	return Paint.with({ style = "stroke", color = color, thickness = width, cap = "round", join = "round" })
end

local function fill(color: Color): Paint
	return Paint.with({ style = "fill", color = color })
end

local function segment(path: Path, ax: number, ay: number, bx: number, by: number)
	path:moveTo(Vector.xy(ax, ay))
	path:lineTo(Vector.xy(bx, by))
end

local function dashes(path: Path, ax: number, ay: number, bx: number, by: number, on: number, off: number)
	local dx, dy = bx - ax, by - ay
	local length = math.sqrt(dx * dx + dy * dy)
	if length <= 0 then
		return
	end
	local at = 0
	while at < length do
		local to = math.min(length, at + on)
		segment(path, ax + dx * at / length, ay + dy * at / length, ax + dx * to / length, ay + dy * to / length)
		at += on + off
	end
end

local function circle(path: Path, x: number, y: number, r: number)
	local k = r * 0.5523
	path:moveTo(Vector.xy(x + r, y))
	path:cubicTo(Vector.xy(x + r, y + k), Vector.xy(x + k, y + r), Vector.xy(x, y + r))
	path:cubicTo(Vector.xy(x - k, y + r), Vector.xy(x - r, y + k), Vector.xy(x - r, y))
	path:cubicTo(Vector.xy(x - r, y - k), Vector.xy(x - k, y - r), Vector.xy(x, y - r))
	path:cubicTo(Vector.xy(x + k, y - r), Vector.xy(x + r, y - k), Vector.xy(x + r, y))
	path:close()
end

local function box(path: Path, x: number, y: number, w: number, h: number)
	path:moveTo(Vector.xy(x, y))
	path:lineTo(Vector.xy(x + w, y))
	path:lineTo(Vector.xy(x + w, y + h))
	path:lineTo(Vector.xy(x, y + h))
	path:close()
end

local function init(self: Ladder, context: Context): boolean
	self.context = context
	local vm = context:viewModel()
	if not vm then
		return true
	end
	local function changed()
		if self.context then
			self.context:markNeedsUpdate()
		end
	end
	for _, name in { "current", "estimate", "low", "high", "target" } do
		local p = vm:getNumber(name)
		if p then
			p:addListener(changed)
		end
	end
	for _, name in { "hasForecast", "highContrast", "prefersReducedMotion" } do
		local p = vm:getBoolean(name)
		if p then
			p:addListener(changed)
		end
	end
	for _, name in { "domain", "status" } do
		local p = vm:getEnum(name)
		if p then
			p:addListener(changed)
		end
	end
	local list = vm:getList("history")
	if list then
		list:addListener(changed)
	end
	return true
end

local function resize(self: Ladder, size: Vector)
	self.size = size
end

local function draw(self: Ladder, renderer: Renderer)
	local vm = if self.context then self.context:viewModel() else nil
	local w, h = self.size.x - LEFT - RIGHT, self.size.y - TOP - BOTTOM
	if not vm or w <= 0 or h <= 0 then
		return
	end
	local strong = flag(vm, "highContrast")
	local extra = if strong then 1.2 else 0
	local ink = if strong then DEEP else NAVY
	local status = vm:getEnum("status")
	local forecast = flag(vm, "hasForecast") and status ~= nil and status.value == "validated" and num(vm, "estimate") > 0
	local function yOf(level: number): number
		return TOP + h - (level - 1) / 5 * h
	end

	local domain = vm:getEnum("domain")
	local accent = (if domain then DOMAINS[domain.value] else nil) or SOFT
	local rail = Path.new()
	segment(rail, LEFT, TOP, LEFT, TOP + h)
	renderer:drawPath(rail, stroke(accent, 3 + extra))
	local rungs = Path.new()
	for level = 1, 6 do
		segment(rungs, LEFT, yOf(level), LEFT + w, yOf(level))
	end
	renderer:drawPath(rungs, stroke(if strong then SOFT else LINE, 1.5))

	local target = num(vm, "target")
	if target > 0 then
		local under = Path.new()
		segment(under, LEFT + 2, yOf(target), LEFT + w, yOf(target))
		renderer:drawPath(under, stroke(PAPER, 2.5))
		local line = Path.new()
		dashes(line, LEFT + 3, yOf(target), LEFT + w, yOf(target), 1.5, 5)
		renderer:drawPath(line, stroke(if strong then DEEP else TARGET, 2.5 + extra))
	end

	local past: { number } = {}
	local list = vm:getList("history")
	if list then
		for i = 1, list.length do
			table.insert(past, num(list[i] :: ViewModel, "level"))
		end
	end
	local current = num(vm, "current")
	local slots = #past + (if current > 0 then 1 else 0) + (if forecast then 1 else 0)
	if slots == 0 then
		return
	end
	local function xOf(slot: number): number
		return LEFT + w * (slot - 0.5) / slots
	end

	local trail = Path.new()
	local ghosts = Path.new()
	local joined = false
	for i, level in past do
		-- level 0 is a report-version boundary: a visible gap, never joined
		if level <= 0 then
			joined = false
		else
			local at = Vector.xy(xOf(i), yOf(level))
			if joined then
				trail:lineTo(at)
			else
				trail:moveTo(at)
			end
			joined = true
			circle(ghosts, at.x, at.y, 3.5)
		end
	end
	local now = #past + 1
	if current > 0 and joined then
		trail:lineTo(Vector.xy(xOf(now), yOf(current)))
	end
	renderer:save()
	renderer:modulateOpacity(if strong then 0.85 else 0.45)
	renderer:drawPath(trail, stroke(ink, 2 + extra))
	renderer:drawPath(ghosts, fill(ink))
	renderer:restore()

	if forecast then
		local ex = xOf(slots)
		local half = math.min(11, w / slots / 2)
		local top, bottom = yOf(num(vm, "high")), yOf(num(vm, "low"))
		local band = Path.new()
		box(band, ex - half, top, half * 2, math.max(2, bottom - top))
		renderer:drawPath(band, fill(AMBER_BG))
		renderer:save()
		renderer:clipPath(band)
		local hatch = Path.new()
		local at = top - half * 2
		while at < bottom + half * 2 do
			segment(hatch, ex - half - 1, at + half * 2 + 2, ex + half + 1, at)
			at += 6
		end
		renderer:drawPath(hatch, stroke(AMBER, 1.2 + extra))
		renderer:restore()
		renderer:drawPath(band, stroke(if strong then DEEP else AMBER, 1.2 + extra))
		local estimate = yOf(num(vm, "estimate"))
		if current > 0 then
			local link = Path.new()
			dashes(link, xOf(now), yOf(current), ex, estimate, 4, 3)
			renderer:drawPath(link, stroke(if strong then DEEP else MODEL, 2 + extra))
		end
		local ring = Path.new()
		circle(ring, ex, estimate, 5)
		renderer:drawPath(ring, fill(PAPER))
		renderer:drawPath(ring, stroke(if strong then DEEP else MODEL, 2.5 + extra))
	end

	if current > 0 then
		local dot = Path.new()
		circle(dot, xOf(now), yOf(current), 6)
		renderer:drawPath(dot, fill(ink))
		renderer:drawPath(dot, stroke(PAPER, 1.5))
	end
end

return function(): Layout<Ladder>
	return { context = nil, size = Vector.xy(0, 0), init = init, resize = resize, draw = draw }
end
