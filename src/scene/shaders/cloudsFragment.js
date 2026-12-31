export default `
uniform sampler2D cloudsTexture;
uniform vec3 sunDirection;
varying vec2 vUv;
varying vec3 vNormalWorld;

void main(){
    float sunHeight = dot(normalize(vNormalWorld), sunDirection);
    float light = smoothstep(-0.15, 0.4, sunHeight);
    vec3 color = mix(vec3(1.0, 0.7, 0.5), vec3(1.0), smoothstep(0.0, 0.3, sunHeight));
    // At night we only guess them
    gl_FragColor = vec4(color * light, texture2D(cloudsTexture, vUv).r * mix(0.25, 0.75, light));
}
`
