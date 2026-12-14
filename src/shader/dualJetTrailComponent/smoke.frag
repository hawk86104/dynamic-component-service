uniform sampler2D uNoise;
uniform vec3 uSmoke, uCore;
uniform float uSmokeDensity, uTime;
uniform int uTheme;
varying vec2 vUv;
varying float vAge, vSeed;
float field(vec2 p) {
  vec2 uv = p / 128.;
  return dot(texture2D(uNoise, uv).rg, vec2(.53, .13))
    + texture2D(uNoise, uv * 2.16).g * .21
    + texture2D(uNoise, uv * 4.82).r * .095
    + texture2D(uNoise, uv * 10.1).g * .035;
}
void main() {
  float r = length(vUv);
  if (r > 1.) discard;
  vec2 p = vUv * 3.9 + vSeed * 97. + vec2(vAge, uTime * .74);
  float n = field(p + texture2D(uNoise, p / 112.).rg * 1.35);
  float billow = smoothstep(.04, .62, n + .38 - r);
  float life = smoothstep(.014, .21, vAge) * (1. - smoothstep(.56, 1., vAge));
  float opacity = billow * life * (1. - smoothstep(.74, 1., r)) * uSmokeDensity;
  float lit = (1. - vAge) * (.28 + .9 * n);
  vec3 col = mix(uSmoke * (.24 + lit), uCore, pow(min(1., lit), 3.) * (uTheme == 5 ? .14 : .57));
  gl_FragColor = vec4(col, min(.82, opacity * .31));
  #include <colorspace_fragment>
}
