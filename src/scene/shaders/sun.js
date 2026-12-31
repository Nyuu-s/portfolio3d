export const sunVertex = `
varying vec2 vPosition;

void main(){
    vPosition = uv * 2.0 - 1.0;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

// A white disc in a warm light that fades until the edge of the square
export const sunFragment = `
varying vec2 vPosition;

void main(){
    float distance = length(vPosition);
    float disc = 1.0 - smoothstep(0.085, 0.1, distance);
    float glow = 0.05 / (distance * distance + 0.05) * pow(max(1.0 - distance, 0.0), 2.0);
    vec3 color = vec3(1.0, 0.95, 0.85) * disc + vec3(1.0, 0.62, 0.28) * glow;
    gl_FragColor = vec4(color, 1.0);
}
`
