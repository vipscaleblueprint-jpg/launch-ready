import { useEffect, useRef } from 'react'

/*
 * Realistic fire, drawn live on the GPU (WebGL) with a transparent background,
 * so it can sit behind the portrait on the white page.
 *
 * Domain-warped fractal noise scrolls upward to form licking flame tongues; a
 * height envelope (tall in the middle, lower toward the sides) shapes the
 * blaze, and the noise value maps through a black-body style ramp
 * (deep red → orange → yellow → pale core). `active` ignites it (flames grow
 * up from the bottom) and puts it out again instantly; the render loop only runs while
 * there is something to draw.
 *
 * Performance: the flames are soft, so the shader runs at about half the
 * canvas's size (the browser scales it up) and at 30 fps, with trimmed noise
 * octaves — roughly a tenth of the work of full-resolution 60 fps.
 */
const RENDER_SCALE = 0.55
const MIN_SCALE = 0.25
// If frames average slower than this (the machine is struggling), the fire
// quietly renders at a lower resolution until it keeps up.
const SLOW_FRAME_MS = 46
const VERT = `
attribute vec2 a_pos;
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }
`

const FRAG = `
precision highp float;
uniform vec2 u_res;
uniform float u_time;
uniform float u_amp;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
// Noise with a fixed number of octaves (loops must have constant bounds).
float fbm3(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 3; i++) {
    v += a * noise(p);
    p = p * 2.03 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return v;
}
float fbm4(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = p * 2.03 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_res;          // (0,0) bottom-left
  float aspect = u_res.x / u_res.y;
  float adx = abs(uv.x - 0.5) * 2.0;           // 0 centre … 1 edge
  float t = u_time;

  // Flame envelope: an even bed of fire, level across the middle and rolling
  // off only at the far ends, so both sides of her match.
  float H = 0.78 * (1.0 - pow(adx, 4.0)) * u_amp;

  // Noise is stretched vertically (flames are streaks, not blobs) and scrolls
  // downward so the flames travel up; they sway more higher up.
  vec2 p = vec2(uv.x * aspect * 4.2, uv.y * 2.0);
  float sway = fbm3(p * 0.6 + vec2(0.0, -t * 0.8));
  p.x += (sway - 0.5) * 2.2 * uv.y;
  float n1 = fbm4(p + vec2(0.0, -t * 2.2));
  float n2 = fbm3(p * vec2(2.3, 1.6) + vec2(3.0, -t * 3.4) + n1 * 1.2);
  float n = n1 * 0.55 + n2 * 0.45;

  float f = 1.0 - uv.y / max(H, 0.001);        // 1 at the base → 0 at the flame top
  float d = f * 1.25 + (n - 0.5) * 1.6;        // "heat"

  // Fairly crisp flame edge, with a thin soft rim.
  float body = smoothstep(0.16, 0.3, d);
  vec3 col = mix(vec3(0.5, 0.04, 0.02), vec3(0.93, 0.16, 0.03), smoothstep(0.16, 0.35, d));
  col = mix(col, vec3(1.0, 0.5, 0.06), smoothstep(0.32, 0.62, d));
  col = mix(col, vec3(1.0, 0.8, 0.22), smoothstep(0.6, 0.95, d));
  col = mix(col, vec3(1.0, 0.95, 0.65), smoothstep(0.95, 1.25, d) * 0.8);

  // Faint heat glow just outside the flames.
  float glow = smoothstep(-0.05, 0.16, d) * 0.18 * (1.0 - body);

  // Runs right down to the bottom of the screen (no gap); fades at the far
  // sides and the very top so nothing is cut off.
  float edge = smoothstep(1.0, 0.82, adx) * smoothstep(1.0, 0.88, uv.y);
  float a = body * edge;
  float g = glow * edge;

  vec3 glowCol = vec3(1.0, 0.45, 0.08);
  gl_FragColor = vec4(col * a + glowCol * g, a + g);   // premultiplied alpha
}
`

// Doesn't ask whether it worked: that would block until compiling is done.
function compile(gl, type, src) {
  const sh = gl.createShader(type)
  gl.shaderSource(sh, src)
  gl.compileShader(sh)
  return sh
}

export default function FireCanvas({ active, className, style, renderScale = RENDER_SCALE, frameRate = 30, maxRenderWidth = Infinity }) {
  const canvasRef = useRef(null)
  const activeRef = useRef(active)
  const kickRef = useRef(() => {})
  const killRef = useRef(() => {})

  useEffect(() => {
    activeRef.current = active
    if (active) kickRef.current()
    else killRef.current() // puts out instantly, no dying-down
  }, [active])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true })
    if (!gl) return

    // Lets the shader compile in the background instead of freezing the page.
    const parallel = gl.getExtension('KHR_parallel_shader_compile')
    const vs = compile(gl, gl.VERTEX_SHADER, VERT)
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG)
    const prog = gl.createProgram()
    gl.attachShader(prog, vs)
    gl.attachShader(prog, fs)
    gl.linkProgram(prog)

    let raf = 0
    let poll = 0
    let ro = null
    let buf = null

    const start = () => {
      if (parallel && !gl.getProgramParameter(prog, parallel.COMPLETION_STATUS_KHR)) {
        poll = setTimeout(start, 50)
        return
      }
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        console.warn('Fire shader:', gl.getShaderInfoLog(fs) || gl.getProgramInfoLog(prog))
        return
      }
      gl.useProgram(prog)

      buf = gl.createBuffer()
      gl.bindBuffer(gl.ARRAY_BUFFER, buf)
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
      const loc = gl.getAttribLocation(prog, 'a_pos')
      gl.enableVertexAttribArray(loc)
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)

      const uRes = gl.getUniformLocation(prog, 'u_res')
      const uTime = gl.getUniformLocation(prog, 'u_time')
      const uAmp = gl.getUniformLocation(prog, 'u_amp')

      const frameMs = 1000 / frameRate
      let scale = renderScale
      const resize = () => {
        const effectiveScale = Math.min(scale, maxRenderWidth / Math.max(1, canvas.clientWidth))
        const w = Math.max(1, Math.round(canvas.clientWidth * effectiveScale))
        const h = Math.max(1, Math.round(canvas.clientHeight * effectiveScale))
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w
          canvas.height = h
        }
        gl.viewport(0, 0, w, h)
      }
      ro = new ResizeObserver(resize)
      ro.observe(canvas)
      resize()

      let amp = 0
      let last = 0
      let running = false
      let slowSum = 0
      let slowCount = 0
      const t0 = performance.now()

      const frame = (now) => {
        if (now - last < frameMs - 2) {
          raf = requestAnimationFrame(frame)
          return
        }
        const dt = Math.min((now - last) / 1000, 0.1)
        // Adaptive quality: average over 24 drawn frames; step the resolution down if slow.
        if (dt < 0.1) {
          slowSum += dt * 1000
          if (++slowCount === 24) {
            if (slowSum / 24 > SLOW_FRAME_MS && scale > MIN_SCALE) {
              scale = Math.max(MIN_SCALE, scale * 0.75)
              resize()
            }
            slowSum = 0
            slowCount = 0
          }
        }
        last = now
        if (!activeRef.current) {
          kill()
          return
        }
        // Ignite quickly (the flames grow up from the base).
        amp += (1 - amp) * Math.min(1, dt * 5)
        gl.clearColor(0, 0, 0, 0)
        gl.clear(gl.COLOR_BUFFER_BIT)
        gl.uniform2f(uRes, canvas.width, canvas.height)
        gl.uniform1f(uTime, (now - t0) / 1000)
        gl.uniform1f(uAmp, amp)
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
        raf = requestAnimationFrame(frame)
      }

      // Put the fire out immediately and clear the canvas.
      const kill = () => {
        cancelAnimationFrame(raf)
        running = false
        amp = 0
        gl.clearColor(0, 0, 0, 0)
        gl.clear(gl.COLOR_BUFFER_BIT)
      }
      killRef.current = kill

      kickRef.current = () => {
        if (running) return
        running = true
        last = performance.now()
        raf = requestAnimationFrame(frame)
      }
      // Draw one empty frame now, so the first real one has nothing left to set up.
      gl.uniform1f(uAmp, 0)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      if (activeRef.current) kickRef.current()
    }
    start()

    return () => {
      kickRef.current = () => {}
      killRef.current = () => {}
      clearTimeout(poll)
      cancelAnimationFrame(raf)
      ro?.disconnect()
      gl.deleteBuffer(buf)
      gl.deleteProgram(prog)
      gl.deleteShader(vs)
      gl.deleteShader(fs)
    }
  }, [renderScale, frameRate, maxRenderWidth])

  return <canvas ref={canvasRef} aria-hidden="true" className={className} style={style} />
}
