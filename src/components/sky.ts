// A painted sky that never repeats: layered clouds, a setting sun, stars and a moon.
const vertex = `attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;
const fragment = `precision highp float;
uniform vec2 size;uniform float time,day,travel;
float hash(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return v;}
vec3 tone(vec3 a,vec3 b,vec3 c,vec3 d){
 return mix(mix(mix(a,b,smoothstep(0.,.42,day)),c,smoothstep(.42,.72,day)),d,smoothstep(.72,1.,day));}
void main(){
 vec2 uv=gl_FragCoord.xy/size;
 vec2 q=vec2(uv.x,uv.y*size.y/size.x);
 float night=smoothstep(.7,1.,day);
 vec3 top=tone(vec3(.77,.74,.93),vec3(.86,.74,.88),vec3(.42,.32,.6),vec3(.055,.08,.27));
 vec3 mid=tone(vec3(.97,.84,.88),vec3(1.,.84,.76),vec3(.86,.5,.58),vec3(.13,.16,.42));
 vec3 low=tone(vec3(1.,.95,.82),vec3(1.,.9,.68),vec3(1.,.74,.47),vec3(.27,.25,.5));
 vec3 c=mix(low,mid,smoothstep(0.,.5,uv.y));c=mix(c,top,smoothstep(.42,1.,uv.y));
 // Sun sinks towards dusk.
 vec2 sun=vec2(.72,1.75-day*1.75);float s=distance(q,sun);
 c+=vec3(1.,.72,.4)*(exp(-s*s*5.)*.34+smoothstep(.13,.05,s)*.3)*(1.-night)*smoothstep(.02,.3,day);
 // Stars, then a crescent moon.
 vec2 g=q*17.+vec2(0.,travel*.35),cell=floor(g);float h=hash(cell);
 vec2 at=vec2(.2)+.6*vec2(hash(cell+7.),hash(cell+13.));float dist=length(fract(g)-at);
 c+=night*step(.55,h)*(.55+.45*sin(time*(1.+2.*h)+h*40.))*exp(-dist*dist*(260.-170.*step(.94,h)))*vec3(1.,.95,.8);
 vec2 m=q-vec2(.83,size.y/size.x-.36+(1.-night)*.5);
 float moon=smoothstep(.088,.082,length(m))*smoothstep(.078,.086,length(m-vec2(-.035,.022)));
 c+=night*(moon*vec3(1.,.91,.66)+.2*exp(-dot(m,m)*22.)*vec3(.7,.7,1.));
 // A shooting star every nine seconds.
 float k=fract(time/9.)*9.;vec2 dir=normalize(vec2(-1.,-.5)),from=vec2(.95,size.y/size.x*(.78+.1*sin(floor(time/9.)*4.)));
 vec2 r=q-from-dir*k*1.1;float along=dot(r,-dir),side=abs(dot(r,vec2(-dir.y,dir.x)));
 c+=night*step(k,1.3)*step(0.,along)*exp(-along*7.)*exp(-side*side*90000.)*vec3(1.,.95,.8);
 // Three cloud sheets drift at different depths; the emboss gives them brush relief.
 for(int i=0;i<3;i++){
  float z=float(i),speed=.25+z*.32;
  vec2 p=vec2(q.x*(1.5-z*.2)+time*.012*(1.+z)+z*9.,q.y*(3.1-z*.45)+travel*speed+z*5.);
  vec2 warp=vec2(fbm(p*1.3),fbm(p*1.3+4.));p+=warp*.9;
  float d=fbm(p),relief=d-fbm(p+vec2(-.09,.13));
  float cover=smoothstep(.5-z*.012,.56,d);
  vec3 lit=tone(vec3(1.,.96,.93),vec3(1.,.92,.83),vec3(1.,.72,.62),vec3(.42,.41,.72));
  vec3 shade=tone(vec3(.86,.77,.91),vec3(.93,.74,.77),vec3(.55,.36,.58),vec3(.17,.18,.46));
  vec3 cloud=mix(shade,lit,clamp(.5+relief*6.+(uv.y-.5)*.3,0.,1.));
  c=mix(c,cloud,cover*(.5+.16*z));
 }
 float grain=noise(gl_FragCoord.xy*.55)+.5*noise(gl_FragCoord.xy*vec2(.12,1.1));
 c*=.965+.05*grain;
 gl_FragColor=vec4(c,1.);
}`;
export function paint(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl", {
    alpha: false,
    antialias: false,
    powerPreference: "low-power",
  });
  if (!gl) return;
  const program = gl.createProgram()!;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(program, 0, "p");
  gl.linkProgram(program);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const at = (name: string) => gl.getUniformLocation(program, name);
  const size = at("size"),
    time = at("time"),
    day = at("day"),
    travel = at("travel");
  let scale = 0.8;
  return {
    draw(t: number, d: number, y: number) {
      const w = Math.round(canvas.clientWidth * scale),
        h = Math.round(canvas.clientHeight * scale);
      if (!w || !h) return;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
      gl.uniform2f(size, w, h);
      gl.uniform1f(time, t);
      gl.uniform1f(day, d);
      gl.uniform1f(travel, y);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    coarser() {
      scale = Math.max(0.35, scale * 0.8);
    },
    release() {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
