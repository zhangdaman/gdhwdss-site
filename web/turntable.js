(function(bundle) {
  'use strict';
  const vertex = `
    precision highp float;
    attribute vec3 position;
    attribute vec3 normal;
    attribute vec2 knitUV;
    attribute vec3 trims;
    attribute vec2 fabricUV;
    uniform mat3 rotation;
    uniform vec4 framing;
    varying vec3 N, cut;
    varying vec2 thread, pattern;
    void main(){
      vec3 p=rotation*position;
      float w=1.0-p.z/2.8;
      gl_Position=vec4((p.xy-framing.xy*w)*framing.zw, -2.25*p.z, w);
      N=rotation*normal;
      cut=trims;
      thread=knitUV;
      pattern=fabricUV;
    }`;
  const fragment = `
    precision highp float;
    varying vec3 N,cut;
    varying vec2 thread,pattern;
    uniform sampler2D baseImage, knitImage, mapImage, photoImage;
    uniform bool custom;
    uniform vec3 colors[3];
    float sat(float x) {return clamp(x,0.0,1.0);}
    vec3 curve(vec3 x) {
      vec3 d=max(x-vec3(.88),vec3(0.));
      return min(x,vec3(.88))+d/(vec3(1.)+6.1*d);
    }
    void main(){
      bool bare=thread.y<.043 || (abs(pattern.x-1.4)<.24 && abs(pattern.y-2.705)<.24);
      vec3 pigment=texture2D(baseImage,pattern).rgb;
      vec3 plain=texture2D(baseImage,vec2(.42,.245)).rgb;
      if(custom){
        vec3 mapValue=texture2D(mapImage,pattern).rgb;
        vec2 photoUV=mapValue.rg/max(.0001,mapValue.b);
        vec4 userColor=texture2D(photoImage,photoUV);
        pigment=mix(pigment,userColor.rgb,userColor.a*mapValue.b);
      }
      if(bare) pigment=plain;
      float edge=max(cut.y,cut.z);
      vec3 accent=cut.y>cut.z?colors[1]:colors[0];
      pigment=mix(pigment,accent,smoothstep(0.,1.,edge));
      pigment=mix(pigment,colors[2],smoothstep(0.,1.,(.006-thread.y)*1000.)+.86*smoothstep(0.,1.,(.0017-abs(.013-thread.y))*1040.));
      float f=texture2D(knitImage,(thread*1023.+.5)/1024.).r*(255./158.);
      float seam=smoothstep(0.,1.,edge+2.8)*smoothstep(0.,1.,-edge-1.7);
      f*=1.-.115*sat(1.-abs(edge))-.07*seam;
      float key=sat(dot(N,vec3(-.58,.44,.68)));
      float fill=sat(dot(N,vec3(.58,-.59,.57)));
      float rim=sat(dot(N,vec3(.9,.26,-.35)));
      float bounce=sat(dot(N,vec3(-.89,.15,-.40)));
      float facing=sat(1.-N.z);
      float soft=.43+.648*key+.138*fill+.345*rim*rim+.27*bounce;
      float velour=.049*facing*facing+.041*rim*rim+.055*bounce*bounce;
      float sheen=.048*key*key+.126*rim*rim*rim+.049*bounce*bounce;
      float chalk=cut.x*(sheen*(.56+f*.44)+velour);
      vec3 diffuse=soft*cut.x*f*(pigment+vec3(.018*key,.012*fill,.044*fill));
      gl_FragColor=vec4(curve(diffuse+chalk*vec3(.96,1.,1.04+.34*rim)),1.);
    }`;

  function transform(yaw) {
    const r=Math.PI/180, a=yaw*r, b=13*r, c=0*r;
    const ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),cc=Math.cos(c),sc=Math.sin(c);
    // Column-major Y spin, X pitch, Z tilt.
    return new Float32Array([
      cc*ca-sc*sb*sa,sc*ca+cc*sb*sa,-cb*sa,
      -sc*cb,cc*cb,sb,
      cc*sa+sc*sb*ca,sc*sa-cc*sb*ca,cb*ca
    ]);
  }
  function bounds(v,m) {
    let l=1,r=-1,t=-1,b=1;
    for(let i=0;i<v.length;i+=13){
      const x=v[i],y=v[i+1],z=v[i+2];
      const inv=1/(1-(m[2]*x+m[5]*y+m[8]*z)/2.8);
      const u=(m[0]*x+m[3]*y+m[6]*z)*inv;
      const h=(m[1]*x+m[4]*y+m[7]*z)*inv;
      if(u<l)l=u;if(u>r)r=u;if(h>t)t=h;if(h<b)b=h;
    }
    return [(l+r)*.5,(b+t)*.5,1.86/Math.max(r-l,t-b)];
  }

  function create(gl, data) {
    function compile(type,src) {
      const shader=gl.createShader(type);
      gl.shaderSource(shader,src);
      gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      return shader;
    }
    const program=gl.createProgram();
    gl.attachShader(program,compile(gl.VERTEX_SHADER,vertex));
    gl.attachShader(program,compile(gl.FRAGMENT_SHADER,fragment));
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const packed = new Uint16Array(data, 0, bundle.vertexBytes / 2);
    const vertices = new Float32Array(packed.length);
    const indices = new Uint16Array(data, bundle.vertexBytes, bundle.indexBytes / 2);
    for(let i=0;i<packed.length;i++)vertices[i]=bundle.lo[i%13]+bundle.step[i%13]*packed[i];
    function buffer(target,v) {
      const b=gl.createBuffer();
      gl.bindBuffer(target,b);gl.bufferData(target,v,gl.STATIC_DRAW);
    }
    buffer(gl.ARRAY_BUFFER,vertices);
    buffer(gl.ELEMENT_ARRAY_BUFFER,indices);
    function attr(name,count,start) {
      const a=gl.getAttribLocation(program,name);
      gl.enableVertexAttribArray(a);
      gl.vertexAttribPointer(a,count,gl.FLOAT,false,52,start*4);
    }
    attr('position',3,0);attr('normal',3,3);attr('knitUV',2,6);
    attr('trims',3,8);attr('fabricUV',2,11);
    const uniform=n=>gl.getUniformLocation(program,n);
    const R=uniform('rotation'),F=uniform('framing'),C=uniform('colors[0]'),P=uniform('custom');
    ['baseImage','knitImage','mapImage','photoImage'].forEach((n,i)=>gl.uniform1i(uniform(n),i));
    gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);
    gl.clearColor(0,0,0,0);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
    const bind=(i,t)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t)};
    function parameters(repeat) {
      const target=gl.TEXTURE_2D, wrap=repeat?gl.REPEAT:gl.CLAMP_TO_EDGE;
      gl.texParameteri(target,gl.TEXTURE_WRAP_S,wrap);
      gl.texParameteri(target,gl.TEXTURE_WRAP_T,wrap);
      gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(target,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.generateMipmap(target);
    }
    const textures=new Map();
    function load(name,src,repeat) {
      if(!textures.has(name))textures.set(name,new Promise((resolve,reject)=>{
        const im=new Image();
        im.onload=()=>{
          try{
            if(gl.isContextLost()) throw Error('WebGL context lost');
            const texture=gl.createTexture();
            bind(0,texture);
            gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);
            parameters(repeat);
            resolve(texture);
          }catch(e){reject(e)}
        };
        im.onerror=()=>reject(Error('Could not decode '+name));
        im.src=src;
      }));
      return textures.get(name);
    }
    const photoTex=gl.createTexture();
    let source=null, sequence=0;
    function upload(pixels) {
      bind(3,photoTex);
      if(source===pixels)return;
      const data=pixels?new Uint8Array(pixels.buffer,pixels.byteOffset,pixels.byteLength):new Uint8Array(4);
      const side=pixels?256:1;
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,side,side,0,gl.RGBA,gl.UNSIGNED_BYTE,data);
      parameters(false);source=pixels;
    }
    source=undefined;upload(null);
    async function draw(yaw=0,style=0,photo=null) {
      const id=++sequence;
      if(gl.isContextLost())throw Error('WebGL context lost');
      const p=photo&&photo.byteLength===262144?photo:null;
      const i=(style|0)&3;
      const [tex,knit,map]=await Promise.all([
        load((p?'b':'p')+i,(p?bundle.blanks:bundle.prints)[i],true),
        load('cotton',bundle.knit,false),load('lookup',bundle.uv,true)
      ]);
      if(id!==sequence)return false;
      bind(0,tex);bind(1,knit);bind(2,map);upload(p);
      const m=transform(yaw),[cx,cy,scale]=bounds(vertices,m);
      const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
      gl.viewport(0,0,w,h);
      gl.uniformMatrix3fv(R,false,m);
      gl.uniform4f(F,cx,cy,scale*Math.min(1,h/w),scale*Math.min(1,w/h));
      gl.uniform3fv(C,new Float32Array(bundle.trims[i]));
      gl.uniform1i(P,p?1:0);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
      return true;
    }
    return {draw};
  }

  window.makeSpin=function(canvas) {
    try{
      const gl=canvas.getContext('webgl',{alpha:true,antialias:true,depth:true,preserveDrawingBuffer:true});
      if(!gl)return null;
      // Fetch the mesh only if someone actually rotates the preview.
      let renderer;
      async function load(){
        const response=await fetch('web/mesh.bin');
        if(!response.ok)throw Error('Mesh unavailable');
        const bytes=await response.arrayBuffer();
        if(bytes.byteLength!==bundle.vertexBytes+bundle.indexBytes)throw Error('Incomplete mesh');
        return create(gl,bytes);
      }
      return {async draw(...args){
        if(!renderer)renderer=load();
        return (await renderer).draw(...args);
      }};
    }catch(e){return null}
  };
})({
  "lo": [
    -0.12098686736822128,
    -0.28506937191169707,
    -0.0445537231862545,
    -0.9996618628501892,
    -0.9999061226844788,
    -1.0,
    0.0,
    0.0,
    0.3178621828556061,
    -1422.892822265625,
    -184.88941955566406,
    0.39097916448772707,
    -0.28
  ],
  "step": [
    3.714893819575107e-06,
    8.720170386121935e-06,
    1.7991825395930302e-06,
    3.050606010834576e-05,
    3.0514966925867475e-05,
    3.0518043793392844e-05,
    1.5259021896696422e-05,
    1.5259021896696422e-05,
    1.0408755888371007e-05,
    0.022098417944954346,
    0.003300716970299223,
    3.7629106905624166e-05,
    7.423723870983754e-05
  ],
  "trims": [
    [
      0.3490196168422699,
      0.18039216101169586,
      0.16470588743686676,
      0.3490196168422699,
      0.18039216101169586,
      0.16470588743686676,
      0.3490196168422699,
      0.18039216101169586,
      0.16470588743686676
    ],
    [
      0.10196078568696976,
      0.16078431904315948,
      0.22745098173618317,
      0.10196078568696976,
      0.16078431904315948,
      0.22745098173618317,
      0.10196078568696976,
      0.16078431904315948,
      0.22745098173618317
    ],
    [
      0.45098039507865906,
      0.21176470816135406,
      0.2549019753932953,
      0.45098039507865906,
      0.21176470816135406,
      0.2549019753932953,
      0.45098039507865906,
      0.21176470816135406,
      0.2549019753932953
    ],
    [
      0.0784313753247261,
      0.1764705926179886,
      0.16862745583057404,
      0.0784313753247261,
      0.1764705926179886,
      0.16862745583057404,
      0.0784313753247261,
      0.1764705926179886,
      0.16862745583057404
    ]
  ],
  "knit": "web/spin-knit.jpeg",
  "uv": "web/spin-uv.png",
  "prints": [
    "web/spin-prints0.webp",
    "web/spin-prints1.webp",
    "web/spin-prints2.webp",
    "web/spin-prints3.webp"
  ],
  "blanks": [
    "web/spin-blanks0.webp",
    "web/spin-blanks1.webp",
    "web/spin-blanks2.webp",
    "web/spin-blanks3.webp"
  ],
  "vertexBytes": 1421784,
  "indexBytes": 625536
});


// The flat render stays in place until a matching frame has been drawn.
(() => {
  'use strict';
  const $=id=>document.getElementById(id);
  const view=$('spin-view'), pad=$('spin-hit'), button=$('rotate');
  const product=view.parentElement;
  let renderer;
  try { renderer=window.makeSpin?.(view); } catch { return; }
  if(!renderer)return;

  let current=null, desired=0, shown=0, revision=0, frame=0;
  let drag=null, spinning=false, disabled=false;
  const wrap=yaw=>((yaw%360)+360)%360;
  function describe(){
    const en=document.documentElement.lang==='en';
    const text=spinning
      ?(en?'Pause rotation':'暂停旋转')
      :(en?'Spin 360° or drag the sock':'旋转一圈，也可左右拖动袜子');
    button.title=text;
    button.setAttribute('aria-label',text);
    button.classList.toggle('playing',spinning);
    button.querySelector('span').textContent=spinning?(en?'Pause':'暂停'):'360°';
  }
  new MutationObserver(describe).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  function idle(){
    revision++;
    cancelAnimationFrame(frame);
    frame=0;
    if(spinning){spinning=false;describe();}
    if(drag){
      const pointer=drag.id;
      drag=null;
      pad.classList.remove('dragging');
      if(pad.hasPointerCapture(pointer)) pad.releasePointerCapture(pointer);
    }
  }
  function atRest(){
    view.hidden=true;
    product.classList.remove('turned');
    shown=desired=0;
    pad.setAttribute('aria-valuenow','0');
    pad.setAttribute('aria-valuetext','0°');
  }
  function update(value){
    idle();
    current=value;
    atRest();
    button.disabled=!current;
    button.hidden=disabled||!current;
    pad.hidden=disabled||!current;
    describe();
  }
  function unavailable(){
    disabled=true;
    update(null);
  }
  view.addEventListener('webglcontextlost',unavailable);
  window.addEventListener('knit-loading',()=>update(null));
  window.addEventListener('knit-update',e=>update(e.detail));
  update(window.getKnitPreview?.());

  async function paint(yaw,id){
    if(!current||disabled||revision!==id)return false;
    const {style,photo}=current;
    try{
      const painted=await renderer.draw(yaw,style,photo);
      if(!painted||id!==revision||disabled)return false;
      shown=wrap(yaw);
      const degree=Math.round(shown)%360;
      pad.setAttribute('aria-valuenow',String(degree));
      pad.setAttribute('aria-valuetext',degree+'°');
      product.classList.add('turned');
      view.hidden=false;
      return true;
    }catch{
      if(id===revision)unavailable();
      return false;
    }
  }
  function seek(angle){
    desired=wrap(angle);
    if(frame)return;
    frame=requestAnimationFrame(()=>{
      frame=0;
      const id=++revision;
      if(desired===0)atRest();
      else paint(desired,id);
    });
  }
  async function spin(){
    if(!current||disabled)return;
    const wasSpinning=spinning;
    idle();
    desired=shown;
    if(wasSpinning)return;
    const start=shown>180?shown-360:shown;
    const id=revision;
    spinning=true;
    describe();
    // Load this style's textures before starting the clock.
    if(!(await paint(start,id))||id!==revision)return;
    const begin=performance.now();
    const duration=2250*(360-start)/360;
    function tick(time){
      if(id!==revision)return;
      frame=0;
      const t=Math.max(0,(time-begin)/duration);
      if(t>=1){idle();atRest();return;}
      // Constant speed between short acceleration and deceleration ramps.
      const p=t<.15?t*t/.30:t>.85?.85-(1-t)*(1-t)/.30:t-.075;
      desired=start+(360-start)*p/.85;
      paint(desired,id);
      frame=requestAnimationFrame(tick);
    }
    frame=requestAnimationFrame(tick);
  }
  button.addEventListener('click',spin);
  pad.addEventListener('pointerdown',e=>{
    if(!current||disabled||!e.isPrimary||e.button!==0)return;
    idle();
    desired=shown;
    drag={id:e.pointerId,x:e.clientX,yaw:shown,width:Math.max(160,pad.clientWidth)};
    pad.setPointerCapture(e.pointerId);
    pad.classList.add('dragging');
  });
  pad.addEventListener('pointermove',e=>{
    if(drag&&drag.id===e.pointerId)seek(drag.yaw+(e.clientX-drag.x)*360/drag.width);
  });
  function release(e){
    if(!drag||drag.id!==e.pointerId)return;
    drag=null;
    pad.classList.remove('dragging');
    if(pad.hasPointerCapture(e.pointerId)) pad.releasePointerCapture(e.pointerId);
  }
  ['pointerup','pointercancel','lostpointercapture'].forEach(type=>pad.addEventListener(type,release));
  function keys(e){
    if(!current||disabled||e.metaKey||e.altKey||e.ctrlKey)return;
    if(e.currentTarget===pad&&(e.key==='Enter'||e.key===' ')){
      e.preventDefault(); if(!e.repeat)spin(); return;
    }
    const step=e.shiftKey?45:15;
    const moves={ArrowLeft:-step,ArrowDown:-step,ArrowRight:step,ArrowUp:step};
    if(!Object.hasOwn(moves,e.key)&&!['Home','End','Escape'].includes(e.key))return;
    e.preventDefault();
    const from=spinning?shown:desired;
    idle();
    if(e.key==='Home'||e.key==='Escape')atRest();
    else seek(e.key==='End'?359:from+moves[e.key]);
  }
  button.addEventListener('keydown',keys);
  pad.addEventListener('keydown',keys);
})();
