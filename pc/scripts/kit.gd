class_name Kit
## Детали интерфейса: цвета, шрифт, кнопки, переключатели, ползунки
const MILK := Color("#fbeed8")
const MILK2 := Color("#f2dfc1")
const INK := Color("#432a22")
const INK2 := Color("#7d5c49")
const HONEY := Color("#eda953")
const HONEY2 := Color("#d98a38")
const MOSS := Color("#66754d")
const BERRY := Color("#a8483f")
const GLASS := Color(0.235, 0.133, 0.102, 0.62)
static var _fonts := {}


static func font(w: int) -> FontVariation:
	if _fonts.has(w): return _fonts[w]
	var all: Array[Font] = []
	for s: String in ["latin", "latin-ext", "cyrillic", "cyrillic-ext"]:
		var v := FontVariation.new(); v.base_font = load("res://fonts/onest-%s.woff2" % s); v.variation_opentype = {TextServerManager.get_primary_interface().name_to_tag("wght"): w}; all.append(v)
	var f: FontVariation = all.pop_front(); f.fallbacks = all; _fonts[w] = f; return f


static func box(bg: Color, r := 20, px := 16, py := 10, low := 0, low_c := Color.TRANSPARENT) -> StyleBoxFlat:
	var b := StyleBoxFlat.new(); b.bg_color = bg; b.set_corner_radius_all(r); b.corner_detail = 12; b.content_margin_left = px; b.content_margin_right = px; b.content_margin_top = py; b.content_margin_bottom = py + low
	if low: b.border_width_bottom = low; b.border_color = low_c
	return b


static func label(text: String, size := 17, w := 500, c := INK) -> Label:
	var l := Label.new(); l.text = text; l.add_theme_font_override("font", font(w)); l.add_theme_font_size_override("font_size", size); l.add_theme_color_override("font_color", c); return l


## Надпись прямо поверх сцены: с мягкой тенью, чтобы читалась и на светлом фоне
static func over(text: String, size: int, w: int, c := MILK) -> Label:
	var l := label(text, size, w, c); l.add_theme_color_override("font_shadow_color", Color(0.2, 0.09, 0.05, 0.42)); l.add_theme_constant_override("shadow_offset_x", 0); l.add_theme_constant_override("shadow_offset_y", 1); l.add_theme_constant_override("shadow_outline_size", 9); return l


static func wrap(text: String, size := 15, w := 450, c := INK2) -> Label:
	var l := label(text, size, w, c); l.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART; l.size_flags_horizontal = Control.SIZE_EXPAND_FILL; return l


static func _style(b: Button, n: StyleBox, h: StyleBox, p: StyleBox, c: Color) -> void:
	for a: Array in [["normal", n], ["hover", h], ["pressed", p], ["hover_pressed", p], ["disabled", n], ["focus", StyleBoxEmpty.new()]]: b.add_theme_stylebox_override(a[0], a[1])
	for s: String in ["font_color", "font_hover_color", "font_pressed_color", "font_focus_color", "font_hover_pressed_color", "icon_normal_color", "icon_hover_color", "icon_pressed_color", "icon_hover_pressed_color"]: b.add_theme_color_override(s, c)
	b.add_theme_color_override("font_disabled_color", Color(c, 0.5)); b.focus_mode = Control.FOCUS_NONE; b.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND


static func button(text: String, kind := "main", size := 18, icon := "") -> Button:
	var b := Button.new(); b.text = text; b.add_theme_font_override("font", font(700 if kind in ["main", "soft"] else 600)); b.add_theme_font_size_override("font_size", size); b.custom_minimum_size.y = 56 if kind in ["main", "soft"] else 48
	if icon: b.icon = load("res://icons/%s.svg" % icon); b.expand_icon = false; b.add_theme_constant_override("icon_max_width", 26); b.add_theme_constant_override("h_separation", 9)
	match kind:
		"main": _style(b, box(HONEY, 20, 26, 8, 4, HONEY2), box(HONEY.lightened(0.12), 20, 26, 8, 4, HONEY2), box(HONEY, 20, 26, 10, 2, HONEY2), INK)
		"soft": _style(b, box(MILK2, 20, 22, 8, 4, Color("#dfc59c")), box(MILK2.lightened(0.35), 20, 22, 8, 4, Color("#dfc59c")), box(MILK2, 20, 22, 10, 2, Color("#dfc59c")), INK)
		"glass": _style(b, box(GLASS, 24, 20, 8), box(Color(0.33, 0.19, 0.145, 0.8), 24, 20, 8), box(Color(0.19, 0.1, 0.075, 0.85), 24, 20, 8), MILK)
		"link": _style(b, box(Color.TRANSPARENT, 16, 14, 6), box(Color(BERRY, 0.1), 16, 14, 6), box(Color(BERRY, 0.16), 16, 14, 6), BERRY)
		"glink": _style(b, box(Color.TRANSPARENT, 16, 14, 6), box(Color(MILK, 0.12), 16, 14, 6), box(Color(MILK, 0.2), 16, 14, 6), MILK)
	return b


static func round_button(icon: String, size := 56, dark := false) -> Button:
	var b := Button.new(); b.icon = load("res://icons/%s.svg" % icon); b.expand_icon = true; b.icon_alignment = HORIZONTAL_ALIGNMENT_CENTER; b.custom_minimum_size = Vector2(size, size); var r := size / 2; var p := size / 4
	if dark: _style(b, box(GLASS, r, p, p), box(Color(0.33, 0.19, 0.145, 0.8), r, p, p), box(Color(0.19, 0.1, 0.075, 0.85), r, p, p), MILK)
	else: _style(b, box(MILK2, r, p, p), box(Color("#ecd3ab"), r, p, p), box(Color("#e0c196"), r, p, p), INK2)
	return b


## Ряд взаимоисключающих кнопок. items: [[значение, подпись], ...]
static func seg(items: Array, now: Variant, set_: Callable, size := 16, cols := 0) -> PanelContainer:
	var pc := PanelContainer.new(); pc.add_theme_stylebox_override("panel", box(MILK2, 18, 4, 4)); var h: Container = GridContainer.new() if cols else HBoxContainer.new()
	if cols: (h as GridContainer).columns = cols
	h.add_theme_constant_override("separation", 2); h.add_theme_constant_override("h_separation", 2); h.add_theme_constant_override("v_separation", 2); pc.add_child(h); var gr := ButtonGroup.new()
	for it: Array in items:
		var b := Button.new(); b.text = it[1]; b.toggle_mode = true; b.button_group = gr; b.button_pressed = it[0] == now; b.size_flags_horizontal = Control.SIZE_EXPAND_FILL; b.custom_minimum_size.y = 44; b.add_theme_font_override("font", font(600)); b.add_theme_font_size_override("font_size", size)
		_style(b, box(Color.TRANSPARENT, 14, 12, 6), box(Color(INK, 0.08), 14, 12, 6), box(INK, 14, 12, 6), INK2); b.add_theme_color_override("font_pressed_color", MILK); b.add_theme_color_override("font_hover_pressed_color", MILK)
		b.pressed.connect(func() -> void: set_.call(it[0])); h.add_child(b)
	return pc


static func panel(r := 30, px := 24, py := 22) -> PanelContainer:
	var p := PanelContainer.new(); var b := box(MILK, r, px, py); b.shadow_color = Color(0.16, 0.06, 0.03, 0.4); b.shadow_size = 26; b.shadow_offset = Vector2(0, 8); p.add_theme_stylebox_override("panel", b); return p


static func scroll_style(s: ScrollContainer) -> void:
	s.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED; var v := s.get_v_scroll_bar(); v.custom_minimum_size.x = 8
	v.add_theme_stylebox_override("scroll", box(Color(INK, 0.06), 4, 0, 0)); v.add_theme_stylebox_override("grabber", box(Color(INK, 0.22), 4, 4, 4)); v.add_theme_stylebox_override("grabber_highlight", box(Color(INK, 0.35), 4, 4, 4)); v.add_theme_stylebox_override("grabber_pressed", box(Color(INK, 0.45), 4, 4, 4))


## Строка с подписью и выключателем
class Switch extends Button:
	var k := 0.0


	func _init(on: bool, set_: Callable) -> void:
		toggle_mode = true; button_pressed = on; k = 1.0 if on else 0.0; custom_minimum_size = Vector2(54, 32); focus_mode = FOCUS_NONE; size_flags_vertical = SIZE_SHRINK_CENTER; mouse_default_cursor_shape = CURSOR_POINTING_HAND
		for s: String in ["normal", "hover", "pressed", "hover_pressed", "disabled", "focus"]: add_theme_stylebox_override(s, StyleBoxEmpty.new())
		toggled.connect(func(v: bool) -> void: set_.call(v))


	func _process(dt: float) -> void:
		var to := 1.0 if button_pressed else 0.0
		if k != to: k = move_toward(k, to, dt * 7); queue_redraw()


	func _draw() -> void:
		var e := smoothstep(0.0, 1.0, k); draw_style_box(Kit.box(Color("#dcc4a0").lerp(MOSS, e), 16, 0, 0), Rect2(0, 0, 54, 32)); draw_circle(Vector2(16 + 22 * e, 17), 13, Color(0.27, 0.14, 0.06, 0.25), true, -1, true); draw_circle(Vector2(16 + 22 * e, 16), 12.5, Color("#fffaf0"), true, -1, true)


## Ползунок с цветной дорожкой
class Track extends Control:
	signal changed(v: float)
	signal done
	var v := 0.0; var col: Callable; var _drag := false


	func _init(v_: float, col_: Callable) -> void:
		v = v_; col = col_; custom_minimum_size = Vector2(120, 32); size_flags_horizontal = SIZE_EXPAND_FILL; mouse_default_cursor_shape = CURSOR_POINTING_HAND


	func _gui_input(e: InputEvent) -> void:
		if e is InputEventMouseButton and e.button_index == MOUSE_BUTTON_LEFT:
			_drag = e.pressed
			if _drag: _to(e.position.x)
			else: done.emit()
		elif e is InputEventMouseMotion and _drag: _to(e.position.x)


	func _to(x: float) -> void:
		v = clampf((x - 14) / (size.x - 28), 0, 1); changed.emit(v); queue_redraw()


	func _draw() -> void:
		var y := size.y / 2; var n := 48; var w := size.x - 28; draw_circle(Vector2(14, y), 5, col.call(0.0), true, -1, true); draw_circle(Vector2(14 + w, y), 5, col.call(1.0), true, -1, true)
		for i in n: draw_rect(Rect2(14 + w * i / n, y - 5, w / n + 0.6, 10), col.call((i + 0.5) / n))
		var c := Vector2(14 + w * v, y); draw_circle(c + Vector2(0, 2), 14, Color(0.27, 0.14, 0.06, 0.25), true, -1, true); draw_circle(c, 14, HONEY2, true, -1, true); draw_circle(c, 10.5, Color("#fffaf0"), true, -1, true)


## Цветной кружок
class Dot extends Button:
	var c: Color


	func _init(c_: Color, on: bool, gr: ButtonGroup) -> void:
		c = c_; toggle_mode = true; button_group = gr; button_pressed = on; custom_minimum_size = Vector2(46, 46); focus_mode = FOCUS_NONE; mouse_default_cursor_shape = CURSOR_POINTING_HAND
		for s: String in ["normal", "hover", "pressed", "hover_pressed", "disabled", "focus"]: add_theme_stylebox_override(s, StyleBoxEmpty.new())
		toggled.connect(func(_v: bool) -> void: queue_redraw())


	func _draw() -> void:
		var m := size / 2; draw_circle(m, 19, c, true, -1, true)
		if button_pressed: draw_arc(m, 22, 0, TAU, 48, HONEY, 3, true)
		elif is_hovered(): draw_arc(m, 22, 0, TAU, 48, Color(HONEY, 0.5), 2, true)
