class_name Core
## Предметы: сетки и раскол. Считает bin/lpcore.dll (исходник native/core.cpp) в фоновых потоках.
const H := 0.0285
static var data: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://data/objects.json"))
static var ids: Array = data.objects.map(func(o: Dictionary) -> String: return o.id)
static var _shaders := {}


class Piece:
	var id := 0; var center := Vector3.ZERO; var radius := 0.0; var near: Array[int] = []; var hull: PackedVector3Array; var mesh: ArrayMesh; var tri: TriangleMesh; var verts := 0
	var me: MeshInstance3D; var mat: ShaderMaterial; var body: RigidBody3D; var rest := Vector3.ZERO; var st := "free"
	var home := Transform3D.IDENTITY; var goal := Vector3.ZERO; var w := 0.0; var t0 := 0; var ok := 0.0; var back := 0.0; var wt := 0.0; var rt := 0.0; var pulse := 0.0; var hi := 0.0; var vel := Vector3.ZERO


static func bounds(id: String) -> AABB:
	var b: Array = data.objects[ids.find(id)].bounds
	return AABB(Vector3(b[0], b[1], b[2]), Vector3(b[3] - b[0], b[4] - b[1], b[5] - b[2]))


static func material(id: String, center := Vector3.ZERO) -> ShaderMaterial:
	var m := ShaderMaterial.new(); var c := Color(data.objects[ids.find(id)].clay as String).srgb_to_linear()
	m.shader = load("res://shaders/obj/%s.gdshader" % id); m.set_shader_parameter("center", center); m.set_shader_parameter("clay", Vector3(c.r, c.g, c.b)); return m


## Выполняет f в фоновом потоке и ждёт, не останавливая игру
static func work(f: Callable) -> Variant:
	var box := []; var id := WorkerThreadPool.add_task(func() -> void: box.append(f.call()), true)
	while not WorkerThreadPool.is_task_completed(id):
		await Engine.get_main_loop().process_frame
	WorkerThreadPool.wait_for_task_completion(id); return box[0]


static func _call(a: Array) -> PackedByteArray:
	var core: RefCounted = ClassDB.instantiate("LPCore"); return core.run(PackedFloat64Array(a).to_byte_array())


# сетка из ответа: [массивы поверхности, треугольники для выбора мышью, где кончилась]
static func _mesh(b: PackedByteArray, o: int) -> Array:
	var v := b.decode_s32(o); var n := b.decode_s32(o + 4); var a := []; a.resize(Mesh.ARRAY_MAX); o += 8
	a[Mesh.ARRAY_VERTEX] = b.slice(o, o + v * 12).to_vector3_array(); o += v * 12
	a[Mesh.ARRAY_NORMAL] = b.slice(o, o + v * 12).to_vector3_array(); o += v * 12
	a[Mesh.ARRAY_CUSTOM0] = b.slice(o, o + v * 12).to_float32_array(); o += v * 12
	a[Mesh.ARRAY_INDEX] = b.slice(o, o + n * 4).to_int32_array(); o += n * 4
	var f := PackedVector3Array(); f.resize(n); var p: PackedVector3Array = a[Mesh.ARRAY_VERTEX]; var ix: PackedInt32Array = a[Mesh.ARRAY_INDEX]
	for i in n: f[i] = p[ix[i]]
	var t := TriangleMesh.new(); t.create_from_faces(f); return [a, t, o]


static func _surface(a: Array) -> ArrayMesh:
	var m := ArrayMesh.new(); m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a, [], {}, Mesh.ARRAY_CUSTOM_RGB_FLOAT << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT); return m


## Целый предмет: {mesh, tri}. seeds — зёрна прошлого раскола, по ним проходят золотые швы
static func whole(id: String, res := 0.03, seeds := [], seed_ := 0) -> Dictionary:
	var a := [0, ids.find(id), res, 0, seed_, seeds.size()]
	for s: Array in seeds: a.append_array(s)
	var r: Array = await work(func() -> Array: return _mesh(_call(a), 0)); return {mesh = _surface(r[0]), tri = r[1]}


## Раскол: {pieces: Array[Piece], seeds}
static func fracture(id: String, count: int, seed_: int) -> Dictionary:
	var a := [1, ids.find(id), H, count, seed_, 0]; var out := {pieces = [] as Array[Piece], seeds = []}
	var raw: Array = await work(func() -> Array:
		var b := _call(a); var n := b.decode_s32(0); var ns := b.decode_s32(4); var o := 8; var l := []
		for i in ns: out.seeds.append([b.decode_float(o), b.decode_float(o + 4), b.decode_float(o + 8)]); o += 12
		for i in n:
			var p := Piece.new(); p.id = i; p.center = Vector3(b.decode_float(o), b.decode_float(o + 4), b.decode_float(o + 8)); p.radius = b.decode_float(o + 12); var k := b.decode_s32(o + 16); o += 20
			for j in k: p.near.append(b.decode_s32(o + j * 4))
			o += k * 4; var hn := b.decode_s32(o); o += 4; p.hull = b.slice(o, o + hn * 12).to_vector3_array(); o += hn * 12
			var m := _mesh(b, o); o = m[2]; p.tri = m[1]; p.verts = m[0][Mesh.ARRAY_VERTEX].size(); l.append([p, m[0]])
		return l)
	for r: Array in raw: r[0].mesh = _surface(r[1]); out.pieces.append(r[0])
	return out
