-- Draws one domain from UncertaintyVM. Presentation only: it places the numbers it is given on a level scale
-- and never derives a statistic. No text is drawn; every word and axis number is page DOM.
-- Insets and STEP are mirrored in access-teacher/predictive/rive/uncertainty.js and uncertainty.css.
local LEFT, RIGHT, TOP, BOTTOM = 34, 22, 10, 10
local STEP = 2.4 -- seconds per walkthrough step
local DIM = 0.2

type Explorer = {
	context: Context?,
	size: Vector,
	clock: number,
	steps: number, -- 0 while no walkthrough is running
	weights: { number }, -- observed, estimate, range
}

local NAVY = Color.rgb(23, 50, 77)
local DEEP = Color.rgb(16, 28, 44)
local MODEL = Color.rgb(13, 122, 128)
local AMBER = Color.rgb(184, 121, 26)
local AMBER_BG = Color.rgb(253, 241, 211)
local TARGET = Color.rgb(125, 84, 16)
local LINE = Color.rgb(229, 219, 198)
local SOFT = Color.rgb(79, 91, 108)
local PAPER = Color.rgb(255, 253, 248)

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

local function wake(self: Explorer)
	if self.context then
		self.context:markNeedsUpdate()
	end
end

local function init(self: Explorer, context: Context): boolean
	self.context = context
	local vm = context:viewModel()
	if not vm then
		return true
	end
	local function changed()
		wake(self)
	end
	for _, name in { "estimate", "low", "high", "target", "scaleMin", "scaleMax" } do
		local p = vm:getNumber(name)
		if p then
			p:addListener(changed)
		end
	end
	for _, name in { "hasTarget", "hasForecast", "showRange", "highContrast", "prefersReducedMotion" } do
		local p = vm:getBoolean(name)
		if p then
			p:addListener(changed)
		end
	end
	for _, name in { "domain", "status", "outcome" } do
		local p = vm:getEnum(name)
		if p then
			p:addListener(changed)
		end
	end
	local list = vm:getList("observed")
	if list then
		list:addListener(function()
			-- another series: end any walkthrough that was about the previous one
			self.steps = 0
			self.weights = { 1, 1, 1 }
			wake(self)
		end)
	end
	local explain = vm:getTrigger("explain")
	if explain then
		explain:addListener(function()
			self.clock = 0
			self.steps = if flag(vm, "hasForecast") then 3 else 1
			wake(self)
		end)
	end
	return true
end

local function resize(self: Explorer, size: Vector)
	self.size = size
end

local function advance(self: Explorer, seconds: number): boolean
	if self.steps == 0 then
		return false
	end
	self.clock += seconds
	local step = math.floor(self.clock / STEP) + 1
	local vm = if self.context then self.context:viewModel() else nil
	local still = if vm then flag(vm, "prefersReducedMotion") else false
	local rate = if still then 1 else math.min(1, seconds * 8)
	local settled = true
	for i = 1, 3 do
		local goal = if step > self.steps or i == step then 1 else DIM
		local nextWeight = self.weights[i] + (goal - self.weights[i]) * rate
		if math.abs(goal - nextWeight) < 0.01 then
			nextWeight = goal
		else
			settled = false
		end
		self.weights[i] = nextWeight
	end
	if step > self.steps and settled then
		self.steps = 0
	end
	return true
end

local function draw(self: Explorer, renderer: Renderer)
	local vm = if self.context then self.context:viewModel() else nil
	if not vm then
		return
	end
	local min, max = num(vm, "scaleMin"), num(vm, "scaleMax")
	local w, h = self.size.x - LEFT - RIGHT, self.size.y - TOP - BOTTOM
	if max <= min or w <= 0 or h <= 0 then
		return
	end
	local strong = flag(vm, "highContrast")
	local extra = if strong then 1.5 else 0
	local forecast = flag(vm, "hasForecast")
	local status = vm:getEnum("status")
	forecast = forecast and status ~= nil and status.value == "validated"
	local function yOf(level: number): number
		return TOP + h - (level - min) / (max - min) * h
	end

	local points: { { x: number, y: number } } = {}
	local list = vm:getList("observed")
	local lastX = 0
	if list then
		for i = 1, list.length do
			local item = list[i] :: ViewModel
			local x, y = num(item, "x"), num(item, "y")
			table.insert(points, { x = x, y = y })
			lastX = math.max(lastX, x)
		end
	end
	local span = if forecast then lastX + 1 else lastX
	local function xOf(index: number): number
		return if span <= 0 then LEFT + w / 2 else LEFT + index / span * w
	end

	local grid = Path.new()
	local level = math.ceil(min)
	while level <= max do
		segment(grid, LEFT, yOf(level), LEFT + w, yOf(level))
		level += 1
	end
	renderer:drawPath(grid, stroke(if strong then SOFT else LINE, 1))

	if forecast and #points > 0 then
		local ex = xOf(span)
		local low, high, estimate = num(vm, "low"), num(vm, "high"), num(vm, "estimate")
		if flag(vm, "showRange") then
			renderer:save()
			renderer:modulateOpacity(self.weights[3])
			local top, bottom = yOf(high), yOf(low)
			local band = Path.new()
			box(band, ex - 15, top, 30, math.max(2, bottom - top))
			renderer:drawPath(band, fill(AMBER_BG))
			renderer:save()
			renderer:clipPath(band)
			local hatch = Path.new()
			local at = top - 30
			while at < bottom + 30 do
				segment(hatch, ex - 16, at + 32, ex + 16, at)
				at += 7
			end
			renderer:drawPath(hatch, stroke(AMBER, 1.5 + extra))
			renderer:restore()
			renderer:drawPath(band, stroke(if strong then DEEP else AMBER, 1.5 + extra))
			renderer:restore()
		end
		renderer:save()
		renderer:modulateOpacity(self.weights[2])
		local last = points[#points]
		local line = Path.new()
		dashes(line, xOf(last.x), yOf(last.y), ex, yOf(estimate), 7, 5)
		renderer:drawPath(line, stroke(if strong then DEEP else MODEL, 2.5 + extra))
		local ring = Path.new()
		circle(ring, ex, yOf(estimate), 6.5)
		renderer:drawPath(ring, fill(PAPER))
		renderer:drawPath(ring, stroke(if strong then DEEP else MODEL, 3 + extra))
		renderer:restore()
	end

	renderer:save()
	renderer:modulateOpacity(self.weights[1])
	local path = Path.new()
	local dots = Path.new()
	local joined = false
	for _, p in points do
		-- level 0 is the page's gap marker (scale reset or cut-score change): never join across it
		if p.y <= 0 then
			joined = false
		else
			local at = Vector.xy(xOf(p.x), yOf(p.y))
			if joined then
				path:lineTo(at)
			else
				path:moveTo(at)
			end
			joined = true
			circle(dots, at.x, at.y, 5)
		end
	end
	local ink = if strong then DEEP else NAVY
	renderer:drawPath(path, stroke(ink, 3 + extra))
	renderer:drawPath(dots, fill(ink))
	renderer:restore()

	if flag(vm, "hasTarget") then
		local y = yOf(num(vm, "target"))
		local under = Path.new()
		segment(under, LEFT, y, LEFT + w, y)
		renderer:drawPath(under, stroke(PAPER, 3))
		local line = Path.new()
		dashes(line, LEFT, y, LEFT + w, y, 1.5, 6)
		renderer:drawPath(line, stroke(if strong then DEEP else TARGET, 2.5 + extra))
		local outcome = vm:getEnum("outcome")
		if forecast and outcome and outcome.value == "withinRange" then
			-- the target crosses the range: mark the crossing, with no judgement colour
			local cross = Path.new()
			segment(cross, xOf(span) - 15, y, xOf(span) + 15, y)
			renderer:drawPath(cross, stroke(if strong then DEEP else TARGET, 3 + extra))
		end
		local grip = Path.new()
		box(grip, LEFT - 4, y - 7, 8, 14)
		renderer:drawPath(grip, fill(if strong then DEEP else TARGET))
	end
end

return function(): Layout<Explorer>
	return {
		context = nil,
		size = Vector.xy(0, 0),
		clock = 0,
		steps = 0,
		weights = { 1, 1, 1 },
		init = init,
		resize = resize,
		advance = advance,
		draw = draw,
	}
end
