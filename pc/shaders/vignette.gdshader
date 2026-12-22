shader_type canvas_item;
void fragment() { vec2 p = (UV - vec2(0.46, 0.46)) / vec2(0.95, 0.80); COLOR = vec4(0.149, 0.063, 0.039, 0.5 * smoothstep(0.55, 1.0, length(p))); }
