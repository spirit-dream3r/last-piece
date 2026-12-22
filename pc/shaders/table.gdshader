// Стол: тон из текстуры красится в выбранный цвет, рельеф из карты нормалей
shader_type spatial;
uniform sampler2D tone : repeat_enable, filter_linear_mipmap_anisotropic;
uniform sampler2D bump : repeat_enable, filter_linear_mipmap_anisotropic;
uniform vec3 ca = vec3(0.1);
uniform vec3 cb = vec3(0.6);
uniform float scale = 0.2;
varying vec3 wp; varying vec3 wn;
void vertex() { wp = VERTEX; wn = NORMAL; }
void fragment() {
	vec2 uv = vec2(wp.x, -wp.z) * scale;
	vec2 t = texture(tone, uv).rg;
	ALBEDO = t.r < 0.5 ? mix(ca * 0.55, ca, t.r * 2.0) : mix(ca, cb, t.r * 2.0 - 1.0);
	ROUGHNESS = t.g; SPECULAR = 0.5;
	vec3 m = texture(bump, uv).xyz * 2.0 - 1.0;
	float up = smoothstep(0.6, 0.95, normalize(wn).y);
	vec3 n = normalize(mix(normalize(wn), normalize(vec3(m.x, m.z, -m.y)), up));
	NORMAL = normalize((VIEW_MATRIX * MODEL_MATRIX * vec4(n, 0.0)).xyz);
}
