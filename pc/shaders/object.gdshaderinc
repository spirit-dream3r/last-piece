// Общая часть материала предметов: роспись, глина на сколе, золото в швах, подсветка
uniform vec3 clay = vec3(0.7);
void fragment() {
	vec3 n = normalize(vRN);
	vec3 pc = vec3(0.8), pe = vec3(0.0);
	float pr = 0.3;
	paint(vR, n, step(0.5, vI.z), pc, pr, pe);
	float ck = smoothstep(0.42, 0.6, vI.x);
	vec3 cl = clay * (0.84 + 0.26 * ns(vR * 26.0)) * (0.93 + 0.14 * ns(vR * 70.0));
	pc = mix(pc, cl, ck); pr = mix(pr, 0.92, ck); pe *= 1.0 - ck;
	float gw = 0.016 + 0.007 * ns(vR * 9.0), gd = gold * (1.0 - smoothstep(gw, gw + 0.006, vI.y));
	pc = mix(pc, vec3(0.93, 0.55, 0.17), gd); pr = mix(pr, 0.24, gd);
	ALBEDO = pc; ROUGHNESS = pr; METALLIC = gd * 0.85; SPECULAR = 0.5;
	float rim = pow(1.0 - abs(dot(normalize(NORMAL), normalize(VIEW))), 2.5);
	EMISSION = pe + vec3(0.5, 0.24, 0.05) * gd * 0.35 + vec3(1.0, 0.55, 0.18) * hi * (0.10 + 0.9 * rim);
}
