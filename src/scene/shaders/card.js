export const cardVertex = `
varying vec2 vUv;

void main(){
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`

// A hologram: the picture is on top, in blue light, and takes its real colors under the mouse.
// The nebulas, for the projects without a picture, are always in color.
// The texts and the frame are drawn over it.
export const cardFragment = `
uniform sampler2D picture;
uniform vec2 pictureScale;    // part of the picture that is visible, it is cut like "object-fit: cover"
uniform float pictureHeight;  // part of the card
uniform float pictureOpacity; // 0 until it is downloaded
uniform float tint;           // 1: in blue light until the mouse is on it, 0: always in its colors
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
    vec3 shown = mix(mix(colors * 0.9, hologram, 0.6 * tint), colors * mix(1.25, 1.0, tint), hover);
    float visible = pictureOpacity * (1.0 - smoothstep(0.45, 0.95, fromTop));

    vec3 color = mix(vec3(0.015, 0.075, 0.13) + LIGHT * 0.05 * hover, shown, visible);
    float opacity = mix(0.9, 0.94, max(visible, hover));

    color *= 0.97 + 0.03 * sin(time * 9.0 + offset * 40.0);

    vec4 text = texture2D(texts, uv + vec2(shift * 0.3, 0.0));
    gl_FragColor = vec4(color * (1.0 - text.a) + text.rgb * (1.0 + 0.25 * hover), max(opacity, text.a));
}
`
