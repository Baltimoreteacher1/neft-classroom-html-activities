// Shaders for post.js.
export const QUAD =
  "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";

const VIEW = `uniform sampler2D tDepth; uniform mat4 inverseProjection; varying vec2 vUv;
vec3 viewAt(vec2 uv) {
  vec4 p = inverseProjection * vec4(vec3(uv, texture2D(tDepth, uv).x) * 2.0 - 1.0, 1.0);
  return p.xyz / p.w;
}`;

// Contact shadows: how much nearby geometry closes off each point, from depth alone.
export const AO = `${VIEW}
uniform mat4 projection; uniform vec2 texel;
// Every sample sits on a depth pixel's centre: between pixels, rows round differently and draw stripes.
vec3 pixelAt(vec2 uv) { return viewAt((floor(uv / texel) + 0.5) * texel); }
void main() {
  // This pass is half size, so each of its pixels takes one exact full-size pixel as its own.
  vec2 here = (floor(gl_FragCoord.xy) * 2.0 + 0.5) * texel;
  if (texture2D(tDepth, here).x >= 1.0) { gl_FragColor = vec4(1.0); return; }
  vec3 p = viewAt(here);
  vec3 r = viewAt(here + vec2(texel.x, 0.0)) - p, l = p - viewAt(here - vec2(texel.x, 0.0));
  vec3 u = viewAt(here + vec2(0.0, texel.y)) - p, d = p - viewAt(here - vec2(0.0, texel.y));
  vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(d.z) ? u : d));
  float radius = 0.75;
  vec2 reach = radius * 0.5 * vec2(projection[0][0], projection[1][1]) / -p.z;
  float turn = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) * 6.2832;
  float shade = 0.0;
  for (int i = 0; i < 12; i++) {
    float t = (float(i) + 0.5) / 12.0;
    float a = turn + float(i) * 2.39996;
    vec3 v = pixelAt(here + vec2(cos(a), sin(a)) * reach * t) - p;
    float len = length(v) + 0.0001;
    shade += max(dot(n, v / len) - 0.12, 0.0) * (1.0 - smoothstep(radius * 0.5, radius * 1.6, len));
  }
  gl_FragColor = vec4(vec3(clamp(1.0 - shade / 12.0 * 2.2, 0.0, 1.0)), 1.0);
}`;

// Applies the contact shadows and a low haze that thickens with distance and thins with height.
export const COMPOSITE = `${VIEW}
uniform sampler2D tColor, tAo; uniform mat4 world; uniform vec3 eye, haze; uniform vec2 texel;
void main() {
  vec4 color = texture2D(tColor, vUv);
  if (texture2D(tDepth, vUv).x < 1.0) {
    float shade = 0.0;
    for (int x = 0; x < 3; x++) for (int y = 0; y < 3; y++) shade += texture2D(tAo, vUv + (vec2(x, y) - 1.0) * texel).r;
    color.rgb *= mix(1.0, shade / 9.0, 0.75);
    vec3 at = (world * vec4(viewAt(vUv), 1.0)).xyz;
    float air = smoothstep(60.0, 180.0, distance(at, eye)) * exp(-max(at.y, 0.0) * 0.1);
    color.rgb = mix(color.rgb, haze, air * 0.1);
  }
  gl_FragColor = color;
}`;

export const VELOCITY_V = `uniform mat4 prevModel, prevViewProjection, viewProjection;
varying vec4 vNow, vThen;
void main() {
  vec4 local = vec4(position, 1.0);
  #ifdef USE_INSTANCING
    local = instanceMatrix * local;
  #endif
  vNow = viewProjection * modelMatrix * local;
  vThen = prevViewProjection * prevModel * local;
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * local;
}`;
export const VELOCITY_F = `varying vec4 vNow, vThen;
void main() { gl_FragColor = vec4((vNow.xy / vNow.w - vThen.xy / vThen.w) * 0.5, 0.0, 1.0); }`;

// Temporal anti-aliasing: blend with where this point was last frame, clamped to today's neighbours.
export const TAA = `uniform sampler2D tColor, tHistory, tVelocity; uniform vec2 texel; uniform float keep; varying vec2 vUv;
void main() {
  vec3 now = texture2D(tColor, vUv).rgb;
  vec3 low = now, high = now;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) {
    vec3 c = texture2D(tColor, vUv + vec2(x, y) * texel).rgb;
    low = min(low, c);
    high = max(high, c);
  }
  vec2 from = vUv - texture2D(tVelocity, vUv).xy;
  float trust = keep * step(0.0, min(from.x, from.y)) * step(max(from.x, from.y), 1.0);
  vec3 old = clamp(texture2D(tHistory, from).rgb, low, high);
  gl_FragColor = vec4(mix(now, old, trust), 1.0);
}`;

// Velocity-based motion blur, then tone mapping to the screen.
export const BLUR = `uniform sampler2D tColor, tDepth, tVelocity; uniform float shutter; varying vec2 vUv;
void main() {
  vec3 color = texture2D(tColor, vUv).rgb;
  vec2 move = texture2D(tVelocity, vUv).xy * shutter;
  float len = length(move);
  if (len > 0.0015) {
    move *= min(len, 0.025) / len;
    color = vec3(0.0);
    for (int i = 0; i < 8; i++) color += texture2D(tColor, vUv + move * (float(i) / 7.0 - 0.5)).rgb;
    color /= 8.0;
  }
  gl_FragColor = vec4(color, 1.0);
  gl_FragDepth = texture2D(tDepth, vUv).x;
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
