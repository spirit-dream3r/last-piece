// Прозрачный силуэт: «образец» поверх всего: место подсказки
shader_type spatial;
render_mode unshaded, depth_draw_never, shadows_disabled, blend_mix, depth_test_disabled;
uniform float k = 0.5;
uniform vec3 tint : source_color = vec3(1.0, 0.85, 0.63);
void fragment() {
	float f = pow(1.0 - abs(dot(normalize(NORMAL), normalize(VIEW))), 1.6);
	ALBEDO = tint; ALPHA = clamp((0.30 + 0.70 * f) * k, 0.0, 1.0);
}
