/* Small embedded viewer for Mauqa's opaque, indexed, texture-free GLB.
   Usage: const bird = window.mountBird(canvas, bytes); bird?.setActive(true);
   Call bird?.destroy() when the canvas is removed. Requires WebGL 2. */
(() => {
  'use strict';

  // Matrices use glTF's column-major order. Fold the static scene graph once.
  function localMatrix(node) {
    if (node.matrix) return node.matrix;
    const [x,y,z,w] = node.rotation || [0,0,0,1];
    const [a,b,c] = node.scale || [1,1,1];
    return [
      a*(1-2*y*y-2*z*z), a*2*(x*y+w*z), a*2*(x*z-w*y), 0,
      b*2*(x*y-w*z), b*(1-2*x*x-2*z*z), b*2*(y*z+w*x), 0,
      c*2*(x*z+w*y), c*2*(y*z-w*x), c*(1-2*x*x-2*y*y), 0,
      ...(node.translation || [0,0,0]), 1
    ];
  }
  function multiply(a,b) {
    const out = new Float32Array(16);
    for (let i=0; i<16; ++i) {
      const row=i%4, col=i-row;
      for (let k=0; k<4; ++k) out[i] += a[row+4*k]*b[col+k];
    }
    return out;
  }

  function unpack(bytes) {
    const file = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const word = off => file.getUint32(off,true);
    if (word(0)!==0x46546c67 || word(4)!==2 || word(16)!==0x4e4f534a)
      throw Error('Expected a glTF 2.0 binary');
    const end=20+word(12);
    if (word(end+4)!==0x004e4942) throw Error('Missing GLB geometry');
    const scene = JSON.parse(new TextDecoder().decode(bytes.subarray(20,end)));
    return { scene, data: bytes.subarray(end+8,end+8+word(end)) };
  }

  // Orthographic camera and local eye squash. Work in view space for lighting.
  const vertex = `#version 300 es
  layout(location=0) in vec3 position;
  layout(location=1) in vec3 normal;
  uniform mat4 model;
  uniform mat3 view;
  uniform vec2 motion;
  uniform vec2 lid;
  out vec3 N, P;
  void main() {
    vec3 p = position;
    p.y = (p.y + lid.y) * lid.x - lid.y;
    vec3 world = (model*vec4(p,1.)).xyz;
    P = view * (world - vec3(0.,1.55,0.));
    P.xy += motion;
    N = view * transpose(inverse(mat3(model))) * (normal / vec3(1.,lid.x,1.));
    gl_Position = vec4(P.xy/1.72, -P.z/4., 1.);
  }`;

  const shade = `#version 300 es
  precision highp float;
  precision highp sampler2D;
  in vec3 N, P;
  out vec4 color;
  uniform vec4 pigment;
  uniform sampler2D depthMap;

  // Short-range ambient occlusion from an orthographic depth texture. Discard
  // distant samples so the contours of the bird stay clean against the page.
  float contact(vec3 n, float grain) {
    vec2 uv = gl_FragCoord.xy / vec2(textureSize(depthMap,0));
    float angle = grain*6.28318;
    vec2 ray = vec2(cos(angle),sin(angle));
    float cover = 0.;
    for (int i=0; i<16; ++i) {
      ray = mat2(-.73737,.67549,-.67549,-.73737)*ray;
      vec2 d = ray * (.011+.009*float(i));
      float z = (.5-texture(depthMap,uv+d/3.44).r)*8.;
      vec3 v = vec3(d,z-P.z);
      float distanceToSample = length(v);
      float facing = max(0.,dot(n,v)-.005)/distanceToSample;
      cover += facing*(1.-smoothstep(.044,.35,distanceToSample));
    }
    return max(.48, 1.-.115*cover);
  }
  vec3 toSRGB(vec3 x) {
    return mix(12.92*x,1.055*pow(x,vec3(1./2.4))-.055,step(vec3(.0031308),x));
  }
  void main() {
    vec3 n=normalize(N);
    float rough=clamp(pigment.a,.06,1.);
    float gloss=pow(1.-rough,2.);
    vec3 light=normalize(vec3(-.72,.89,.74));
    vec3 bounce=normalize(vec3(.83,.15,.61));
    vec3 halfVec=normalize(light+vec3(0.,0.,1.));
    float key=max(0.,(dot(n,light)+.26)/1.26);
    float fill=max(0.,(dot(n,bounce)+.26)/1.26);
    float rim=pow(1.-clamp(n.z,0.,1.),2.);
    float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005838))));
    float ao=contact(n,grain);
    vec3 daylight=vec3(.425,.389,.335)+.735*key*vec3(1.,.973,.935)+.162*fill;
    daylight+=.113*max(0.,n.y)+.055*max(0.,-n.y)*vec3(1.,.64,.39);
    vec3 rgb = pigment.rgb * daylight * ao;
    // Soft grazing light on felt, plus a broad reflected softbox on glossy eyes.
    rgb += (sqrt(pigment.rgb)+.1)*rim*(.06+.19*key)*ao;
    rgb += (.023+.53*gloss)*pow(max(0.,dot(n,halfVec)),mix(15.,150.,gloss))*ao;
    rgb += .073*gloss*smoothstep(.18,.72,n.y)*ao;
    // Very fine, stable texture for the matte surfaces.
    rgb*=1.+.139*rough*(grain-.5);
    // Smooth highlight rolloff and linear to sRGB conversion.
    rgb=min(rgb,vec3(.84))+.16*(1.-exp(-max(rgb-.84,vec3(0.))/.16));
    color=vec4(toSRGB(rgb),1.);
  }`;

  window.mountBird = function mountBird(canvas, bytes) {
    const gl=canvas.getContext('webgl2',{
      antialias:true, alpha:true, premultipliedAlpha:true, depth:true
    });
    if (!gl) return null;
    const cleanups=[];
    let dead=false, raf=0, active=false, visible=true;
    function destroy() {
      if (dead) return;
      dead=true;
      cancelAnimationFrame(raf);
      while (cleanups.length) cleanups.pop()();
    }
    function listen(target,event,fn) {
      target.addEventListener(event,fn);
      cleanups.push(()=>target.removeEventListener(event,fn));
    }

    try {
      const {scene,data}=unpack(bytes);
      canvas.width=canvas.height=400;
      const resource=(kind,...args)=>{
        const handle=gl['create'+kind](...args);
        if (!handle) throw Error('GL allocation failed');
        cleanups.push(()=>gl['delete'+kind](handle));
        return handle;
      };
      function compile(type,text) {
        const shader=resource('Shader',type);
        gl.shaderSource(shader,text);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
        return shader;
      }
      const vs=compile(gl.VERTEX_SHADER,vertex);
      function program(text) {
        const handle=resource('Program');
        gl.attachShader(handle,vs);
        gl.attachShader(handle,compile(gl.FRAGMENT_SHADER,text));
        gl.linkProgram(handle);
        if (!gl.getProgramParameter(handle,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(handle));
        const u={handle};
        for (const key of ['model','view','motion','pigment','lid','depthMap'])
          u[key]=gl.getUniformLocation(handle,key);
        return u;
      }
      const studio=program(shade);
      const depthOnly=program('#version 300 es\nvoid main(){}');
      const depth=resource('Texture');
      gl.bindTexture(gl.TEXTURE_2D,depth);
      gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,canvas.width,canvas.height);
      for (const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])
        gl.texParameteri(gl.TEXTURE_2D,key,gl.NEAREST);
      for (const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])
        gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE);
      const fbo=resource('Framebuffer');
      gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depth,0);
      gl.drawBuffers([gl.NONE]);
      gl.readBuffer(gl.NONE);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)
        throw Error('Unsupported depth target');

      const sources=new Map(), parts=[];
      function bind(index,target,slot) {
        const acc=scene.accessors[index], v=scene.bufferViews[acc.bufferView];
        const key=target+':'+acc.bufferView;
        if (!sources.has(key)) {
          const buf=resource('Buffer');
          const offset=v.byteOffset||0;
          gl.bindBuffer(target,buf);
          gl.bufferData(target,data.subarray(offset,offset+v.byteLength),gl.STATIC_DRAW);
          sources.set(key,buf);
        } else gl.bindBuffer(target,sources.get(key));
        if (target===gl.ARRAY_BUFFER) {
          gl.enableVertexAttribArray(slot);
          gl.vertexAttribPointer(slot,3,acc.componentType,!!acc.normalized,v.byteStride||0,acc.byteOffset||0);
        }
        return acc;
      }
      function visit(index,parent) {
        const node=scene.nodes[index];
        const matrix=multiply(parent,localMatrix(node));
        if (node.mesh!==undefined) {
          const mesh=scene.meshes[node.mesh];
          for (const part of mesh.primitives) {
            const vao=resource('VertexArray');
            gl.bindVertexArray(vao);
            bind(part.attributes.POSITION,gl.ARRAY_BUFFER,0);
            bind(part.attributes.NORMAL,gl.ARRAY_BUFFER,1);
            const indices=bind(part.indices,gl.ELEMENT_ARRAY_BUFFER);
            const mat=scene.materials?.[part.material]?.pbrMetallicRoughness || {};
            const [r,g,b]=mat.baseColorFactor || [1,1,1,1];
            const label=node.name||mesh.name||'';
            parts.push({vao, matrix, indices, eye:/^Eye/i.test(label),
              offset:/^EyeGlint/i.test(label) ? node.translation?.[1] || 0 : 0,
              pigment:[r,g,b,mat.roughnessFactor??1]});
          }
        }
        for (const child of node.children||[]) visit(child,matrix);
      }
      for (const root of scene.scenes[scene.scene||0].nodes) visit(root,localMatrix({}));
      if (!parts.length) throw Error('Model contains no meshes');
      gl.bindVertexArray(null);
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clearColor(0,0,0,0);
      gl.enable(gl.DEPTH_TEST);
      // Model surfaces have outward-facing normals.
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.BACK);

      const reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
      let previous=0, elapsed=0, turn=0;
      function draw() {
        const breath=Math.sin(elapsed*1.93);
        const yaw=.535-.207*turn+.017*Math.sin(elapsed*1.31);
        const c=Math.cos(yaw), s=Math.sin(yaw), u=Math.sin(.09), v=Math.cos(.09);
        const bank=.011*breath+.034*turn;
        const a=Math.cos(bank), b=Math.sin(bank);
        const view=[
          a*c+b*s*u, b*c-a*s*u, s*v,
          -b*v, a*v, u,
          -a*s+b*c*u,-b*s-a*c*u,c*v
        ];
        const phase=(elapsed+1.7)%4.87;
        const blink=Math.min(1,Math.abs(phase-4.60)/.113);
        const lid=.058+.942*(blink*blink*(3-2*blink));
        function pass(u,framebuffer) {
          gl.bindFramebuffer(gl.FRAMEBUFFER,framebuffer);
          gl.bindTexture(gl.TEXTURE_2D,framebuffer?null:depth);
          gl.clear(framebuffer?gl.DEPTH_BUFFER_BIT:gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
          gl.useProgram(u.handle);
          gl.uniformMatrix3fv(u.view,false,view);
          gl.uniform2f(u.motion,-.017,.015*breath+.022*turn);
          if (!framebuffer) gl.uniform1i(u.depthMap,0);
          for (const p of parts) {
            gl.uniform2f(u.lid,p.eye?lid:1,p.offset);
            gl.uniformMatrix4fv(u.model,false,p.matrix);
            if (!framebuffer) gl.uniform4fv(u.pigment,p.pigment);
            gl.bindVertexArray(p.vao);
            gl.drawElements(gl.TRIANGLES,p.indices.count,p.indices.componentType,p.indices.byteOffset||0);
          }
        }
        pass(depthOnly,fbo);
        pass(studio,null);
        gl.bindVertexArray(null);
      }
      function frame(now) {
        raf=0;
        if (dead || document.hidden || !visible || reduce.matches) return;
        if (!previous || now-previous>=31) {
          const dt=previous?Math.min(.066,(now-previous)*.001):0;
          elapsed+=dt;
          previous=now;
          turn+=(Number(active)-turn)*(1-Math.exp(-dt*6.8));
          draw();
        }
        raf=requestAnimationFrame(frame);
      }
      function schedule() {
        cancelAnimationFrame(raf);
        previous=0;
        if (dead || document.hidden || !visible) return;
        if (reduce.matches) {
          elapsed=turn=0;
          draw();
        } else raf=requestAnimationFrame(frame);
      }
      listen(document,'visibilitychange',schedule);
      listen(reduce,'change',schedule);
      if ('IntersectionObserver' in window) {
        const watcher=new IntersectionObserver(entries=>{
          visible=entries[entries.length-1].isIntersecting;
          schedule();
        });
        watcher.observe(canvas);
        cleanups.push(()=>watcher.disconnect());
      }
      draw();
      schedule();
      return {destroy, setActive(value){active=!!value;}};
    } catch (error) {
      destroy();
      console.warn('Mauqa viewer unavailable:',error);
      return null;
    }
  };
/* Mauqa • webgl sky and accessible HTML hot spots.
   Input: a glb, a canvas in #orbit and an element for each category.
   The outer closure shares the small unpack, localMatrix and multiply functions with bird-view. */
window.mountSky = function mountSky(shell, bytes, anchors) {
  const canvas=shell.querySelector('canvas'), gl=canvas.getContext('webgl2',{alpha:true,antialias:true});
  const points=window.mauqaPoints;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let render, moveX=0,moveY=0,rotY=0,rotX=0,drag,raf,previous=0,clock=0,near=true,disableClick=false;
  function layout(yaw,pitch){
    const c=Math.cos(yaw),s=Math.sin(yaw),u=Math.sin(pitch),v=Math.cos(pitch);
    const V=[c,s*u,-v*s, 0,v,u, s,-c*u,c*v];
    for(let k=0;k<anchors.length;k++){
      const [name,x,y,z]=points[k], b=anchors[k];
      const X=x-310,Y=270-y;
      b.style.left=100*(.5+(X*c+s*z)/620)+'%';
      b.style.top=100*(.5-(X*s*u+Y*v-c*u*z)/540)+'%';
    }
    return V;
  }
  layout(0,0);
  if(gl)try{
    const {scene,data}=unpack(bytes);
    const program=gl.createProgram();
    function add(type,code){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,'#version 300 es\n'+code);
      gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader); gl.deleteShader(shader);
    }
    add(gl.VERTEX_SHADER,`
      layout(location=0) in vec3 coord;
      layout(location=1) in vec3 normal;
      uniform mat4 model;
      uniform mat3 view;
      uniform float scale;
      uniform vec2 drift;
      out vec3 N;
      void main(){
        vec3 p=(model*vec4(coord*scale,1.)).xyz;
        vec3 q=view*p;
        N=view*mat3(model)*normal;
        gl_Position=vec4((q.xy+drift)/vec2(3.1,2.7),-q.z/5.,1.);
      }`);
    add(gl.FRAGMENT_SHADER,`
      precision highp float;
      uniform vec4 ink;
      uniform float thread;
      in vec3 N;
      out vec4 fragColor;
      void main(){
        vec3 n=normalize(N);
        vec3 key=normalize(vec3(-.54,.79,.64));
        float a=clamp((dot(n,key)+.24)/1.24,0.,1.);
        float b=max(dot(n,normalize(vec3(.84,.55,.49))),0.);
        float c=pow(1.-clamp(n.z,0.,1.),2.);
        float spec=clamp(dot(n,normalize(key+vec3(0.,0.,1.))),0.,1.);
        vec3 wash=vec3(.48,.37,.28)+a*vec3(.86,.87,.76)+.24*b;
        vec3 rgb=ink.rgb*wash;
        rgb+=c*vec3(.30,.245,.145)*(.30+.87*a);
        rgb+= (pow(spec,45.)*.42+pow(spec,10.)*.16)*(1.-ink.a);
        rgb+=pow(b,8.)*.16*(1.-ink.a);
        rgb=mix(rgb,vec3(.79,.506,.19),thread);
        float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005838))));
        rgb*=.99+.02*grain;
        fragColor=vec4(1.055*pow(max(rgb,vec3(0.)),vec3(.416667))-.055,1.);
      }`);
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const uni={};
    for(let k of ['model','view','scale','drift','ink','thread'])uni[k]=gl.getUniformLocation(program,k);
    const buf=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,buf);
    gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
    const ib=gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,data,gl.STATIC_DRAW);
    const parts=[];
    const offset=a=>(scene.bufferViews[a.bufferView].byteOffset||0)+(a.byteOffset||0);
    function visit(id,parent){
      const node=scene.nodes[id],mat=multiply(parent,localMatrix(node));
      if(node.mesh!=null) for(const prim of scene.meshes[node.mesh].primitives){
        const vao=gl.createVertexArray();gl.bindVertexArray(vao);
        for(const [i,prop] of ['POSITION','NORMAL'].entries()){
          const a=scene.accessors[prim.attributes[prop]];
          gl.enableVertexAttribArray(i);
          gl.vertexAttribPointer(i,3,a.componentType,false,scene.bufferViews[a.bufferView].byteStride||0,offset(a));
        }
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);
        const f=scene.materials[prim.material].pbrMetallicRoughness;
        const [r,g,b]=f.baseColorFactor;
        const index=points.findIndex(row=>row[0]===node.name);
        parts.push({vao,mat,name:node.name,el:scene.accessors[prim.indices],index,
          ink:[r,g,b,f.roughnessFactor||0],plane:node.name.startsWith('Glider'),
          thread:node.name.includes('threads')||node.name.includes('path')});
      }
      for(const kid of node.children||[])visit(kid,mat);
    }
    for(const id of scene.scenes[0].nodes)visit(id,localMatrix({}));
    canvas.width=1240;canvas.height=1080;
    gl.enable(gl.DEPTH_TEST); gl.viewport(0,0,canvas.width,canvas.height);
    render=(V,t)=>{
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniformMatrix3fv(uni.view,false,V);
      for(const o of parts){
        const hovered=anchors[o.index]?.matches(':hover,:focus-visible');
        const k=hovered?1.135:o.index>=4?1+.08*Math.sin(t*2.35+o.index*15.1):1;
        gl.bindVertexArray(o.vao);gl.uniform1f(uni.scale,k);gl.uniform4fv(uni.ink,o.ink);
        gl.uniform1f(uni.thread,o.thread?.7:0);
        gl.uniform2f(uni.drift,o.plane?.034*Math.sin(t*1.33):0,o.plane?.044*Math.sin(t*1.33):0);
        gl.uniformMatrix4fv(uni.model,false,o.mat);
        gl.drawElements(gl.TRIANGLES,o.el.count,o.el.componentType,offset(o.el));
      }
    };
    render(layout(0,0),0);
    canvas.hidden=false;shell.querySelector('img').hidden=true;
  }catch(e){render=null;console.warn('Using the studio render.',e);}
  function paint(now) {
    raf=null;
    if(!near||document.hidden)return;
    if(!previous||now-previous>32){
      const dt=previous?Math.min(.08,(now-previous)/1000):.033;
      previous=now;if(!reduced.matches)clock+=dt;
      const f=reduced.matches?1:1-Math.exp(-dt*7.8);
      rotX+=(moveX-rotX)*f;rotY+=(moveY-rotY)*f;
      const a=rotX+.085*Math.sin(clock*.52),b=rotY+.047*Math.sin(clock*.64);
      if(render)render(layout(a,b),clock);
      else{
        // Co-locate controls and the studio render in the fallback.
        shell.style.transform='perspective(1300px) rotateX('+(-b*.65)+'rad) rotateY('+a*.65+'rad)';
      }
    }
    if(!reduced.matches) raf=requestAnimationFrame(paint);
  }
  function schedule(){cancelAnimationFrame(raf);previous=0;raf=requestAnimationFrame(paint)}
  const limit=(x,l)=>Math.max(-l, Math.min(l,x));
  shell.addEventListener('pointerdown',e=>{
    disableClick=false;
    if(e.target.closest('button')||e.button!==0)return;
    drag=[e.clientX,e.clientY,moveX,moveY];shell.setPointerCapture(e.pointerId);
    shell.classList.add('dragging');
  });
  shell.addEventListener('pointermove',e=>{
    if(drag){
      const delta=e.clientX-drag[0],vert=e.clientY-drag[1];
      moveX=limit(drag[2]+delta/shell.clientWidth*1.62,.53);
      moveY=limit(drag[3]+vert/shell.clientHeight*1.35,.36);
      if(Math.abs(delta)+Math.abs(vert)>7)disableClick=true;
      if(reduced.matches)schedule();
    }else if(e.pointerType==='mouse'&&!reduced.matches){
      const box=shell.getBoundingClientRect();
      moveX=((e.clientX-box.left)/box.width-.5)*.33;
      moveY=((e.clientY-box.top)/box.height-.5)*.26;
    }
  });
  function reset(){drag=null;moveX=moveY=0;shell.classList.remove('dragging');if(reduced.matches)schedule()}
  for(const ev of ['pointerup','pointercancel','pointerleave','lostpointercapture'])shell.addEventListener(ev,reset);
  shell.addEventListener('click',e=>{if(disableClick&&!e.target.closest('button'))e.stopPropagation()});
  document.addEventListener('visibilitychange',schedule);
  reduced.addEventListener('change',schedule);
  const eye=new IntersectionObserver(list=>{near=list[0].isIntersecting;schedule()});
  eye.observe(shell);schedule();
};

})();