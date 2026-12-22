class_name World extends Node3D
## Сцена: стол, гончарный круг, свеча, книги с чаем, свет и камера. Числа те же, что в src/scene.js телефонной версии.
const WR := 1.36
const WH := 0.13
const LIGHTS := {
	lamp = {key = "#ffd3a4", ki = 3.7, kp = Vector3(-3.6, 7.4, 3.4), pen = 0.9, sky = "#ffcf9a", hi = 0.55, bg = ["#5b382a", "#2c1a18"], bokeh = "#ffb765", bi = 0.95, candle = 7.0, env = ["#ffb978", 5.5, "#7d5a48", 0.5], expo = 1.0, gobo = "", dust = 0.5},
	morning = {key = "#ffe3ba", ki = 5.2, kp = Vector3(-5.4, 6.6, 1.6), pen = 0.5, sky = "#fff0d8", hi = 1.15, bg = ["#d9b48c", "#a87c5c"], bokeh = "#fff1cf", bi = 0.5, candle = 1.5, env = ["#fff0d6", 5.0, "#e2c19a", 0.8], expo = 0.92, gobo = "window", dust = 0.8},
	sunset = {key = "#ff9c57", ki = 6.4, kp = Vector3(-6.4, 4.6, 2.6), pen = 0.5, sky = "#ffb9a0", hi = 0.8, bg = ["#b8674a", "#54302f"], bokeh = "#ffcb83", bi = 0.8, candle = 3.5, env = ["#ff9f62", 5.5, "#a76a5c", 0.65], expo = 0.98, gobo = "leaves", dust = 1.0},
	candle = {key = "#ffcfa0", ki = 2.5, kp = Vector3(-2.2, 5.2, 4.4), pen = 1.0, sky = "#e8b896", hi = 0.45, bg = ["#38211d", "#160e10"], bokeh = "#ff9d4a", bi = 1.1, candle = 11.0, env = ["#ffbd88", 4.2, "#5e453a", 0.5], expo = 1.08, gobo = "", dust = 0.3},
}
const TEX_SCALE := {planks = 0.2, slab = 0.2, knit = 0.3, linen = 0.34, marble = 0.17, cork = 0.24}

var cam := Camera3D.new(); var key := SpotLight3D.new(); var cl := OmniLight3D.new(); var env := Environment.new(); var sky := ShaderMaterial.new()
var wheel := Node3D.new(); var slot := Node3D.new(); var bg := MeshInstance3D.new(); var dust := MultiMeshInstance3D.new(); var sparks := MultiMeshInstance3D.new(); var steam := MultiMeshInstance3D.new()
var table_mat := ShaderMaterial.new(); var flame: MeshInstance3D; var glow: MeshInstance3D; var wax: StandardMaterial3D
var light: Dictionary = LIGHTS.lamp; var tint := "#c98a4b"; var gold := 0.0; var pretty := true
## az — поворот стола: это облёт камеры, а комната, лампа и отражения едут вместе с ней
var view := {az = 0.0, el = 0.6, zoom = 1.0, ty = 0.6, tz = 0.9, half = 2.25, sx = 0.0, sy = 0.0}; var cur := view.duplicate()
var _sv := PackedVector3Array(); var _sp := PackedVector3Array(); var _sl := PackedFloat32Array(); var _si := 0; var _dp := PackedVector3Array()
var _gobo := {"": null, "window": load("res://textures/gobo_window.png"), "leaves": load("res://textures/gobo_leaves.png")}; var _thumb: SubViewport; var _tcam := Camera3D.new()


func _ready() -> void:
	cam.projection = Camera3D.PROJECTION_FRUSTUM; cam.near = 0.1; cam.far = 80.0; add_child(cam); cam.make_current()
	_environment(); _lights(); _table(); _wheel(); _props(); _particles(); _thumbs()


static func lin(h: String, k := 1.0) -> Vector3:
	var c := Color(h).srgb_to_linear(); return Vector3(c.r, c.g, c.b) * k


static func hsl(h: float, s: float, l: float) -> Vector3: # как Color.setHSL в three.js, без перевода пространства
	h = fposmod(h, 1.0); s = clampf(s, 0, 1); l = clampf(l, 0, 1); var q := l * (1 + s) if l <= 0.5 else l + s - l * s; var p := 2 * l - q
	var f := func(t: float) -> float:
		t = fposmod(t, 1.0)
		return p + (q - p) * 6 * t if t < 1.0 / 6 else q if t < 0.5 else p + (q - p) * 6 * (2.0 / 3 - t) if t < 2.0 / 3 else p
	return Vector3(f.call(h + 1.0 / 3), f.call(h), f.call(h - 1.0 / 3))


static func to_hsl(c: Vector3) -> Vector3:
	var mx := maxf(c.x, maxf(c.y, c.z)); var mn := minf(c.x, minf(c.y, c.z)); var l := (mx + mn) / 2; var d := mx - mn
	if d < 1e-6: return Vector3(0, 0, l)
	var h := (c.y - c.z) / d + (6.0 if c.y < c.z else 0.0) if mx == c.x else (c.z - c.x) / d + 2 if mx == c.y else (c.x - c.y) / d + 4
	return Vector3(h / 6, d / (mx + mn) if l <= 0.5 else d / (2 - mx - mn), l)


static func std(c: String, rough := 0.5, metal := 0.0) -> StandardMaterial3D:
	var m := StandardMaterial3D.new(); m.albedo_color = Color(c); m.roughness = rough; m.metallic = metal; return m


## Тело вращения по профилю [радиус, высота]
static func lathe(pts: Array, seg := 64) -> ArrayMesh:
	var n := pts.size(); var nr: Array[Vector2] = []; var P := PackedVector3Array(); var N := PackedVector3Array(); var I := PackedInt32Array()
	for i in n:
		var a: Vector2 = pts[maxi(0, i - 1)]; var b: Vector2 = pts[i]; var c: Vector2 = pts[mini(n - 1, i + 1)]; var u := (b - a).normalized(); var v := (c - b).normalized(); nr.append(((Vector2(u.y, -u.x) if i > 0 else Vector2.ZERO) + (Vector2(v.y, -v.x) if i < n - 1 else Vector2.ZERO)).normalized())
	for s in seg + 1:
		var a := TAU * s / seg
		for i in n: P.append(Vector3(pts[i].x * sin(a), pts[i].y, pts[i].x * cos(a))); N.append(Vector3(nr[i].x * sin(a), nr[i].y, nr[i].x * cos(a)))
	for s in seg:
		for i in n - 1: var q := s * n + i; I.append_array([q, q + 1, q + n, q + n, q + 1, q + n + 1])
	var A := []; A.resize(Mesh.ARRAY_MAX); A[Mesh.ARRAY_VERTEX] = P; A[Mesh.ARRAY_NORMAL] = N; A[Mesh.ARRAY_INDEX] = I; var m := ArrayMesh.new(); m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, A); return m


static func mi(m: Mesh, mat: Material, to: Node, pos := Vector3.ZERO, shadow := true) -> MeshInstance3D:
	var o := MeshInstance3D.new(); o.mesh = m; o.material_override = mat; o.position = pos; o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON if shadow else GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; to.add_child(o); return o


static func pv(a: Array) -> Array:
	return a.map(func(p: Array) -> Vector2: return Vector2(p[0], p[1]))


func _environment() -> void:
	sky.shader = load("res://shaders/env_sky.gdshader"); env.sky = Sky.new(); env.sky.sky_material = sky; env.sky.radiance_size = Sky.RADIANCE_SIZE_256
	env.background_mode = Environment.BG_COLOR; env.background_color = Color("#2c1a18"); env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY; env.reflected_light_source = Environment.REFLECTION_SOURCE_SKY
	env.tonemap_mode = Environment.TONE_MAPPER_ACES; env.tonemap_white = 16.0
	env.glow_enabled = true; env.glow_intensity = 0.45; env.glow_strength = 0.9; env.glow_bloom = 0.0; env.glow_hdr_threshold = 1.1; env.glow_blend_mode = Environment.GLOW_BLEND_MODE_ADDITIVE
	var we := WorldEnvironment.new(); we.environment = env; add_child(we)
	var s := SphereMesh.new(); s.radius = 40; s.height = 80; var m := ShaderMaterial.new(); m.shader = load("res://shaders/backdrop.gdshader"); bg.mesh = s; bg.material_override = m; bg.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(bg)


func _lights() -> void:
	key.spot_range = 28; key.spot_attenuation = 0; key.spot_angle = 35.5; key.shadow_enabled = true; key.light_specular = 1.0; key.shadow_bias = 0.06; key.shadow_normal_bias = 1.6; key.shadow_blur = 1.6; add_child(key)
	cl.light_color = Color("#ffae66"); cl.omni_range = 9; cl.omni_attenuation = 1.6; cl.position = Vector3(-1.75, 1.05, -2.75); cl.light_specular = 1.0; add_child(cl)
	var v := get_viewport(); v.positional_shadow_atlas_size = 4096; v.positional_shadow_atlas_quad_0 = Viewport.SHADOW_ATLAS_QUADRANT_SUBDIV_1


func _table() -> void:
	var r := 5.4; var p := [[0.01, 0], [r - 0.12, 0]]
	for i in range(1, 9): var a := i / 8.0 * PI / 2; p.append([r - 0.12 + 0.12 * sin(a), -0.12 + 0.12 * cos(a)])
	p.append_array([[r, -0.4], [r - 0.2, -0.45]]); p.reverse(); table_mat.shader = load("res://shaders/table.gdshader"); mi(lathe(pv(p), 128), table_mat, self)


func _wheel() -> void:
	add_child(wheel)
	mi(lathe(pv([[0.01, 0], [WR - 0.05, 0], [WR, 0.03], [WR, 0.075], [WR - 0.03, 0.1], [0.01, 0.1]]), 96), std("#6d452d", 0.42), wheel)
	mi(lathe(pv([[WR - 0.02, 0.028], [WR + 0.014, 0.035], [WR + 0.014, 0.062], [WR - 0.02, 0.07]]), 96), std("#c99a4e", 0.28, 0.9), wheel)
	var m := ShaderMaterial.new(); m.shader = load("res://shaders/pad.gdshader"); m.set_shader_parameter("tint", Color("#d9a26b")); mi(lathe(pv([[WR - 0.08, 0.112], [0.001, 0.112]]), 96), m, wheel)
	mi(lathe(pv([[WR - 0.1, 0.1], [WR - 0.055, 0.105], [WR - 0.085, 0.117]]), 96), std("#c98f5a", 0.95), wheel)
	slot.position.y = WH - 0.012; wheel.add_child(slot)


func _mote(inner: Vector3, outer: Vector3, power := 1.0) -> ShaderMaterial:
	var m := ShaderMaterial.new(); m.shader = load("res://shaders/motes.gdshader"); m.set_shader_parameter("inner", inner); m.set_shader_parameter("outer", outer); m.set_shader_parameter("power", power); return m


func _props() -> void:
	var c := Node3D.new(); c.position = Vector3(-1.8, 0, -2.9); add_child(c)
	mi(lathe(pv([[0.01, 0], [0.4, 0], [0.45, 0.05], [0.44, 0.1], [0.36, 0.08], [0.01, 0.08]])), std("#b98a45", 0.3, 0.85), c)
	wax = std("#f8e2bb", 0.6); wax.emission_enabled = true; wax.emission = Color("#ff8a35"); mi(lathe(pv([[0.25, 0.08], [0.255, 0.7], [0.235, 0.76], [0.19, 0.72], [0.01, 0.7]])), wax, c)
	var cy := CylinderMesh.new(); cy.top_radius = 0.012; cy.bottom_radius = 0.012; cy.height = 0.12; mi(cy, std("#33211a", 1), c, Vector3(0, 0.76, 0))
	var pts := []
	for i in 25: # пламя: снизу полушарие, сверху вытянутый язычок
		var a := PI * i / 24.0; var y := -cos(a); var k := sin(a)
		pts.append([maxf(0.0005, 0.07 * k), 0.07 * y] if y <= 0 else [maxf(0.0005, 0.07 * k * (1 - pow(y, 1.4) * 0.85) / sqrt(maxf(0.05, 1 - y * y * 0.6))), y * 0.2])
	var fm := StandardMaterial3D.new(); fm.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; fm.albedo_color = Color(2.6, 1.05, 0.22).linear_to_srgb(); flame = mi(lathe(pv(pts), 24), fm, c, Vector3(0, 0.87, 0), false)
	var q := QuadMesh.new(); glow = mi(q, _mote(lin("#ffbe6e", 0.75), lin("#ff9646", 0.4)), c, Vector3(0, 0.98, 0), false); glow.scale = Vector3.ONE * 2.6
	var b := Node3D.new(); b.position = Vector3(1.95, 0, -3.0); b.rotation.y = -0.32; add_child(b); _book(b, 1.7, 0.26, 1.2, "#7c3b34", 0, 0); _book(b, 1.5, 0.2, 1.08, "#596b4c", 0.26, 0.16)
	var t := Node3D.new(); t.position = Vector3(0.05, 0.46, 0); b.add_child(t); var por := std("#f3e2c5", 0.22)
	mi(lathe(pv([[0.01, 0.0], [0.34, 0.0], [0.46, 0.06], [0.45, 0.075], [0.3, 0.03], [0.01, 0.03]])), por, t); mi(lathe(pv([[0.01, 0.03], [0.16, 0.03], [0.17, 0.07], [0.27, 0.2], [0.31, 0.42], [0.29, 0.42], [0.25, 0.21], [0.01, 0.1]])), por, t)
	mi(lathe(pv([[0.285, 0.36], [0.001, 0.36]]), 48), std("#8a3d16", 0.08), t, Vector3.ZERO, false); var to := TorusMesh.new(); to.inner_radius = 0.075; to.outer_radius = 0.125; var h := mi(to, por, t, Vector3(0.32, 0.25, 0)); h.rotation.x = PI / 2
	steam.multimesh = _points(4, 1.0); steam.material_override = _mote(lin("#ffebd2", 0.13), lin("#ffebd2", 0.13)); steam.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; t.add_child(steam)


func _book(to: Node3D, w: float, h: float, d: float, c: String, y: float, r: float) -> void:
	var g := Node3D.new(); g.position.y = y; g.rotation.y = r; to.add_child(g); var cv := std(c, 0.75); var pg := std("#efdfbf", 0.95)
	for a: Array in [[w, 0.03, d, cv, 0, 0.015], [w, 0.03, d, cv, 0, h - 0.015], [0.03, h, d, cv, -w / 2 + 0.015, h / 2], [w - 0.07, h - 0.06, d - 0.07, pg, 0, h / 2]]:
		var b := BoxMesh.new(); b.size = Vector3(a[0], a[1], a[2]); mi(b, a[3], g, Vector3(a[4], a[5], 0))


func _points(n: int, size: float) -> MultiMesh:
	var m := MultiMesh.new(); m.transform_format = MultiMesh.TRANSFORM_3D; m.use_colors = true; var q := QuadMesh.new(); q.size = Vector2.ONE * size; m.mesh = q; m.instance_count = n
	for i in n: m.set_instance_color(i, Color.WHITE)
	m.custom_aabb = AABB(Vector3.ONE * -20, Vector3.ONE * 40); return m


func _particles() -> void:
	dust.multimesh = _points(80, 0.055); dust.material_override = _mote(lin("#ffbe6e", 0.9), lin("#ff9646", 0.5)); dust.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(dust)
	for i in 80: _dp.append(Vector3(randf_range(-4.5, 4.5), randf() * 3.6, randf_range(-3, 3)))
	sparks.multimesh = _points(160, 0.12); sparks.material_override = _mote(lin("#ffc860", 1.1), lin("#ff9020", 0.9)); sparks.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; add_child(sparks); _sp.resize(160); _sv.resize(160); _sl.resize(160)
	for i in 160: sparks.multimesh.set_instance_color(i, Color(1, 1, 1, 0))


func spark(p: Vector3, n := 8, v := 1.0) -> void:
	for i in n: _si = (_si + 1) % 160; _sp[_si] = p; _sv[_si] = Vector3(randf_range(-1, 1), randf() * 1.8, randf_range(-1, 1)) * v; _sl[_si] = 0.6 + randf() * 0.7


func set_table(tex: String, color: String) -> void:
	table_mat.set_shader_parameter("tone", load("res://textures/%s_tone.png" % tex)); table_mat.set_shader_parameter("bump", load("res://textures/%s_normal.png" % tex)); table_mat.set_shader_parameter("scale", TEX_SCALE[tex])
	tint = color; var h := to_hsl(lin(color)); table_mat.set_shader_parameter("ca", hsl(h.x + 0.997, h.y * 0.7, h.z * 0.6)); table_mat.set_shader_parameter("cb", hsl(h.x + 0.018, h.y * 0.62, minf(0.94, h.z * 1.12 + 0.02)))


func set_light(id: String) -> void:
	light = LIGHTS[id]; var L := light; env.tonemap_exposure = L.expo * 0.926; key.light_color = Color(L.key as String); key.light_energy = L.ki / PI; key.spot_angle_attenuation = 1.0 if L.pen > 0.7 else 2.6; key.light_projector = _gobo[L.gobo]
	var m: ShaderMaterial = bg.material_override; m.set_shader_parameter("a", Color(L.bg[0] as String)); m.set_shader_parameter("b", Color(L.bg[1] as String)); m.set_shader_parameter("k", Color(L.bokeh as String)); m.set_shader_parameter("bi", L.bi); (dust.material_override as ShaderMaterial).set_shader_parameter("power", L.dust * 0.5)
	const E := 0.75; var e: Array = L.env; sky.set_shader_parameter("base", Color(e[2] as String)); sky.set_shader_parameter("base_k", e[3] * E); sky.set_shader_parameter("key_c", Color(e[0] as String)); sky.set_shader_parameter("key_i", e[1] * E); sky.set_shader_parameter("key_p", L.kp); sky.set_shader_parameter("strip_c", Color(L.bokeh as String)); sky.set_shader_parameter("strip_i", 1.6 * L.bi * E)
	sky.set_shader_parameter("floor_c", Color(tint)); sky.set_shader_parameter("floor_k", (0.4 * e[3] + 0.12) * E); sky.set_shader_parameter("hemi_up", lin(L.sky, L.hi / PI)); sky.set_shader_parameter("hemi_dn", lin(tint).lerp(lin(L.key), 0.25) * L.hi / PI)


func quality(high: bool) -> void:
	pretty = high; var v := get_viewport(); v.msaa_3d = Viewport.MSAA_4X if high else Viewport.MSAA_2X; v.positional_shadow_atlas_size = 4096 if high else 2048; v.scaling_3d_scale = 1.0 if high else 0.75; env.glow_enabled = high; key.light_size = 0.12 if high else 0.0


func place(dt: float) -> void:
	var k := 1 - exp(-dt * 5)
	for n: String in cur: cur[n] += (view[n] - cur[n]) * k
	cur.az = view.az; var rot := Basis(Vector3.UP, cur.az); var s := get_viewport().get_visible_rect().size; var asp := s.x / s.y; var th := tan(deg_to_rad(17)); var D: float = maxf(cur.half / (th * asp), cur.half * 1.02 / th) / cur.zoom
	var a := rot * Vector3(0, cur.ty, cur.tz); cam.look_at_from_position(rot * Vector3(0, cur.ty + sin(cur.el) * D, cur.tz + cos(cur.el) * D), a); cam.size = 2 * cam.near * th; cam.frustum_offset = Vector2(cur.sx / s.y, -cur.sy / s.y) * cam.size
	key.look_at_from_position(rot * (light.kp as Vector3), rot * Vector3(0, 0.3, 0.6)); bg.rotation.y = cur.az; dust.rotation.y = cur.az; env.sky_rotation = Vector3(0, cur.az, 0)


func frame(t: float, dt: float) -> void:
	var f := 0.86 + 0.09 * sin(t * 11.3) * sin(t * 7.1) + 0.05 * sin(t * 23); cl.light_energy = light.candle * f / PI; flame.scale.y = 0.9 + 0.2 * f; flame.rotation.z = 0.06 * sin(t * 3.1); (glow.material_override as ShaderMaterial).set_shader_parameter("power", 0.75 * f); wax.emission_energy_multiplier = 0.3 * f
	for i in 4:
		var a := fposmod(t * 0.16 + i / 4.0, 1.0); steam.multimesh.set_instance_transform(i, Transform3D(Basis.from_scale(Vector3.ONE * (0.4 + a * 0.75)), Vector3(0.09 * sin(a * 5 + i / 4.0 * 9), 0.42 + a * 1.1, 0))); steam.multimesh.set_instance_color(i, Color(1, 1, 1, sin(a * PI) * 0.6))
	for i in 80:
		var p := _dp[i]; p.x += sin(t * 0.3 + i) * 0.054 * dt; p.y += (0.042 + 0.036 * sin(t + i * 2)) * dt
		if p.y > 3.8: p.y = 0
		_dp[i] = p; dust.multimesh.set_instance_transform(i, Transform3D(Basis.IDENTITY, p))
	for i in 160:
		if _sl[i] > 0:
			_sl[i] -= dt; _sp[i] += _sv[i] * dt; _sv[i] += Vector3(0, -2.2 * dt, 0); sparks.multimesh.set_instance_transform(i, Transform3D(Basis.IDENTITY, _sp[i])); sparks.multimesh.set_instance_color(i, Color(1, 1, 1, clampf(_sl[i] * 2.5, 0, 1)))
	place(dt)


# ---------- миниатюры для полки ----------
func _thumbs() -> void:
	_thumb = SubViewport.new(); _thumb.size = Vector2i(240, 240); _thumb.own_world_3d = true; _thumb.transparent_bg = true; _thumb.msaa_3d = Viewport.MSAA_4X; _thumb.render_target_update_mode = SubViewport.UPDATE_DISABLED; add_child(_thumb)
	var e := env.duplicate() as Environment; e.background_mode = Environment.BG_CLEAR_COLOR; e.glow_enabled = false; e.tonemap_exposure = 0.92; _tcam.environment = e; _tcam.fov = 26; _thumb.add_child(_tcam)
	var d := DirectionalLight3D.new(); d.light_color = Color("#ffe0b8"); d.light_energy = 2.1 / PI; _thumb.add_child(d); d.look_at_from_position(Vector3(-3, 5, 4), Vector3.ZERO)


func thumb(mesh: Mesh, mat: Material) -> ImageTexture:
	var o := mi(mesh, mat, _thumb); var b := mesh.get_aabb(); var c := b.get_center(); var r := b.size.length() / 2; _tcam.look_at_from_position(c + Vector3(0.72, 1.2, 3.36) * r, c); _thumb.render_target_update_mode = SubViewport.UPDATE_ONCE
	await RenderingServer.frame_post_draw; var t := ImageTexture.create_from_image(_thumb.get_texture().get_image()); o.queue_free(); await get_tree().process_frame; return t
