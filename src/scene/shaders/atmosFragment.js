export default `
uniform vec3 sunDirection;
varying vec3 vNormalView;
varying vec3 vNormalWorld;

void main(){
    float intensity = pow(0.9 - vNormalView.z, 2.0);
    float day = smoothstep(-0.35, 0.4, dot(normalize(vNormalWorld), sunDirection));
    gl_FragColor = vec4(0.3, 0.6, 1.0, 1.0) * intensity * mix(0.12, 1.1, day);
}
`
