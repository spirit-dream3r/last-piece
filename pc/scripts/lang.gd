class_name Lang
## Языковые пакеты: те же файлы, что в телефонной версии, плюс строки только для ПК (их добавляет tools/pc-gen.mjs)
static var packs := {}
static var cur := {}


static func load_all() -> void:
	for f in DirAccess.get_files_at("res://lang"):
		if f.ends_with(".json"):
			var p: Dictionary = JSON.parse_string(FileAccess.get_file_as_string("res://lang/" + f))
			packs[p.code] = p


## Русский, английский, потом остальные по коду
static func list() -> Array:
	var a := packs.keys(); a.sort_custom(func(x: String, y: String) -> bool: return _ord(x) < _ord(y)); return a


static func _ord(c: String) -> String:
	return {"ru": "0", "en": "1"}.get(c, c)


static func use(code: String) -> void:
	if not packs.has(code):
		code = OS.get_locale_language()
	cur = packs.get(code, packs.en)


static func t(k: String, v := {}) -> String:
	var s: Variant = cur.strings.get(k, packs.en.strings.get(k, k))
	if s is Dictionary:
		s = s.get(_rule(cur.code, int(v.get("n", 0))), s.other)
	return (s as String).format(v)


static func _rule(code: String, n: int) -> String:
	if code in ["ru", "uk", "be"]:
		var a := n % 10; var b := n % 100
		return "one" if a == 1 and b != 11 else "few" if a in [2, 3, 4] and not b in [12, 13, 14] else "many"
	return "one" if n == 1 else "other"


static func clock(s: float) -> String:
	return "%d:%02d" % [int(s) / 60, int(s) % 60]
