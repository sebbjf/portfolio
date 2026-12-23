// A soft round dot, drawn once and stamped many times. `core` is the size of its solid center (0..1).
export const glow = (rgb: number[], core: number) => {
  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = 64;
  const ctx = sprite.getContext("2d")!;
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  const ink = rgb.map(Math.round).join(" ");
  for (const [at, alpha] of [[0, 1], [core, 0.85], [core + 0.12, 0.22], [1, 0]] as const) gradient.addColorStop(at, `rgb(${ink} / ${alpha})`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  return sprite;
};

// The same soft dot (core 0.42) by the thousand: `add` queues dots, `flush` draws them all in one WebGL call and
// copies them over the target. Stamping the sprite thousands of times took over 30 ms a frame.
const SIZE = 7; // x, y, diameter, r, g, b, alpha
const MAX = 3000;
const queue = new Float32Array(MAX * SIZE);
let count = 0;
let gl: WebGLRenderingContext | null | undefined;
let view: WebGLUniformLocation | null = null;
const setup = () => {
  gl = document.createElement("canvas").getContext("webgl", { antialias: false });
  if (!gl) return; // without WebGL the tile stays as a plain surface
  const program = gl.createProgram()!;
  for (const [type, code] of [
    [gl.VERTEX_SHADER, `attribute vec3 dot_; attribute vec4 ink; uniform vec2 view; varying vec4 color;
      void main(){ gl_Position = vec4(dot_.x/view.x*2. - 1., 1. - dot_.y/view.y*2., 0., 1.); gl_PointSize = dot_.z; color = ink; }`],
    [gl.FRAGMENT_SHADER, `precision mediump float; varying vec4 color;
      void main(){
        float d = length(gl_PointCoord - .5)*2.;
        float a = d < .42 ? mix(1., .85, d/.42) : d < .54 ? mix(.85, .22, (d - .42)/.12) : mix(.22, 0., min(1., (d - .54)/.46));
        gl_FragColor = vec4(color.rgb, 1.)*a*color.a;
      }`],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, queue.byteLength, gl.DYNAMIC_DRAW);
  for (const [name, size, offset] of [["dot_", 3, 0], ["ink", 4, 12]] as const) {
    const at = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, size, gl.FLOAT, false, SIZE * 4, offset);
  }
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  view = gl.getUniformLocation(program, "view");
};
export const add = (x: number, y: number, diameter: number, rgb: number[], alpha: number) => {
  if (count === MAX) return;
  const at = count++ * SIZE;
  queue[at] = x;
  queue[at + 1] = y;
  queue[at + 2] = diameter;
  for (let i = 0; i < 3; i++) queue[at + 3 + i] = rgb[i]! / 255;
  queue[at + 6] = alpha;
};
// `width` and `height` are the size of the view the dots were placed in; it must keep the canvas's proportions.
export const flush = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
  if (gl === undefined) setup();
  if (gl) {
    const { canvas } = ctx, scale = canvas.width / width;
    if (gl.canvas.width !== canvas.width || gl.canvas.height !== canvas.height) {
      gl.canvas.width = canvas.width;
      gl.canvas.height = canvas.height;
    }
    for (let i = 0; i < count; i++) queue[i * SIZE + 2]! *= scale;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(view, width, height);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, queue.subarray(0, count * SIZE));
    gl.drawArrays(gl.POINTS, 0, count);
    ctx.globalAlpha = 1;
    ctx.drawImage(gl.canvas, 0, 0, width, height);
  }
  count = 0;
};
