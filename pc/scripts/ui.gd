class_name GameUI extends CanvasLayer
## Все экраны. Строится заново при смене языка.
const NAMES := ["home", "lift", "play", "done"]
var g: Node; var root: Control; var scr := {}; var side: Control; var side_name := ""; var state := ""
var _name: Label; var _note: Label; var _cont: Button; var _drop: Button; var _pn: Label; var _pt: Label; var _bar: Control; var _ghost: Button; var _pad: Control; var _toast: PanelContainer; var _tt: Tween; var _dt: Label; var _lad: Control; var _ladt: Label; var _ladf: Control; var _ladn: LineEdit; var _done_box: Control; var _shelf := 0; var _bk := 0.0


func build() -> void:
	if root: root.queue_free()
	root = Control.new(); root.set_anchors_preset(Control.PRESET_FULL_RECT); root.mouse_filter = Control.MOUSE_FILTER_IGNORE; add_child(root); scr = {}; side = null
	var vg := ColorRect.new(); var vm := ShaderMaterial.new(); vm.shader = load("res://shaders/vignette.gdshader"); vg.material = vm; vg.set_anchors_preset(Control.PRESET_FULL_RECT); vg.mouse_filter = Control.MOUSE_FILTER_IGNORE; root.add_child(vg)
	for n: String in NAMES:
		var c := Control.new(); c.set_anchors_preset(Control.PRESET_FULL_RECT); c.mouse_filter = Control.MOUSE_FILTER_IGNORE; c.visible = false; root.add_child(c); scr[n] = c
	_home(scr.home); _lift(scr.lift); _play(scr.play); _done(scr.done)
	_toast = PanelContainer.new(); _toast.add_theme_stylebox_override("panel", Kit.box(Color(0.235, 0.133, 0.102, 0.9), 24, 24, 12)); _toast.add_child(Kit.label("", 18, 550, Kit.MILK)); _toast.mouse_filter = Control.MOUSE_FILTER_IGNORE; _toast.modulate.a = 0; _pin(_toast, 0.5, 0, 0, 26); root.add_child(_toast)
	if state: screen(state)


# привязка к доле экрана (ax, ay) со сдвигом; элемент растёт от этой точки
func _pin(c: Control, ax: float, ay: float, dx: float, dy: float) -> void:
	c.anchor_left = ax; c.anchor_right = ax; c.anchor_top = ay; c.anchor_bottom = ay; c.offset_left = dx; c.offset_right = dx; c.offset_top = dy; c.offset_bottom = dy
	c.grow_horizontal = [Control.GROW_DIRECTION_END, Control.GROW_DIRECTION_BOTH, Control.GROW_DIRECTION_BEGIN][int(ax * 2)]; c.grow_vertical = [Control.GROW_DIRECTION_END, Control.GROW_DIRECTION_BOTH, Control.GROW_DIRECTION_BEGIN][int(ay * 2)]


func _row(sep := 12) -> HBoxContainer:
	var h := HBoxContainer.new(); h.add_theme_constant_override("separation", sep); h.mouse_filter = Control.MOUSE_FILTER_IGNORE; return h


func _col(sep := 12) -> VBoxContainer:
	var h := VBoxContainer.new(); h.add_theme_constant_override("separation", sep); h.mouse_filter = Control.MOUSE_FILTER_IGNORE; return h


func _act(b: BaseButton, f: Callable) -> BaseButton:
	b.pressed.connect(func() -> void: g.snd.play("tap"); f.call()); return b


# ---------- главный экран ----------
func _home(c: Control) -> void:
	var br := _row(14); _pin(br, 0, 0, 30, 22); c.add_child(br); var lg := TextureRect.new(); lg.texture = load("res://icons/logo.svg"); lg.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; lg.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED; lg.custom_minimum_size = Vector2(80, 66); br.add_child(lg)
	var wm := _row(0); br.add_child(wm); wm.add_child(Kit.over("Last Piec", 34, 800)); wm.add_child(Kit.over("e", 34, 800, Kit.HONEY))
	var nav := _row(10); _pin(nav, 1, 0, -28, 28); c.add_child(nav)
	for a: Array in [["shelf", "shelf"], ["lamp", "table"], ["gear", "settings"]]: nav.add_child(_act(Kit.button(Lang.t(a[1]), "glass", 17, a[0]), open.bind(a[1])))
	for d: int in [-1, 1]:
		var b := _act(Kit.round_button("l" if d < 0 else "r", 72, true), func() -> void: g.go(d)); _pin(b, 0.5, 0.5, d * 470, -50); c.add_child(b)
	var st := _col(14); st.alignment = BoxContainer.ALIGNMENT_END; _pin(st, 0.5, 1, 0, -26); c.add_child(st)
	_cont = _act(Kit.button("", "glass", 17), func() -> void: g.resume()); _cont.size_flags_horizontal = Control.SIZE_SHRINK_CENTER; st.add_child(_cont)
	var p := Kit.panel(32, 28, 20); st.add_child(p); var h := _row(28); p.add_child(h)
	var nm := _col(2); nm.custom_minimum_size.x = 330; nm.alignment = BoxContainer.ALIGNMENT_CENTER; h.add_child(nm); _name = Kit.wrap("", 27, 750, Kit.INK); _note = Kit.wrap("", 16); nm.add_child(_name); nm.add_child(_note)
	var cn := _col(8); cn.alignment = BoxContainer.ALIGNMENT_CENTER; h.add_child(cn); cn.add_child(Kit.label(Lang.t("howMany"), 15, 600, Kit.INK2)); var sg := Kit.seg([[7, "7"], [12, "12"], [20, "20"], [32, "32"]], int(g.S.count), func(v: int) -> void: g.snd.play("tap"); g.S.count = v; g.save(), 18); sg.custom_minimum_size.x = 270; cn.add_child(sg)
	var rt := _switch("rotSelf", "rotSelf.hint", g.S.rot, func(v: bool) -> void: g.S.rot = v; g.save()); rt.custom_minimum_size.x = 340; h.add_child(rt)
	var go := _act(Kit.button(Lang.t("smash"), "main", 21), func() -> void: g.lift()); go.custom_minimum_size = Vector2(180, 68); go.size_flags_vertical = Control.SIZE_SHRINK_CENTER; h.add_child(go)


func _switch(key: String, note: String, on: bool, f: Callable) -> Control:
	var h := _row(14); var t := _col(1); t.alignment = BoxContainer.ALIGNMENT_CENTER; t.size_flags_horizontal = Control.SIZE_EXPAND_FILL; t.add_child(Kit.wrap(Lang.t(key), 17, 600, Kit.INK))
	if note: t.add_child(Kit.wrap(Lang.t(note), 14))
	h.add_child(t); h.add_child(Kit.Switch.new(on, func(v: bool) -> void: g.snd.play("tap"); f.call(v))); return h


func home_text(name_: String, note: String, cont: String) -> void:
	_name.text = name_; _note.text = note; _cont.visible = cont != ""; _cont.text = cont


# ---------- перед броском ----------
func _lift(c: Control) -> void:
	var v := _col(8); _pin(v, 0.5, 1, 0, -44); c.add_child(v); _drop = _act(Kit.button(Lang.t("drop"), "main", 21), func() -> void: g.drop()); _drop.custom_minimum_size = Vector2(280, 66); v.add_child(_drop); v.add_child(_act(Kit.button(Lang.t("spare"), "glink", 17), func() -> void: g.spare()))


func can_drop(on: bool) -> void:
	_drop.disabled = not on; _drop.modulate.a = 1.0 if on else 0.6


# ---------- сборка ----------
func _play(c: Control) -> void:
	var h := _row(16); _pin(h, 0, 0, 34, 34); c.add_child(h); _pn = Kit.over("", 24, 700); h.add_child(_pn); _bar = Control.new(); _bar.custom_minimum_size = Vector2(260, 10); _bar.size_flags_vertical = Control.SIZE_SHRINK_CENTER; h.add_child(_bar); _bar.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_bar.draw.connect(func() -> void: _bar.draw_style_box(Kit.box(Color(Kit.MILK, 0.25), 5, 0, 0), Rect2(0, 0, 260, 10)); _bar.draw_style_box(Kit.box(Kit.HONEY, 5, 0, 0), Rect2(0, 0, maxf(10, 260 * _bk), 10)))
	_pt = Kit.over("0:00", 20, 550); h.add_child(_pt)
	var x := _act(Kit.button(Lang.t("toShelf"), "glass", 17, "x"), func() -> void: g.leave()); _pin(x, 1, 0, -28, 28); c.add_child(x)
	var t := _row(12); _pin(t, 0, 1, 30, -30); c.add_child(t); _ghost = _act(Kit.button(Lang.t("ghost") + "  G", "glass", 17, "eye"), func() -> void: g.toggle_ghost()); t.add_child(_ghost); t.add_child(_act(Kit.button(Lang.t("hint") + "  H", "glass", 17, "bulb"), func() -> void: g.hint()))
	_pad = PanelContainer.new(); _pad.add_theme_stylebox_override("panel", Kit.box(Kit.GLASS, 24, 20, 10)); _pad.add_child(Kit.label(Lang.t("pad"), 16, 550, Kit.MILK)); _pad.mouse_filter = Control.MOUSE_FILTER_IGNORE; _pin(_pad, 1, 1, -30, -30); c.add_child(_pad)


func progress(k: int, n: int) -> void:
	_pn.text = Lang.t("progress", {k = k, n = n}); create_tween().tween_method(func(v: float) -> void: _bk = v; _bar.queue_redraw(), _bk, float(k) / maxi(1, n), 0.4).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_CUBIC)


func time(s: String) -> void:
	if _pt.text != s: _pt.text = s


func ghost_on(v: bool) -> void:
	_ghost.modulate = Color(1.35, 1.15, 0.8) if v else Color.WHITE


# ---------- склеено ----------
func _done(c: Control) -> void:
	var p := Kit.panel(32, 30, 28); p.custom_minimum_size.x = 440; _pin(p, 1, 0.5, -60, 0); c.add_child(p); _done_box = p; var v := _col(14); p.add_child(v); v.add_child(Kit.wrap(Lang.t("done.title"), 28, 750, Kit.INK)); _dt = Kit.wrap("", 17); v.add_child(_dt)
	_lad = PanelContainer.new(); _lad.add_theme_stylebox_override("panel", Kit.box(Color("#f3ddb9"), 18, 16, 14)); v.add_child(_lad); var lv := _col(10); _lad.add_child(lv); _ladt = Kit.wrap("", 16); lv.add_child(_ladt); _ladf = _row(8); lv.add_child(_ladf); _ladn = LineEdit.new(); _ladn.max_length = 16; _ladn.placeholder_text = Lang.t("ladder.name"); _ladn.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var lb := Kit.box(Color("#fffaf0"), 14, 14, 8); lb.set_border_width_all(2); lb.border_color = Color("#e2cba6"); var lf := lb.duplicate() as StyleBoxFlat; lf.border_color = Kit.HONEY; _ladn.add_theme_stylebox_override("normal", lb); _ladn.add_theme_stylebox_override("focus", lf); _ladn.add_theme_font_override("font", Kit.font(600)); _ladn.add_theme_font_size_override("font_size", 18); _ladn.add_theme_color_override("font_color", Kit.INK); _ladn.add_theme_color_override("font_placeholder_color", Color(Kit.INK2, 0.6)); _ladn.add_theme_color_override("caret_color", Kit.INK)
	_ladn.text_submitted.connect(func(_t: String) -> void: g.ladder_join(_ladn.text)); _ladf.add_child(_ladn); _ladf.add_child(_act(Kit.button(Lang.t("ladder.send"), "main", 16), func() -> void: g.ladder_join(_ladn.text)))
	v.add_child(_act(Kit.button(Lang.t("again"), "main", 19), func() -> void: g.again())); v.add_child(_act(Kit.button(Lang.t("toShelf"), "soft", 18), func() -> void: g.home(g.run.id)))


func done_text(t: String) -> void:
	_dt.text = t; _done_box.modulate.a = 0; create_tween().tween_property(_done_box, "modulate:a", 1.0, 0.35)


## text = "" прячет ладдер; ask — показать поле имени
func lad(text: String, ask := false, name_ := "") -> void:
	_lad.visible = text != ""; _ladt.text = text; _ladf.visible = ask
	if ask: _ladn.text = name_


# ---------- панели справа ----------
func screen(n: String) -> void:
	state = n; close()
	for k: String in scr: scr[k].visible = k == n
	if n == "play": _pad.visible = g.S.rot


func close() -> bool:
	if not side: return false
	side.queue_free(); side = null; side_name = ""; scr.home.visible = state == "home"; g.panel(""); return true


func open(n: String) -> void:
	if side: side.queue_free()
	scr.home.visible = false; side_name = n; var w: int = {shelf = 660, table = 500, settings = 520}[n]; side = Kit.panel(32, 26, 24); side.anchor_left = 1; side.anchor_right = 1; side.anchor_bottom = 1; side.offset_left = -w - 28; side.offset_right = -28; side.offset_top = 28; side.offset_bottom = -28; root.add_child(side); root.move_child(_toast, -1)
	var v := _col(16); side.add_child(v); var h := _row(); v.add_child(h); var l := Kit.wrap(Lang.t(n), 28, 750, Kit.INK); h.add_child(l); h.add_child(_act(Kit.round_button("x", 46), close)); var s := ScrollContainer.new(); s.size_flags_vertical = Control.SIZE_EXPAND_FILL; Kit.scroll_style(s); v.add_child(s); var b := _col(14); b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	var pad := MarginContainer.new(); pad.size_flags_horizontal = Control.SIZE_EXPAND_FILL; pad.add_theme_constant_override("margin_right", 14); pad.add_child(b); s.add_child(pad); call("_build_" + n, b); g.panel(n, w); side.modulate.a = 0; create_tween().tween_property(side, "modulate:a", 1.0, 0.18)


func _shelf_card(id: String) -> Button:
	var on: bool = id == g.model(); var b := Button.new(); b.custom_minimum_size = Vector2(142, 182); b.size_flags_horizontal = Control.SIZE_EXPAND_FILL; var n := Kit.box(Kit.MILK2, 20, 8, 8); var hv := Kit.box(Color("#ecd3ab"), 20, 8, 8)
	if on:
		for x: StyleBoxFlat in [n, hv]: x.set_border_width_all(3); x.border_color = Kit.HONEY
	Kit._style(b, n, hv, hv, Kit.INK); return b


func _shelf_pic(b: Button, id: String) -> TextureRect:
	var v := _col(4); v.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT, Control.PRESET_MODE_MINSIZE, 8); b.add_child(v); var im := TextureRect.new(); im.custom_minimum_size = Vector2(112, 112); im.expand_mode = TextureRect.EXPAND_IGNORE_SIZE; im.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED; im.mouse_filter = Control.MOUSE_FILTER_IGNORE; v.add_child(im)
	var l := Kit.wrap(Lang.t("m." + id), 14, 600, Kit.INK); l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER; l.size_flags_vertical = Control.SIZE_EXPAND_FILL; l.mouse_filter = Control.MOUSE_FILTER_IGNORE; l.add_theme_constant_override("line_spacing", -2); v.add_child(l); return im


func _build_shelf(b: Control) -> void:
	_shelf += 1; var my := _shelf; var gr := GridContainer.new(); gr.columns = 4; gr.add_theme_constant_override("h_separation", 10); gr.add_theme_constant_override("v_separation", 10); b.add_child(gr); var pics := []
	for id: String in Core.ids:
		var c := _shelf_card(id); gr.add_child(c); pics.append([id, _shelf_pic(c, id)]); _act(c, func() -> void: g.choose(id); close())
		if g.S.done.has(id):
			var e := PanelContainer.new(); e.add_theme_stylebox_override("panel", Kit.box(Kit.HONEY, 11, 9, 2)); e.add_child(Kit.label(str(int(g.S.done[id].n)), 13, 700, Kit.INK)); e.position = Vector2(10, 10); e.mouse_filter = Control.MOUSE_FILTER_IGNORE; c.add_child(e)
	for p: Array in pics:
		var t: Texture2D = await g.thumb(p[0])
		if my != _shelf or not is_instance_valid(p[1]): return
		(p[1] as TextureRect).texture = t


func _head(b: Control, key: String) -> void:
	b.add_child(Kit.label(Lang.t(key), 15, 600, Kit.INK2))


func _build_table(b: Control) -> void:
	var tiles := []; _head(b, "surface"); var gr := GridContainer.new(); gr.columns = 3; gr.add_theme_constant_override("h_separation", 12); gr.add_theme_constant_override("v_separation", 10); b.add_child(gr); var bg := ButtonGroup.new()
	for t: Dictionary in Core.data.textures:
		var bt := Button.new(); bt.toggle_mode = true; bt.button_group = bg; bt.button_pressed = t.id == g.S.tex; bt.custom_minimum_size = Vector2(130, 124); bt.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		Kit._style(bt, StyleBoxEmpty.new(), Kit.box(Color(Kit.INK, 0.05), 18, 0, 0), StyleBoxEmpty.new(), Kit.INK); var v := _col(2); v.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT, Control.PRESET_MODE_MINSIZE, 6); bt.add_child(v)
		var r := ColorRect.new(); r.custom_minimum_size = Vector2(84, 84); r.size_flags_horizontal = Control.SIZE_SHRINK_CENTER; r.mouse_filter = Control.MOUSE_FILTER_IGNORE; var m := ShaderMaterial.new(); m.shader = load("res://shaders/tile.gdshader"); m.set_shader_parameter("tone", load("res://textures/%s_tone.png" % t.id)); m.set_shader_parameter("bump", load("res://textures/%s_normal.png" % t.id)); m.set_shader_parameter("zoom", 0.5 if t.id in ["planks", "marble", "slab"] else 0.25); r.material = m; v.add_child(r); tiles.append([t.id, m]); m.set_shader_parameter("sel", 1.0 if bt.button_pressed else 0.0); bt.toggled.connect(func(on: bool) -> void: m.set_shader_parameter("sel", 1.0 if on else 0.0))
		var l := Kit.label(Lang.t("tex." + t.id), 14, 600, Kit.INK2); l.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER; l.mouse_filter = Control.MOUSE_FILTER_IGNORE; v.add_child(l); gr.add_child(bt); _act(bt, func() -> void: g.S.tex = t.id; g.apply_table())
	_head(b, "color"); var dots := _row(4); b.add_child(dots); var dg := ButtonGroup.new(); dg.allow_unpress = true; var sl := {}
	var hsl := func() -> Vector3: var c := Color(g.S.color as String); return World.to_hsl(Vector3(c.r, c.g, c.b))
	var css := func(h: float, s: float, l: float) -> Color: var v := World.hsl(h, s, l); return Color(v.x, v.y, v.z)
	var upd := func() -> void:
		var h: Vector3 = hsl.call()
		for t: Array in tiles:
			for a: Array in [["ca", World.hsl(h.x + 0.985, minf(1, h.y * 1.05), h.z * 0.6)], ["cb", World.hsl(h.x, h.y * 0.95, minf(0.95, h.z * 1.2 + 0.03))]]: (t[1] as ShaderMaterial).set_shader_parameter(a[0], a[1])
		for k: String in sl: sl[k].queue_redraw()
	for c: Dictionary in Core.data.colors:
		var d := Kit.Dot.new(Color(c.c as String), c.c == g.S.color, dg); d.tooltip_text = Lang.t("color." + c.id); d.size_flags_horizontal = Control.SIZE_EXPAND_FILL; dots.add_child(d); _act(d, func() -> void:
			g.S.color = c.c; g.apply_table(); var h: Vector3 = hsl.call(); sl.hue.v = h.x; sl.saturation.v = h.y; sl.lightness.v = h.z; d.button_pressed = true; upd.call())
	var h0: Vector3 = hsl.call(); var fr := {hue = func(t: float) -> Color: return css.call(t, 0.45, 0.55), saturation = func(t: float) -> Color: return css.call(sl.hue.v, t, sl.lightness.v), lightness = func(t: float) -> Color: return css.call(sl.hue.v, sl.saturation.v, 0.12 + t * 0.76)}
	for k: String in ["hue", "saturation", "lightness"]:
		var r := _row(10); b.add_child(r); var l := Kit.label(Lang.t(k), 15, 600, Kit.INK2); l.custom_minimum_size.x = 110; r.add_child(l); var t := Kit.Track.new({hue = h0.x, saturation = h0.y, lightness = h0.z}[k], fr[k]); sl[k] = t; r.add_child(t)
		t.changed.connect(func(_v: float) -> void:
			g.S.color = "#" + (css.call(sl.hue.v, sl.saturation.v, clampf(sl.lightness.v, 0.08, 0.92)) as Color).to_html(false); g.apply_table()
			if dg.get_pressed_button(): dg.get_pressed_button().button_pressed = false
			upd.call())
	_head(b, "light"); b.add_child(Kit.seg([["", Lang.t("light.auto")]] + World.LIGHTS.keys().map(func(k: String) -> Array: return [k, Lang.t("light." + k)]), g.S.light, func(v: String) -> void: g.snd.play("tap"); g.S.light = v; g.apply_table(), 15, 3)); upd.call()


func _build_settings(b: Control) -> void:
	_head(b, "language"); b.add_child(Kit.seg(Lang.list().map(func(c: String) -> Array: return [c, Lang.packs[c].name]), Lang.cur.code, func(v: String) -> void: g.snd.play("tap"); g.language(v), 16, 3))
	for a: Array in [["sounds", "sound"], ["music", "music"]]: b.add_child(_switch(a[0], "", g.S[a[1]], func(v: bool) -> void: g.S[a[1]] = v; g.save(); g.snd.set_on(g.S.sound, g.S.music)))
	b.add_child(_switch("fullscreen", "", g.is_full(), func(v: bool) -> void: g.fullscreen(v)))
	if g.lad.L.name != "": b.add_child(_switch("ladder.auto", "", g.lad.L.on, func(v: bool) -> void: g.ladder_auto(v))); b.add_child(Kit.wrap(Lang.t("ladder.who", {name = g.lad.L.name}), 15))
	_head(b, "graphics"); b.add_child(Kit.seg([[true, Lang.t("graphics.high")], [false, Lang.t("graphics.low")]], g.S.pretty, func(v: bool) -> void: g.snd.play("tap"); g.S.pretty = v; g.save(); g.world.quality(v)))
	b.add_child(Kit.wrap(Lang.t("howto"), 16)); b.add_child(Kit.wrap(Lang.t("keys"), 16)); var q := _act(Kit.button(Lang.t("quit"), "soft", 17), func() -> void: g.quit()); b.add_child(q); b.add_child(Kit.label("Last Piece " + ProjectSettings.get_setting("application/config/version"), 13, 500, Color(Kit.INK2, 0.75)))


func toast(t: String, s := 2.2) -> void:
	(_toast.get_child(0) as Label).text = t; _toast.reset_size(); _pin(_toast, 0.5, 0, 0, 26)
	if _tt: _tt.kill()
	_tt = create_tween(); _tt.tween_property(_toast, "modulate:a", 1.0, 0.2); _tt.tween_interval(s); _tt.tween_property(_toast, "modulate:a", 0.0, 0.3)
