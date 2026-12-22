class_name Sound extends Node
## Звуки записаны из телефонной версии (tools/pc-audio.mjs)
const CLINK_R := [0.25, 0.35, 0.45, 0.55, 0.3, 0.7]
var _pool: Array[AudioStreamPlayer] = []; var _music: Array[AudioStreamPlayer] = []; var _next := 0; var _last := 0; var sound := true; var _want := 0.0; var _vol := 0.0


func _ready() -> void:
	for i in 14: var p := AudioStreamPlayer.new(); add_child(p); _pool.append(p)
	for f: String in ["music", "crackle"]: var p := AudioStreamPlayer.new(); var s: AudioStreamOggVorbis = load("res://audio/%s.ogg" % f); s.loop = true; p.stream = s; p.volume_db = -60; add_child(p); _music.append(p); p.play()


func set_on(snd: bool, mus: bool) -> void:
	sound = snd; _want = 1.0 if mus else 0.0


func _process(dt: float) -> void:
	_vol = move_toward(_vol, _want, dt / 0.8)
	for p in _music: p.volume_db = linear_to_db(maxf(0.0001, _vol * (1.4 if p == _music[0] else 1.0)))


func play(n: String, vol := 1.0, pitch := 1.0) -> void:
	if not sound: return
	var p := _pool[_next]; _next = (_next + 1) % _pool.size(); p.stream = load("res://audio/%s.wav" % n); p.volume_db = linear_to_db(maxf(0.001, vol)); p.pitch_scale = pitch; p.play()


func clink(v: float, r: float) -> void:
	var now := Time.get_ticks_msec()
	if now - _last < 22: return
	_last = now; var a := range(6); a.sort_custom(func(x: int, y: int) -> bool: return absf(CLINK_R[x] - r) < absf(CLINK_R[y] - r)); play("clink%d" % a[randi() % 3], v * 1.3, randf_range(0.88, 1.14))


func crash() -> void:
	play("crash%d" % (randi() % 3))
