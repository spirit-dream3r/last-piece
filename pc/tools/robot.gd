extends Node
## Проверка игры настоящими событиями мыши. Запуск: godot --path pc -- --robot=shots|play|... --out=папка
var g: Node; var out := "user://"; var log_ := []


func _ready() -> void:
	var a := OS.get_cmdline_user_args(); var m := "shots"
	for x in a:
		if x.begins_with("--robot="): m = x.trim_prefix("--robot=")
		if x.begins_with("--out="): out = x.trim_prefix("--out=") + "/"
	await wait(1.6); await call("do_" + m.split(":")[0], m.split(":").slice(1)); print("РОБОТ ГОТОВ"); get_tree().quit()


func wait(s: float) -> void:
	await get_tree().create_timer(s, true, false, true).timeout


func shot(n: String) -> void:
	await RenderingServer.frame_post_draw; get_viewport().get_texture().get_image().save_jpg(out + n + ".jpg", 0.9)


func mb(p: Vector2, down: bool, b := MOUSE_BUTTON_LEFT, mask := 0) -> void:
	var e := InputEventMouseButton.new(); e.position = get_viewport().get_final_transform() * p; e.global_position = e.position; e.button_index = b; e.pressed = down; e.button_mask = mask if mask else ((1 << (b - 1)) if down else 0); Input.parse_input_event(e); await get_tree().process_frame


func mv(p: Vector2, from: Vector2, mask := MOUSE_BUTTON_MASK_LEFT) -> void:
	var e := InputEventMouseMotion.new(); var f := get_viewport().get_final_transform(); e.position = f * p; e.global_position = e.position; e.relative = f.basis_xform(p - from); e.button_mask = mask; Input.parse_input_event(e); await get_tree().process_frame


func drag(a: Vector2, b: Vector2, n := 10, btn := MOUSE_BUTTON_LEFT) -> void:
	await mv(a, a, 0); await mb(a, true, btn)
	for i in n: await mv(a.lerp(b, (i + 1.0) / n), a.lerp(b, float(i) / n), 1 << (btn - 1))
	await wait(0.12); await mb(b, false, btn)


func press(k: Key) -> void:
	for d: bool in [true, false]: var e := InputEventKey.new(); e.physical_keycode = k; e.keycode = k; e.pressed = d; Input.parse_input_event(e); await get_tree().process_frame


func find(text: String, n: Node = null) -> Control:
	if not n: n = g.ui.root
	if n is Button and (n as Button).is_visible_in_tree() and (n as Button).text.begins_with(text): return n
	for c in n.get_children():
		var r := find(text, c)
		if r: return r
	return null


func click(text: String) -> void:
	var b := find(text)
	if not b: log_.append("нет кнопки " + text); print("НЕТ КНОПКИ ", text); return
	var p := b.get_global_rect().get_center(); await mv(p, p, 0); await mb(p, true); await mb(p, false); await wait(0.1)


func do_shots(_a: Array) -> void:
	await shot("home"); await click(Lang.t("shelf")); await wait(2.5); await shot("shelf"); await press(KEY_ESCAPE); await wait(0.5); await click(Lang.t("table")); await wait(1.2); await shot("table"); await press(KEY_ESCAPE); await click(Lang.t("settings")); await wait(1); await shot("settings"); await press(KEY_ESCAPE); await wait(0.6); await press(KEY_SPACE); await wait(2); await shot("lift"); await press(KEY_SPACE); await wait(0.75); await shot("crash"); await wait(5); await shot("play")
	for p: Core.Piece in g.P:
		if p.st == "free": print("  осколок %d %s %s" % [p.id, g.world.cam.unproject_position(p.body.position).round(), "ПЛОХО" if g.bad_spot(p.body.position) else ""])


## миниатюры для полки: --robot=thumbs --out=pc/thumbs
func do_thumbs(_a: Array) -> void:
	for id: String in Core.ids:
		var w := await Core.whole(id, 0.03); var t: ImageTexture = await g.world.thumb(w.mesh, Core.material(id)); await wait(0.05); t = await g.world.thumb(w.mesh, Core.material(id)); t.get_image().save_webp(out + id + ".webp", true, 0.92)


## все предметы на главном экране: --robot=objects
func do_objects(a: Array) -> void:
	for id: String in (a if a else Core.ids): g.choose(id); await wait(1.3); await shot("o_" + id)


## партия целиком: --robot=play:предмет:осколков[:hand]
func do_play(a: Array) -> void:
	seed(int(a[3]) if a.size() > 3 and a[3].is_valid_int() else 5); g.S.rot = a.has("hand"); g.S.count = int(a[1]); g.choose(a[0]); await wait(0.8); await press(KEY_SPACE); var t := Time.get_ticks_msec()
	while g.pend.is_empty(): await get_tree().process_frame
	print("раскол и сетки: ", Time.get_ticks_msec() - t, " мс"); await wait(1); await press(KEY_SPACE)
	while g.state != "play": await get_tree().process_frame
	await wait(1.4); var n: int = g.P.size(); var fails := 0; t = Time.get_ticks_msec(); var fr := Engine.get_frames_drawn()
	for it in n * 4:
		if g.state != "play": break
		var free: Array = g.P.filter(func(p: Core.Piece) -> bool: return p.st == "free"); var c := free.filter(g.can); var p: Core.Piece = null
		if free.is_empty(): await wait(0.2); continue
		p = (c if c else free)[it % (c if c else free).size()]; var T: Vector3 = g.world2(p); var az: float = g.world.view.az
		if T.x * sin(az) + T.z * cos(az) < 0.1 and Vector2(T.x, T.z).length() > 0.2: # место сзади: потянуть за круг
			var s := Vector2.ZERO; var bd := -1.0
			for o: float in [0, 0.5, -0.5, 0.9, -0.9, 1.3, -1.3]:
				var q: Vector2 = g.world.cam.unproject_position(Vector3(sin(az + o), 0.08, cos(az + o)) * 1.3); var near := 999.0
				for f: Core.Piece in free: near = minf(near, INF if not g.pick(q) else 0.0)
				if near > bd: bd = near; s = q
			var d := wrapf(az - atan2(T.x, T.z), -PI, PI) / 0.0085; await drag(s, s + Vector2(d, 0)); await wait(0.25)
		var a0: Vector2 = g.world.cam.unproject_position(p.me.global_position); var aim: Vector2 = a0
		if g.pick(a0) != p: # центр загорожен: ищем открытую точку осколка
			for k in 60:
				var q := a0 + Vector2.from_angle(k * 2.4) * k * 1.2
				if g.pick(q) == p: aim = q; break
		await mv(aim, aim, 0); await mb(aim, true)
		if g.held != p: await mb(aim, false); fails += 1; await wait(0.4); continue
		if a.has("hand"): # сначала повернуть правой кнопкой
			var w: Vector2 = g.world.cam.unproject_position(g.world2(p)) + Vector2(0, 0); var last := aim
			for k in 80:
				var q: Quaternion = g.wheel.global_basis.get_rotation_quaternion() * p.me.global_basis.get_rotation_quaternion().inverse(); if q.get_angle() < 0.25 or TAU - q.get_angle() < 0.25: break
				var ax := q.get_axis() * wrapf(q.get_angle(), -PI, PI); var b: Basis = g.world.cam.global_basis; var m := Vector2(ax.dot(b.y), ax.dot(b.x)) / 0.012 * 0.35
				if absf(ax.dot(b.z)) > 0.12:
					var bt := MOUSE_BUTTON_WHEEL_UP if ax.dot(b.z) > 0 else MOUSE_BUTTON_WHEEL_DOWN; await mb(last, true, bt); await mb(last, false, bt)
				await mv(last + m, last, MOUSE_BUTTON_MASK_LEFT | MOUSE_BUTTON_MASK_RIGHT); last += m
			for k in 8: await mv(last.lerp(w, (k + 1) / 8.0), last.lerp(w, k / 8.0))
			if it == 3: await shot("hand")
			await wait(0.5)
			if p.st != "glued": print("   осколок %d: угол %.2f, w %.2f, до места %.2f, сзади %.2f, один %.2f, поворот %.2f, прямая %s" % [p.id, p.me.global_basis.get_rotation_quaternion().angle_to(g.wheel.global_basis.get_rotation_quaternion()), p.w, p.goal.distance_to(g.world2(p)), p.back, p.wt, p.rt, p.st])
			await mb(w, false); await wait(0.25)
		else:
			var w: Vector2 = g.world.cam.unproject_position(g.world2(p))
			for k in 12: await mv(aim.lerp(w, (k + 1) / 12.0), aim.lerp(w, k / 12.0))
			if it == n / 2: await shot("mid")
			await wait(0.42); await mb(w, false); await wait(0.25)
		if p.st != "glued": fails += 1
	print("%s: %s, приклеено %d из %d, промахов %d, %.0f с, кадров в секунду %.0f" % [a[0], g.state, g.glued().size(), n, fails, (Time.get_ticks_msec() - t) / 1000.0, (Engine.get_frames_drawn() - fr) * 1000.0 / (Time.get_ticks_msec() - t)]); await wait(1.1); await shot("gold_" + a[0]); await wait(2.6); await shot("done_" + a[0])


func check(ok: bool, what: String) -> void:
	print("  ок  " if ok else "  НЕТ ", what)


## собрать n осколков без мыши (для проверок вокруг партии)
func glue_some(n: int) -> void:
	for k in n:
		var c: Array = g.P.filter(func(p: Core.Piece) -> bool: return p.st == "free" and g.can(p))
		if c: g.glue(c[0]); await wait(0.25)


## всё вокруг партии: выход, продолжение, подсказка, образец, стол, масштаб, язык, ладдер
func do_flow(_a: Array) -> void:
	g.language("ru"); g.choose("teapot"); await wait(1); await press(KEY_RIGHT); await wait(0.8); check(g.model() == "pig", "стрелка вправо листает"); await press(KEY_LEFT); await wait(0.8); check(g.model() == "teapot", "стрелка влево листает")
	await press(KEY_SPACE); await wait(0.2); await press(KEY_ESCAPE); await wait(1); check(g.state == "home" and g.whole != null, "пожалеть сразу, пока считается"); await press(KEY_SPACE); await wait(2); await click(Lang.t("spare")); await wait(1); check(g.state == "home", "пожалеть кнопкой")
	g.S.count = 20; await press(KEY_SPACE); await wait(2); await click(Lang.t("drop"))
	while g.state != "play": await get_tree().process_frame
	await wait(1.5); await glue_some(6); var k: int = g.glued().size(); var ids: Array = g.S.run.placed; await wait(0.3); check(k == 7 and g.S.run.placed.size() == 7, "приклеено и записано %d" % k)
	await press(KEY_H); await wait(0.9); await shot("f_hint"); check(g.run.hints == 1, "подсказка посчитана"); await press(KEY_G); await wait(0.8); await shot("f_ghost"); await press(KEY_G); await wait(0.2); check(g.ghost == null, "образец убран")
	var az: float = g.world.view.az; await drag(Vector2(1450, 420), Vector2(1250, 420)); await wait(0.4); check(absf(g.world.view.az - az) > 0.8, "стол повернулся на %.2f" % (g.world.view.az - az)); await shot("f_table"); var wy: float = g.wheel.rotation.y; await drag(Vector2(760, 560), Vector2(860, 560)); await wait(0.2); check(absf(g.wheel.rotation.y - wy) > 0.5, "круг повернулся на %.2f" % (g.wheel.rotation.y - wy))
	az = g.world.view.az; await drag(Vector2(760, 560), Vector2(860, 560), 10, MOUSE_BUTTON_RIGHT); check(absf(g.world.view.az - az) > 0.3, "правая кнопка крутит стол даже над кругом"); var z: float = g.world.view.zoom; await mb(Vector2(800, 400), true, MOUSE_BUTTON_WHEEL_UP); check(g.world.view.zoom > z, "колёсико приближает")
	var e := InputEventKey.new(); e.physical_keycode = KEY_E; e.pressed = true; Input.parse_input_event(e); wy = g.wheel.rotation.y; await wait(0.5); check(absf(g.wheel.rotation.y - wy) > 0.2, "E крутит круг"); var e2 := e.duplicate(); e2.pressed = false; Input.parse_input_event(e2); await wait(0.3)
	var fr: Core.Piece = g.P.filter(func(p: Core.Piece) -> bool: return p.st == "free")[0]; g.body_on(fr, true, Transform3D(Basis.IDENTITY, Vector3(2.6, 0.5, 0.4))); await wait(0.8); g.world.view.az = 0.0; g.world.view.zoom = 1.0; g.world.view.el = 0.74; await wait(1.2); var a0: Vector2 = g.world.cam.unproject_position(fr.me.global_position)
	if g.pick(a0) == fr: var was := fr.me.global_position; await drag(a0, a0 + Vector2(-60, 160)); await wait(0.5); check(fr.st == "free" and fr.me.global_position.distance_to(was) > 0.3, "осколок переложен на другое место")
	await click(Lang.t("toShelf")); await wait(1.2); await shot("f_home"); check(g.state == "home" and g.ui._cont.visible, "кнопка: " + g.ui._cont.text); g.load_save(); await click("Продолжить"); await wait(3); check(g.state == "play" and g.glued().size() == 7, "продолжение: приклеено %d" % g.glued().size()); check(g.glued().all(func(p: Core.Piece) -> bool: return ids.any(func(i: float) -> bool: return int(i) == p.id)), "те же осколки")
	await shot("f_resume"); await glue_some(40); await wait(3.4); check(g.state == "done", "собрано"); await shot("f_done")
	g.ui._ladn.text = "Я"; await click(Lang.t("ladder.send")); await wait(0.4); check(not g.lad.L.on, "короткое имя не принято"); g.ui._ladn.text = "Робот Ўқтам"; await click(Lang.t("ladder.send")); await wait(1.5); print("  ладдер: ", g.ui._ladt.text); await shot("f_ladder")
	await click(Lang.t("again")); await wait(1.5); check(g.state == "lift", "разбить снова"); await press(KEY_ESCAPE); await wait(1.2); check(g.state == "home", "Esc из броска")
	for l: String in ["uz", "ru"]:
		g.language(l); await wait(0.5); await shot("f_home_" + l)
		for n: String in ["shelf", "table", "settings"]: g.ui.open(n); await wait(0.9); await shot("f_%s_%s" % [n, l]); g.ui.close()


## поверхности и свет
func do_lights(_a: Array) -> void:
	g.choose("teapot"); var i := 0
	for t: Dictionary in Core.data.textures: g.S.tex = t.id; g.S.color = Core.data.colors[[0, 1, 3, 4, 5, 7][i]].c; g.S.light = World.LIGHTS.keys()[[0, 3, 1, 1, 2, 0][i]]; g.apply_table(); i += 1; await wait(1.2); await shot("l_%d_%s" % [i, t.id])


## скорость без вертикальной синхронизации
func do_speed(_a: Array) -> void:
	DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_DISABLED)
	for hi: bool in [true, false]:
		g.world.quality(hi); await wait(1.5); var f := Engine.get_frames_drawn(); var t := Time.get_ticks_usec(); await wait(3); print("красивая" if hi else "быстрая", ": %.0f кадров в секунду, %s" % [(Engine.get_frames_drawn() - f) * 1e6 / (Time.get_ticks_usec() - t), get_window().size]); await shot("q_%s" % hi)


## что сколько стоит
func do_perf(_a: Array) -> void:
	DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_DISABLED); var w: World = g.world; var v := get_viewport()
	var m := func(n: String) -> void:
		await wait(0.6); var f := Engine.get_frames_drawn(); var t := Time.get_ticks_usec(); await wait(1.2); print("  %-22s %.2f мс" % [n, (Time.get_ticks_usec() - t) / 1000.0 / (Engine.get_frames_drawn() - f)])
	await m.call("всё"); w.env.glow_enabled = false; await m.call("и без свечения"); w.key.light_size = 0; await m.call("и без мягкой тени"); w.bg.visible = false; await m.call("и без фона"); w.bg.visible = true; v.msaa_3d = Viewport.MSAA_2X; await m.call("и MSAA 2x"); w.key.shadow_enabled = false; await m.call("и без тени"); g.whole.visible = false; await m.call("и без предмета")
