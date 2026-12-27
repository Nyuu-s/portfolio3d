export default `
uniform float time;
attribute float size;
varying vec3 vColor;

void main(){
    vColor = color;
    vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
    // Smaller when far away, and all of them get bigger and smaller slowly
    gl_PointSize = size * (30.0 / -viewPosition.z) * (3.0 + sin(time + 100.0));
    gl_Position = projectionMatrix * viewPosition;
}
`
