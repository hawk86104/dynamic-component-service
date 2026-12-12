uniform vec3 uSmoke, uBeam;
uniform float uTime, uIntensity, uSpacing;
varying vec2 vDeck;
void main() {
  vec2 p = vDeck;
  vec2 grid = p * 1.52;
  vec2 d = abs(fract(grid + .5) - .5) / max(fwidth(grid), vec2(.001));
  float lines = 1. - smoothstep(.0, 1.15, min(d.x, d.y));
  vec2 q = vec2(abs(p.x) - .5 * uSpacing, p.y);
  float reflection = exp(-dot(q, q) * 1.6) * (.56 + .05 * sin(13. * uTime));
  float fade = 1. - smoothstep(1., 3.1, length(p));
  vec3 color = mix(uSmoke, uBeam, .35) * (.022 + .21 * lines + reflection) * uIntensity;
  gl_FragColor = vec4(color + vec3(.005, .006, .01), fade);
  #include <colorspace_fragment>
}
