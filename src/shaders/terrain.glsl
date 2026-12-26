// Ian McEwan, Ashima Arts (MIT), 2D simplex, adapted for wind-cut ridges
// https://github.com/ashima/webgl-noise/blob/master/src/noise2D.glsl
// Copyright (C) 2011 Ashima Arts. See references/LICENSE.noise
vec3 permute289(vec3 x) {
    return mod(((x * 34.0) + 10.0) * x, 289.0);
}

float simplex2(vec2 v) {
    const vec4 C = vec4(0.211324865405187, 0.366025403784439,
                       -0.577350269189626, 0.024390243902439);
    vec2 i = floor(v + dot(v, C.yy));
    vec2 x0 = v - i + dot(i, C.xx);
    vec2 i1 = x0.x > x0.y ? vec2(1., 0.) : vec2(0., 1.);
    vec4 x12 = x0.xyxy + C.xxzz;
    x12.xy -= i1;
    i = mod(i, 289.);
    vec3 p = permute289(permute289(i.y + vec3(0., i1.y, 1.))
                             + i.x + vec3(0., i1.x, 1.));
    vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw,x12.zw)), 0.);
    m *= m;
    m *= m;
    vec3 x = 2. * fract(p * C.www) - 1.;
    vec3 h = abs(x) - .5;
    vec3 a = x - floor(x + .5);
    m *= 1.792842914 - .853734721 * (a*a + h*h);
    vec3 g;
    g.x = a.x * x0.x + h.x * x0.y;
    g.yz = a.yz * x12.xz + h.yz * x12.yw;
    return 130. * dot(m, g);
}

// Soil colours arrive linear, from the biome and elevation mesh.
vec3 floodplain(vec3 base, vec3 p, float water, float slope) {
    vec2 ground = p.xz + vec2(p.y * .39, -.23 * p.y);
    vec2 wind = mat2(.84,.54,-.54,.84) * ground;
    float plateau = simplex2(ground * .69);
    vec3 stubble = texture2D(uGrain, ground * .042).rgb - .5;
    vec3 clods = texture2D(uGrain, wind * .137).rgb - .5;
    float grit = texture2D(uGrain, ground * .408).r - .5;
    float blotch = plateau * .42 + stubble.g * .48 + clods.g * .26;
    float rocky = smoothstep(.26, .96, p.y + slope * .83 + blotch * .21);
    float damp = smoothstep(.05, .75, water + blotch * .6);
    float dry = (1. - damp) * (1. - rocky);

    // Long asymmetric windward slopes, narrow leeward fluting.
    float ridge = 1. - abs(simplex2(wind * vec2(.50, 2.7) + plateau * .35));
    float dunes = ridge * ridge - .43;
    float lee = sin(wind.y * 64. + plateau * 6. + stubble.r);
    vec3 sand = base * (1. + dry * (.18 * dunes + .039 * lee));
    vec3 grass = mix(sand, vec3(.165,.237,.046), .34 * damp);
    // Small pale shelly shelves at the low water mark.
    float shelf = 1. - smoothstep(.015,.094, p.y + .025 * blotch);
    grass = mix(grass, vec3(.58,.416,.185), shelf * damp * .48);
    vec3 stone = mix(base, vec3(.239,.155,.102), .38);
    vec3 soil = mix(grass, stone, rocky);
    soil *= 1. + blotch * (.27 + .24 * damp) + .19 * clods.b + .17 * grit;
    return soil + max(stubble.r - .22, 0.) * vec3(.105,.073,.029);
}
