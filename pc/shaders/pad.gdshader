// Плетёная подложка на гончарном круге
shader_type spatial;
uniform vec3 tint : source_color = vec3(0.85, 0.64, 0.42);
varying vec2 q;
float stitch(vec2 p) {
	float r = length(p) * 256.0, ring = floor(r / 9.0), rr = ring * 9.0 + 4.5, n = floor(rr * 0.55) + 4.0;
	float a = fract(atan(p.y, p.x) / 6.2831853 * n + ring * 0.37 + (r - rr) * 0.035) - 0.5;
	return smoothstep(1.0, 0.25, length(vec2((r - rr) / 5.4, a / 0.56)));
}
void vertex() { q = VERTEX.xz / 1.28; }
void fragment() {
	float h = stitch(q), e = 0.0022;
	float id = fract(sin(floor(length(q) * 28.4) * 91.7 + floor(atan(q.y, q.x) * 21.0)) * 4375.5);
	ALBEDO = tint * mix(0.62, 0.88 + 0.12 * id, h); ROUGHNESS = 0.95;
	vec2 g = vec2(stitch(q + vec2(e, 0.0)) - stitch(q - vec2(e, 0.0)), stitch(q + vec2(0.0, e)) - stitch(q - vec2(0.0, e)));
	NORMAL = normalize((VIEW_MATRIX * MODEL_MATRIX * vec4(normalize(vec3(-g.x * 0.35, 1.0, -g.y * 0.35)), 0.0)).xyz);
}
