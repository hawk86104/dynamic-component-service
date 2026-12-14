uniform vec3 uSpark;
uniform int uTheme;
uniform float uTime, uIntensity;
varying vec2 vUv;
varying float vAge, vSeed;
float ink(float d) {
  float aa = max(.018, fwidth(d) * .62);
  return 1. - smoothstep(-aa, aa, d);
}
void main() {
  vec2 p = vUv;
  float r = length(p);
  float life = smoothstep(.02, .22, vAge) * (1. - smoothstep(.67, 1., vAge));
  vec3 color = uSpark;
  float a;
  if (uTheme == 0 || vSeed < .16) {
    float crossRay = min(abs(p.x), abs(p.y));
    a = exp(-r*r*24.) + exp(-crossRay*18.) * (1. - smoothstep(.05, .94, r));
    color = mix(color, vec3(1.), .7 * a);
  } else if (uTheme == 1) {
    a = ink(abs(r - .64) - .055) + .12 * ink(r - .6);
    a += ink(length(p - vec2(-.24, .35)) - .12);
  } else if (uTheme == 3) {
    float d = abs(p.x) + abs(p.y);
    a = ink(abs(d - .65) - .105) + .43 * ink(d - .51);
  } else if (uTheme == 5 && vSeed > .52) {
    p.y -= abs(p.x) * .18 * sin(uTime * 18. + vSeed * 69.);
    float x = abs(p.x);
    float upper = .29 - .43 * x*x + .14 * smoothstep(.08, .18, x) * (1. - smoothstep(.18, .26, x));
    float lower = -.36 + .34 * x + .14 * abs(sin(11. * x));
    float d = max(max(p.y - upper, lower - p.y), x - .9);
    color = mix(vec3(.014, .022, .009), uSpark, smoothstep(-.13, .02, d));
    a = ink(d - .05);
  } else {
    p.y += .16 - .72 * sqrt(abs(p.x));
    float d = length(p * vec2(1.06, 1.18)) - .61;
    a = ink(abs(d) - .074) + .14 * ink(d + .09);
  }
  gl_FragColor = vec4(color * uIntensity, clamp(a, 0., 1.) * life);
  #include <colorspace_fragment>
}
