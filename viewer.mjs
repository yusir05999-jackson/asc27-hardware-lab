import * as T from 'three'
import {server,cluster,blades} from './parts.mjs'
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
const V=(...p)=>new T.Vector3(...p)
const smooth=t=>t*t*(3-2*t)
export function viewer(el,choose,announced){
 const canvas=el.querySelector("canvas"),labels=el.querySelector(".labels"),svg=el.querySelector("svg")
 let renderer
 try{renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:false})}
 catch{return fallback(el,choose)}
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,1,12000)
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 renderer.shadowMap.autoUpdate=false
 let light=new T.DirectionalLight(0xfff9ee,2.35)
 light.position.set(550,1300,540);light.castShadow=true
 Object.assign(light.shadow.camera,{left:-960,right:960,top:1000,bottom:-860,near:1,far:3400})
 light.shadow.mapSize.set(1536,1536);light.shadow.bias=-.00027;light.shadow.normalBias=1.2;light.shadow.radius=2
 const rim=new T.DirectionalLight(0xd7eeff,1.35);rim.position.set(-550,700,-980)
 const fill=new T.DirectionalLight(0xe5f1ff,.68);fill.position.set(900,40,-300)
 scene.add(light,rim,fill,new T.HemisphereLight(0xf5faff,0xc7d2dc,1.62))
 const floor=new T.Mesh(new T.PlaneGeometry(5000,5000),new T.ShadowMaterial({opacity:.145}))
 floor.rotation.x=-Math.PI/2;floor.position.y=-2;floor.receiveShadow=true;scene.add(floor)
 const shadow=document.createElement("canvas");shadow.width=shadow.height=256
 const c=shadow.getContext("2d"),r=c.createRadialGradient(128,128,0,128,128,128)
 r.addColorStop(0,'#15242e99');r.addColorStop(.69,'#13232e44');r.addColorStop(1,'#17222c00');c.fillStyle=r;c.fillRect(0,0,256,256)
 const ambient=new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({map:new T.CanvasTexture(shadow),transparent:true,depthWrite:false}))
 ambient.rotation.x=-Math.PI/2;ambient.position.y=-1;scene.add(ambient)
 let f,kind,focus,idx,show=true,wire='both',w,h,ratio,pose=0,goal=0,yaw=0,tilt=0,scale=1,panX=0,panY=0,raf=0,prev=0,bounds,selects=[],objectKey="",moving=false,blueprint=false,view="iso"
 const ray=new T.Raycaster(),mouse=new T.Vector2()
 const minMotion=matchMedia("(prefers-reduced-motion: reduce)").matches
 function pick(e){
   const b=canvas.getBoundingClientRect()
   mouse.set((e.clientX-b.left)/w*2-1,1-(e.clientY-b.top)/h*2)
   ray.setFromCamera(mouse,camera)
   for(let item of ray.intersectObjects(f.pieces.filter(p=>p.g.visible).map(p=>p.g),true)){
     let node=item.object,ok=true
     while(node&&!node.userData.key){if(!node.visible)ok=false;node=node.parent}
     if(node&&ok)return node.userData
   }
 }
 function draw(){if(!raf)raf=requestAnimationFrame(frame)}
 function reset(angle='iso'){
   view=angle;scale=1;panX=panY=0
   yaw=kind==="cluster"?-.36:kind==="blade"?.71:.82;tilt=kind==="cluster"?.31:kind==="blade"?.42:.74
   if(focus==="gpu"){yaw=-1.19;tilt=.39}
   if(focus==="cpu")tilt=.61
   if(focus==="ram")tilt=.45
   if(focus==="psu"||focus==="nic"||["shared","inter","cooling"].includes(focus)){yaw=2.53;tilt=.48}
   if(angle==="top"){tilt=Math.PI/2-.0001;yaw=0}
   if(angle==="back"){tilt=.23;yaw=Math.PI-.27}
   if(angle==="front"){tilt=.20;yaw=.14}
   draw()
 }
 function resize(){
   w=el.clientWidth;h=el.clientHeight;if(!w||!h)return
   ratio=Math.min(devicePixelRatio,1.8,Math.max(1,Math.sqrt(2700000/w/h)))
   renderer.setPixelRatio(ratio);renderer.setSize(w,h,false)
   svg.setAttribute("viewBox","0 0 "+w+" "+h);draw()
 }
 function set(cfg,index,sceneKind,selection,pct,opts={}){
   const key=[sceneKind,cfg.year,index,sceneKind==="cluster"?cfg.nodes.join():cfg.nodes[index],JSON.stringify(opts.practice)].join(":")
   const changed=key!==objectKey||focus!==selection
   kind=sceneKind;focus=selection;idx=index;show=opts.show;wire=opts.wire||"both";blueprint=opts.quiz
   if(objectKey!==key){
     if(f){scene.remove(f.root);f.root.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry?.userData.unique)o.geometry.dispose()})}
     f=kind==="server"?server(cfg,idx):kind==="cluster"?cluster(cfg,idx,opts.practice):blades()
     objectKey=key;scene.add(f.root)
   }
   goal=pct/100
   if(changed){
     pose=goal;reset();moving=false
   }
   for(const p of f.pieces){
      p.g.visible=kind==="cluster"? !(['ib','eth'].includes(p.key)&&wire!=="both"&&p.key!==wire):!focus||focus===p.key
      if(focus==="gpu")p.g.visible=p.key==="gpu"&&p.g.userData.slot===opts.slot
   }
   selects=f.pieces.filter(p=>p.label)
   if(focus==="gpu"){
     const board=f.pieces.find(p=>p.g.visible)
     if(board)selects=board.g.userData.layers.map(([g,title,...point])=>({g,title,point:V(...point),detail:true}))
   }
   labels.replaceChildren();svg.replaceChildren()
   selects.forEach(p=>{
     const tag=document.createElement(p.detail?"span":"button");tag.className="pointer";tag.textContent=p.title
     tag.onclick=()=>choose(p.key);labels.append(tag);p.tag=tag
     const path=document.createElementNS(svg.namespaceURI,'path'),dot=document.createElementNS(svg.namespaceURI,'circle')
     dot.setAttribute('r','4.2');svg.append(path,dot);p.path=path;p.dot=dot
   })
   floor.visible=ambient.visible=(!focus||kind==="cluster")
   ambient.scale.set(kind==="server"?780:850,kind==="cluster"?870:1300,1)
   updatePose();draw()
 }
 function updatePose(){
   if(!f)return
   let t=kind==="server"&&!focus?clamp((pose-.22)/.78,0,1):pose
   for(const m of f.moves){
     let k=m.key?(m.key===focus?t:m.late&&!focus?Math.max(0,2*t-1):0):focus&&kind==="server"?0:t
     if(!m.key&&kind==="blade"&&focus)k=0
     m.g.position.copy(m.home).addScaledVector(m.delta,k)
   }
   if(kind==="server"&&!focus){
     let lid=f.pieces.find(p=>p.key==="lid").g
     lid.visible=pose<.22
     lid.position.y=89+pose*820;lid.position.z=-1-pose*230
     lid.scale.set(1,1,1)
     if(pose>.12)lid.scale.setScalar(Math.max(.01,(.22-pose)*10))
   }
   f.root.updateMatrixWorld(true)
   bounds=new T.Box3()
   for(let p of f.pieces)if(p.g.visible)bounds.expandByObject(p.g)
   if(bounds.isEmpty())bounds.set(V(-200,0,-220),V(200,100,220))
   renderer.shadowMap.needsUpdate=true
 }
 function position(){
   const ctr=bounds.getCenter(V()),size=bounds.getSize(V())
   const right=V(Math.cos(yaw),0,-Math.sin(yaw))
   const dir=V(Math.sin(yaw)*Math.cos(tilt),Math.sin(tilt),Math.cos(yaw)*Math.cos(tilt))
   const up=V().crossVectors(dir,right)
   function extent(v){return Math.abs(v.x)*size.x+Math.abs(v.y)*size.y+Math.abs(v.z)*size.z}
   const wide=w>640,open=kind==="server"&&!focus&&pose>=.22
   let fx=focus?.78:open?(wide?.72:.87):.80,fy=focus?.72:kind==="cluster"?.89:open?.92:.86
   if(!wide&&show&&!focus)fy=.68
   if(!show||blueprint)fx=.89
   if(open&&view==="iso"&&Math.abs(yaw-.82)<.01)fy=.99
   let unit=Math.max(extent(right)/(w*fx),extent(up)/(h*fy))/scale
   if(open&&view==="iso"&&Math.abs(yaw-.82)<.01)ctr.y-=size.y*.075
   ctr.addScaledVector(right,-panX*unit).addScaledVector(up,panY*unit)
   camera.position.copy(ctr).addScaledVector(dir,4500);camera.up.copy(up);camera.lookAt(ctr)
   Object.assign(camera,{left:-w*unit/2,right:w*unit/2,top:h*unit/2,bottom:-h*unit/2})
   camera.updateProjectionMatrix();camera.updateMatrixWorld()
 }
 function annotate(){
   const active=show&&!blueprint&&(!focus||focus==="gpu"&&pose>.55)&&scale<=1.32
   const small=w<640
   const items=[]
   for(const p of selects){
     let visible=active&&p.g.visible&&!(kind==="server"&&pose<.22)
     if(kind==="blade"&&(p.key==="blade"?Math.cos(yaw)<-.2:Math.cos(yaw)>-.12))visible=false
     if(visible&&small&&!focus&&kind==="server"&&!["gpu","cpu","ram","fan","nic","ssd"].includes(p.key))visible=false
     const v=p.point.clone().applyMatrix4(p.g.matrixWorld).project(camera)
     const x=(v.x+1)*w/2,y=(1-v.y)*h/2
     if(x<6||x>w-6||y<6||y>h-6)visible=false
     p.tag.hidden=!visible;p.path.style.display=p.dot.style.display=visible?"":"none"
     if(visible)items.push({p,x,y})
   }
   items.sort((a,b)=>small?a.y-b.y:a.x-b.x)
   if(!small&&kind==="cluster"&&items.some(o=>o.p.key.startsWith("jack")))items.sort((a,b)=>Number(a.p.key.endsWith("ib"))-Number(b.p.key.endsWith("ib")))
   for(const side of [0,1]){
      const split=items.length===7&&!small?3:Math.ceil(items.length/2)
      const column=items.slice(side?split:0,side?undefined:split).sort((a,b)=>small?a.x-b.x:a.y-b.y)
      const count=column.length
      column.forEach(({p,x,y},i)=>{
        const ax=small?(i+.5)*w/count:side?w-20:20
        let ay=small?side?h-21:21:count===1?clamp(y,50,h-50):h*(.13+.74*i/(count-1))
        if(!small&&count>1)ay=ay*.79+.21*y
        const tw=p.tag.offsetWidth
        const left=small?ax-tw/2:side?ax-tw:ax
        p.tag.style.transform="translate("+Math.round(left)+"px,"+Math.round(ay-15)+"px)"
        const x0=small?ax:side?left:left+tw,y0=small?ay+(side?-10:10):ay
        p.path.setAttribute('d','M'+x0+' '+y0+' L'+(small?x0:x0+(x-x0)*.33)+' '+(small?y0+(y-y0)*.45:y0)+' L'+x+' '+y)
        p.dot.setAttribute('cx',x);p.dot.setAttribute('cy',y)
      })
   }
 }
 function frame(t){
   raf=0;if(!f||!w||!h)return
   const dt=clamp(t-prev,16,55);prev=t
   if(pose!==goal){
    pose+=Math.sign(goal-pose)*Math.min(Math.abs(goal-pose),dt/820)
    if(minMotion||Math.abs(goal-pose)<.0002)pose=goal
    updatePose()
   }
   position();renderer.render(scene,camera);annotate()
   if(goal!==pose)draw()
 }
 const touches=new Map()
 let drag,lastDist=0
 canvas.onpointerdown=e=>{
   if(!f)return
   announced();touches.set(e.pointerId,[e.clientX,e.clientY]);canvas.setPointerCapture(e.pointerId)
   drag={x:e.clientX,y:e.clientY,px:e.clientX,py:e.clientY,moved:touches.size>1,pan:e.shiftKey||e.button===2}
   lastDist=0;canvas.style.cursor="grabbing"
 }
 canvas.onpointermove=e=>{
   if(!drag||!touches.has(e.pointerId))return
   touches.set(e.pointerId,[e.clientX,e.clientY])
   if(touches.size>1){
     const [a,b]=[...touches.values()],dist=Math.hypot(a[0]-b[0],a[1]-b[1])
     if(lastDist>0)scale=clamp(scale*dist/lastDist,.55,4)
     lastDist=dist;drag.moved=true;draw();return
   }
   const dx=e.clientX-drag.px,dy=e.clientY-drag.py
   if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>4)drag.moved=true
   if(drag.moved){
     if(drag.pan){panX+=dx;panY+=dy}
     else {yaw-=dx*.008;tilt=clamp(tilt+dy*.008,-1.5,1.565);view='free'}
     draw()
   }
   drag.px=e.clientX;drag.py=e.clientY
 }
 canvas.oncontextmenu=e=>e.preventDefault()
 canvas.onpointerup=e=>{
    touches.delete(e.pointerId);canvas.style.cursor="grab"
    if(drag&&!drag.moved&&!drag.pan){const hit=pick(e);if(hit)choose(hit.key,hit.slot)}
    drag=null
 }
 canvas.onpointercancel=e=>{touches.delete(e.pointerId);drag=null}
 canvas.addEventListener("wheel",e=>{e.preventDefault();announced();scale=clamp(scale*Math.exp(-e.deltaY*.0012),.55,4);draw()},{passive:false})
 new ResizeObserver(resize).observe(el);resize()
 return {set,reset,zoom(v){scale=clamp(scale*v,.55,4);draw()},progress(v,instant=false){goal=v/100;if(instant){pose=goal;updatePose()}draw()},labels(on){show=on;draw()}}
}
function fallback(el,choose){
 el.innerHTML='<div class="fallback"></div>'
 document.querySelector("#corner").hidden=true
 const box=el.firstChild
 return {set(c,i,k,focus,v,opts){
 let a=k==="server"?{gpu:"GPU × "+c.nodes[i].filter(x=>x!=="none").length,nic:"RDMA",psu:"电源",ram:"DDR5",cpu:"CPU × 2",board:"主板",fan:"风扇",ssd:"SSD",lid:"上盖"}:k==="blade"?{blade:"计算模块",frame:"机箱",mid:"中板",shared:"电源",inter:"互联",cooling:"风扇"}:{eth:"以太网",ib:"InfiniBand",...Object.fromEntries(c.nodes.map((p,j)=>["node"+j,"节点 "+(j+1)]))}
 if(k==="server"&&a.gpu==="GPU × 0")delete a.gpu
 box.innerHTML='<p>当前浏览器未启用 WebGL 2，显示二维部件索引</p>'+Object.entries(a).map(([key,v])=>'<button data-piece="'+key+'">'+v+'</button>').join("")
 box.querySelectorAll("button").forEach(b=>b.onclick=()=>choose(b.dataset.piece))
 },reset(){},progress(){},labels(){},zoom(){},fallback:true}
}
