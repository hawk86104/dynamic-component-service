// Expand each strip across the sight line without rotating its longitudinal axis.
uniform float uSpacing, uLength, uWidth;
varying vec2 vFlow;
varying float vSide;
void main() {
  vSide = sign(position.z);
  vec3 origin = vec3(vSide * uSpacing * .5, 0., 0.);
  vec3 eye = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz - origin;
  vec3 across = vec3(eye.z, 0., -eye.x);
  across = length(across) < .0001 ? vec3(1., 0., 0.) : normalize(across);
  vFlow = vec2(position.x, uv.y);
  vec3 p = origin + across * position.x * .185 * uWidth;
  p.y -= uv.y * uLength;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
}
