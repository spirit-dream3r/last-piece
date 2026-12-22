// Пылинки, искры, пар и сияние свечи: мягкие точки лицом к камере
shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, shadows_disabled, cull_disabled;
uniform vec3 inner = vec3(1.0, 0.75, 0.43); uniform vec3 outer = vec3(1.0, 0.45, 0.12); uniform float power = 1.0;
void vertex() {
	float s = length(MODEL_MATRIX[0].xyz);
	MODELVIEW_MATRIX = VIEW_MATRIX * mat4(INV_VIEW_MATRIX[0] * s, INV_VIEW_MATRIX[1] * s, INV_VIEW_MATRIX[2] * s, MODEL_MATRIX[3]);
}
void fragment() {
	float r = length(UV - 0.5) * 2.0, a = smoothstep(1.0, 0.0, r); a *= a;
	ALBEDO = mix(outer, inner, a) * a * power * COLOR.a; ALPHA = 1.0;
}
