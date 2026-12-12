attribute vec4 seed;
uniform float uSpacing, uTime, uLength, uSpread, uWidth, uTurbulence, uParticleSize;
varying vec2 vUv;
varying float vAge, vSeed;
void main() {
  float side = seed.x >= .5 ? 1. : -1.;
  float phase = seed.z * 6.283185;
  float time = uTime * (.73 + .49 * seed.y);
  #ifdef SMOKE
    float age = fract(seed.w + time * .53);
    float radius = .16 * uWidth + uSpread * age * (.52 + .48 * seed.y);
    float drift = age * uSpread * .61;
    float travel = age * .94;
  #else
    float age = fract(seed.w + time * .8);
    float radius = (.055 + fract(seed.x * 2.) * .085) * uParticleSize * (.85 + .15 * sin(12. * time));
    float drift = (.08 * uWidth + age * .66 * uSpread) * sqrt(seed.y);
    float travel = age * (.56 + .37 * seed.y);
  #endif
  float swirl = phase + uTurbulence * (age * 3. + .6 * sin(time * 3. + phase));
  vec3 p = vec3(side * uSpacing * .5, -travel * uLength, 0.);
  p.xz += vec2(cos(swirl), sin(swirl)) * drift;
  p.xz += age * uTurbulence * vec2(.14 * sin(phase + 10. * age), .12 * cos(phase + 7. * age));
  vec4 view = modelViewMatrix * vec4(p, 1.);
  float scale = length(modelViewMatrix[0].xyz);
  view.xy += position.xy * radius * scale;
  gl_Position = projectionMatrix * view;
  vUv = position.xy;
  vAge = age;
  vSeed = seed.z;
}
