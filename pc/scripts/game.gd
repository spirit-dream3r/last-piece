extends Node3D
## Партия и управление мышью. Правила и числа те же, что в src/game.js телефонной версии, поэтому время в ладдере сравнимо.
const BX := 2.9 # сюда разлетаются осколки: на широком экране места больше, чем на телефоне
const BZ0 := -1.7
const BZ1 := 2.75
const TABLE := 4.1 # докуда можно класть осколки руками
const THINGS := [[-1.8, -2.9, 0.5], [1.95, -3.0, 1.05]] # свеча и книги: x, z, радиус
const HV := {el = 0.36, zoom = 1.0, ty = 0.95, tz = 0.0, half = 1.98}
const PV := {el = 0.74, zoom = 1.0, ty = 0.35, tz = 0.5, half = 2.1}
const PULL := Vector2(0.0085, 0.006) # радиан на пиксель: круг, стол

var SAVE := "user://save.json"
var S := {tex = "planks", color = "#c98a4b", light = "", sound = true, music = true, rot = false, count = 12, last = "mug", done = {}, run = null, seen = {}, lang = "", pretty = true, full = false}
var world := World.new(); var ui := GameUI.new(); var snd := Sound.new(); var lad := Ladder.new()
var state := "home"; var idx := 0; var whole: MeshInstance3D; var whole_tri: TriangleMesh; var P: Array[Core.Piece] = []; var held: Core.Piece; var run := {}; var pend := {}
var tweens := []; var ghost: MeshInstance3D; var hint_g: MeshInstance3D; var hint_p: Core.Piece; var hint_t := 0.0; var wheel_v := 0.0; var table_v := 0.0; var walls: Array[CollisionShape3D] = []; var block: CollisionShape3D; var floor_mat := PhysicsMaterial.new(); var piece_mat := PhysicsMaterial.new()
var sim_t := 0.0; var shake := 0.0; var warn := -9999; var clock_t := 0.0; var homing := {}; var turned := 0.0; var mode := ""; var moved := 0; var cache := {}; var thumbs := {}; var show_id := 0; var hover: Core.Piece; var lad_e := {}; var mouse := Vector2.ZERO; var dead := false; var busy_thumb := false
var wheel: Node3D; var slot: Node3D


func _ready() -> void:
	get_tree().auto_accept_quit = false
	for a in OS.get_cmdline_user_args(): # для проверок: свой ладдер и своё сохранение
		if a.begins_with("--ladder="): lad.site = a.trim_prefix("--ladder=")
		if a.begins_with("--save="): SAVE = a.trim_prefix("--save=")
	Lang.load_all(); load_save(); Lang.use(S.lang)
	if not ClassDB.class_exists("LPCore"): # запустили прямо из архива: рядом нет lpcore.dll
		OS.alert(Lang.t("unzip"), "Last Piece"); get_tree().quit(1); return
	add_child(world); wheel = world.wheel; slot = world.slot; add_child(snd); add_child(lad); lad.setup(S, save); ui.g = self; add_child(ui); _physics(); snd.set_on(S.sound, S.music); world.quality(S.pretty)
	if S.full: fullscreen(true)
	ui.build(); idx = maxi(0, Core.ids.find(S.last)); apply_table(); home(); world.cur = world.view.duplicate()
	if ResourceLoader.exists("res://tools/robot.gd") and Array(OS.get_cmdline_user_args()).any(func(a: String) -> bool: return a.begins_with("--robot")): var r: Node = load("res://tools/robot.gd").new(); r.g = self; add_child(r)
	else: lad.flush()


# ---------- сохранения ----------
func load_save() -> void:
	if not FileAccess.file_exists(SAVE): return
	var j: Variant = JSON.parse_string(FileAccess.get_file_as_string(SAVE))
	if j is Dictionary: S.merge(j, true)
	if not Core.data.textures.any(func(t: Dictionary) -> bool: return t.id == S.tex): S.tex = "planks"
	if S.light != "" and not World.LIGHTS.has(S.light): S.light = ""


func save() -> void: # сначала рядом, потом подменой: обрыв посреди записи не испортит сохранение
	var f := FileAccess.open(SAVE + ".new", FileAccess.WRITE)
	if f: f.store_string(JSON.stringify(S)); f.close(); DirAccess.rename_absolute(SAVE + ".new", SAVE)


func _notification(w: int) -> void:
	if w == NOTIFICATION_WM_CLOSE_REQUEST: quit()


func quit() -> void:
	if state == "play": save_run()
	save(); get_tree().quit()


func is_full() -> bool:
	return get_window().mode in [Window.MODE_FULLSCREEN, Window.MODE_EXCLUSIVE_FULLSCREEN]


func fullscreen(on: bool) -> void:
	get_window().mode = Window.MODE_FULLSCREEN if on else Window.MODE_WINDOWED; S.full = on; save()


func language(c: String) -> void:
	S.lang = c; save(); Lang.use(c); var p := ui.side_name; ui.build(); draw_home()
	if p: ui.open(p)


# ---------- физика ----------
func _fix(shape: Shape3D, pos: Vector3) -> CollisionShape3D:
	var b := StaticBody3D.new(); b.physics_material_override = floor_mat; var c := CollisionShape3D.new(); c.shape = shape; b.add_child(c); b.position = pos; add_child(b); return c


func _physics() -> void:
	floor_mat.friction = 0.8; floor_mat.bounce = 0.05; piece_mat.friction = 0.75; piece_mat.bounce = 0.1
	var box := func(x: float, y: float, z: float) -> BoxShape3D: var b := BoxShape3D.new(); b.size = Vector3(x, y, z) * 2; return b
	var cyl := func(h: float, r: float) -> CylinderShape3D: var c := CylinderShape3D.new(); c.height = h; c.radius = r; return c
	_fix(box.call(9, 0.5, 9), Vector3(0, -0.5, 0)); _fix(cyl.call(World.WH, World.WR), Vector3(0, World.WH / 2, 0))
	for a: Array in [[0.3, 9.0, BX + 0.3, 0.0], [0.3, 9.0, -BX - 0.3, 0.0], [9.0, 0.3, 0.0, BZ0 - 0.3], [9.0, 0.3, 0.0, BZ1 + 0.3]]: walls.append(_fix(box.call(a[0], 6, a[1]), Vector3(a[2], 6, a[3])))
	for t: Array in THINGS: _fix(cyl.call(3, t[2]), Vector3(t[0], 1.5, t[1]))
	block = _fix(cyl.call(6, World.WR + 0.02), Vector3(0, 3, 0)); set_block(false); set_walls(false)


func set_block(on: bool) -> void:
	block.set_deferred("disabled", not on)


func set_walls(on: bool) -> void:
	for w in walls: w.set_deferred("disabled", not on)


func body_on(p: Core.Piece, on: bool, xf := Transform3D.IDENTITY) -> void:
	p.body.process_mode = Node.PROCESS_MODE_INHERIT if on else Node.PROCESS_MODE_DISABLED
	if on: p.body.global_transform = xf; p.body.linear_velocity = Vector3.ZERO; p.body.angular_velocity = Vector3.ZERO; p.body.sleeping = false; p.vel = Vector3.ZERO; p.st = "free"


func add_body(p: Core.Piece, xf: Transform3D, vel := Vector3.ZERO, ang := Vector3.ZERO) -> void:
	var b := RigidBody3D.new(); var c := CollisionShape3D.new(); var h := ConvexPolygonShape3D.new(); h.points = p.hull; h.margin = 0.01; c.shape = h; b.add_child(c); b.mass = maxf(0.03, p.radius ** 3); b.physics_material_override = piece_mat; b.linear_damp_mode = RigidBody3D.DAMP_MODE_REPLACE; b.angular_damp_mode = RigidBody3D.DAMP_MODE_REPLACE; b.linear_damp = 0.25; b.angular_damp = 0.9; b.continuous_cd = true; b.disable_mode = CollisionObject3D.DISABLE_MODE_REMOVE
	b.transform = xf; add_child(b); b.linear_velocity = vel; b.angular_velocity = ang; p.body = b; p.vel = vel; p.st = "free"


func _physics_process(_dt: float) -> void:
	for p in P:
		if p.body and p.st == "free":
			var v := p.body.linear_velocity; var d := absf(v.length() - p.vel.length()); p.vel = v
			if d > 0.9: snd.clink(minf(1, d / 5), p.radius)


# ---------- движения ----------
func tw(d: float, f: Callable, end := Callable(), delay := 0.0) -> Dictionary:
	var t := {t = -delay, d = d, f = f, end = end}; tweens.append(t); return t


static func ease3(x: float) -> float:
	return 1 - (1 - x) ** 3


func set_view(v: Dictionary) -> void:
	world.view.merge(v, true)


## Открытая панель сдвигает картинку, чтобы предмет был посередине свободного места
func panel(n: String, w := 0) -> void:
	world.view.sx = (w + 28) / 2.0 if n else 0.0; world.view.sy = 0.0 if n or state != "home" else 96.0
	if n == "table": set_view({el = 0.5, zoom = 1.0, ty = 0.75, tz = 0.0, half = 2.75})
	elif state == "home": set_view(HV)


# ---------- предмет ----------
func model() -> String:
	return Core.ids[idx]


func offset_of(id: String) -> Vector3:
	var b := Core.bounds(id); return Vector3(-b.get_center().x, -maxf(0, b.position.y), 0)


func whole_of(id: String, res := 0.03) -> Dictionary:
	var d: Dictionary = S.done.get(id, {}); var k := "%s/%s/%s.%s" % [id, res, d.get("seed", ""), d.get("count", "")]
	if not cache.has(k): var w := await Core.whole(id, res, d.get("seeds", []), int(d.get("seed", 0))); w.gold = d.has("seeds"); cache[k] = w
	if cache.size() > 60: cache.erase(cache.keys()[0])
	return cache.get(k)


func show_whole(id: String, dir := 0) -> void:
	show_id += 1; var my := show_id; var w: Dictionary = await whole_of(id)
	if my != show_id or not state in ["home", "lift"]: return
	if whole:
		var o := whole; whole = null
		if dir: var x := o.position.x; tw(0.22, func(k: float) -> void: o.position.x = x - dir * k * 3.4; o.scale = Vector3.ONE * (1 - k * 0.5), o.queue_free)
		else: o.queue_free()
	if state == "home": slot.position = Vector3(0, World.WH - 0.012, 0); slot.rotation = Vector3.ZERO
	var m := Core.material(id); m.set_shader_parameter("gold", 1.0 if w.gold else 0.0); var off := offset_of(id); var n := World.mi(w.mesh, m, slot, off); whole = n; whole_tri = w.tri
	if dir: n.visible = false; tw(0.35, func(k: float) -> void:
		if is_instance_valid(n): n.visible = true; var e := ease3(k); n.position.x = off.x + dir * (1 - e) * 3.4; n.scale = Vector3.ONE * (0.5 + 0.5 * e), Callable(), 0.06)


func thumb(id: String) -> Texture2D:
	var d: Dictionary = S.done.get(id, {}); var k := "%s.%s" % [id, d.get("seed", "")]
	if not d and ResourceLoader.exists("res://thumbs/%s.webp" % id): return load("res://thumbs/%s.webp" % id)
	if not thumbs.has(k):
		while busy_thumb: await get_tree().process_frame
		if not thumbs.has(k): busy_thumb = true; var w := await whole_of(id, 0.04); var m := Core.material(id); m.set_shader_parameter("gold", 1.0 if w.gold else 0.0); thumbs[k] = await world.thumb(w.mesh, m); busy_thumb = false
	return thumbs[k]


# ---------- главный экран ----------
func home(id := "") -> void:
	state = "home"; Engine.time_scale = 1.0; clear_pieces(); run = {}; pend = {}; world.gold = 0.0; mode = ""
	if id: idx = maxi(0, Core.ids.find(id))
	wheel.rotation.y = 0; wheel_v = 0; table_home(0.7); show_whole(model()); ui.screen("home"); panel(""); set_view(HV); draw_home()


func draw_home() -> void:
	var id := model(); var d: Dictionary = S.done.get(id, {}); var c := ""
	if S.run: c = Lang.t("continue", {name = Lang.t("m." + S.run.id), k = S.run.placed.size(), n = int(S.run.total)}) if Core.ids.has(S.run.id) else ""
	ui.home_text(Lang.t("m." + id), Lang.t("mended", {n = int(d.n), time = Lang.clock(d.best)}) if d else Lang.t("m.%s.note" % id), c); S.last = id; save()


func go(d: int) -> void:
	if state != "home": return
	idx = posmod(idx + d, Core.ids.size()); show_whole(model(), d); wheel.rotation.y = world.view.az; draw_home()


func choose(id: String) -> void:
	idx = Core.ids.find(id); show_whole(id); draw_home()


func apply_table() -> void:
	world.set_table(S.tex, S.color); var l: String = S.light
	if l == "": l = Core.data.textures.filter(func(t: Dictionary) -> bool: return t.id == S.tex)[0].light
	world.set_light(l); save()


# ---------- разбить ----------
func lift() -> void:
	if state != "home" or not whole: return
	state = "lift"; ui.screen("lift"); ui.can_drop(false); panel(""); set_view({el = 0.5, zoom = 0.92, ty = 1.5, tz = 0.3, half = 2.1}); table_home(0.8) # осколки полетят к игроку
	tw(0.9, func(k: float) -> void:
		if state == "lift": slot.position.y = World.WH + ease3(k) * 2.0)
	pend = {}; var id := model(); var seed_ := randi() % 1000000; var my := {id = id, seed = seed_, count = int(S.count)}; run = my; await get_tree().create_timer(0.35).timeout; var f := await Core.fracture(id, my.count, seed_)
	if state != "lift" or not is_same(run, my): return
	my.f = f; pend = my; ui.can_drop(true)


func drop() -> void:
	if state != "lift" or pend.is_empty(): return
	state = "fall"; ui.screen(""); var y0 := slot.position.y; var y1 := World.WH
	tw(sqrt(2 * (y0 - y1) / 15), func(k: float) -> void: slot.position.y = y0 - (y0 - y1) * k * k; slot.rotation.z = 0.22 * k, shatter)


func spare() -> void:
	if state != "lift": return
	state = "home"; pend = {}; run = {}; var y := slot.position.y; tw(0.5, func(k: float) -> void: slot.position.y = lerpf(y, World.WH - 0.012, ease3(k)), home)


func make_pieces(f: Dictionary, id: String) -> void:
	var off := offset_of(id) + Vector3(0, World.WH, 0); P = f.pieces
	for p in P: p.mat = Core.material(id, p.center); p.me = World.mi(p.mesh, p.mat, self); p.rest = p.center + off


func clear_pieces() -> void:
	for p in P:
		p.st = "gone"; p.me.queue_free()
		if p.body: p.body.queue_free(); p.body = null
	P = []; held = null; hover = null; drop_hint(); set_block(false); set_walls(false)
	if ghost: ghost.queue_free(); ghost = null; ui.ghost_on(false)


func shatter() -> void:
	var f: Dictionary = pend.f; run = {id = pend.id, seed = pend.seed, count = pend.count, seeds = f.seeds, time = 0.0, hints = 0, rot = S.rot}; pend = {}; wheel.rotation.y = 0
	if whole: whole.queue_free(); whole = null
	make_pieces(f, run.id); snd.crash(); set_walls(true); var rot := Basis(Vector3.BACK, 0.22)
	for p in P:
		var d := rot * (p.rest - Vector3(0, World.WH, 0)) + Vector3(0, World.WH + 0.03, 0); var o := Vector3(p.rest.x, 0, p.rest.z).normalized(); var k := 1.4 + randf() * 2.2
		add_body(p, Transform3D(rot, d), Vector3(o.x * k * 1.15 + randf_range(-0.7, 0.7), 1.2 + randf() * 2.4, o.z * k + 0.9 + randf() * 1.6), Vector3(randf_range(-4.5, 4.5), randf_range(-4.5, 4.5), randf_range(-4.5, 4.5))); p.me.global_transform = p.body.transform
	world.spark(Vector3(0, 0.6, 0.3), 14, 1.2); state = "sim"; sim_t = 0; set_view(PV); shake = 1; Engine.time_scale = 0.45


# поворот стола: возврат в исходное положение короткой дорогой и поворот на угол a вслед за мышью
func table_home(d: float) -> void:
	table_v = 0; tweens.erase(homing); var a := wrapf(world.view.az, -PI, PI); world.view.az = a; homing = {}
	if absf(a) > 0.001: homing = tw(d, func(k: float) -> void: world.view.az = a * (1 - k * k * (3 - 2 * k)))


func turn_table(a: float) -> void:
	if homing: tweens.erase(homing); homing = {}
	world.view.az -= a; turned += absf(a)
	if state == "play" and not S.seen.has("table") and turned > 0.6: S.seen.table = 1; save()


func free_spot(r: float) -> Vector3: # свободное видное место на столе
	var b := Vector3(1.8, 0, 2.2); var bs := -1.0
	for i in 60:
		var x := randf_range(-1, 1) * (BX - 0.35); var z := randf_range(-0.7, 2.45); var d := 9.0
		if Vector2(x, z).length() < World.WR + r * 0.8 + 0.12 or not on_screen(Vector3(x, 0.1, z)): continue
		for q in P:
			if q.st == "free" and q.body: d = minf(d, Vector2(q.body.position.x - x, q.body.position.z - z).length() - q.radius * 0.5)
		if d > bs: bs = d; b = Vector3(x, 0, z)
	return b


func on_screen(t: Vector3) -> bool: # видно целиком и не под кнопками
	var s := get_viewport().get_visible_rect().size; var q := world.cam.unproject_position(t); return q.x > 100 and q.x < s.x - 100 and q.y > 110 and q.y < s.y - 100 and not (q.x < 400 and q.y > s.y - 150)


func hop(p: Core.Piece, delay := 0.0) -> void:
	var a := p.body.transform; var t := free_spot(p.radius); p.st = "hop"; body_on(p, false); p.body.position = Vector3(t.x, 0.5, t.z)
	tw(0.55, func(k: float) -> void:
		if p.st == "hop": p.me.global_transform = Transform3D(a.basis, Vector3(lerpf(a.origin.x, t.x, k), lerpf(a.origin.y, 0.55, k) + sin(k * PI) * 1.1, lerpf(a.origin.z, t.z, k))), func() -> void:
		if p.st == "hop": body_on(p, true, p.me.global_transform), delay)


func bad_spot(t: Vector3) -> bool: # не видно за кругом или у самого края
	return t.y < -0.3 or absf(t.x) > BX - 0.1 or t.z > BZ1 - 0.15 or Vector2(t.x, t.z).length() < World.WR + 0.06 or (t.z < 0.2 and absf(t.x) < 1.6) or t.z < -0.95 or not on_screen(t)


func start_play(placed: Array) -> void:
	state = "play"; Engine.time_scale = 1.0; set_block(true); set_walls(false); var first: Core.Piece
	if placed.is_empty(): # основание само встаёт на круг
		var s := -1e9
		for p in P:
			var v := p.verts / 400.0 - p.center.y * 4
			if v > s: s = v; first = p
		var my := run; get_tree().create_timer(0.35).timeout.connect(func() -> void:
			if state == "play" and is_same(run, my) and first.st != "glued": glue(first, true))
	var d := 0.1
	for p in P:
		if p != first and p.st == "free" and bad_spot(p.body.position): d += 0.05; hop(p, d)
	ui.screen("play"); hud(); var my2 := run
	if not S.seen.has("play"): S.seen.play = 1; save(); get_tree().create_timer(1.3).timeout.connect(func() -> void: ui.toast(Lang.t("tip.pick"), 4.2))
	if not S.seen.has("table"): get_tree().create_timer(9).timeout.connect(func() -> void:
		if state == "play" and is_same(run, my2) and not S.seen.has("table"): S.seen.table = 1; save(); ui.toast(Lang.t("tip.table"), 4.2))


func glued() -> Array[Core.Piece]:
	return P.filter(func(p: Core.Piece) -> bool: return p.st == "glued")


func hud() -> void:
	ui.progress(glued().size(), P.size())


func save_run() -> void:
	if run and P: S.run = {id = run.id, seed = run.seed, count = run.count, time = run.time, hints = run.hints, total = P.size(), rot = run.rot, placed = glued().map(func(p: Core.Piece) -> int: return p.id)}; save()


func resume() -> void:
	var r: Dictionary = S.run if S.run else {}
	if r.is_empty() or state != "home": return
	state = "load"; ui.screen(""); panel(""); set_view(PV); var f := await Core.fracture(r.id, int(r.count), int(r.seed)); show_id += 1
	if whole: whole.queue_free(); whole = null
	idx = Core.ids.find(r.id); S.rot = r.rot; ui.build(); make_pieces(f, r.id); run = {id = r.id, seed = int(r.seed), count = int(r.count), seeds = f.seeds, time = float(r.time), hints = int(r.hints), rot = r.rot}
	for p in P:
		if r.placed.any(func(i: float) -> bool: return int(i) == p.id): p.st = "glued"; p.me.reparent(wheel, false); p.me.transform = Transform3D(Basis.IDENTITY, p.rest)
		else: var t := free_spot(p.radius); add_body(p, Transform3D(Basis.from_euler(Vector3(randf(), randf(), randf()) * 6), Vector3(t.x, 0.7 + randf() * 1.6, t.z))); p.me.global_transform = p.body.transform
	start_play(r.placed)


# ---------- сборка ----------
func set_hi(p: Core.Piece, v: float) -> void:
	p.hi = v; p.mat.set_shader_parameter("hi", v)


func glue(p: Core.Piece, base := false) -> void:
	if p.body: p.body.queue_free(); p.body = null
	if held == p: held = null
	p.st = "glued"; set_hi(p, 0); p.me.reparent(wheel, true); var a := p.me.position; var q := p.me.quaternion.normalized()
	tw(0.6 if base else 0.16, func(k: float) -> void:
		if p.st == "glued": var e := ease3(k); p.me.transform = Transform3D(Basis(q.slerp(Quaternion.IDENTITY, e)), a.lerp(p.rest, e) + Vector3(0, sin(k * PI) * 0.8 if base else 0.0, 0)), func() -> void:
		if p.st != "glued": return
		snd.play("snap"); set_hi(p, 1); tw(0.7, func(k: float) -> void: if p.st == "glued": set_hi(p, 1 - k))
		if not base: world.spark(p.me.global_position, 9, 0.7)
		hud(); save_run()
		if P.all(func(x: Core.Piece) -> bool: return x.st == "glued"): finish())
	if hint_p == p: drop_hint()


func drop_hint() -> void:
	if hint_g: hint_g.queue_free()
	hint_g = null; hint_p = null


func world2(p: Core.Piece) -> Vector3:
	return wheel.global_transform * p.rest


func obj_c() -> Vector3:
	return Vector3(0, World.WH + Core.bounds(run.id).size.y / 2, 0)


func obj_r() -> float:
	var s := Core.bounds(run.id).size; return Vector2(s.x, s.y).length() / 2


func ray(m: Vector2) -> Array:
	return [world.cam.project_ray_origin(m), world.cam.project_ray_normal(m)]


func hit(n: MeshInstance3D, tri: TriangleMesh, r: Array) -> float: # расстояние до сетки по лучу
	var i := n.global_transform.affine_inverse(); var h := tri.intersect_ray(i * (r[0] as Vector3), i.basis * (r[1] as Vector3)); return (r[0] as Vector3).distance_to(n.global_transform * (h.position as Vector3)) if h else INF


func pick(m: Vector2) -> Core.Piece:
	var r := ray(m); var b: Core.Piece; var bd := INF; var wall := INF
	for p in P:
		if p.st in ["free", "float", "glued"]:
			var d := hit(p.me, p.tri, r)
			if p.st == "glued": wall = minf(wall, d)
			elif d < bd: bd = d; b = p
	if b and bd < wall: return b
	if wall < INF: return null
	bd = 24
	for p in P:
		if p.st in ["free", "float"]:
			var d := world.cam.unproject_position(p.me.global_position).distance_to(m)
			if d < bd: bd = d; b = p
	return b if bd < 24 else null


func on_wheel(m: Vector2) -> bool:
	var r := ray(m); var o: Vector3 = r[0]; var n: Vector3 = r[1]; var h := o + n * ((World.WH - o.y) / n.y if n.y < 0 else 1e6)
	if Vector2(h.x, h.z).length() < World.WR + 0.03: return true
	if whole and whole_tri and hit(whole, whole_tri, r) < INF: return true
	return P.any(func(p: Core.Piece) -> bool: return p.st == "glued" and hit(p.me, p.tri, r) < INF)


func take(p: Core.Piece) -> void:
	if held and held != p: put_back(held)
	held = p; hover = null
	if p.st == "float": p.st = "held"; return
	p.st = "held"; p.home = p.me.global_transform; body_on(p, false); set_hi(p, 0.55); p.t0 = Time.get_ticks_msec(); p.goal = p.me.global_position; p.ok = 0; p.back = 0; p.wt = 0; p.rt = 0; snd.play("pick")


func put_back(p: Core.Piece) -> void:
	if held == p: held = null
	p.st = "hop"; set_hi(p, 0); var a := p.me.global_position; var h := p.home.origin
	tw(0.3, func(k: float) -> void:
		if p.st == "hop": p.me.global_position = a.lerp(h, ease3(k)) + Vector3(0, sin(k * PI) * 0.3, 0), func() -> void:
		if p.st == "hop": body_on(p, true, Transform3D(p.me.global_basis.orthonormalized(), h + Vector3(0, 0.04, 0))))


func on_table(t: Vector3, r: float) -> Vector3: # не у самого края и не в свече или книгах
	var l := Vector2(t.x, t.z).length(); var m := TABLE - r
	if l > m: t.x *= m / l; t.z *= m / l
	for a: Array in THINGS:
		var d := Vector2(t.x - a[0], t.z - a[1]); var q: float = a[2] + r
		if d.length() < q: d = d.normalized() * q; t.x = a[0] + d.x; t.z = a[1] + d.y
	return t


func drag_to(m: Vector2) -> void:
	var p := held; var r := ray(m); var o: Vector3 = r[0]; var d: Vector3 = r[1]; var c := obj_c(); var R := obj_r(); var n := -world.cam.global_basis.z; var dist := (c - o - d * (c - o).dot(d)).length(); var w := smoothstep(R * 1.15, R * 1.6, dist)
	var front := c - n * (R + 0.25); var a: Variant = Plane(n, front).intersects_ray(o, d); var at: Vector3 = a if a else front; var b: Variant = Plane(Vector3.UP, 0.35 + p.radius * 0.5).intersects_ray(o, d); var t: Vector3 = on_table(b if b else at, p.radius); p.goal = at.lerp(t, w); p.w = w


func say(k: String) -> void:
	if Time.get_ticks_msec() - warn > 2600: warn = Time.get_ticks_msec(); ui.toast(Lang.t(k))


func can(p: Core.Piece) -> bool: # рядом с местом уже что-то приклеено
	return p.near.any(func(i: int) -> bool: return P[i].st == "glued")


func try_match(p: Core.Piece, dt: float) -> void:
	if p.w > 0.6 or Time.get_ticks_msec() - p.t0 < 160: p.ok = 0; return
	var T := world2(p); var o := world.cam.global_position; var dir := (p.goal - o).normalized(); var off := (T - o - dir * (T - o).dot(dir)).length()
	if off > clampf(p.radius * 0.55, 0.17, 0.34): p.ok = 0; return
	var fw := -world.cam.global_basis.z; fw.y = 0
	if (T - wheel.global_transform * obj_c()).dot(fw.normalized()) > obj_r() * 0.5: # место с обратной стороны
		p.back += dt
		if p.back > 0.5: p.back = 0; say("tip.back")
		return
	if not can(p) and P.any(func(q: Core.Piece) -> bool: return q.st != "glued" and can(q)):
		p.wt += dt
		if p.wt > 0.5: p.wt = 0; say("tip.alone")
		return
	if run.rot and p.me.global_basis.get_rotation_quaternion().angle_to(wheel.global_basis.get_rotation_quaternion()) > 0.55:
		p.rt += dt
		if p.rt > 0.7: p.rt = -2; say("tip.turn")
		return
	p.ok += dt; set_hi(p, 1)
	if p.ok > 0.1: glue(p)


func release() -> void:
	var p := held
	if not p: return
	if p.w > 0.6: # положить на стол, где отпустили
		held = null; set_hi(p, 0); var g := p.me.global_position
		if Vector2(g.x, g.z).length() < World.WR + p.radius * 0.7: put_back(p)
		else: body_on(p, true, Transform3D(p.me.global_basis.orthonormalized(), g))
	elif run.rot: p.st = "float"; held = null
	else: snd.play("nope"); put_back(p)


func floating() -> Core.Piece:
	for p in P:
		if p.st == "float": return p
	return null


func twist(p: Core.Piece, d: Vector2) -> void:
	var b := world.cam.global_basis; p.me.global_basis = (Basis(b.x.normalized(), d.y * 0.012) * Basis(b.y.normalized(), d.x * 0.012) * p.me.global_basis).orthonormalized()


func tilt(p: Core.Piece, a: float) -> void: # крен вокруг взгляда: мышью так не повернуть
	p.me.global_basis = (Basis(world.cam.global_basis.z.normalized(), a) * p.me.global_basis).orthonormalized()


func hint() -> void:
	if state != "play": return
	var free := P.filter(func(p: Core.Piece) -> bool: return p.st != "glued")
	if free.is_empty(): return
	var c := free.filter(can); var p: Core.Piece = held if held and can(held) else c[0] if c else free[0]; run.hints += 1; drop_hint()
	var m := ShaderMaterial.new(); m.shader = load("res://shaders/ghost_top.gdshader"); m.set_shader_parameter("tint", Color("#ffb347")); hint_g = World.mi(p.mesh, m, wheel, p.rest, false); hint_p = p; hint_t = 0; set_hi(p, 1); p.pulse = 5
	if Vector2(p.rest.x, p.rest.z).length() > 0.12: var a0 := wheel.rotation.y; var d := wrapf(world.view.az - atan2(p.rest.x, p.rest.z) - a0, -PI, PI); wheel_v = 0; tw(0.6, func(k: float) -> void: wheel.rotation.y = a0 + d * ease3(k))
	save_run()


func toggle_ghost() -> void:
	if state != "play" and not ghost: return
	if ghost: ghost.queue_free(); ghost = null
	else:
		var my := run; var w: Dictionary = await whole_of(run.id)
		if not is_same(run, my) or ghost or state != "play": return
		var m := ShaderMaterial.new(); m.shader = load("res://shaders/ghost.gdshader"); m.set_shader_parameter("k", 0.95); ghost = World.mi(w.mesh, m, wheel, offset_of(run.id) + Vector3(0, World.WH, 0), false); ghost.scale = Vector3.ONE * 1.002
	ui.ghost_on(ghost != null)


func finish() -> void:
	if state == "done": return
	state = "done"; mode = ""; drop_hint()
	if ghost: toggle_ghost()
	ui.screen(""); S.run = null; var id: String = run.id; var o: Dictionary = S.done.get(id, {n = 0, best = 1e9}); var best: bool = run.time < o.best; var my := run
	S.done[id] = {n = int(o.n) + 1, best = minf(o.best, run.time), seed = run.seed, count = run.count, seeds = run.seeds}; save(); set_view(HV); set_view({el = 0.42})
	await get_tree().create_timer(0.45).timeout
	if state != "done" or not is_same(run, my): return
	snd.play("win"); wheel_v = 2.4; tw(1.6, func(k: float) -> void:
		if state == "done":
			world.gold = ease3(k)
			for p in P: p.mat.set_shader_parameter("gold", world.gold)
			if randf() < 0.5 and P: world.spark(P.pick_random().me.global_position, 4, 0.6))
	await get_tree().create_timer(1.85).timeout
	if state != "done" or not is_same(run, my): return
	var t := [Lang.t("done.time", {shards = Lang.t("shards", {n = P.size()}), time = Lang.clock(run.time)}), Lang.t("done.hints", {n = run.hints}) if run.hints else Lang.t("done.clean")]
	if best and o.n: t.append(Lang.t("done.best"))
	ui.screen("done"); world.view.sx = 250.0; ui.done_text(". ".join(t)); lad_e = lad.entry(id, run.count, run.time, run.hints, run.rot)
	if lad.L.on: send_ladder()
	else: ui.lad(Lang.t("ladder.ask"), true, lad.L.name)


func again() -> void:
	home(run.id)
	while not whole: await get_tree().process_frame
	lift()


func leave() -> void:
	if state == "play": save_run(); var id: String = run.id; home(id); ui.toast(Lang.t("tip.wait"))


# ---------- ладдер ----------
func ladder_join(n: String) -> void:
	n = Ladder.clean(n)
	if not lad.valid(n): ui.toast(Lang.t("ladder.badName")); return
	lad.join(n); send_ladder()


func ladder_auto(on: bool) -> void:
	if on: lad.join(lad.L.name); lad.flush()
	else: lad.leave()


func send_ladder() -> void:
	var my := run; ui.lad(Lang.t("ladder.sending")); var a := await lad.push(lad_e)
	if state != "done" or not is_same(run, my): return
	if a.is_empty(): ui.lad(Lang.t("ladder.offline"))
	elif a.has("bad"): ui.lad(Lang.t("ladder.rejected"))
	elif a.improved: ui.lad(Lang.t("ladder.place", {shards = Lang.t("shards", {n = my.count}), place = int(a.place), total = int(a.total)}))
	else: ui.lad(Lang.t("ladder.best", {time = Lang.clock(a.best), place = int(a.place), total = int(a.total)}))


# ---------- мышь и клавиши ----------
func _unhandled_input(e: InputEvent) -> void:
	if e is InputEventMouseButton and e.pressed:
		var up: float = {MOUSE_BUTTON_WHEEL_UP: 1.0, MOUSE_BUTTON_WHEEL_DOWN: -1.0}.get(e.button_index, 0.0)
		if up and state == "play" and run.rot and floating(): tilt(floating(), up * 0.16); return
		if up: world.view.zoom = clampf(world.view.zoom * 1.1 ** up, 0.7, 2.4); return
		if mode or state in ["lift", "fall", "load"]: return
		if e.button_index == MOUSE_BUTTON_LEFT:
			if ui.side: ui.close(); return
			if state == "play":
				var p := pick(e.position)
				if p: mode = "piece"; take(p); drag_to(e.position); return
				if floating(): put_back(floating())
			mode = "wheel" if on_wheel(e.position) else "table"
		elif e.button_index == MOUSE_BUTTON_RIGHT: mode = "twist" if floating() else "table"
		elif e.button_index == MOUSE_BUTTON_MIDDLE: mode = "table"
		wheel_v = 0; table_v = 0
	elif e is InputEventKey and e.pressed and not e.echo: key(e.physical_keycode)


func _input(e: InputEvent) -> void: # пока что-то тащим, мышь наша, даже над кнопками
	if e is InputEventMouse: mouse = e.position
	if mode == "": return
	if e is InputEventMouseMotion:
		get_viewport().set_input_as_handled(); var d: Vector2 = e.relative
		if mode == "piece":
			if not held: return
			if run.rot and e.button_mask & MOUSE_BUTTON_MASK_RIGHT: twist(held, d)
			else: drag_to(e.position)
		elif mode == "twist":
			if floating(): twist(floating(), d)
		else:
			moved = Time.get_ticks_msec(); world.view.el = clampf(world.view.el + d.y * 0.004, 0.16, 1.35)
			if mode == "wheel": wheel.rotation.y += d.x * PULL.x; wheel_v = d.x * PULL.x * 60
			else: turn_table(d.x * PULL.y); table_v = clampf(d.x * PULL.y * 60, -4, 4)
	elif e is InputEventMouseButton:
		get_viewport().set_input_as_handled()
		if e.pressed:
			if mode == "piece" and held and run.rot: tilt(held, {MOUSE_BUTTON_WHEEL_UP: 0.16, MOUSE_BUTTON_WHEEL_DOWN: -0.16}.get(e.button_index, 0.0))
			return
		if mode == "piece":
			if e.button_index == MOUSE_BUTTON_LEFT: mode = ""; release()
		elif e.button_index != MOUSE_BUTTON_WHEEL_UP and e.button_index != MOUSE_BUTTON_WHEEL_DOWN:
			if Time.get_ticks_msec() - moved > 90: wheel_v = 0; table_v = 0 # остановил и отпустил: без разгона
			mode = ""


func key(k: int) -> void:
	match k:
		KEY_F11: fullscreen(not is_full())
		KEY_ESCAPE:
			if ui.close(): return
			match state:
				"lift": spare()
				"play": leave()
				"done": home(run.id)
		KEY_H: hint()
		KEY_G: toggle_ghost()
		KEY_LEFT, KEY_RIGHT:
			if state == "home" and not ui.side: go(-1 if k == KEY_LEFT else 1)
		KEY_SPACE, KEY_ENTER:
			if state == "home" and not ui.side: lift()
			elif state == "lift": drop()


# ---------- цикл ----------
func _process(delta: float) -> void:
	var dt := minf(0.05, delta / Engine.time_scale); clock_t += dt; var t := clock_t
	for w: Dictionary in tweens.duplicate():
		if not tweens.has(w): continue
		w.t += dt
		if w.t < 0: continue
		var k := minf(1, w.t / w.d); w.f.call(k)
		if k >= 1:
			tweens.erase(w)
			if (w.end as Callable).is_valid(): w.end.call()
	for p in P:
		if p.body and p.st == "free":
			p.me.global_transform = p.body.global_transform
			if p.body.position.y < -1: body_on(p, true, Transform3D(Basis.IDENTITY, Vector3(1.8, 1, 2)))
		if p.pulse > 0:
			p.pulse -= dt
			if p.st != "glued": set_hi(p, 0.6 + 0.4 * sin(p.pulse * 6) if p.pulse > 0 else 0.0)
	if state == "sim":
		sim_t += dt
		if sim_t > 0.5: Engine.time_scale = 1.0
		if sim_t > 1.4 and (sim_t > 3.6 or P.all(func(p: Core.Piece) -> bool: return p.body.sleeping or p.body.linear_velocity.length() < 0.12)): start_play([])
	if state == "play":
		run.time += minf(1, delta); ui.time(Lang.clock(run.time)); var kd := float(Input.is_physical_key_pressed(KEY_E)) - float(Input.is_physical_key_pressed(KEY_Q))
		if kd: wheel_v = lerpf(wheel_v, kd * 2.2, 1 - exp(-dt * 12))
		if held:
			var p := held; p.me.global_position = p.me.global_position.lerp(p.goal, 1 - exp(-dt * 22))
			if not run.rot: p.me.global_basis = Basis(p.me.global_basis.get_rotation_quaternion().slerp(wheel.global_basis.get_rotation_quaternion(), 1 - exp(-dt * 10)))
			if p.ok == 0: set_hi(p, lerpf(p.hi, 0.55, 0.2))
			try_match(p, dt)
		elif floating(): try_match(floating(), dt)
		_hover()
	if hint_g:
		hint_t += dt; (hint_g.material_override as ShaderMaterial).set_shader_parameter("k", 0.9 + 0.5 * sin(hint_t * 6))
		if hint_t > 6: drop_hint()
	if mode != "table" and absf(table_v) > 0.002: turn_table(table_v * dt); table_v *= exp(-dt * 4.5)
	if mode != "wheel":
		wheel.rotation.y += wheel_v * dt; wheel_v *= exp(-dt * (0.5 if state == "done" else 3.0))
		if state in ["home", "done"]: wheel.rotation.y += dt * 0.16
		if state == "lift": slot.rotation.y += dt * 0.5
	if state == "lift" and slot.position.y > 1.5: slot.rotation.z = 0.03 * sin(t * 2.2)
	wheel.position.x = sin(t * 70) * 0.03 * shake if shake > 0.01 else 0.0; shake *= exp(-dt * 9); world.frame(t, dt)


func _hover() -> void: # подсветить осколок под мышью
	var p: Core.Piece = null if mode or get_viewport().gui_get_hovered_control() else pick(mouse)
	if hover and hover != p and hover.st == "free" and hover.pulse <= 0: set_hi(hover, 0)
	hover = p
	if p and p.st == "free" and p.pulse <= 0: set_hi(p, lerpf(p.hi, 0.3, 0.25))
	Input.set_default_cursor_shape(Input.CURSOR_POINTING_HAND if p or mode == "piece" else Input.CURSOR_ARROW)
