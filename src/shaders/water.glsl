// three.js authors (MIT), Water.js, after Slayvin, Lee Stemkoski and Jonas Wagner
// https://github.com/mrdoob/three.js/blob/r180/examples/jsm/objects/Water.js
// https://29a.ch/slides/2012/webglwater/
// Adapted Schlick reflectance and sun lobes. Sky reflection replaces mirror pass.
// See references/LICENSE.three.
#include <common>
#include <packing>
#include <bsdfs>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>

varying vec3 vGround;
varying vec2 vStream;
#ifdef STREAM
varying float vRiverAlpha;
#endif

void main() {
    float t = uClock;
    vec2 pos = vGround.xz;
    #ifdef STREAM
        float coast = min(vStream.x, 1. - vStream.x) * 2.;
        vec2 flow = vec2(vStream.x * .49, vStream.y - .18*t);
        float depth = smoothstep(.0, .81, coast);
        vec3 shallows = vec3(.086,.491,.367);
        vec3 bed = vec3(.008,.164,.178);
    #else
        float coast = vStream.x;
        vec2 flow = pos + vec2(.028,-.052) * t;
        float depth = smoothstep(.0, 2.4, coast);
        vec3 shallows = vec3(.075,.49,.405);
        vec3 bed = vec3(.012,.112,.182);
    #endif
    vec3 roll = texture2D(uGrain, flow * vec2(.033,.011)).rgb - .5;
    vec3 ripple = texture2D(uGrain, flow * vec2(.129,.045) + .004 * roll.xy).rgb - .5;
    vec3 wind = texture2D(uGrain, pos * vec2(.042,.121) + vec2(t*.002,t*.006)).rgb - .5;
    vec2 deviation = roll.xy*.34 + ripple.xy*.48 + wind.xy*.55;
    deviation.y += .052 * cos(flow.y*22. + 2. * roll.x + t*.43);
    vec3 n = normalize(vec3(deviation.x,1.,deviation.y));
    vec3 eye = isOrthographic ? vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2])
                              : normalize(cameraPosition - vGround);
    float angle = clamp(dot(eye,n), 0.,1.);
    float fresnel = .028 + .972 * pow(1. - angle,5.);
    vec3 reflected = reflect(-eye, n);
    vec3 skySample = mix(vec3(1.13,.806,.49),vec3(.199,.519,.877),smoothstep(.0,.8,reflected.y));
    float alignment = max(dot(uSun,reflected),0.);
    float spec = pow(alignment,64.) * 2.2 + pow(alignment,224.) * 6.;
    vec3 body = mix(shallows,bed,depth);
    vec3 water = mix(body * (1. + roll.y*.42 + ripple.g*.51 + wind.z*.48), skySample, fresnel);
    float foamWidth = .06 + .05 * sin(t * 1.7 + roll.x * 4.) + ripple.z * .14;
    float edge = 1. - smoothstep(foamWidth, foamWidth+.083,coast);
    float fleck = smoothstep(.37,.67, wind.x*.84 + ripple.x*.87 + roll.x*.42);
    water = mix(water,vec3(.65,1.,.824), clamp(edge * .84 + fleck * .57,0.,1.));
    water += vec3(1.,.92,.72) * spec;
    water *= .55 + .45 * getShadowMask();
    gl_FragColor = vec4(aerial(water,vGround,1.),1.);
    #ifdef STREAM
        if (vRiverAlpha < .001) discard;
        gl_FragColor.a = vRiverAlpha;
    #endif
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
}
