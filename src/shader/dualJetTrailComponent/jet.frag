uniform vec3 uCore, uBeam, uSpark;
uniform float uTime, uIntensity, uTurbulence;
uniform int uTheme;
uniform sampler2D uNoise;
varying vec2 vFlow;
varying float vSide;

float noise(vec2 p) { return texture2D(uNoise, p / 128.).r; }
float gaussian(float x) { return exp(-x*x); }
void main() {
  float y = vFlow.y;
  float t = uTime + 7.1 * vSide;
  float flow = y * 10. - t * 6.;
  float wave = sin(flow * 1.6) * .3 + noise(vec2(flow, t)) - .5;
  float x = vFlow.x - wave * y * uTurbulence;
  float strand = noise(vec2(x * 11., flow * .86));
  float fine = noise(vec2(x * 32., flow * 2.));
  float flicker = .93 + .1 * sin(28. * t + y * 12.);
  float end = 1. - smoothstep(.26, .68 + .16 * strand, y);
  float radius = .77 + .32 * y + .1 * wave;
  float core = gaussian(x / radius) * (1. - smoothstep(.035, .55 + .19 * strand, y));
  float halo = gaussian(x * .49) * (1. - smoothstep(.0, .73, y));
  float threads = pow(strand * .67 + fine * .33, 3.) * gaussian(x * .87) * end;
  vec3 tint = uBeam;
  vec3 accent = vec3(0.);
  if (uTheme == 1) {
    // Multi-scale displacement breaks the arc into angular segments.
    float bolt = noise(vec2(y * 19., floor(t * 14.))) - .5;
    bolt += .43 * (noise(vec2(y * 85., floor(t * 14.))) - .5);
    accent = uSpark * gaussian((x - bolt * 1.65) * 18.) * 1.4;
  } else if (uTheme == 2) {
    float silk = sin(flow * 1.15 + x);
    tint = mix(uBeam, uSpark, silk * .5 + .5);
    accent = tint * (gaussian((x - silk) * 4.) + gaussian((x + silk) * 6.));
  } else if (uTheme == 3) {
    accent = uBeam * gaussian((abs(x) - .72) * 7.) * (.55 + .4 * sin(flow));
  } else if (uTheme == 4) {
    float ring = fract(flow * .57 - .03 * x*x) - .5;
    accent = uSpark * gaussian(14. * ring) * gaussian(x * .63);
  } else if (uTheme == 5) {
    tint = mix(uCore, uBeam, smoothstep(.05, .38, y));
    core *= 1. - smoothstep(.06, .43, y);
    accent = uBeam * gaussian(x * 2.8);
  } else {
    accent = uSpark * gaussian((x - wave) * 3.) * .27;
  }
  vec3 light = uCore * (1.7 * core + 1.3 * gaussian(x) * exp(-y * 34.));
  light += tint * (halo * .105 + threads * 2.4) + accent * end;
  // Soft-limit emission to preserve the hue in the falloff over dark backgrounds.
  light = 1. - exp(-light * uIntensity * flicker);
  gl_FragColor = vec4(light, 1. - smoothstep(2., 4., abs(vFlow.x)));
  #include <colorspace_fragment>
}
