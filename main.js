const canvas = document.getElementById('glcanvas');
const gl = canvas.getContext('webgl2');

if (!gl) {
  alert('WebGL2 not supported in this browser.');
  throw new Error('WebGL2 not supported');
}

// ---------- Resize handling ----------

function resizeCanvas() {
  const dpr = window.devicePixelRatio || 1;
  const displayWidth = Math.floor(canvas.clientWidth * dpr);
  const displayHeight = Math.floor(canvas.clientHeight * dpr);

  if (canvas.width !== displayWidth || canvas.height !== displayHeight) {
    canvas.width = displayWidth;
    canvas.height = displayHeight;
  }

  gl.viewport(0, 0, canvas.width, canvas.height);
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// ---------- Shader helpers ----------

function createShader(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.error(gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    throw new Error('Shader compile error');
  }
  return shader;
}

function createProgram(gl, vsSource, fsSource) {
  const vs = createShader(gl, gl.VERTEX_SHADER, vsSource);
  const fs = createShader(gl, gl.FRAGMENT_SHADER, fsSource);
  const program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error(gl.getProgramInfoLog(program));
    gl.deleteProgram(program);
    throw new Error('Program link error');
  }
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  return program;
}

// ---------- Shaders (inline) ----------

const vertexSource = `#version 300 es
precision highp float;

// Fullscreen triangle using gl_VertexID trick
const vec2 POS[3] = vec2[3](
  vec2(-1.0, -1.0),
  vec2( 3.0, -1.0),
  vec2(-1.0,  3.0)
);

void main() {
  gl_Position = vec4(POS[gl_VertexID], 0.0, 1.0);
}
`;

const fragmentSource = `#version 300 es
precision highp float;

out vec4 outColor;

uniform float uTime;
uniform vec2  uResolution;
uniform vec2  uPlayer;

float sdCircle(vec2 p, float r) {
  return length(p) - r;
}

float hash(float n) {
  return fract(sin(n) * 43758.5453123);
}

// Soft neon grid
float neonGrid(vec2 uv) {
  float scale = 4.0;
  uv *= scale;
  vec2 g = abs(fract(uv) - 0.5);
  float line = min(g.x, g.y);
  float d = smoothstep(0.08, 0.0, line);
  return d;
}

// Simple particle field
float particleField(vec2 p, float t) {
  float acc = 0.0;
  // keep small for mobile; fine on desktop
  for (int i = 0; i < 24; i++) {
    float fi = float(i);
    float seed = fi * 12.9898;
    vec2 origin = vec2(hash(seed), hash(seed + 45.233)) - 0.5;
    origin *= 2.0; // spread out

    vec2 dir = normalize(vec2(
      hash(seed + 1.23) - 0.5,
      hash(seed + 9.87) - 0.5
    ) + 0.001);

    float phase = t * (0.3 + hash(seed + 5.0) * 0.7);
    vec2 pos = origin + dir * sin(phase) * 1.2;

    float d = length(p - pos);
    acc += 0.02 / (d + 0.01);
  }
  return acc;
}

void main() {
  vec2 fragCoord = gl_FragCoord.xy;
  vec2 res = uResolution;

  // Normalized coordinates, preserve aspect
  float minRes = min(res.x, res.y);
  vec2 uv = (fragCoord - 0.5 * res) / minRes;

  float t = uTime;

  // Base colors
  vec3 col = vec3(0.02, 0.02, 0.05);

  // Background gradient
  float bgRad = length(uv);
  col += mix(vec3(0.0, 0.02, 0.07), vec3(0.0, 0.0, 0.02), bgRad);

  // Neon grid
  float g = neonGrid(uv * 2.0);
  col += g * vec3(0.0, 0.35, 0.7);

  // Arena ring
  float arenaR = 0.95;
  float dArena = sdCircle(uv, arenaR);
  float arenaGlow = exp(-15.0 * abs(dArena));
  float arenaCore = smoothstep(0.0, -0.01, dArena);
  col += arenaGlow * vec3(0.1, 0.7, 1.2);
  col += arenaCore * vec3(0.05, 0.2, 0.4);

  // Player
  vec2 p = uPlayer;
  float dPlayer = sdCircle(uv - p, 0.06);
  float playerGlow = exp(-18.0 * abs(dPlayer));
  float playerCore = smoothstep(0.03, -0.005, dPlayer);
  vec3 playerCol = vec3(0.6, 1.0, 1.5);
  col += playerGlow * playerCol * 1.8;
  col += playerCore * playerCol * 0.6;

  // Orbiting enemies
  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    float angle = t * (0.4 + 0.1 * fi) + fi * 1.3;
    float radius = 0.35 + 0.15 * sin(t * 0.5 + fi);
    vec2 ePos = vec2(cos(angle), sin(angle)) * radius;

    float dE = sdCircle(uv - ePos, 0.045);
    float eGlow = exp(-16.0 * abs(dE));
    float eCore = smoothstep(0.03, -0.005, dE);

    vec3 eCol = mix(
      vec3(1.2, 0.2 + fi * 0.1, 0.4),
      vec3(0.9, 0.5, 1.2),
      0.3 + 0.1 * fi
    );

    col += eGlow * eCol * 1.2;
    col += eCore * eCol * 0.8;
  }

  // Particle field
  float pf = particleField(uv, t);
  col += pf * vec3(0.25, 0.7, 1.3);

  // Vignette
  float vignette = smoothstep(1.3, 0.4, length(uv));
  col *= vignette;

  // Subtle flicker
  float flicker = 0.97 + 0.03 * sin(t * 60.0 + uv.x * 10.0);
  col *= flicker;

  // Simple tonemapping + gamma
  col = col / (col + vec3(1.0));
  col = pow(col, vec3(1.0 / 2.2));

  outColor = vec4(col, 1.0);
}
`;

// ---------- Program + state ----------

const program = createProgram(gl, vertexSource, fragmentSource);
gl.useProgram(program);

const uTimeLoc = gl.getUniformLocation(program, 'uTime');
const uResLoc = gl.getUniformLocation(program, 'uResolution');
const uPlayerLoc = gl.getUniformLocation(program, 'uPlayer');

// We draw via gl_VertexID; still need a VAO bound in WebGL2
const vao = gl.createVertexArray();
gl.bindVertexArray(vao);

gl.disable(gl.DEPTH_TEST);
gl.enable(gl.BLEND);
// Additive blending for neon look
gl.blendFunc(gl.ONE, gl.ONE);

// ---------- Input & player movement ----------

const keys = new Set();
window.addEventListener('keydown', (e) => {
  keys.add(e.key.toLowerCase());
});
window.addEventListener('keyup', (e) => {
  keys.delete(e.key.toLowerCase());
});

// Player in "arena space" (same uv space)
let player = { x: 0.0, y: 0.0 };

// ---------- Render loop ----------

let lastTime = 0;

function frame(nowMs) {
  const now = nowMs * 0.001; // seconds
  const dt = Math.min(now - lastTime, 0.05);
  lastTime = now;

  resizeCanvas();

  // Update player
  const speed = 0.6; // units per second in uv space
  let vx = 0, vy = 0;
  if (keys.has('w') || keys.has('arrowup'))    vy += 1;
  if (keys.has('s') || keys.has('arrowdown'))  vy -= 1;
  if (keys.has('a') || keys.has('arrowleft'))  vx -= 1;
  if (keys.has('d') || keys.has('arrowright')) vx += 1;

  const len = Math.hypot(vx, vy);
  if (len > 0) {
    vx /= len;
    vy /= len;
    player.x += vx * speed * dt;
    player.y += vy * speed * dt;

    // Keep player inside arena radius
    const r = Math.hypot(player.x, player.y);
    const maxR = 0.9;
    if (r > maxR) {
      player.x *= maxR / r;
      player.y *= maxR / r;
    }
  }

  // Clear (black, but we'll build on it)
  gl.clearColor(0.0, 0.0, 0.0, 1.0);
  gl.clear(gl.COLOR_BUFFER_BIT);

  // Set uniforms
  gl.useProgram(program);
  gl.uniform1f(uTimeLoc, now);
  gl.uniform2f(uResLoc, canvas.width, canvas.height);
  gl.uniform2f(uPlayerLoc, player.x, player.y);

  // Draw fullscreen triangle
  gl.bindVertexArray(vao);
  gl.drawArrays(gl.TRIANGLES, 0, 3);

  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
