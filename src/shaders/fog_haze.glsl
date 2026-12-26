// Height falloff adapted from Godot Engine contributors, Juan Linietsky &
// Ariel Manzur (MIT). See references/LICENSE.godot
// https://github.com/godotengine/godot/blob/4.4/servers/rendering/renderer_rd/shaders/forward_clustered/scene_forward_clustered.glsl
// Airlight in linear radiance, before the Three.js ACES transformation.
uniform vec3 uFocus;
uniform vec3 uSun;
uniform float uClock;
uniform sampler2D uGrain;

vec3 aerial(vec3 light, vec3 pos, float moisture) {
    vec3 delta = pos - uFocus;
    // Measure the extra optical path from the focus plane. An orthographic
    // camera may sit far above the board at every zoom.
    float beyond = max(0., -(viewMatrix * vec4(delta, 0.)).z);
    float depth = beyond + .16 * length(delta.xz);
    float hot = sin(pos.x * 10. + uClock * .48 + sin(pos.z * 15. + uClock));
    float dust = .36 * smoothstep(2., 16., depth + hot * .24);
    float vapor = 1. - exp(min(0., (pos.y - .39) * 2.4));
    float puff = texture2D(uGrain, pos.xz * .006 + vec2(uClock * .00049,0.)).r;
    float mist = moisture * vapor * (.021 + puff * .126) * smoothstep(.1, 5., depth);
    vec3 sky = mix(vec3(1.08,.56,.22),vec3(.86,.77,.59),smoothstep(.1,.7,uSun.y));
    return mix(light, mix(sky,vec3(.57,.736,.74),moisture * .69), max(dust, mist));
}
