import { FRAGMENT, VERTEX } from "./shaders";

/** One flake for so many square pixels of page, and never more than MOST. */
const ROOM = 15_000;
const MOST = 130;

/** More than this is not seen on something so small and so soft. */
const PIXELS = 2_400_000;

/** In parts of the canvas from its top left corner; shown is from 0 to 1. */
export type Face = { x: number; y: number; shown: number };

/** How far from the middle of a face the ash keeps, in heights of the canvas. */
const DISTANCE = 0.34;

export type Fire = {
  /** Lays the canvas out again; to be told when its size has changed. */
  fit: () => void;
  /** face is where in the canvas nothing may pass, if there is such a place. */
  draw: (seconds: number, scroll: number, face?: Face) => void;
};

/** Sets the ash up in a canvas, or says null where there is no graphics card for it. */
export function lightFire(canvas: HTMLCanvasElement): Fire | null {
  const gl = canvas.getContext("webgl", {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: "low-power",
    // Drawn by the processor it would be the one thing that makes a page heavy.
    failIfMajorPerformanceCaveat: true,
  });
  if (gl === null) return null;

  const program = gl.createProgram();
  for (const [kind, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(kind);
    if (shader === null) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  // The same numbers every time, so that every canvas holds the same ash.
  const seeds = new Float32Array(MOST * 4).map((_, i) => {
    const n = Math.sin((i + 1) * 127.1) * 43758.5453;
    return n - Math.floor(n);
  });
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);
  const seed = gl.getAttribLocation(program, "seed");
  gl.enableVertexAttribArray(seed);
  gl.vertexAttribPointer(seed, 4, gl.FLOAT, false, 0, 0);

  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  const time = gl.getUniformLocation(program, "time");
  const scrolled = gl.getUniformLocation(program, "scroll");
  const scale = gl.getUniformLocation(program, "scale");
  const size = gl.getUniformLocation(program, "size");
  const kept = gl.getUniformLocation(program, "face");
  let count = 0;

  const fit = () => {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (width === 0 || height === 0) return;

    const sharp = Math.min(window.devicePixelRatio, 1.5, Math.sqrt(PIXELS / (width * height)));
    canvas.width = Math.round(width * sharp);
    canvas.height = Math.round(height * sharp);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform1f(scale, sharp);
    gl.uniform2f(size, width, height);
    count = Math.min(MOST, Math.round((width * height) / ROOM));
  };

  return {
    fit,
    draw(seconds, scroll, face = { x: 0, y: 0, shown: 0 }) {
      gl.uniform4f(kept, face.x, face.y, DISTANCE, face.shown);
      gl.uniform1f(time, seconds);
      gl.uniform1f(scrolled, scroll);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.POINTS, 0, count);
    },
  };
}
