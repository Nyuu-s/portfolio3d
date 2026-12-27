export default `
varying vec3 vColor;

void main(){
    // Round points with a soft edge
    float distanceToCenter = distance(gl_PointCoord, vec2(0.5));
    float opacity = 1.0 / (1.0 + exp(16.0 * (distanceToCenter - 0.25)));
    gl_FragColor = vec4(vColor, opacity);

    #include <tonemapping_fragment>
    #include <colorspace_fragment>
}
`
