export const cardVertex = `
varying vec2 vUv;

void main(){
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

// A hologram: the picture is on top, in blue light, and takes its real colors under the mouse.
// The texts and the frame are drawn over it.
export const cardFragment = `
uniform sampler2D picture;
uniform vec2 pictureScale;    // part of the picture that is visible, it is cut like "object-fit: cover"
uniform float pictureHeight;  // part of the card
uniform float pictureOpacity; // 0 until it is downloaded
uniform sampler2D texts;
uniform float time;
uniform float offset;         // so that the cards don't move all together
uniform float hover;          // from 0 to 1
varying vec2 vUv;

const vec3 LIGHT = vec3(0.37, 0.92, 1.0);

void main(){
    // Also readable from behind
    vec2 uv = vec2(gl_FrontFacing ? vUv.x : 1.0 - vUv.x, vUv.y);

    // For a moment, when the mouse arrives, some lines are shifted
    float glitch = hover * (1.0 - hover) * 4.0;
    float shift = glitch * 0.025 * sin(floor(uv.y * 24.0) * 12.9 + time * 40.0);

    float fromTop = (1.0 - uv.y) / pictureHeight;
    vec2 pictureUv = (vec2(uv.x + shift, 1.0 - fromTop) - 0.5) * pictureScale + 0.5;
    vec3 colors = texture2D(picture, pictureUv).rgb;
    float brightness = dot(colors, vec3(0.3, 0.59, 0.11));
    vec3 hologram = mix(vec3(0.01, 0.07, 0.13), LIGHT, brightness * 0.85);
    vec3 shown = mix(mix(hologram, colors * 0.9, 0.4), colors, hover);
    float visible = pictureOpacity * (1.0 - smoothstep(0.45, 0.95, fromTop));

    vec3 color = mix(vec3(0.015, 0.075, 0.13) + LIGHT * 0.05 * hover, shown, visible);
    float opacity = mix(0.9, 0.94, max(visible, hover));

    // Lines that go down slowly, hidden when they are too thin for the screen
    float line = uv.y * 46.0 + time * 0.6;
    float sharp = 1.0 - smoothstep(0.25, 0.6, fwidth(line));
    color *= 1.0 - 0.22 * sharp * (1.0 - 0.6 * hover) * smoothstep(0.35, 0.65, abs(fract(line) - 0.5) * 2.0);

    // A brighter band goes over the card from time to time
    float band = fract(time * 0.12 + offset) * 3.0;
    color += LIGHT * 0.16 * smoothstep(0.12, 0.0, abs(1.0 - uv.y - band));
    color *= 0.97 + 0.03 * sin(time * 9.0 + offset * 40.0);

    vec4 text = texture2D(texts, uv + vec2(shift * 0.3, 0.0));
    gl_FragColor = vec4(color * (1.0 - text.a) + text.rgb * (1.0 + 0.25 * hover), max(opacity, text.a));
}
`
