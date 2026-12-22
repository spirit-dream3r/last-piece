// Отражения и общий свет: тёплая комната, окно или лампа и свет от стола снизу. На экране само небо не видно
shader_type sky;
uniform vec3 base : source_color; uniform float base_k = 0.5;
uniform vec3 key_c : source_color; uniform float key_i = 5.0; uniform vec3 key_p = vec3(-3.6, 7.4, 3.4);
uniform vec3 strip_c : source_color; uniform float strip_i = 1.5;
uniform vec3 floor_c : source_color; uniform float floor_k = 0.3;
uniform vec3 hemi_up = vec3(0.0); uniform vec3 hemi_dn = vec3(0.0);
float card(vec3 d, vec3 c, vec2 hs) {
	float q = dot(d, c); if (q <= 0.0) return 0.0;
	vec3 n = normalize(c), p = d * dot(c, c) / q - c, rx = normalize(cross(vec3(0.0, 1.0, 0.0), n)), uy = cross(n, rx);
	vec2 e = abs(vec2(dot(p, rx), dot(p, uy))) - hs; return smoothstep(0.15, -0.15, max(e.x, e.y));
}
void sky() {
	vec3 d = EYEDIR, c = base * base_k;
	if (d.y < -0.12) c = floor_c * floor_k;
	c = mix(c, key_c * key_i, card(d, key_p * vec3(1.2, 1.1, 1.2), vec2(2.5)));
	c = mix(c, key_c * key_i * 0.35, card(d, vec3(8.0, 4.0, 2.0), vec2(1.5, 3.0)));
	c = mix(c, strip_c * strip_i, card(d, vec3(0.0, 3.0, -10.0), vec2(6.0, 0.6)));
	COLOR = c + mix(hemi_dn, hemi_up, smoothstep(-0.6, 0.6, d.y));
}
