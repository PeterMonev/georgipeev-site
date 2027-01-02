import type { Unpacked } from "./reel";

/**
 * The wall the film is shown on: a canvas, drawn by the graphics card.
 *
 * Each picture is handed to the card once and stays there while it is near.
 * Showing any moment between two of them is then a single pass over the
 * canvas, whatever the moment, and costs the page itself next to nothing.
 *
 * Between two pictures things are moved and not faded. The card is told where
 * every part of the first goes in the second and the other way about, brings
 * both to where they would be at this moment, and only then mixes them.
 */
export type Motion = {
  /** Which map this is, for its address: browsers keep files for a year. */
  version: string;
  columns: number;
  across: number;
  down: number;
  width: number;
  height: number;
  /** For each pair of neighbours, the distance that the full scale stands for. */
  reach: number[];
};

export type Picture = WebGLTexture;

export type Box = { left: number; top: number; width: number; height: number };

const CORNERS = `
attribute vec2 corner;
uniform vec4 box;
varying vec2 at;
void main() {
  at = corner;
  vec2 place = box.xy + corner * box.zw;
  gl_Position = vec4(place.x * 2.0 - 1.0, 1.0 - place.y * 2.0, 0.0, 1.0);
}`;

const PLAIN = `
precision mediump float;
uniform sampler2D first;
uniform float strength;
varying vec2 at;
void main() { gl_FragColor = vec4(texture2D(first, at).rgb, strength); }`;

// Where a thing came from is looked up at the place it came from, which is not
// known yet: so it is guessed, looked up there, and guessed again. Movement is
// smooth nearly everywhere, and the fourth guess is as good as the tenth.
const MOVED = `
precision highp float;
uniform sampler2D first;
uniform sampler2D second;
uniform sampler2D motion;
uniform vec2 tile;
uniform vec2 corner1;
uniform vec2 corner2;
uniform vec2 knot;
uniform float reach;
uniform float part;
varying vec2 at;

vec2 way(vec2 from, vec2 place) {
  vec2 inside = clamp(place, knot, 1.0 - knot);
  return (texture2D(motion, from + inside * tile).rg * 255.0 - 128.0) / 127.0 * reach;
}

// How far the last guess still moved. Where a thing can be followed it has
// settled by then. Where it cannot, because something in front of it covers it
// in this picture, it goes on jumping between the two, and the other picture,
// in which it can be seen, should be believed instead.
float settled(vec2 step) {
  vec2 off = step / 0.0016;
  return 1.0 / (1.0 + dot(off, off));
}

// Nothing at the very edge of the picture, where what comes in from outside
// was never seen, and everything a little further in.
float known(vec2 place) {
  vec2 in2 = smoothstep(vec2(0.0), vec2(0.04), place) * smoothstep(vec2(0.0), vec2(0.04), 1.0 - place);
  return max(in2.x * in2.y, 0.001);
}

void main() {
  vec2 a = at;
  vec2 b = at;
  vec2 a1 = at;
  vec2 b1 = at;
  for (int i = 0; i < 4; i++) {
    a1 = a;
    b1 = b;
    a = at - part * way(corner1, a);
    b = at - (1.0 - part) * way(corner2, b);
  }
  float wa = (1.0 - part) * known(a) * settled(a - a1);
  float wb = part * known(b) * settled(b - b1);
  gl_FragColor = vec4(mix(texture2D(first, a).rgb, texture2D(second, b).rgb, wb / (wa + wb)), 1.0);
}`;

export type Screen = {
  /** Hands a picture to the card. */
  hang: (picture: Unpacked) => Picture;
  take: (picture: Picture) => void;
  /** The map of the movement, without which pictures only follow each other. */
  learn: (map: ImageBitmap) => void;
  knows: () => boolean;
  show: (picture: Picture) => void;
  between: (pair: number, first: Picture, second: Picture, part: number) => void;
  /** Lays a smaller picture over a part of the last one. */
  lay: (picture: Picture, box: Box, strength: number) => void;
  close: () => void;
};

/** null where there is no graphics card to speak of: a film would only limp. */
export function createScreen(canvas: HTMLCanvasElement, width: number, height: number, motion: Motion | null): Screen | null {
  const gl = canvas.getContext("webgl", {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    failIfMajorPerformanceCaveat: true,
  });
  if (gl === null || gl.isContextLost()) return null;

  canvas.width = width;
  canvas.height = height;
  gl.viewport(0, 0, width, height);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);

  const square = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, square);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);

  const plain = program(gl, PLAIN);
  const moved = program(gl, MOVED);
  if (plain === null || moved === null) return null;

  let map: Picture | null = null;

  function hang(unpacked: Unpacked): Picture {
    const picture = gl!.createTexture();
    gl!.activeTexture(gl!.TEXTURE0);
    gl!.bindTexture(gl!.TEXTURE_2D, picture);
    gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, unpacked);
    for (const side of [gl!.TEXTURE_WRAP_S, gl!.TEXTURE_WRAP_T]) gl!.texParameteri(gl!.TEXTURE_2D, side, gl!.CLAMP_TO_EDGE);
    for (const way of [gl!.TEXTURE_MIN_FILTER, gl!.TEXTURE_MAG_FILTER]) gl!.texParameteri(gl!.TEXTURE_2D, way, gl!.LINEAR);
    return picture;
  }

  function put(picture: Picture, unit: number) {
    gl!.activeTexture(gl!.TEXTURE0 + unit);
    gl!.bindTexture(gl!.TEXTURE_2D, picture);
  }

  return {
    hang,
    take: (picture) => gl.deleteTexture(picture),
    learn: (bitmap) => {
      map = hang(bitmap);
    },
    knows: () => map !== null,

    show(picture) {
      plain.use();
      put(picture, 0);
      gl.disable(gl.BLEND);
      gl.uniform4f(plain.at("box"), 0, 0, 1, 1);
      gl.uniform1f(plain.at("strength"), 1);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },

    between(pair, first, second, part) {
      if (map === null || motion === null) return;

      const wide = motion.across / motion.width;
      const high = motion.down / motion.height;
      const left = (pair % motion.columns) * 2 * wide;
      const top = Math.floor(pair / motion.columns) * high;

      moved.use();
      put(first, 0);
      put(second, 1);
      put(map, 2);
      gl.disable(gl.BLEND);
      gl.uniform1i(moved.at("second"), 1);
      gl.uniform1i(moved.at("motion"), 2);
      gl.uniform4f(moved.at("box"), 0, 0, 1, 1);
      gl.uniform2f(moved.at("tile"), wide, high);
      gl.uniform2f(moved.at("corner1"), left, top);
      gl.uniform2f(moved.at("corner2"), left + wide, top);
      // Half a knot in from the edge, or the tile beside it would be mixed in.
      gl.uniform2f(moved.at("knot"), 0.5 / motion.across, 0.5 / motion.down);
      gl.uniform1f(moved.at("reach"), motion.reach[pair]);
      gl.uniform1f(moved.at("part"), part);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },

    lay(picture, box, strength) {
      plain.use();
      put(picture, 0);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.uniform4f(plain.at("box"), box.left / width, box.top / height, box.width / width, box.height / height);
      gl.uniform1f(plain.at("strength"), strength);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },

    close() {
      if (map !== null) gl.deleteTexture(map);
      plain.close();
      moved.close();
      gl.deleteBuffer(square);
    },
  };
}

function program(gl: WebGLRenderingContext, fragment: string) {
  const it = gl.createProgram();
  const parts = [
    [gl.VERTEX_SHADER, CORNERS],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const;

  for (const [kind, source] of parts) {
    const shader = gl.createShader(kind);
    if (shader === null) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(it, shader);
    gl.deleteShader(shader);
  }
  gl.bindAttribLocation(it, 0, "corner");
  gl.linkProgram(it);
  if (!gl.getProgramParameter(it, gl.LINK_STATUS)) return null;

  const places = new Map<string, WebGLUniformLocation | null>();
  return {
    use() {
      gl.useProgram(it);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    },
    at(name: string) {
      if (!places.has(name)) places.set(name, gl.getUniformLocation(it, name));
      return places.get(name) ?? null;
    },
    close: () => gl.deleteProgram(it),
  };
}
