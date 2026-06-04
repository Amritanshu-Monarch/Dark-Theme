const canvas = document.getElementById("glCanvas");
const gl = canvas.getContext("webgl", { antialias: true });

if (!gl) {
  console.error("WebGL not supported");
}

const vsSource = `
    attribute vec2 position;
    void main() { 
        gl_Position = vec4(position, 0.0, 1.0); 
    }
`;

const fsSource = `
    precision highp float;
    uniform vec2 u_resolution;
    uniform float u_time;
    uniform vec3 u_colBase;
    uniform vec3 u_colShadow;
    uniform vec3 u_colHighlight;

    void main() {
        vec2 uv = gl_FragCoord.xy / u_resolution.xy;
        vec2 p = uv * 2.0 - 1.0;
        p.x *= u_resolution.x / u_resolution.y;
        
        float angle = -0.6;
        mat2 rot = mat2(cos(angle), -sin(angle), sin(angle), cos(angle));
        p = rot * p;

        float waveCount = 12.0;
        float waveSpeed = 0.4;
        
        float d = p.x * waveCount + sin(p.y * 2.0 + u_time * waveSpeed) * 1.5;
        float rib = fract(d);
        
        float edgeBlend = smoothstep(0.97, 1.0, rib);
        rib = mix(rib, 0.0, edgeBlend);
        float ridge = smoothstep(0.35, 0.5, rib) - smoothstep(0.5, 0.65, rib);
        
        float gradient = (rib - 0.5) * 2.0;
        vec3 color = mix(u_colShadow, u_colBase, smoothstep(-1.0, 0.0, gradient));
        color = mix(color, u_colHighlight, smoothstep(0.0, 1.0, gradient) * 0.4);
        
        float specular = pow(max(0.0, 1.0 - abs(rib - 0.5) * 2.0), 12.0);
        color += specular * 0.12;
        color = mix(color, mix(u_colShadow, vec3(1.0), 0.2), ridge * 0.1);

        gl_FragColor = vec4(color, 1.0);
    }
`;

function createShader(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);

  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.error(gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

const program = gl.createProgram();
gl.attachShader(program, createShader(gl, gl.VERTEX_SHADER, vsSource));
gl.attachShader(program, createShader(gl, gl.FRAGMENT_SHADER, fsSource));
gl.linkProgram(program);

const positionBuffer = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
gl.bufferData(
  gl.ARRAY_BUFFER,
  new Float32Array([-1, 1, 1, 1, -1, -1, 1, -1]),
  gl.STATIC_DRAW,
);

const posLoc = gl.getAttribLocation(program, "position");
const resLoc = gl.getUniformLocation(program, "u_resolution");
const timeLoc = gl.getUniformLocation(program, "u_time");
const colBaseLoc = gl.getUniformLocation(program, "u_colBase");
const colShadowLoc = gl.getUniformLocation(program, "u_colShadow");
const colHighlightLoc = gl.getUniformLocation(program, "u_colHighlight");

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = window.innerWidth * dpr;
  canvas.height = window.innerHeight * dpr;
  canvas.style.width = window.innerWidth + "px";
  canvas.style.height = window.innerHeight + "px";
  gl.viewport(0, 0, canvas.width, canvas.height);
}
window.addEventListener("resize", resize);
resize();

function render(time) {
  gl.useProgram(program);
  gl.enableVertexAttribArray(posLoc);
  gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
  gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

  gl.uniform2f(resLoc, canvas.width, canvas.height);
  gl.uniform1f(timeLoc, time * 0.001);

  gl.uniform3fv(colBaseLoc, [0.12, 0.14, 0.22]);
  gl.uniform3fv(colShadowLoc, [0.06, 0.08, 0.15]);
  gl.uniform3fv(colHighlightLoc, [0.45, 0.48, 0.65]);

  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  requestAnimationFrame(render);
}
requestAnimationFrame(render);

/* --- NEW: Dynamic Footer Logic --- */
const currentYear = new Date().getFullYear();
// Grabs "Dark Theme" directly from the <title> tag in HTML
const siteName = document.title;

// Formats it exactly like your image: "© 2026 dark theme"
document.getElementById("dynamic-footer-text").textContent =
  `© ${currentYear} ${siteName.toLowerCase()}`;
