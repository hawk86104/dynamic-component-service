varying vec2 vDeck;
void main() {
  vDeck = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
}
