// Orthographic WebGL2 renderer. One bevelled mesh, one reusable instance buffer.
// Positions are model units, +Y up and +Z towards the front of a chassis.
const vertex = '#version 300 es\n' + [
  'layout(location=0) in vec3 corner;',
  'layout(location=1) in vec3 inset;',
  'layout(location=2) in vec3 normal;',
  'layout(location=3) in vec3 centre;',
  'layout(location=4) in vec3 size;',
  'layout(location=5) in vec3 colour;',
  'layout(location=6) in float emission;',
  'uniform mat3 basis;',
  'uniform vec2 scale;',
  'uniform vec2 offset;',
  'out vec3 tint;',
  'void main(){',
  ' float bevel=min(0.075,min(size.x,min(size.y,size.z))*0.18);',
  ' vec3 local=corner*size*0.5-inset*bevel;',
  ' vec3 pos=basis*(centre+local);',
  ' gl_Position=vec4(pos.xy*scale+offset,-pos.z/40.0,1.0);',
  ' vec3 n=normalize(normal);',
  ' float key=max(dot(n,normalize(vec3(-0.42,0.86,0.5))),0.0);',
  ' float edge=pow(1.0-abs((basis*n).z),3.0);',
  ' float shade=0.50+0.57*key+0.10*local.y/size.y;',
  ' vec3 lit=colour*shade+vec3(0.04,0.08,0.13)*edge;',
  ' tint=mix(lit,colour,emission);',
  '}',
].join('\n');
const fragment = '#version 300 es\nprecision highp float;\nin vec3 tint;\nout vec4 outColour;\nvoid main(){outColour=vec4(tint,1.0);}';

function mesh() {
  // Each corner has one vertex on each of its three neighbouring faces.
  const data = [];
  const signs = [-1, 1];
  function face(points, normal) {
    const emit = ([p, axis]) => data.push(...p, ...p.map((v, i) => i === axis ? 0 : v), ...normal);
    for (let i = 2; i < points.length; i++) [points[0], points[i - 1], points[i]].forEach(emit);
  }
  for (let axis = 0; axis < 3; axis++) {
    const b = (axis + 1) % 3, c = (axis + 2) % 3;
    const vector = (x,y,z) => { const p = []; p[axis] = x; p[b] = y; p[c] = z; return p; };
    for (const sign of signs) {
      face([[-1,-1],[-1,1],[1,1],[1,-1]].map(([y,z]) => [vector(sign,y,z),axis]), vector(sign,0,0));
      for (const side of signs) {
        const a = vector(sign,side,-1), d = vector(sign,side,1);
        face([[a,axis],[a,b],[d,b],[d,axis]], vector(sign,side,0));
      }
    }
  }
  for (const x of signs) for (const y of signs) for (const z of signs) {
    const p = [x,y,z];
    face([[p,0],[p,1],[p,2]], p);
  }
  return new Float32Array(data);
}

const geometry = mesh();
const limit = 1024;
export function renderer(gl) {
  const program = gl.createProgram();
  function attach(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  attach(gl.VERTEX_SHADER, vertex);
  attach(gl.FRAGMENT_SHADER, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    throw new Error('WebGL shader unavailable');
  }
  gl.useProgram(program);
  const uniform = name => gl.getUniformLocation(program, name);
  const basis = uniform('basis'), scale = uniform('scale'), offset = uniform('offset');
  const instance = new Float32Array(limit * 10);
  const model = gl.createBuffer(), shapes = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, model);
  gl.bufferData(gl.ARRAY_BUFFER, geometry, gl.STATIC_DRAW);
  function attribute(location, count, stride, start, divisor) {
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, count, gl.FLOAT, false, 4 * stride, start * 4);
    gl.vertexAttribDivisor(location, divisor);
  }
  for (let i = 0; i < 3; i++) attribute(i, 3, 9, i * 3, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, shapes);
  gl.bufferData(gl.ARRAY_BUFFER, instance.byteLength, gl.DYNAMIC_DRAW);
  for (let i = 0; i < 4; i++) attribute(3+i, i === 3 ? 1 : 3, 10, i*3, 1);
  gl.enable(gl.DEPTH_TEST);
  gl.clearColor(0,0,0,0);
  let used = 0;
  function box(x,y,z,w,h,d,colour,light = 0) {
    if (used >= limit) throw new Error('Scene exceeds geometry budget');
    const i = used++ * 10;
    instance[i] = x; instance[i+1] = y; instance[i+2] = z;
    instance[i+3] = w; instance[i+4] = h; instance[i+5] = d;
    instance[i+6] = (colour >> 16) / 255;
    instance[i+7] = ((colour >> 8) & 255) / 255;
    instance[i+8] = (colour & 255) / 255;
    instance[i+9] = light;
  }
  function draw(width, height, yaw, pitch, span, centreY) {
    const c = Math.cos(yaw), s = Math.sin(yaw), v = Math.sin(pitch), u = Math.cos(pitch);
    const px = Math.min((width-32)/span[0], (height-112)/span[1]);
    const mid = height/2 - 1 + centreY * u * px;
    gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix3fv(basis, false, [c,-s*v,s*u, 0,u,v, -s,-c*v,c*u]);
    gl.uniform2f(scale, 2*px/width, 2*px/height);
    gl.uniform2f(offset, 0, 1 - 2*mid/height);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, instance, 0, used * 10);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, geometry.length/9, used);
    used = 0;
    return ([x,y,z]) => [width/2 + (x*c-z*s)*px, mid - (y*u-(x*s+z*c)*v)*px];
  }
  return {box, draw, dispose() {
    gl.deleteBuffer(model); gl.deleteBuffer(shapes); gl.deleteProgram(program);
  }};
}
