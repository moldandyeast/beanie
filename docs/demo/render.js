// The UI and page are painted into an offscreen atlas at display resolution.
// WebGPU composites successive frames. No DOM controls are layered over the canvas.
const source = /* wgsl */ `
struct Params {
  time: f32, effect: f32, aspect: f32, direction: f32,
  point: vec2f, pad: vec2f
}
@group(0) @binding(0) var tex0: texture_2d<f32>;
@group(0) @binding(1) var tex1: texture_2d<f32>;
@group(0) @binding(2) var linearSampler: sampler;
@group(0) @binding(3) var<uniform> p: Params;

@vertex fn vertex(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
  let pos = array<vec2f,3>(vec2f(-1,-1),vec2f(3,-1),vec2f(-1,3));
  return vec4f(pos[i],0,1);
}
fn old(uv:vec2f)->vec3f {return textureSampleLevel(tex0,linearSampler,uv,0).rgb;}
fn fresh(uv:vec2f)->vec3f {return textureSampleLevel(tex1,linearSampler,uv,0).rgb;}
fn inside(q:vec2f)->f32 {
  let v = min(q,1.-q);
  return smoothstep(-.002,.002,min(v.x,v.y));
}
@fragment fn fragment(@builtin(position) pos: vec4f) -> @location(0) vec4f {
  let uv = pos.xy / vec2f(textureDimensions(tex1));
  let t = p.time;
  if (t >= 1.) {return vec4f(fresh(uv),1.);}
  let aspect = vec2f(p.aspect,1.);
  let c = uv-.5;
  let d = (uv-p.point)*aspect;
  let r = length(d);
  let u = d/(r+.0001)/aspect;
  let k = smoothstep(0.,1.,t);
  let swell = sin(3.14159265*t);
  var col = fresh(uv);
  if(p.effect==1.){
    // Refraction follows the selected swatch outwards, with a spectral rim.
    let radius = length(max(p.point,1.-p.point)*aspect);
    let wave = r-mix(-.18,radius+.18,1.-pow(1.-t,2.4));
    let rim = exp(-65.*abs(wave));
    let shift = u*rim*.043*swell;
    let a = uv-shift;
    let b = uv+shift*.6;
    col = mix(vec3f(fresh(b+shift*.23).r,fresh(b).g,fresh(b-shift*.23).b),old(a),smoothstep(-.045,.045,wave));
    col += vec3f(.09,.13,.19)*rim*swell;
  } else if (p.effect==2.) {
    // Split the viewport into moving glass ribbons as the route changes.
    let band=floor(uv.y*11.);
    let delay=.14*(.5+.5*sin(band*1.17))+.11*uv.y;
    let local=smoothstep(delay,delay+.75,t);
    let bend=sin(local*3.14159265);
    let x=uv.x+local*p.direction;
    let q=vec2f(x,uv.y+(uv.y-.5)*.11*bend);
    let n=q-vec2f(p.direction,0);
    let backdrop=vec3f(.08,.095,.13);
    col=mix(backdrop,old(q),inside(q));
    col=mix(col,fresh(n),inside(n));
    col=col*(1.-.14*bend)+.085*bend*vec3f(.6,.7,.95);
  } else if (p.effect==3.) {
    // Pull the old scene into the vanishing point. Land on the report.
    let a=swell*.105*p.direction;
    let rot=mat2x2f(cos(a),-sin(a),sin(a),cos(a));
    let q=rot*(c*aspect)*(1.+k*1.9)/aspect+.5;
    let n=transpose(rot)*(c*aspect)*(.44+.56*k)/aspect+.5;
    let haze=vec3f(.085,.095,.125)+vec3f(.22,.27,.39)*exp(-4.*length(c));
    let ca=mix(haze,old(q),inside(q));
    let spread=c*swell*.036;
    let cb=vec3f(fresh(n+spread).r,fresh(n).g,fresh(n-spread).b);
    col=mix(ca,cb,smoothstep(.22,.72,k+.24*length(c)));
  } else {
    // A soft lens replaces only the changed area in the resting frame.
    let wave=r-(k*2.7-.15);
    let bend=exp(-19.*abs(wave))*swell;
    col=mix(fresh(uv+u*.012*bend),old(uv-u*.012*bend),smoothstep(-.08,.08,wave));
  }
  return vec4f(col,1.);
}`
async function gpu(output,lost) {
  const adapter=await navigator.gpu?.requestAdapter()
  if(!adapter)return
  const device=await adapter.requestDevice()
  const shader=device.createShaderModule({code:source})
  const format=navigator.gpu.getPreferredCanvasFormat()
  const pipe=await device.createRenderPipelineAsync({
    layout:'auto',vertex:{module:shader,entryPoint:'vertex'},
    fragment:{module:shader,entryPoint:'fragment',targets:[{format}]}
  })
  const ctx=output.getContext('webgpu')
  if(!ctx)return
  ctx.configure({device,format,alphaMode:'opaque'})
  device.lost.then(lost)
  const sampler=device.createSampler({magFilter:'linear',minFilter:'linear'})
  const values=device.createBuffer({size:32,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})
  let textures=[],groups=[],i=0
  return {
    name:'webgpu',
    resize(w,h){
      textures.forEach(t=>t.destroy())
      textures=[0,1].map(()=>device.createTexture({size:[w,h],format:'rgba8unorm',
        usage:GPUTextureUsage.COPY_DST|GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.RENDER_ATTACHMENT}))
      groups=[0,1].map(index=>device.createBindGroup({layout:pipe.getBindGroupLayout(0),entries:[
        {binding:0,resource:textures[1-index].createView()},{binding:1,resource:textures[index].createView()},
        {binding:2,resource:sampler},{binding:3,resource:{buffer:values}}
      ]}))
    },
    upload(frame){
      i=1-i
      device.queue.copyExternalImageToTexture({source:frame},{texture:textures[i]},[frame.width,frame.height])
    },
    draw(t,fx,x,y,dir){
      device.queue.writeBuffer(values,0,new Float32Array([t,fx,output.width/output.height,dir,x,y,0,0]))
      const encoder=device.createCommandEncoder()
      const pass=encoder.beginRenderPass({colorAttachments:[{view:ctx.getCurrentTexture().createView(),
        clearValue:[1,1,1,1],loadOp:'clear',storeOp:'store'}]})
      pass.setPipeline(pipe);pass.setBindGroup(0,groups[i]);pass.draw(3);pass.end()
      device.queue.submit([encoder.finish()])
    }
  }
}
function fallback(output) {
  const ctx=output.getContext('2d',{alpha:false})
  let a,b
  return {
    name:'canvas2d',
    resize(w,h){a=new OffscreenCanvas(w,h);b=new OffscreenCanvas(w,h)},
    upload(frame){[a,b]=[b,a];b.getContext('2d').drawImage(frame,0,0)},
    draw(t,fx,x,y,dir){
      const k=t*t*(3-2*t),w=output.width,h=output.height
      if(t>=1){ctx.drawImage(b,0,0);return}
      ctx.save()
      if(fx===2){
        ctx.drawImage(a,-dir*w*k,0);ctx.drawImage(b,dir*w*(1-k),0)
      }else if(fx===3){
        ctx.drawImage(a,0,0);ctx.globalAlpha=k
        const s=.82+.18*k
        ctx.drawImage(b,w*(1-s)/2,h*(1-s)/2,w*s,h*s)
      }else{
        ctx.drawImage(a,0,0);ctx.beginPath()
        ctx.arc(x*w,y*h,Math.hypot(w,h)*(1-(1-t)**3),0,Math.PI*2);ctx.clip();ctx.drawImage(b,0,0)
      }
      ctx.restore()
    }
  }
}
export async function renderer(canvas,lost){
  if(navigator.gpu)try{
    const engine=await gpu(canvas,lost)
    if(engine)return engine
  }catch(e){console.warn('WebGPU initialization failed',e)}
  return fallback(canvas)
}
