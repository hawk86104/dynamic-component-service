uniform float uSpacing, uWidth;
varying vec2 vUv;
void main() {
  vec4 view = modelViewMatrix * vec4(sign(position.z) * uSpacing * .5, -.035, 0., 1.);
  view.xy += position.xy * .17 * uWidth * length(modelViewMatrix[0].xyz);
  vUv = position.xy;
  gl_Position = projectionMatrix * view;
}
