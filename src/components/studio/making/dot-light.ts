// The light that plays while Mellox makes something: a band of light bends its
// way across a field of tiny lime, green and blue dots, rests in the dark for a
// beat, and comes back from another side. When the picture is ready the same
// light sweeps the dots away and the picture is there.
//
// One WebGL context draws every tile on the page (browsers allow only a few),
// and each tile is an ordinary 2D canvas it is copied to. Tiles off screen are
// not drawn, and a tab in the background draws nothing. Browser only.

/** Seconds one pass of the light takes, rest included. */
export const LIGHT_PASS_SECONDS = 4.2;
/** Milliseconds the light takes to sweep the finished picture clear. */
export const REVEAL_MS = 1100;

export type DotLightOptions = {
  /** Any number; tiles with different seeds never move together. */
  seed: number;
  dark: boolean;
  /** Draw only the light and dots, for a picture that shows underneath. */
  over: boolean;
  /** Hold one good-looking frame instead of moving. */
  still: boolean;
};

export type DotLight = {
  set: (next: Partial<DotLightOptions>) => void;
  /** Sweep the dots away. Runs once; `onDone` fires when nothing is left. */
  reveal: (onDone: () => void) => void;
  destroy: () => void;
};

const VERTEX = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";

const FRAGMENT = `
precision highp float;
uniform vec2 uSize;   // css pixels
uniform float uScale; // device pixels per css pixel
uniform float uTime;
uniform float uSeed;
uniform float uDark;
uniform float uOver;
uniform float uReveal; // 0 while making, then 0..1

float hash(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 v){
  vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
}
// Distance to the nearest point of a triangular lattice with spacing 1.
float lattice(vec2 v){
  vec2 r=vec2(1.,1.7320508),h=r*.5;
  vec2 a=mod(v,r)-h,b=mod(v-h,r)-h;
  return sqrt(min(dot(a,a),dot(b,b)));
}
// One pass of the light: a soft bent band crossing on its own heading.
float band(vec2 p,float k,float f,float lead){
  float a=uSeed*6.2831+k*2.39996;
  vec2 d=vec2(cos(a),sin(a));
  float along=dot(p,d),across=dot(p,vec2(-d.y,d.x));
  along+=.17*sin(across*3.1+k*1.7+f*1.6)+.07*sin(across*6.3-f*2.4+k);
  float at=mix(-1.28,1.28,f)+lead;
  float x=along-at;
  // The front edge is crisper than the tail it leaves behind.
  return x>0.?smoothstep(.34,0.,x):smoothstep(-.62,0.,x);
}
float light(vec2 p,float lead){
  float t=uTime/${LIGHT_PASS_SECONDS.toFixed(1)}+uSeed*7.;
  float k=floor(t),f=fract(t);
  f=mix(f,f*f*(3.-2.*f),.35);
  return clamp(max(band(p,k,f,lead),band(p,k-1.,f+1.,lead)),0.,1.);
}
void main(){
  vec2 px=vec2(gl_FragCoord.x,uSize.y*uScale-gl_FragCoord.y)/uScale;
  float small=min(uSize.x,uSize.y);
  vec2 p=(px-.5*uSize)/small;           // centred, short side = 1
  vec2 fit=p*small/max(uSize.x,uSize.y); // fits the light to long shapes

  // A slow swell bends the grid, so the dots shimmer as the light crosses.
  float swell=dot(p,p);
  vec2 warp=p*(1.-.09*swell)+.012*vec2(sin(p.y*4.+uTime*.35),cos(p.x*4.-uTime*.3));
  float gap=clamp(small/44.,3.6,13.);
  vec2 g=warp*small/gap;

  float lead=light(fit*1.15,.075);
  float mid=light(fit*1.15,0.);
  float tail=light(fit*1.15,-.075);

  float soft=.75/gap;
  float ra=mix(.10,.255,tail),rb=mix(.10,.255,mid),rc=mix(.10,.255,lead);
  float a=smoothstep(ra+soft,ra-soft,lattice(g))*tail;
  float b=smoothstep(rb+soft,rb-soft,lattice(g+vec2(.5,.288675)))*mid;
  float c=smoothstep(rc+soft,rc-soft,lattice(g+vec2(0.,.57735)))*lead;

  vec3 base=mix(vec3(.945,.957,.937),vec3(.086,.098,.098),uDark);
  vec3 lime=mix(vec3(.53,.80,.10),vec3(.83,.96,.34),uDark);
  vec3 green=mix(vec3(.05,.72,.36),vec3(.20,.90,.45),uDark);
  vec3 blue=mix(vec3(.10,.56,.96),vec3(.22,.55,1.),uDark);
  vec3 haze=mix(vec3(.80,.93,.80),vec3(.36,.42,.39),uDark);

  float glow=(tail+mid+lead)/3.;
  float hazeA=glow*mix(.62,.60,uDark);
  vec3 col=mix(base,haze,hazeA);
  float alpha=mix(1.,hazeA*.55,uOver);
  float strength=mix(.92,.88,uDark);
  col=mix(col,lime,a*strength);
  col=mix(col,green,b*strength);
  col=mix(col,blue,c*strength);
  alpha=max(alpha,max(a,max(b,c))*.9);

  // While it is being made the edge is out of focus; the reveal sharpens it.
  vec2 q=abs(px-.5*uSize)-.5*uSize;
  float inset=-max(q.x,q.y);
  float feather=clamp(small*.035,1.5,14.)*(1.-smoothstep(0.,.35,uReveal));
  float corner=small*.09;
  vec2 cq=abs(px-.5*uSize)-.5*uSize+corner;
  float sd=length(max(cq,0.))+min(max(cq.x,cq.y),0.)-corner;
  if(feather>.01) alpha*=smoothstep(0.,feather,-sd);

  if(uReveal>0.){
    // A bent front carries the light over the picture; behind it the veil
    // falls apart into dots, then nothing.
    vec2 dir=normalize(vec2(.8,.6));
    float order=dot(fit,dir)*.62+.5+(noise(p*2.6+uSeed*19.)-.5)*.55;
    float front=mix(-.42,1.5,uReveal);
    float d=front-order;                // above 0: the light has passed
    float gone=clamp(d/.34,0.,1.);
    float hole=smoothstep(gone*.86-soft,gone*.86+soft,lattice(g*.62));
    float keep=d<0.?1.:hole*(1.-smoothstep(.55,1.,gone));
    float flare=exp(-d*d/.012)*(1.-smoothstep(.86,1.,uReveal));
    alpha*=keep;
    float spark=smoothstep(.2+soft,.2-soft,lattice(g*.62))*exp(-d*d/.05)*(1.-smoothstep(.86,1.,uReveal));
    float white=clamp(flare*.72+spark*.85,0.,1.);
    col=mix(col,vec3(1.),white);
    alpha=max(alpha,white);
  }
  alpha=clamp(alpha,0.,1.);
  // A little grain keeps the soft glow from showing steps.
  col+=(hash(gl_FragCoord.xy)-.5)/160.;
  gl_FragColor=vec4(col*alpha,alpha);
}`;

type Tile = DotLightOptions & {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  visible: boolean;
  dirty: boolean;
  revealAt: number | null;
  onDone: (() => void) | null;
};

type Renderer = {
  canvas: HTMLCanvasElement;
  gl: WebGLRenderingContext;
  at: Record<string, WebGLUniformLocation | null>;
};

let renderer: Renderer | null | undefined;
const tiles = new Set<Tile>();
let frame = 0;
let lastDraw = 0;

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  if (process.env.NODE_ENV !== "production") console.warn(gl.getShaderInfoLog(shader));
  return null;
}

function getRenderer(): Renderer | null {
  if (renderer !== undefined) return renderer;
  renderer = null;
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl", {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: "low-power",
  });
  if (!gl) return null;
  const program = gl.createProgram();
  const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
  const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
  if (!program || !vertex || !fragment) return null;
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "p");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  const at: Renderer["at"] = {};
  for (const name of ["uSize", "uScale", "uTime", "uSeed", "uDark", "uOver", "uReveal"])
    at[name] = gl.getUniformLocation(program, name);
  // A lost context (the GPU was reset) is built again on the next frame.
  canvas.addEventListener("webglcontextlost", () => {
    renderer = undefined;
    schedule();
  });
  renderer = { canvas, gl, at };
  return renderer;
}

/** A tile's drawing scale: sharp, but never more than about a megapixel. */
function scaleFor(tile: Tile) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  return Math.min(dpr, Math.sqrt(1_000_000 / Math.max(1, tile.width * tile.height)));
}

function draw(tile: Tile, now: number) {
  const r = getRenderer();
  if (!r || tile.width < 2 || tile.height < 2) return;
  const scale = scaleFor(tile);
  const w = Math.round(tile.width * scale);
  const h = Math.round(tile.height * scale);
  // The shared canvas only ever grows, so tiles of two sizes don't fight.
  if (r.canvas.width < w) r.canvas.width = w;
  if (r.canvas.height < h) r.canvas.height = h;
  if (tile.canvas.width !== w) tile.canvas.width = w;
  if (tile.canvas.height !== h) tile.canvas.height = h;
  const { gl, at } = r;
  const progress = tile.revealAt === null ? 0 : (now - tile.revealAt) / REVEAL_MS;
  gl.viewport(0, 0, w, h);
  gl.uniform2f(at.uSize, tile.width, tile.height);
  gl.uniform1f(at.uScale, scale);
  // The still frame is one where the light is about half way across.
  gl.uniform1f(
    at.uTime,
    tile.still
      ? (Math.ceil(tile.seed * 7) - tile.seed * 7 + 0.52) * LIGHT_PASS_SECONDS
      : now / 1000,
  );
  gl.uniform1f(at.uSeed, tile.seed);
  gl.uniform1f(at.uDark, tile.dark ? 1 : 0);
  gl.uniform1f(at.uOver, tile.over ? 1 : 0);
  gl.uniform1f(at.uReveal, Math.max(0, Math.min(1, progress)));
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  tile.ctx.clearRect(0, 0, w, h);
  tile.ctx.drawImage(r.canvas, 0, r.canvas.height - h, w, h, 0, 0, w, h);
  tile.dirty = false;
}

function tick(now: number) {
  frame = 0;
  const revealing = [...tiles].some((t) => t.revealAt !== null);
  // 30 frames a second is plenty for a drifting light; the reveal gets them all.
  const due = revealing || now - lastDraw >= 31;
  if (due) {
    lastDraw = now;
    for (const tile of [...tiles]) {
      if (tile.revealAt !== null && now - tile.revealAt >= REVEAL_MS) {
        const done = tile.onDone;
        tile.ctx.clearRect(0, 0, tile.canvas.width, tile.canvas.height);
        tiles.delete(tile);
        done?.();
        continue;
      }
      if (tile.visible && (!tile.still || tile.dirty || tile.revealAt !== null)) draw(tile, now);
    }
  }
  if ([...tiles].some((t) => t.revealAt !== null || (t.visible && (!t.still || t.dirty))))
    schedule();
}

function schedule() {
  if (!frame && tiles.size) frame = requestAnimationFrame(tick);
}

/** Starts the light on a canvas; null when this browser can't draw it. */
export function startDotLight(
  canvas: HTMLCanvasElement,
  options: DotLightOptions,
): DotLight | null {
  if (!getRenderer()) return null;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const tile: Tile = {
    ...options,
    canvas,
    ctx,
    width: canvas.clientWidth,
    height: canvas.clientHeight,
    visible: true,
    dirty: true,
    revealAt: null,
    onDone: null,
  };
  const size = new ResizeObserver(() => {
    tile.width = canvas.clientWidth;
    tile.height = canvas.clientHeight;
    tile.dirty = true;
    schedule();
  });
  const sight = new IntersectionObserver(([entry]) => {
    tile.visible = entry.isIntersecting;
    tile.dirty = true;
    schedule();
  });
  size.observe(canvas);
  sight.observe(canvas);
  tiles.add(tile);
  schedule();
  return {
    set(next) {
      Object.assign(tile, next);
      tile.dirty = true;
      schedule();
    },
    reveal(onDone) {
      if (tile.revealAt !== null) return;
      tile.onDone = onDone;
      tile.revealAt = performance.now();
      schedule();
    },
    destroy() {
      tiles.delete(tile);
      size.disconnect();
      sight.disconnect();
      if (!tiles.size && frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    },
  };
}

/** A steady number between 0 and 1 for a piece, so its light is its own. */
export function lightSeed(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return ((h >>> 0) % 997) / 997;
}
