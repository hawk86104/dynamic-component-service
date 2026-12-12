uniform vec3 uCore, uBeam;
uniform float uTime, uIntensity;
varying vec2 vUv;
void main() {
  float r = dot(vUv, vUv);
  float streak = exp(-vUv.y * vUv.y * 110. - r * .34);
  float pulse = .93 + .07 * sin(31. * uTime);
  vec3 light = uBeam * (.17 * exp(-r * .59) + .3 * streak) + uCore * exp(-r * 2.1);
  gl_FragColor = vec4(light * uIntensity * pulse, 1. - smoothstep(9., 16., r));
  #include <colorspace_fragment>
}
