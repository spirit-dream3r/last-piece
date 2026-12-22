// Размытая комната с гирляндой за столом
shader_type spatial;
render_mode unshaded, cull_disabled, shadows_disabled, fog_disabled;
uniform vec3 a : source_color; uniform vec3 b : source_color; uniform vec3 k : source_color; uniform float bi = 1.0;
varying vec3 d;
float h(float n) { return fract(sin(n * 91.7) * 4375.5); }
void vertex() { d = VERTEX; }
void fragment() {
	vec3 n = normalize(d); float az = atan(n.x, -n.z), el = n.y;
	vec3 c = mix(b, a, smoothstep(-0.75, 0.1, el)); c += a * 0.35 * exp(-pow(length(vec2(az + 0.35, el + 0.12)) * 2.2, 2.0));
	float g = 0.0;
	for (int i = 0; i < 46; i++) {
		float f = float(i), x = (f - 22.5) * 0.064 + h(f) * 0.05, y = -0.17 - 0.075 * cos((f - 22.5) * 0.42) - 0.045 * h(f + 7.0) - (mod(f, 3.0) < 0.5 ? 0.10 : 0.0);
		float r = 0.021 + 0.017 * h(f + 3.0), l = length(vec2(az - x, el - y)), ds = smoothstep(r, r - 0.006, l) * (0.55 + 0.45 * smoothstep(r * 0.55, r, l));
		g += ds * (0.35 + 0.65 * h(f + 11.0)) * (0.85 + 0.15 * sin(TIME * (0.6 + h(f)) + f * 4.0)) + 0.10 * exp(-l * l * 160.0);
	}
	ALBEDO = c + k * g * bi * 0.55;
}
