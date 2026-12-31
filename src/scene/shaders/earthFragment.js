export default `
uniform sampler2D dayTexture;
uniform sampler2D nightTexture;
uniform vec3 sunDirection;
varying vec2 vUv;
varying vec3 vNormalView;
varying vec3 vNormalWorld;

void main(){
    // 1 in front of the sun, 0 where it is on the horizon, -1 at midnight
    float sunHeight = dot(normalize(vNormalWorld), sunDirection);
    float day = smoothstep(-0.12, 0.25, sunHeight);

    vec3 dayColor = texture2D(dayTexture, vUv).rgb * (0.55 + 0.75 * max(sunHeight, 0.0));
    vec3 nightColor = texture2D(nightTexture, vUv).rgb * 0.9;
    vec3 color = mix(nightColor, dayColor, day);

    // Sunrise and sunset
    float dusk = smoothstep(-0.12, 0.02, sunHeight) * (1.0 - smoothstep(0.02, 0.18, sunHeight));
    color += vec3(0.18, 0.08, 0.02) * dusk;

    // Blue air, thicker on the edge
    float air = 1.05 - vNormalView.z;
    color += vec3(0.3, 0.6, 1.0) * air * mix(0.15, 0.9, day);

    gl_FragColor = vec4(color, 1.0);
}
`
