uniform vec3 uBeam, uCore;
uniform float uIntensity;
varying vec3 vNormal, vColor, vLocal;
void main() {
  vec3 n = normalize(vNormal);
  float rim = pow(1. - abs(n.z), 3.);
  float stripe = pow(abs(dot(n, normalize(vec3(.8, .32, .48)))), 14.);
  float brush = .96 + .04 * sin(vLocal.y * 710.);
  float shine = .3 + .33 * n.y + .28 * abs(n.x) + .24 * vLocal.y;
  vec3 metal = vColor * brush * max(.07, shine) + (rim * .35 + stripe * .86);
  metal += uBeam * uIntensity * exp(-5. * max(vLocal.y, 0.)) * .65;
  gl_FragColor = vec4(vColor.r > .98 ? mix(uCore, uBeam, .4) * uIntensity : metal, 1.);
  #include <colorspace_fragment>
}
