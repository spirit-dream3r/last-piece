// Плитка поверхности в настройке стола
shader_type canvas_item;
uniform sampler2D tone : repeat_enable, filter_linear_mipmap; uniform sampler2D bump : repeat_enable, filter_linear_mipmap;
uniform vec3 ca = vec3(0.2); uniform vec3 cb = vec3(0.8); uniform float zoom = 0.25; uniform float sel = 0.0;
void fragment() {
	vec2 uv = UV * zoom; float k = texture(tone, uv).r, l = 1.0 + (texture(bump, uv).r - 0.5) * 0.9;
	vec3 c = mix(ca, cb, k) * l; vec2 q = abs(UV - 0.5) * 64.0 - (32.0 - 14.0 - 3.5); float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 14.0;
	float w = fwidth(d); vec4 o = vec4(c, 1.0 - smoothstep(-w, w, d)); float ring = (1.0 - smoothstep(1.2, 1.2 + w, abs(d - 2.0))) * sel; COLOR = mix(o, vec4(0.929, 0.663, 0.325, 1.0), ring);
}
