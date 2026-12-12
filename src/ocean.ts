// Orthographic tracking shot: a rigid hull travels along its heading above
// a wind-wave height field. Sunlight is evaluated against the moving normals.
const vertex = `attribute vec2 xy;varying vec2 uv;void main(){uv=vec2(xy.x,-xy.y)*.5+.5;gl_Position=vec4(xy,0.,1.);}`;
const fragment = `precision highp float;
varying vec2 uv;uniform sampler2D sea;uniform sampler2D hull;uniform float time;
const vec2 size=vec2(836.,470.);const vec2 fore=vec2(.547,-.837);const vec2 beam=vec2(.837,.547);
vec2 mirrorUv(vec2 p){return 1.-abs(mod(p,2.)-1.);}
float grain(vec2 p){return texture2D(sea,(vec2(8.,9.)+mirrorUv(p/vec2(301.,199.))*vec2(301.,199.))/size).r;}
float wave(vec2 p,float t){
 return sin(dot(p,vec2(.068,.118))-t*1.05)*.46+sin(dot(p,vec2(-.14,.105))-t*1.39)*.24+sin(dot(p,vec2(.097,.047))-t*.86)*.55+sin(dot(p,vec2(-.24,.126))-t*1.8)*.11;
}
void main(){
 vec2 panel=uv*size;
 // Camera follows most of the vessel's course, leaving a short forward lead-in.
 float lead=4.*sin(time*.785398-1.5);vec2 p=panel-fore*lead;
 vec2 centre=vec2(601.,235.);
 float yaw=.0022*sin(time*.43);mat2 turn=mat2(cos(yaw),-sin(yaw),sin(yaw),cos(yaw));
 vec2 shipP=turn*(p-centre)+centre;
 vec4 boat=texture2D(hull,clamp(shipP/size,0.,1.));
 vec2 world=panel+fore*(time*9.-lead);
 vec2 grad=vec2(wave(world+vec2(.6,0.),time)-wave(world-vec2(.6,0.),time),wave(world+vec2(0.,.6),time)-wave(world-vec2(0.,.6),time));
 vec3 normal=normalize(vec3(-grad*1.6,1.));vec3 halfVector=normalize(vec3(-.17,-.17,1.));
 float glint=pow(max(dot(normal,halfVector),0.),95.);
 vec2 refractP=world+grad*8.;
 vec2 eddy=vec2(sin(world.y*.024+world.x*.011),cos(world.x*.019-world.y*.016))*9.;
 float textureA=grain(refractP+eddy),textureB=grain(mat2(.82,.57,-.57,.82)*refractP*.84+vec2(-time*.8,73.)-eddy);
 float ocean=.024+.56*textureA+.44*textureB+.04*glint;
 // The bow wave splits, sweeps aft along both sides, and widens astern.
 vec2 bow=vec2(745.,22.);vec2 rel=shipP-bow;
 float aft=-dot(rel,fore),side=dot(rel,beam),along=clamp(aft,0.,500.);
 float width=52.*smoothstep(-16.,105.,along)-12.*smoothstep(365.,490.,along);
 float outside=abs(side)-width;float spread=9.+.056*along;
 float envelope=smoothstep(-24.,10.,aft)*exp(-max(0.,outside)*max(0.,outside)/(spread*spread*2.));
 float tail=exp(-pow(side/(40.+max(0.,aft-475.)*.18),2.))*smoothstep(459.,503.,aft);
 float band=exp(-pow((outside-8.-.045*along)/spread,2.));
 float foamMap=texture2D(sea,clamp(shipP/size,0.,1.)).r;
 float swirl=wave(world*.64,time*.64)*6.;
 float bubbles=grain(world*1.52+beam*swirl+fore*time*4.);
 float lace=grain(world*.78+vec2(swirl,time*1.5));
 float foam=clamp((bubbles*.95+lace*.65)*2.3,0.,1.);
 ocean+=envelope*(.08+band*.22+foamMap*.28)*foam + tail*.36*foam;
 // Retain localized patterns of breaking water and spray around the bow.
 float scan=fract(time*.29),b=fract(scan+.5);
 vec2 flow=fore*19.*envelope+beam*sign(side)*3.*envelope;
 vec2 wobble=grad*1.5;
 float f1=texture2D(sea,clamp((shipP+flow*scan+wobble)/size,0.,1.)).r;
 float f2=texture2D(sea,clamp((shipP+flow*b+wobble)/size,0.,1.)).r;
 float spray=mix(f1,f2,abs(scan*2.-1.));
 ocean=mix(ocean,max(ocean,spray*1.16),min(1.,envelope*1.35));
 vec3 water=vec3(ocean*.98,ocean,ocean*1.015);
 gl_FragColor=vec4(mix(water,boat.rgb,boat.a),1.);
}`;
export function createOcean(
  canvas: HTMLCanvasElement,
  poster: HTMLImageElement,
) {
  const gl = canvas.getContext("webgl", {
    antialias: false,
    alpha: false,
    powerPreference: "low-power",
    preserveDrawingBuffer: false,
  });
  if (!gl) return null;
  const shaders: WebGLShader[] = [],
    textures: WebGLTexture[] = [];
  const program = gl.createProgram(),
    buffer = gl.createBuffer();
  if (!program || !buffer) return null;
  function tidy() {
    textures.forEach((t) => gl!.deleteTexture(t));
    shaders.forEach((s) => gl!.deleteShader(s));
    gl!.deleteProgram(program);
    gl!.deleteBuffer(buffer);
    gl!.getExtension("WEBGL_lose_context")?.loseContext();
  }
  try {
    for (const [kind, src] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const s = gl.createShader(kind)!;
      shaders.push(s);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
        throw new Error("Shader unavailable");
      gl.attachShader(program, s);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      throw new Error("Renderer unavailable");
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      gl.STATIC_DRAW,
    );
    const a = gl.getAttribLocation(program, "xy");
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    const layer = document.createElement("canvas");
    layer.width = poster.naturalWidth;
    layer.height = poster.naturalHeight;
    const ctx = layer.getContext("2d")!;
    ctx.scale(layer.width / 836, layer.height / 470);
    // Trace the deck perimeter, bridge wings and bow mast in source coordinates.
    const silhouette = new Path2D(
      "M438 430 Q439 409 451 379 L456 373 454 370 460 355 465 352 475 339 466 333 470 325 482 329 584 178 651 82 Q678 38 702 28 Q724 18 741 21 L749 4 751 5 746 24 Q766 31 769 54 Q769 79 748 112 L633 296 576 385 Q551 433 505 459 L497 467 Z",
    );
    ctx.clip(silhouette);
    ctx.drawImage(poster, 0, 0, 836, 470);
    for (const [index, source, name] of [
      [0, poster, "sea"],
      [1, layer, "hull"],
    ] as const) {
      const tex = gl.createTexture()!;
      textures.push(tex);
      gl.activeTexture(gl.TEXTURE0 + index);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        source,
      );
      gl.uniform1i(gl.getUniformLocation(program, name), index);
    }
    const time = gl.getUniformLocation(program, "time");
    return {
      draw(seconds: number) {
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform1f(time, seconds);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
      dispose: tidy,
    };
  } catch {
    tidy();
    return null;
  }
}
