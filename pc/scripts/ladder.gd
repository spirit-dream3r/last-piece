class_name Ladder extends Node
## Ладдер GameHub: отправка результатов. Включается самим игроком, когда он впервые вводит имя.
## Наружу уходят имя, время, предмет и случайный номер игрока.
const SITE := "https://gamehub.krmvgroup.uz"
const HINT := 15.0
var site := SITE; var L: Dictionary; var save: Callable; var _busy := false; var _re := RegEx.create_from_string("^[\\p{L}\\p{N}_ .\\-]{2,16}$")


func setup(s: Dictionary, save_: Callable) -> void:
	if not s.has("lad"): s.lad = {on = false, name = "", id = "", q = {}}
	L = s.lad; save = save_


static func clean(s: String) -> String:
	for c in ["'", "`", "‘", "’"]: s = s.replace(c, "ʻ")
	return RegEx.create_from_string("\\s+").sub(s, " ", true).strip_edges()


func valid(n: String) -> bool:
	return _re.search(n) != null


func join(n: String) -> void:
	L.name = clean(n); L.on = true
	if L.id == "": L.id = Crypto.new().generate_random_bytes(16).hex_encode()
	save.call()


func leave() -> void:
	L.on = false; L.q = {}; save.call()


func entry(id: String, count: int, time: float, hints: int, rot: bool) -> Dictionary:
	return {mode = "p%d" % count, score = snappedf(time + hints * HINT, 0.1), item = id, mark = "pchand" if rot else "pc"}


## Ответ сайта, {bad = true} при отказе или {} без связи. В очереди лежит лучший неотправленный результат на каждое число осколков
func push(e: Dictionary) -> Dictionary:
	if not L.on: return {}
	if not L.q.has(e.mode) or e.score < L.q[e.mode].score: L.q[e.mode] = e
	save.call(); return (await flush()).get(e.mode, {})


func flush() -> Dictionary:
	while _busy: await get_tree().process_frame
	_busy = true; var out := {}
	while L.on and not L.q.is_empty():
		var m: String = L.q.keys()[0]; var r: Dictionary = L.q[m]; var a := await _send(r)
		if a[0] == 200: out[m] = a[1]
		elif a[0] == 400: out[m] = {bad = true}
		else: break
		if L.q.get(m) == r: L.q.erase(m)
		save.call()
	_busy = false; return out


func _send(r: Dictionary) -> Array:
	var h := HTTPRequest.new(); h.timeout = 9; add_child(h); var b := {player = L.id, name = L.name}; b.merge(r); var res := [0, {}]
	if h.request(site + "/ladder/last-piece", ["Content-Type: application/json"], HTTPClient.METHOD_POST, JSON.stringify(b)) == OK:
		var a: Array = await h.request_completed
		if a[0] == HTTPRequest.RESULT_SUCCESS:
			var j: Variant = JSON.parse_string((a[3] as PackedByteArray).get_string_from_utf8()); res = [a[1], j if j is Dictionary else {}]
	h.queue_free(); return res
