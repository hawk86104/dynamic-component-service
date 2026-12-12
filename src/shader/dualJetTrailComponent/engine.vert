attribute float bell;
uniform float uSpacing;
varying vec3 vNormal, vColor, vLocal;
void main() {
  vec3 p = position;
  if (bell == 0.) p.x *= (uSpacing + .61) / 1.23;
  else p.x += bell * (uSpacing - .62) * .5;
  vNormal = normalMatrix * normal;
  vColor = color;
  vLocal = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
}
