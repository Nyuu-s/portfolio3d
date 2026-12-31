// Shared by the earth, its clouds and its atmosphere
export default `
varying vec2 vUv;
varying vec3 vNormalView;  // z: 1 in the middle of the earth, 0 on its edge
varying vec3 vNormalWorld; // to compare with the direction of the sun

void main(){
    vUv = uv;
    vNormalView = normalize(normalMatrix * normal);
    vNormalWorld = mat3(modelMatrix) * normal;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`
