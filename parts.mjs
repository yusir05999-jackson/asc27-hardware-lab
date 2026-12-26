import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {cards,platforms,id} from './model.mjs'
const cache=new Map(),mats=new Map(),fabric=new Map()
const metal=0x9fadb9, silver=0xd3dbe2, white=0xeef1f5, trim=0x64737e, dark=0x293038, black=0x121820, teal=0x00aaa1, blue=0x1879db, amber=0xffaf35, gold=0xd6a05b, pcb=0x155144, green=0x8ee348
const geom=(k,f)=>{if(!cache.has(k))cache.set(k,f());return cache.get(k)}
const mat=c=>{if(c?.isMaterial)return c
 if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:.59,metalness:[silver,white,metal,trim,gold].includes(c)?.32:.07}))
 return mats.get(c)
}
function make(g,geo,c,x,y,z){
 const m=new T.Mesh(geo,mat(c));m.position.set(x,y,z);g.add(m);m.castShadow=m.receiveShadow=true;return m
}
function box(g,c,x,y,z,w,h,d,r=0){
 const geo=r?geom([w,h,d,r].join(),()=>new RoundedBoxGeometry(w,h,d,1,r)):geom("box",()=>new T.BoxGeometry())
 const m=make(g,geo,c,x,y,z)
 if(!r)m.scale.set(w,h,d)
 return m
}
function cyl(g,c,x,y,z,r,h,axis="y",n=16){
 const m=make(g,geom("c"+n,()=>new T.CylinderGeometry(1,1,1,n)),c,x,y,z)
 m.scale.set(r,h,r);if(axis==="z")m.rotation.x=Math.PI/2;if(axis==="x")m.rotation.z=Math.PI/2
 return m
}
function line(g,c,pts,r=2){
 const curve=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)))
 const geo=new T.TubeGeometry(curve,Math.max(14,pts.length*5),r,7,false)
 geo.userData.unique=true
 return make(g,geo,c,0,0,0)
}
function group(g,x=0,y=0,z=0){let o=new T.Group();g.add(o);o.position.set(x,y,z);return o}
function mapMat(key,fn,w=512,h=128){
 if(fabric.has(key))return fabric.get(key)
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
 fn(canvas.getContext('2d'),w,h)
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 let m=new T.MeshStandardMaterial({map,roughness:.72,metalness:.05})
 fabric.set(key,m);return m
}
function plane(g,c,x,y,z,w,h,face="top"){
 let m=make(g,geom("plate",()=>new T.PlaneGeometry()),c,x,y,z);m.scale.set(w,h,1);m.castShadow=false
 if(face==="top")m.rotation.x=-Math.PI/2
 if(face==="side")m.rotation.y=Math.PI/2
 if(face==="back")m.rotation.y=Math.PI
 return m
}
function badge(g,str,x,y,z,w,h,face="top",bg="#19232a",fg="#f1f3f4",size=80){
 const m=mapMat([str,bg,fg,size].join(),(a,W,H)=>{
   a.fillStyle=bg;a.fillRect(0,0,W,H);a.fillStyle=fg
   a.font="bold "+size+"px Arial";a.textBaseline="middle";a.textAlign="center";a.fillText(str,W/2,H/2+3,W-20)
 })
 return plane(g,m,x,y,z,w,h,face)
}
function grill(g,x,y,z,w,h,face="front",tint="#424b54"){
 const n=Math.max(5,Math.round(14*w/h))
 const m=mapMat("grill"+n+tint,(a,W,H)=>{
   a.fillStyle=tint;a.fillRect(0,0,W,H);a.fillStyle="#0c1217"
   for(let j=0;j<15;j++)for(let i=0;i<n;i++){
      a.beginPath();a.arc((i+(j%2)*.5)*W/n,j*H/14,6.15,0,Math.PI*2);a.fill()
   }
 },n*16,224)
 return plane(g,m,x,y,z,w,h,face)
}
function chip(g,x,y,z,w,d,h=3){
 box(g,black,x,y,z,w,h,d)
 for(let i of [-1,1])for(let j=-2;j<=2;j++)box(g,metal,x+i*w*.52,y-.6,z+j*d*.17,1.2,1,1)
}
function screw(g,x,y,z,r=2.35){
 cyl(g,trim,x,y,z,r,1.2);box(g,silver,x,y+.68,z,r*1.4,.2,.7)
}
function fan(g,x,y,z,r,face='front'){
 const o=group(g,x,y,z);if(face==='top')o.rotation.x=-Math.PI/2
 cyl(o,black,0,0,0,r,3,'z',32)
 for(let i=0;i<11;i++){
   const a=i*Math.PI*2/11
   box(o,0x38404a,Math.sin(a)*r*.58,Math.cos(a)*r*.58,2,r*.21,r*.71,2).rotation.z=-a+.46
 }
 cyl(o,dark,0,0,3,r*.29,3,"z");cyl(o,trim,0,0,5,r*.17,1,"z")
}
function panel(g,w,d){
 const m=mapMat("board"+w+d,(ctx,W,H)=>{
   ctx.fillStyle="#10443c";ctx.fillRect(0,0,W,H);ctx.lineWidth=1
   for(let i=0;i<550;i++){
    let x=(i*97)%W,y=(i*313)%H
    ctx.strokeStyle=i%3?"#286052":"#7a8d66";ctx.beginPath();ctx.moveTo(x,y)
    ctx.lineTo(x+15,y+15);ctx.lineTo(x+15+(i*43)%95,y+15);ctx.stroke()
    ctx.fillStyle="#bba878";ctx.fillRect(x,y,3,3)
   }
 },768,1024)
 box(g,pcb,0,0,0,w,3,d);plane(g,m,0,1.58,0,w,d)
}
function batch(root){
 root.updateMatrixWorld(true)
 const groups=[]
 root.traverse(o=>{if(o.isGroup)groups.push(o)})
 for(const g of groups){
   const buckets=new Map()
   for(const m of g.children)if(m.isMesh&&!m.geometry.userData.unique){
    const key=m.geometry.id+":"+m.material.id+":"+m.castShadow
    if(!buckets.has(key))buckets.set(key,[])
    buckets.get(key).push(m)
   }
   for(const arr of buckets.values()){
     if(arr.length<2)continue
     const a=arr[0],m=new T.InstancedMesh(a.geometry,a.material,arr.length)
     m.castShadow=a.castShadow;m.receiveShadow=true
     arr.forEach((b,i)=>{b.updateMatrix();m.setMatrixAt(i,b.matrix);g.remove(b)})
     m.computeBoundingSphere();g.add(m)
   }
 }
}
function frame(){
 const root=new T.Group(),pieces=[],moves=[]
 function move(g,delta,key,late=false){moves.push({g,home:g.position.clone(),delta:new T.Vector3(...delta),key,late});return g}
 function part(key,title,pos,point,delta=[0,0,0],label=true){
   const g=group(root,...pos)
   g.userData.key=key;pieces.push({g,key,title,point:new T.Vector3(...point),label})
   return move(g,delta,null)
 }
 return {root,pieces,moves,part,move,finish(){batch(root);return this}}
}
function drawer(g,filled){
 box(g,filled?dark:0x363e46,0,0,0,23,70,20,1.5)
 box(g,black,0,0,10.6,20,65,2)
 grill(g,0,8,11.7,17,41)
 box(g,trim,0,-18,12.2,17,7,3,1)
 box(g,filled?teal:0x48505a,0,-26,12,17,5,2)
 if(filled){
   box(g,metal,0,0,-57,18,68,95,1)
   box(g,silver,0,0,-103,16,66,5)
   badge(g,"SATA   SSD",9.1,0,-52,62,22,'side','#dbe1e5','#1b2833')
   box(g,green,0,30,12,13,1.8,2)
 }
}
function power(g){
 box(g,metal,0,0,0,67,34,179,2)
 box(g,trim,0,0,-90,66,33,3);grill(g,15,0,-91.55,30,30,"back")
 box(g,black,-14,0,-92,26,18,7);for(let i=-1;i<=1;i++)box(g,silver,-14+i*6,i===0?3:-3,-96,2,5,2)
 line(g,teal,[[-30,13,-93],[-31,13,-110],[20,13,-110],[24,13,-93]],2)
 badge(g,"POWER    /    PSU",0,17.1,5,52,18,'top','#f2f3f3','#18282f')
 for(let i=0;i<9;i++)box(g,trim,0,17.2,34+i*4,45,.4,2)
}
function gpu(g,k,move,primary){
 const model=cards[k],isAMD=k==="amd",light=k==="h100"
 const casing=light?0xa1a8aa:isAMD?0x34445e:0x2b3038, bar=isAMD?blue:green
 const lower=group(g),sink=group(g),lid=group(g)
 move(sink,[0,85,0],'gpu');move(lid,[0,176,0],'gpu')
 g.userData.layers=[
   [lid,"散热外壳",0,20,40],[sink,"鳍片散热器",-34,16,84],
   [lower,"GPU 封装",0,0,-10],[lower,"PCIe 金手指",-60,-11,-77],
   [lower,"辅助供电",35,-3,135]
 ]
 box(lower,dark,0,-17,0,109,3,265,2)
 panel(group(lower,0,-13,0),108,264)
 for(let i=0;i<41;i++)box(lower,gold,-59,-12,-105+i*1.83,10,1.8,1.4)
 box(lower,metal,0,-2,-134,113,39,2);grill(lower,0,0,-135.1,104,29,"back","#7f878b")
 box(lower,silver,57,-1,-130,4,40,11)
 box(lower,0x526c56,0,-10,-10,72,4,72)
 box(lower,0x1b2435,0,-6,-10,55,5,55)
 box(lower,0x8298ab,0,-2.7,-10,28,2,28)
 for(const s of [-1,1])for(let i=-1;i<=1;i++)box(lower,0x414652,s*22,-3,-10+i*16,10,2.4,13)
 for(const s of [-1,1])for(let i=0;i<7;i++){
   chip(lower,s*24,-9,44+i*10,16,7);box(lower,trim,s*24,-8,-60-i*9,18,6,7)
 }
 for(const s of [-1,1])for(let i=0;i<14;i++)cyl(lower,metal,s*46,-7,-114+i*17,3.3,8)
 box(sink,0xb67448,0,0,0,82,3,185)
 for(let i=0;i<54;i++)box(sink,trim,-49+i*1.85,8,0,1,14,262)
 box(lid,casing,0,17,0,110,4,266,2)
 for(const s of [-1,1]){
   box(lid,casing,s*53,2,0,4,31,266,1)
   for(const v of [-1,1])screw(lid,s*49,19.4,v*124,1.7)
 }
 box(lid,black,0,19.35,-107,109,1.3,38)
 box(lid,bar,0,20.15,-88,108,.8,2.3)
 box(lid,black,0,19.5,105,109,1.5,50,1)
 badge(lid,isAMD?"AMD    RADEON PRO":"NVIDIA    "+(model.name.split(" ")[0]),0,20.43,-108,94,20,'top','#141b20',isAMD?'#a9d9ff':'#f1f5f2')
 badge(lid,isAMD?"RADEON   PRO":"NVIDIA     "+model.name.split(" ")[0],55.1,3,-35,111,19,"side","#1d2428","#f2f5f4")
 if(model.fan)fan(lid,0,21,78,35,"top")
 else {
  for(const s of [-1,1]){
    for(let i=0;i<6;i++)box(lid,light?0xafb6b7:0x363f4a,s*(10+i*5),19.3,-1,2,1,149).rotation.y=.19
  }
  for(let i=0;i<16;i++)box(lid,trim,-45+i*6,20.45,105,1,1,41)
 }
 box(lower,black,35,-4,133,26,14,9)
 for(let i=0;i<6;i++)box(lower,trim,25+i*4,-4,138,2,7,1)
}
export function server(cfg,index,training){
 const f=frame(),{part,move}=f,p=platforms[cfg.year],pair=cfg.nodes[index]
 const ch=part("board","主板与机箱",[0,0,0],[198,14,140],[0,0,0],false)
 box(ch,metal,0,2,0,442,4,740,2)
 for(let s of [-1,1]){
   box(ch,metal,s*219,44,0,4,83,738,1)
   box(ch,silver,s*216,85,0,10,3,740)
   box(ch,trim,s*222,37,0,2.5,39,660)
   box(ch,silver,s*224,38,0,3,24,649)
   for(let i=0;i<12;i++){
    cyl(ch,trim,s*226,39,-292+i*53,2.4,1,"x")
    screw(ch,s*216,86,-330+i*60)
   }
   box(ch,dark,s*225,44,367,25,88,25,3)
   box(ch,trim,s*230,43,381,13,70,4,2)
   for(let i=0;i<3;i++)cyl(ch,i===0?green:teal,s*230,70-i*9,384,2.3,2,"z")
   line(ch,dark,[[s*228,11,384],[s*228,16,398],[s*228,64,398],[s*228,73,384]],3)
 }
 badge(ch,"ASC    /    "+id(index),225.7,38,227,115,18,'side','#27333e','#ffffff')
 panel(group(ch,0,9,-76),420,573)
 for(let i=0;i<15;i++){
   chip(ch,-183+26*i,15,170,17,10)
   for(const z of [-91,186])cyl(ch,i%3?trim:metal,-184+i*26,19,z,5,15)
 }
 for(let i=0;i<24;i++)chip(ch,-185+(i%12)*32,14,-128-Math.floor(i/12)*29,19,18)
 for(const s of [-1,1])for(let j=0;j<4;j++)line(ch,j%2?0x36404a:0x225276,[[s*198,24,242],[s*(201+j*3),46,196],[s*(197+j*4),29,65],[s*(199+j*3),32,-64],[s*(182+j*4),27,-124]],2)
 box(ch,trim,25,44,311,367,75,105,2)
 box(ch,black,-187.5,44,259,23,69,4)
 box(ch,trim,-210,44,311,10,77,105,1)
 box(ch,metal,0,83,311,426,3,106)
 for(let i=0;i<16;i++)for(let j=0;j<8;j++)box(ch,trim,-193+i*26,84.6,275+j*10,13,.35,4)
 const ssd=part("ssd","SATA 固态盘",[-187.5,44,367],[0,24,11],[0,0,115])
 for(let i=0;i<16;i++)drawer(i===0?ssd:group(ch,-187.5+i*25,44,367),i===0)
 const fans=part("fan","风扇模组",[0,44,223],[-84,33,5],[0,106,22])
 for(let i=0;i<6;i++){
   const x=-172.5+69*i
   box(fans,dark,x,0,0,67,69,56,3)
   fan(fans,x,0,28,30);grill(fans,x,0,-28.2,62,62,"back")
   box(fans,black,x,34.7,0,53,2,50,2)
   box(fans,0x49545d,x,36,0,39,2,25,2)
   box(fans,teal,x,37,13,37,3,7,1)
   badge(fans,"FAN   0"+(i+1),x,37.2,-3,29,8)
 }
 const ram=part("ram","DDR5 内存",[0,0,50],[163,48,40],[0,95,-8])
 const cpu=part("cpu","处理器",[0,0,47],[-101,79,0],[0,57,0])
 const cooler=move(group(cpu),[0,100,0],"cpu",true)
 for(let s of [-1,1]){
   const x=s*102
   box(ch,black,x,17,47,105,10,132,3)
   box(ch,silver,x,23,47,91,3,112)
   for(let j=0;j<24;j++)box(ch,gold,x,25,6+j*3.45,68,.6,1.5)
   box(cpu,pcb,x,27,0,78,3,94)
   box(cpu,silver,x,31,0,71,6,86,2)
   badge(cpu,cfg.year===26?"AMD    EPYC":"Intel   Xeon",x,34.2,0,61,16,"top","#cbd0d3","#45565e")
   box(cooler,0xbe8052,x,37,0,96,5,121)
   for(let j=0;j<40;j++)box(cooler,j%4?metal:silver,x-48+j*2.46,59,0,1.4,40,127)
   for(let t of [-1,1]){
    box(cooler,silver,x,79,t*45,101,2,9)
    for(let u of [-1,1])screw(cooler,x+u*44,80,t*45,3.5)
    line(cooler,0xbf804c,[[x+34*t,41,59],[x+34*t,46,68],[x+34*t,67,67],[x+34*t,69,60]],2.7)
    for(let i=0;i<p.slots/4;i++){
     const u=x+t*(58+i*7.35)
     box(ch,black,u,16,50,5.7,10,148)
     box(ram,0x1e634c,u,34,0,2.5,29,135)
     box(ram,gold,u,21,0,2.6,3,120)
     for(let j=0;j<9;j++)box(ram,black,u,34,-58+j*14.5,4.7,18,11)
     for(let a of [-1,1])box(ch,i%2?trim:white,u,25,50+a*71,6,21,6)
    }
   }
 }
 const psu=part("psu","冗余电源",[178,45,-276],[0,37,-43],[0,0,-170])
 for(let j of [-1,1])power(group(psu,0,18.5*j,0))
 box(ch,black,54,16,-288,9,10,105)
 if(!training||training.nic){
 const hca=part("nic","RDMA 网卡",[94,42,-292],[0,23,-16],[0,145,-40])
 panel(group(hca),72,141);box(hca,silver,0,0,-73,81,37,3)
 box(hca,trim,0,6,-59,34,18,42);box(hca,black,0,7,-81,29,12,5)
 for(let i=0;i<16;i++)box(hca,silver,-23+i*3,13,3,1.8,19,53)
 for(let i=0;i<4;i++)chip(hca,-24+16*i,6,46,10,10)
 for(let i=0;i<26;i++)box(hca,gold,-40,0,-44+i*3,8,1.9,2)
 }
 box(ch,dark,0,23,-355,266,21,25)
 const populated=pair.some(k=>k!=="none")
 for(let i=0;i<2;i++){
   const x=-141+130*i
   box(ch,dark,x-62,34,-202,5,47,206)
   box(ch,0x254a40,x-62,35,-241,5,42,152)
   box(ch,black,x-60,37,-280,8,9,87)
   for(let j=0;j<3;j++)box(ch,black,x+3,14,-218-j*31,90,8,7)
   if(pair[i]!=="none"){
     let o=part("gpu","GPU 加速卡",[x,48,-230],[0,21,-25],[i?12:-25,116+i*30,-26],i===pair.findIndex(k=>k!=="none"))
     o.userData.slot=i
     gpu(o,pair[i],move,i===0)
     if(training?.aux[i]){
       for(let j=0;j<3;j++)line(o,j===1?amber:dark,[[31+j*4,-4,138],[31+j*4,-5,150],[4+j*4,0,163],[-32+j*4,-13,154],[-34+j*4,-28,146]],2)
       box(o,black,-30,-28,146,20,10,12)
     }
   }
 }
 if(!populated)f.pieces.find(x=>x.key==="board").label=true
 const lid=part("lid","机箱上盖",[0,89,-1],[0,3,0],[0,0,0],false)
 if(training)lid.visible=false
 box(lid,metal,0,0,0,442,5,733,2)
 for(const s of [-1,1])for(let i=0;i<2;i++)box(lid,trim,s*183,3,-152+280*i,5,1,160,1)
 badge(lid,"ASC   /   "+id(index),0,2.65,232,206,52,"top","#253139","#f4f7f8")
 grill(lid,0,2.65,-243,362,74,'top','#899399')
 box(lid,dark,0,4,0,64,4,50,2);box(lid,trim,0,7,6,52,3,16)
 return f.finish()
}

export function cluster(cfg,index,practice){
 const f=frame(),{part}=f, n=cfg.nodes.length
 const base=24
 for(let i=0;i<n;i++){
   let y=base+43+(n-1-i)*95
   const g=part("node"+i,id(i)+"  计算节点",[0,y,0],[-100,14,213],[0,0,0],i===index)
   box(g,i===index?0x527775:trim,0,0,0,440,86,440,3)
   box(g,metal,0,0,218,437,84,6)
   box(g,dark,-84,0,222,246,76,4)
   for(let j=0;j<2;j++){
     let x=-144+j*119,k=cfg.nodes[i][j]
     grill(g,x,11,224.12,111,44)
     badge(g,k==="none"?"—":cards[k].name.split(' ')[0],x,-23,224.3,74,17,'front','#262f34',k==="none"?'#869398':'#ffffff')
     box(g,k==="none"?trim:green,x-45,-23,225,6,7,2)
     box(g,dark,157,j*37-18,224,82,34,7,2)
     grill(g,175,j*37-18,228,39,30)
     box(g,black,137,j*37-18,227,26,20,5)
     box(g,green,127,j*37-6,230,11,2,2)
   }
   box(g,dark,76,0,224,69,74,6)
   box(g,black,59,-12,228,21,20,6);box(g,black,89,12,228,28,20,6)
   badge(g,id(i),-67,0,226,74,31,"front",i===index?"#008c80":"#37434e")
   if(i===index)box(g,teal,0,40,224,433,4,2)
   if(practice&&i===index){
     f.pieces[f.pieces.length-1].label=false
     for(const [k,x,dy,label] of [["eth",59,-12,"RJ45"],["ib",89,12,"OSFP"]]){
       const o=part("jack"+k,id(i)+" · "+label,[x,y+dy,232],[0,0,0])
       box(o,practice[k][i]?green:amber,0,0,0,21,14,3,1)
       box(o,black,0,0,2,16,10,2)
     }
   }
 }
 let top=base+n*95
 for(let j=0;j<2;j++){
  const y=top+36+j*62,key=j?"ib":"eth",co=j?teal:blue
  const g=part(key,j?"InfiniBand":"管理交换机",[0,y,70],[-94,0,159])
  if(practice){
    const q=f.pieces[f.pieces.length-1]
    q.point.set(-95+index*(j?19:25),9,165)
    q.title=(j?"IB 交换机":"管理交换机")+" · "+(index+1)
  }
  box(g,dark,0,0,0,441,45,300,2);box(g,0x313d46,0,0,152,436,42,6)
  badge(g,j?"NDR   /   IB":"1 GbE",-156,0,155.2,89,23,"front")
  for(let i=0;i<(j?32:24);i++){
   const x=-95+(i%(j?16:12))*(j?19:25),yy=i<(j?16:12)?9:-9
   box(g,metal,x,yy,156,j?17:22,14,4);box(g,black,x,yy,159,j?15:19,11,3)
   if(i<n&&(!practice||practice[key][i]))box(g,green,x+5,yy+6,161,4,2,3)
   if(practice&&index===i&&!practice[key][i])box(g,amber,x,yy,161,j?14:18,9,2)
  }
  for(let i=0;i<n;i++){
    if(practice&&!practice[key][i])continue
    const yo=base+43+(n-1-i)*95+(j?12:-12)-y,x=-95+i*(j?19:25)
    const side=(j?1:-1),xc=j?89:59
    line(g,co,[[x,9,160],[x,9,186+i*3],[side*200,3,240+i*5],[side*(234+i*6),-19,231+i*6],[side*(234+i*6),yo+10,219+i*5],[side*204,yo,207+i*3],[xc,yo,176],[xc,yo,159]],j?4:2.9)
    box(g,co,x,9,165,13,10,14);box(g,co,xc,yo,164,16,13,18)
  }
 }
 const rack=part("rack","机架",[0,0,0],[-238,top*.6,219],[0,0,0],false)
 for(let s of [-1,1])for(let z of [-202,204]){
   box(rack,dark,s*233,(top+160)/2,z,21,top+160,31,2)
   for(let j=0;j<(top+140)/15;j++)box(rack,metal,s*233,16+j*15,z+16,9,8,2)
 }
 for(let y of [12,top+150])box(rack,dark,0,y,0,488,21,452,3)
 return f.finish()
}
export function blades(){
 const f=frame(),{part}=f
 const chassis=part("frame","共享机箱",[0,0,0],[-211,331,130],[0,0,0],false)
 for(let y of [8,218,434])box(chassis,trim,0,y,0,445,12,713,3)
 for(let s of [-1,1])box(chassis,dark,s*218,220,0,13,440,715,3)
 for(let i=0;i<12;i++){
   let x=(i%6-2.5)*69,y=i<6?116:324,sel=i===9
   let g=sel?part("blade","半高计算模块",[x,y,121],[0,12,242],[0,0,449]):group(chassis,x,y,121)
   box(g,metal,-30,0,0,5,190,454)
   for(let s of [-1,1])box(g,trim,0,s*93,0,63,4,452)
   if(sel){
     let p=group(g,-26,0,0);p.rotation.z=-Math.PI/2;panel(p,177,438)
     for(let s of [-1,1]){
       box(p,trim,0,14,67*s,88,25,105)
       for(let j=0;j<23;j++)box(p,silver,-43+j*3.9,37,s*67,2.5,29,105)
       for(let j=0;j<4;j++)box(p,pcb,s*(52+j*9),16,0,4,32,288)
       box(p,dark,s*42,18,175,78,32,81)
     }
     box(p,black,0,15,-216,133,23,16)
     box(p,gold,0,15,-225,116,14,4)
   }else box(g,metal,30,0,0,3,189,454)
   box(g,dark,0,0,230,65,192,14,4)
   grill(g,0,14,237.15,52,130)
   box(g,black,0,-62,238,54,48,6,2)
   box(g,sel?teal:trim,0,-77,244,51,12,8,2)
   badge(g,"B"+String(i<6?i+7:i-5).padStart(2,"0"),0,-55,242,42,18,"front")
   box(g,green,0,85,239,36,3,4)
 }
 const back=part("mid","中板",[0,220,-114],[110,144,0],[0,0,0],false)
 box(back,pcb,0,0,0,411,407,12)
 for(let i=0;i<12;i++)box(back,gold,(i%6-2.5)*69,i<6?105:-105,7,19,126,8)
 const fanBank=part("cooling","共享风扇",[0,220,-305],[-122,171,-49])
 for(let i=0;i<10;i++){
   let x=(i%5-2)*81,y=i<5?167:-167
   box(fanBank,dark,x,y,0,79,71,91,2)
   let g=group(fanBank,x,y,-46);g.rotation.y=Math.PI;fan(g,0,0,0,33)
   box(fanBank,teal,x,y+32,-49,26,4,7)
 }
 const pw=part("shared","共享电源",[0,220,-234],[176,65,-116])
 const inter=part("inter","互联模块",[0,220,-234],[-66,57,-116])
 for(let i=0;i<6;i++){
  let x=i<3?1:-1,y=(i%3-1)*79
  box(pw,metal,x*166,y,0,76,76,222,3)
  grill(pw,x*166,y,-111.3,69,71,"back")
  box(pw,black,x*166,y,-113,28,23,7)
  box(pw,teal,x*166,y-30,-115,37,4,6)
  box(inter,dark,x*63,y,0,121,76,220,2)
  for(let j=0;j<8;j++){
   const u=x*63+(j%4-1.5)*26,v=y+(j<4?15:-15)
   box(inter,metal,u,v,-112,21,20,6);box(inter,black,u,v,-116,17,14,4)
  }
 }
 return f.finish()
}


// 12U teaching rack. Coordinates on the patch plane are also used for the HTML hit targets.
export function trainingRack(state,rear){
 const root=new T.Group()
 const H=12*44,steel=0x3b454e, edge=0x63707d,graphite=0x212831
 const D=620
 box(root,graphite,0,H/2,-D,486,H+25,10,3)
 for(let i=0;i<6;i++)grill(root,0,H*(i+.5)/6,-D+6,456,H/6,'front','#343e47')
 for(let s of [-1,1]){
   box(root,steel,s*246,H/2,-D/2,19,H+27,D+16,4)
   box(root,0x2d363f,s*256,H/2,-D/2,4,H-26,D-43)
   for(let z of [-39,-D+42])for(let y=38;y<H;y+=146)cyl(root,trim,s*259,y,z,4,3,"x")
   for(let z of [-12,-D+20]){
      box(root,edge,s*232,H/2,z,29,H,21,2)
      for(let i=0;i<12;i++){
        for(let j of [6,22,38])box(root,0x0f161c,s*232,i*44+j,z+11,9,8,2)
        box(root,metal,s*239,i*44+1,z+11,10,1.2,2)
      }
   }
   for(let j=0;j<12;j++)box(root,trim,211*s,44*j+2,-320,14,4,D-33,1)
   for(let z of [-42,-D+48]){
     box(root,edge,s*210,-30,z,47,21,53,4)
     cyl(root,0x161c22,s*210,-48,z,22,34,"x",24)
     cyl(root,trim,s*210,-48,z,11,36,"x",24)
   }
 }
 for(let y of [-12,H+13]){
   box(root,dark,0,y,-D/2,516,25,D+26,5)
   box(root,steel,0,y,4,475,19,14,3)
   for(let s of [-1,1])for(let x of [186,220])cyl(root,trim,s*x,y,12,4,2,"z")
 }
 badge(root,"ASC    /    RACK    01",0,H+13,11.35,124,14,"front","#19232b","#f3f7f9")
 for(let i=0;i<7;i++)box(root,0x11191c,-45+i*15,-12,12,8,5,2)
 for(const d of state.units){
  const node=d.kind==="node",high=node?86:42
  const y=(d.u-1)*44+high/2+1
  const g=group(root,0,y,0)
  g.userData.mount=d.id
  box(g,trim,0,0,-D/2,432,high,D-9,3)
  box(g,graphite,0,0,-5,436,high,14,2)
  for(let s of [-1,1]){
    box(g,steel,s*230,0,3,30,high,13,3)
    for(let sign of [-1,1])cyl(g,metal,s*232,(high/2-6)*sign,10,4,3,"z")
  }
  if(node&&!rear){
    for(let i=0;i<15;i++){
      const x=-190+i*27
      box(g,0x444d55,x,0,4,25,77,7,2)
      box(g,0x1a2229,x,1,9,22,69,5,1)
      grill(g,x,9,12,18,46)
      box(g,trim,x,-18,13,17,6,3,1)
      box(g,i===0?teal:0x505b65,x,-26,12,18,4,2)
    }
    for(let s of [-1,1])line(g,black,[[s*227,-29,10],[s*227,-23,24],[s*227,24,24],[s*227,28,10]],4)
    for(let i=0;i<4;i++)cyl(g,i===0?teal:metal,206,30-i*11,9,2.8,3,"z")
  }else if(node){
   box(g,0x626e79,0,0,3,432,81,7)
   for(let j=0;j<2;j++){
     let x=-151+j*122
     box(g,0x252e37,x,0,9,118,71,6)
     grill(g,x,6,12.1,108,47)
     badge(g,d.slots[j]==="none"?"EMPTY":cards[d.slots[j]].name.split(" ")[0],x,-26,12.2,64,15,"front")
   }
   box(g,graphite,81,0,10,135,68,7)
   for(let j=0;j<2;j++){
     box(g,black,181,18-j*37,10,60,33,8)
     grill(g,181,18-j*37,15,54,26)
   }
  }else{
   box(g,d.kind==="ib"?0x1c3031:0x2e3a4a,0,0,3,432,38,8,1)
   badge(g,d.kind==="ib"?"NDR    /    IB":"1 GbE",-169,0,7.6,91,20,"front")
   for(let i=0;i<26;i++){
    let x=-101+(i%13)*19,yy=i<13?8:-8
    box(g,trim,x,yy,7.5,17,14,3);box(g,black,x,yy,9.5,14,10,2)
   }
   grill(g,180,0,7.8,57,28)
  }
 }
 if(rear){
   box(root,steel,320,H/2,-35,88,H+15,62,5)
   box(root,graphite,320,H/2,-4,80,H+6,7,3)
   badge(root,"PDU",320,H-17,.3,57,19,"front","#222b31","#ffc270")
   for(let i=0;i<8;i++)box(root,black,320,H-60-i*60,0,69,43,6,3)
 }
 batch(root)
 return root
}
