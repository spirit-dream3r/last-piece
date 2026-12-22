extends SceneTree
# Сверка раскола с телефонной версией:  godot --headless --path pc -s res://tools/test_core.gd   (эталон создаёт node tools/pc-ref.mjs)
func _init() -> void:
	var core: RefCounted = ClassDB.instantiate("LPCore")
	var ref: Array = JSON.parse_string(FileAccess.get_file_as_string("res://tools/ref.json"))
	var bad := 0
	for r: Dictionary in ref:
		var t := Time.get_ticks_usec()
		var b: PackedByteArray = core.run(PackedFloat64Array([1, r.i, 0.0285, r.count, r.seed, 0]).to_byte_array())
		t = Time.get_ticks_usec() - t
		var n := b.decode_s32(0); var ns := b.decode_s32(4); var o := 8 + ns * 12; var vs := 0; var sum := 0.0; var links := 0
		for p in n:
			o += 16; var k := b.decode_s32(o); links += k; o += 4 + k * 4; var hn := b.decode_s32(o); o += 4 + hn * 12
			var v := b.decode_s32(o); var ic := b.decode_s32(o + 4); o += 8; vs += v
			for f in b.slice(o, o + v * 12).to_float32_array(): sum += absf(f)
			o += v * 36 + ic * 4
		var ok: bool = n == int(r.n) and vs == int(r.v) and links == int(r.links) and absf(sum - r.sum) < r.sum * 1e-5
		if not ok: bad += 1
		print("%-12s %2d осколков, вершин %d, %.0f мс %s" % [r.id, n, vs, t / 1000.0, "совпало" if ok else "НЕ СОВПАЛО: %s %s %s %f / %f" % [r.n, r.v, r.links, r.sum, sum]])
	print("расхождений: ", bad)
	quit(1 if bad else 0)
