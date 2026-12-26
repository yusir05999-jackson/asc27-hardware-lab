import * as T from 'three'
import {server,trainingRack} from './parts.mjs'
export function rigView(canvas){
 let renderer,root,cache="",animation=0
 try{
  renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
  renderer.setPixelRatio(1.65)
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
 }catch{canvas.hidden=true}
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,1,7000)
 const key=new T.DirectionalLight(0xfff9f2,2.15)
 key.position.set(550,1180,950);key.castShadow=true
 key.shadow.mapSize.set(1024,1024);key.shadow.normalBias=1.15;key.shadow.bias=-.00025
 Object.assign(key.shadow.camera,{left:-1010,right:950,top:1200,bottom:-830,near:1,far:3500})
 const rim=new T.DirectionalLight(0xe5f4ff,1.5)
 rim.position.set(-500,890,-750)
 const fill=new T.DirectionalLight(0xf1f9ff,.9)
 fill.position.set(800,220,100)
 const floor=new T.Mesh(new T.PlaneGeometry(5500,5500),new T.ShadowMaterial({opacity:.112}))
 floor.rotation.x=-Math.PI/2;floor.receiveShadow=true
 scene.add(key,rim,fill,new T.HemisphereLight(0xf7fbff,0xd7dfe4,1.55),floor)
 return function draw(s,step,device,action){
   const interior=step===1&&device, rear=step===2
   const w=interior?940:840,h=interior?590:728
   let yaw=interior?-Math.PI/2:rear?-.069:.305
   let tilt=interior?1.555:rear?.031:.104
   if(!renderer){yaw=interior?-Math.PI/2:0;tilt=interior?Math.PI/2:0}
   const center=interior?new T.Vector3(0,40,0):new T.Vector3(rear?41:0,251,-295)
   const dir=new T.Vector3(Math.sin(yaw)*Math.cos(tilt),Math.sin(tilt),Math.cos(yaw)*Math.cos(tilt))
   camera.position.copy(center).addScaledVector(dir,3450)
   camera.up.crossVectors(dir,new T.Vector3(Math.cos(yaw),0,-Math.sin(yaw)))
   camera.lookAt(center)
   Object.assign(camera,{left:-w/2,right:w/2,top:h/2,bottom:-h/2})
   camera.updateProjectionMatrix();camera.updateMatrixWorld(true)
   const stamp=JSON.stringify([interior?"inside":rear?"rear":"front",interior?device:s.units])
   if(renderer&&cache!==stamp){
     cancelAnimationFrame(animation)
     if(root){
       scene.remove(root)
       root.traverse(m=>{if(m.isInstancedMesh)m.dispose();if(m.geometry?.userData.unique)m.geometry.dispose()})
     }
     if(interior){
       const i=Number(device.id.substring(1))-1
       root=server({year:26,nodes:{[i]:device.slots}},i,device).root
     }else root=trainingRack(s,rear)
     cache=stamp;floor.position.y=interior?-3:-71
     renderer.setSize(w,h,false);scene.add(root)
     // The components travel along the rails or down into their socket in world coordinates.
     const piece=root.children.find(o=>action?.op==="mount"?o.userData.mount===action.key:
       action?.op==="insert"&&action.item!=="aux"&&(action.slot==="nic"?o.userData.key==="nic":
       o.userData.key==="gpu"&&o.userData.slot===action.slot))
     if(piece&&!matchMedia("(prefers-reduced-motion: reduce)").matches){
       const axis=interior?"y":"z",end=piece.position[axis],start=performance.now()
       const slide=()=>{
         const t=Math.min(1,(performance.now()-start)/320)
         piece.position[axis]=end+(interior?93:210)*Math.pow(1-t,2.4)
         if(interior)piece.rotation.z=.18*(1-t)**2
         renderer.render(scene,camera)
         if(t<1)animation=requestAnimationFrame(slide)
       }
       slide()
     }else renderer.render(scene,camera)
   }
   function project(x,y,z=14){
     const v=new T.Vector3(x,y,z).project(camera)
     return [(1+v.x)*w/2,(1-v.y)*h/2]
   }
   return {w,h,project,flat:!renderer}
 }
}
