// three.js authors (MIT), following Simon Wallner and the Preetham daylight model
// https://github.com/mrdoob/three.js/blob/r180/examples/jsm/objects/Sky.js
// http://simonwallner.at/project/atmospheric-scattering/
// See references/LICENSE.three. Adapted to full-screen perspective/orthographic rays.
uniform vec3 uSun;
varying vec3 vRay;

void main() {
    vec3 ray = normalize(vRay);
    float elevation = clamp(uSun.y, -.99, 1.);
    float radiance = 1000. * max(0., 1. - exp((acos(elevation) - 1.611073) / 1.5));
    vec3 betaR = vec3(5.80454,13.5629,30.2659) * 1.75e-6;
    vec3 betaM = vec3(1.83999,2.77980,4.07905) * 1e-6 * .434 * 2. * 6. * .006 * 100.;
    float altitudeCos = clamp(ray.y, 0., 1.);
    float zenith = degrees(acos(altitudeCos));
    float thickness = 1. / (altitudeCos + .15 * pow(93.885 - zenith, -1.253));
    vec3 extinction = exp(-(betaR * 8400. + betaM * 1250.) * thickness);
    float mu = clamp(dot(ray,uSun),-1.,1.);
    float rayleigh = .0596831 * (1. + mu * mu);
    const float g = .8;
    float mie = .07957747 * (1. - g*g) / pow(1. + g*g - 2. * g * mu, 1.5);
    vec3 scatter = radiance * (betaR * rayleigh + betaM * mie) / (betaR + betaM);
    vec3 sunlight = radiance * 19000. * smoothstep(.99994,.99998,mu) * extinction;
    vec3 sky = .032 * (scatter * (1. - extinction) + sunlight);
    // Lower hemisphere behind the board takes the hue of fine suspended silt.
    vec3 horizon = mix(vec3(.80,.372,.122),vec3(.67,.478,.261),smoothstep(.0,.6,elevation));
    gl_FragColor = vec4(mix(horizon,sky,smoothstep(-.51,.08,ray.y)),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
}
