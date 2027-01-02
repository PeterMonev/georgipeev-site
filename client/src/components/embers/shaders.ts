/*
 * The ash, worked out on the graphics card.
 *
 * Nothing about a flake is remembered from one frame to the next: where it is,
 * how it is turned and how hot it is all follow from its four numbers and from
 * what time it is. So there is nothing for the processor to do but to say the
 * time, and two canvases that are shown the same time show the same ash.
 *
 * A flake rises while it is hot, because the air round it is, then goes grey
 * and comes down. On the way a breath of air can light it again. One in seven
 * is a spark: small, quick, and gone before it has cooled.
 */

/** How far the glow reaches, in radii of the flake. */
const REACH = "5.0";

export const VERTEX = `
precision highp float;

attribute vec4 seed;

uniform float time;
uniform float scroll;
uniform float scale;
uniform vec2 size;
/* A face, which nothing may pass in front of: where it is, how large, how much. */
uniform vec4 face;

varying vec4 look;   /* heat, how much of it is there, blur, one pixel */
varying vec4 pose;   /* turn, tumble, stretch, shape */

float hash(float n) { return fract(sin(n) * 43758.5453); }

float noise(float x) {
  float i = floor(x);
  float f = fract(x);
  return mix(hash(i), hash(i + 1.0), f * f * (3.0 - 2.0 * f));
}

/* Slow air: three swings that never fall into step with each other. */
vec2 air(float t, float s) {
  return vec2(
    0.070 * sin(t * 0.19 + s * 6.3) + 0.030 * sin(t * 0.47 + s * 19.0) + 0.009 * sin(t * 1.60 + s * 41.0),
    0.030 * sin(t * 0.31 + s * 11.0) + 0.012 * sin(t * 0.83 + s * 27.0)
  );
}

void main() {
  /* Most of them are far away. A few pass right in front of the lens. */
  float near = seed.x * seed.x * seed.x;
  float spark = step(0.86, seed.w);

  float life = mix(mix(18.0, 36.0, seed.y), mix(4.5, 8.0, seed.y), spark);
  float clock = time / life + seed.z;
  float turnOf = floor(clock);
  float age = clock - turnOf;
  float a = hash(turnOf * 12.9 + seed.w * 311.0);
  float b = hash(turnOf * 78.2 + seed.z * 173.0);

  /* Up, and for the ash down again, past where it came from. */
  float lift = mix((0.16 + 0.26 * b) * sin(4.1 * age), 0.15 + 0.75 * age * (0.6 + 0.4 * a), spark);
  float quick = mix(1.0, 2.6, spark);
  vec2 moved = air(time * quick, seed.w + seed.y * 7.0) * mix(0.8, 1.5, near);
  vec2 before = air((time - 0.05) * quick, seed.w + seed.y * 7.0) * mix(0.8, 1.5, near);

  float x = mix(-0.1, 1.1, a) * size.x / size.y + moved.x + 0.10 * (age - 0.5);
  float y = mix(mix(-0.1, 1.05, b), mix(-0.1, 0.5, b), spark) + lift + moved.y;
  /* What is nearer goes by faster as the page is scrolled. */
  y = mod(y + scroll / size.y * mix(0.05, 0.28, near) + 0.15, 1.3) - 0.15;

  gl_Position = vec4(x * size.y / size.x * 2.0 - 1.0, y * 2.0 - 1.0, 0.0, 1.0);

  /* Lit again and again, each time by less. */
  float breath = smoothstep(0.42, 0.86, noise(time * 0.42 + seed.w * 97.0));
  float flicker = 0.72 + 0.28 * noise(time * 5.0 + seed.y * 53.0);
  float ashHeat = breath * smoothstep(1.0, 0.2, age);
  float sparkHeat = pow(1.0 - age, 0.6);
  float heat = mix(ashHeat, sparkHeat, spark) * flicker;

  /* On a narrow screen one right in front of the lens would hide a word. */
  float nearest = mix(4.5, 8.5, smoothstep(480.0, 1280.0, size.x));
  float radius = mix(mix(1.2, nearest, near) * (0.7 + 0.6 * seed.y), 0.9 + 0.5 * seed.x, spark);
  float blur = smoothstep(0.35, 1.0, near);
  float shown = smoothstep(0.0, 0.09, age) * smoothstep(1.0, 0.84, age) * mix(1.0, 0.5, blur);
  float aside = distance(vec2(x, y), vec2(face.x * size.x / size.y, 1.0 - face.y)) / face.z;
  shown *= 1.0 - face.w * smoothstep(1.25, 0.95, aside);

  look = vec4(heat, shown, blur, 1.0 / (radius * scale));

  /* A spark is drawn out along its way; a flake only turns over. */
  vec2 way = moved - before + vec2(0.0, mix(0.0, 0.005, spark));
  pose = vec4(
    mix(time * (seed.y - 0.5) * 0.9 + seed.z * 6.3, atan(way.y, way.x), spark),
    time * (0.35 + 0.8 * seed.z) + seed.w * 31.0,
    spark,
    seed.w * 61.0 + seed.y * 17.0
  );

  gl_PointSize = max(radius, 1.0) * scale * 2.0 * ${REACH};
}
`;

export const FRAGMENT = `
precision highp float;

varying vec4 look;
varying vec4 pose;

/* Dull red, orange, and where it is hottest the yellow of a candle. */
vec3 glow(float heat) {
  vec3 low = mix(vec3(0.20, 0.012, 0.0), vec3(0.95, 0.20, 0.025), smoothstep(0.0, 0.5, heat));
  return mix(low, vec3(1.0, 0.70, 0.32), smoothstep(0.5, 1.0, heat));
}

float grain(vec2 p) {
  return 0.5 + 0.25 * sin(p.x * 5.1 + 2.3 * sin(p.y * 3.7 + pose.w)) + 0.25 * sin(p.y * 6.7 + 1.9 * sin(p.x * 4.3 - pose.w));
}

void main() {
  float heat = look.x;
  /* Point sprites are measured from the top, the rest of this from the floor. */
  vec2 at = (gl_PointCoord * 2.0 - 1.0) * vec2(1.0, -1.0) * ${REACH};
  float away = length(at);

  float c = cos(pose.x);
  float s = sin(pose.x);
  vec2 p = vec2(c * at.x + s * at.y, -s * at.x + c * at.y);

  /* Thin as burnt paper: edge on, there is almost nothing of it to see. */
  float facing = abs(cos(pose.y));
  p = mix(vec2(p.x * 0.82, p.y / max(facing, 0.22)), vec2(p.x * 0.42, p.y * 1.25), pose.z);

  /* A scrap torn off something: longer one way, with one bite out of it, and
     an edge that crumbles. */
  float round = atan(p.y, p.x);
  float torn = 0.17 * sin(2.0 * round + pose.w) + 0.10 * sin(3.0 * round - pose.w * 1.7) + 0.035 * sin(9.0 * round + pose.w * 0.6) + 0.03 * sin(14.0 * round - pose.w);
  float bite = 0.30 * smoothstep(0.75, 1.0, cos(round - pose.w * 0.37));
  float d = length(p) / (1.0 + (1.0 - pose.z) * (torn - bite));

  float soft = mix(0.10, 0.95, look.z) + look.w;
  float body = 1.0 - smoothstep(1.0 - soft * 0.7, 1.0 + soft, d);

  float g = grain(p);
  vec3 ash = vec3(0.50, 0.47, 0.45) * (0.34 + 0.50 * facing) * (0.62 + 0.55 * g);

  /* It burns from the edge inward and along the creases, not all over. */
  float burning = heat * mix(smoothstep(0.25, 1.0, d) * 0.75 + 0.45 * g, 1.0, max(heat * heat, pose.z));
  vec3 fire = glow(clamp(burning * 1.15, 0.0, 1.0)) * smoothstep(0.02, 0.35, burning) * 1.5;

  vec3 halo = glow(heat * 0.7) * heat * heat * exp(-away * away * 0.34) * 0.55 * smoothstep(${REACH}, ${REACH} * 0.5, away);

  /* The light is added to what is behind it, and the flake hides it. */
  float there = body * look.y;
  gl_FragColor = vec4((mix(ash, fire, smoothstep(0.03, 0.30, burning)) * body + halo) * look.y, there * mix(0.75, 0.95, heat));
}
`;
