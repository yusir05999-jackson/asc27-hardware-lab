import {cards,fmt} from './model.mjs'
import {icon as I} from './icons.mjs'
import {fresh,unit,nodes,ports,apply,clone,types,title,cardsOn,demand,configuration,diagnose,name,height,linked,needs,restore,cords,cardReady,propose} from './rig.mjs'
import {rigView} from './rig-view.mjs'

const $=s=>document.querySelector(s)
const esc=v=>String(v).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;")
const btn=(key,t,cls="",ico="",tip="")=>`<button data-r="${key}" class="${cls}" ${tip?'title="'+tip+'" aria-label="'+tip+'"':''}>${I(ico)}${t}</button>`
const pos=(x,y,w,h)=>`left:${x-w/2}px;top:${y-h/2}px;width:${w}px;height:${h}px`
const label=(x,y,t,cls="")=>`<span style="left:${x}px;top:${y}px" class="rigLabel ${cls}">${t}</span>`
const steps=["机柜上架","节点装卡","背面接线","开机运行"]
const palette={lan:"#2574da",ib:"#008b7c",ac:"#dd8124"}
const storage="asc27.rack.v1"
const statusText=["机柜断电","正在启动","模拟运行","已保护停机"]
const mini=k=>{
 const bars=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join("")
 const rect=(x,y,w,h,color,r=1)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${color}"/>`
 let g=""
 if(k==="node"||k==="lan"||k==="ib"){
  let node=k==="node"
  g='<path d="M3 17 15 5H76L66 17Z" fill="#adbcc4"/><path d="M65 17 76 5v14L65 32" fill="#596e7b"/>'+
   rect(3,17,63,node?16:11,"#2c3c45",1)+bars(node?13:12,i=>rect(7+4.3*i,19,3,node?11:5,"#86949d",.5)+rect(7+4.3*i,20,2.6,node?7:3,"#182830",0))+
   rect(5,26,node?4:52,1.4,k==="lan"?"#5eb0ff":"#19ccb2")
 }else if(k==="nic")g=rect(18,6,48,24,"#176356")+rect(18,30,32,3,"#dda54d")+rect(11,3,5,31,"#81939d")+rect(9,8,16,10,"#98a5ad")+rect(8,9,5,8,"#344450")+bars(9,i=>rect(32+2.5*i,11,1.8,14,"#ced7dc"))+rect(57,10,6,10,"#1e2b32")
 else if(k==="aux"||k.startsWith("wire-")){
   const color=palette[k.slice(5)]||"#596775"
   g=`<path d="M16 11H47C71 11 71 30 54 30H32C9 30 12 18 32 18H64" fill="none" stroke="${color}" stroke-width="4"/>`+rect(6,6,15,10,"#283840")+rect(61,13,12,10,"#39454c")+rect(72,14,4,8,"#96a9b0")
 }else{
  g=rect(7,6,4,30,"#94a5ad")+rect(10,8,59,21,k==="h100"?"#acb7be":"#2e404d",2)+rect(13,8,9,21,"#142832")+rect(22,8,2,21,k==="amd"?"#5aaaff":"#a2da43")+rect(13,29,28,3,"#dca049")+
  (cards[k]?.fan?'<circle cx="54" cy="18.5" r="9" fill="#112029"/><circle cx="54" cy="18.5" r="6" stroke="#606d79" stroke-dasharray="2 1" stroke-width="5" fill="#32414a"/>':bars(7,i=>rect(49+i*2.5,9,1.3,18,"#35424e",0)))
 }
 return `<svg viewBox="0 0 80 40" width="76" height="40" aria-hidden="true">${g}</svg>`
}
function item(k,detail,chosen){
 return `<button class="stock ${chosen===k?'chosen':''}" data-pick="${k}" aria-pressed="${chosen===k}">${mini(k)}<span><b>${title(k)}</b><small>${detail}</small></span><i>⠿</i></button>`
}
function row(a,b){return `<div class="row">${a}${b}</div>`}
function wirePath(a,b,kind,index=0){
 let [x,y]=a,[u,v]=b
 if(kind==="drag")return `M${x} ${y} C${x} ${y+65} ${u} ${v+50} ${u} ${v}`
 const dx=kind==="ac"?Math.max(x,u)+47+index*4:kind==="lan"?Math.min(x,u)-121-index*7:Math.max(x,u)+65+index*6
 const mid=(v+y)/2
 return `M${x} ${y} C${x} ${y+32} ${dx} ${y+28} ${dx} ${mid} S${u} ${v+34} ${u} ${v}`
}
function cableSvg(d,type){
 return `<path d="${d}" stroke="#101d27" stroke-opacity=".58" stroke-width="9"/><path d="${d}" stroke="${palette[type]}" stroke-width="6.7"/><path d="${d}" stroke="white" stroke-opacity=".27" stroke-width="1.6" transform="translate(0 -1.6)"/>`
}
export function createBench({modal,close,quick}){
 const box=$("#work")
 box.innerHTML=`<div class="rigNav"></div>
 <div class="rigStage">
 <div class="rigActions"></div>
 <div class="rigSpace"><div class="rigWorld"><canvas></canvas><div id="rigTargets"></div></div></div>
 <div class="rigFeedback"><div id="rigFeedback" role="status" aria-live="polite"></div><div id="rigNext"></div></div>
 </div>
 <aside class="rigAside"><div id="workPanels"></div><div class="rigTotal"></div></aside>
 <input type="file" id="rigLoad" accept=".json,application/json" hidden>`
 const world=$(".rigWorld"),space=$(".rigSpace"),draw=rigView($(".rigWorld canvas"))
 const history=[],redo=[]
 let s=fresh(),step=0,selected="",pending="",held="",current=null,drag=null,live=false,boot=0,phase=-1,clock=0,tick=0
 let checkpoints=[],samples=[],power=0,eventMsg="",lastError=false,diagram={},scale=1,recorded=false,action=null,ratio=1
 try{const last=localStorage.getItem(storage);if(last){s=restore(JSON.parse(last));recorded=true}}catch{}
 const active=()=>unit(s,selected)||nodes(s)[0]
 const locked=()=>boot===1||boot===2
 function remember(){try{localStorage.setItem(storage,JSON.stringify(s))}catch{}}
 function resetRun(){
  clearInterval(clock);boot=0;phase=-1;tick=0;checkpoints=[];samples=[];power=0;ratio=1
 }
 function record(next){
   history.push(s);if(history.length>90)history.shift()
   redo.length=0;s=next;remember();resetRun()
 }
 function feedback(text,bad=false){
   eventMsg=text;lastError=bad
   const el=$("#rigFeedback")
   el.classList.toggle("bad",bad)
   el.innerHTML=I(bad?"info":"check")+"<span>"+esc(text)+"</span>"
   if(bad)el.animate?.([{transform:"translateX(-4px)"},{transform:"translateX(4px)"},{transform:"translateX(0)"}],{duration:180})
 }
 function instruction(){
  if(held)return "已选 "+ports(s)[held]?.label+"，请拖到或点选另一端。"
  if(pending)return "已选"+title(pending)+"。"+(step===2?"拖动端口连接两端，或依次点选。":"请点选模型中的目标位置。")
  if(step===0)return s.units.length?"可拖动已上架的设备调整位置。点击服务器可直接装卡。":"拖一台服务器到 U01，也可先选器材，再点槽位。"
  if(step===1)return "网卡装入 HCA 位。安装 GPU 后还需接机内供电线。"
  if(step===2)return "直接从一个端口拖到另一个端口。点击已连接的端口可拔线。"
  return locked()?"模拟运行期间锁定设备，请先关机再调整。":"按下模拟开机，将依次检查供电、装卡、网络与负载。"
 }
 function go(k,key){
   if(locked()&&k!==3)return feedback("请先模拟关机，再切换到硬件操作。",true)
   if(key&&unit(s,key)?.kind==="node")selected=key
   step=k;clearPick();eventMsg="";render()
 }
 function clearPick(){pending="";held=""}
 function selectPart(k){
   if(locked())return
   pending=pending===k?"":k;held="";eventMsg="";render(false)
 }
 function mutate(a,msg){
   if(locked())return feedback("运行期间不能改动硬件，请先关机。",true)
   const next=clone(s)
   try{
     const created=apply(next,a)
     record(next)
     action={...a,key:created}
     if(a.op==="mount"&&a.kind==="node")selected=created
     clearPick();eventMsg="";render(false)
     feedback(typeof msg==="function"?msg(created):msg)
   }catch(e){feedback(e.message,true)}
 }
 function fit(){
   if(!live||!diagram.w)return
   scale=Math.min((space.clientWidth-4)/diagram.w,(space.clientHeight-4)/diagram.h)
   world.style.transform="translate(-50%,-50%) scale("+Math.max(.08,scale)+")"
 }
 new ResizeObserver(fit).observe(space)
 function rackFront(){
   const {project}=diagram
   let out=""
   const skew=.0316
   for(let u=1;u<=12;u++){
     const d=s.units.find(x=>x.u===u)
     if(!d&&s.units.some(x=>x.kind==="node"&&x.u===u-1)){
       const [x,y]=project(-281,(u-.5)*44)
       out+=label(x,y,"U"+String(u).padStart(2,"0"),"unum");continue
     }
     const size=d?height(d.kind):1
     const [x,y]=project(0,(u-1+size/2)*44)
     const [tx,ty]=project(-281,(u-.5)*44)
     const title=d?name(d.id):"U"+u
     out+=label(tx,ty,"U"+String(u).padStart(2,"0"),"unum")
     out+=`<button data-drop="u:${u}" ${d?'data-lift="'+d.id+'"':''} aria-label="${title}" style="${pos(x,y,416,size*43.75-3)};transform:skewY(${skew}rad)" class="rackBay ${d?'occupied':'empty'}">${d?'<span>'+title+(d.kind==="node"?" · 2U":"")+'</span>':'<i>＋</i>'}</button>`
   }
   return out
 }
 function board(d){
  if(!d)return ""
  const {project}=diagram
  const spot=(key,x,z,w,h,text,filled,cls="")=>{
   const [a,b]=project(x,55,z)
   return `<button data-drop="slot:${key}" class="cardSlot ${filled?'occupied':''} ${cls}" style="${pos(a,b,w,h)}"><span>${text}</span></button>`
  }
  return spot("nic",94,-292,139,76,d.nic?"HCA 已装":"＋ HCA",d.nic)+
   d.slots.map((k,i)=>{
     const x=i*130-141
     return spot(i,x,-230,263,112,k==="none"?"＋ GPU "+(i+1):cards[k].name,k!=="none")+
      (k==="none"?"":spot("p"+i,x,-67,65,77,d.aux[i]?"已接":"供电",d.aux[i],d.aux[i]?"fed":"feed"))
   }).join("")+
   label(176,36,"电源模块")+label(526,38,"双路 CPU / DDR5")+label(696,38,"风扇")+label(796,38,"盘位")+
   label(470,552,"左侧为机箱后端 · 右侧为前面板","sub")
 }
 function rear(){
   const {project,w,h}=diagram
   let out="",links=""
   const table=ports(s),coords={}
   function jack(k,x,y,text,short=false){
     const [px,py]=project(x,y),type=table[k].type
     coords[k]=[px,py]
     const connected=linked(s,k)
     const css="jack "+type+(connected?" wired":"")+(held===k?" selected":"")
     out+=`<button class="${css}" style="${pos(px,py,short?47:65,type==="ac"?34:33)};--c:${palette[type]}" data-drop="port:${k}" data-port="${k}" aria-label="${table[k].label}${connected?' 已连接':''}" title="${table[k].label}${connected?' · 点击拔线':''}">${text}</button>`
   }
   for(let i=0;i<8;i++)jack("pdu."+(i+1),320,528-60-i*60,"P"+(i+1),true)
   for(let d of s.units){
     const node=d.kind==="node",y=(d.u-1+height(d.kind)/2)*44
     const [x,sy]=project(-294,y)
     out+=label(x,sy,node?name(d.id):d.kind==="ib"?"IB 交换机":"管理交换机","rearName")
     jack(d.id+".ac",184,y,"AC",true)
     if(node){
       jack(d.id+".lan",4,y,"RJ45")
       if(d.nic)jack(d.id+".ib",96,y,"OSFP")
       else{const [x1,y1]=project(96,y);out+=`<button data-drop="missing:${d.id}" class="jack missing" style="${pos(x1,y1,73,35)}">缺网卡</button>`}
     }else for(let j=1;j<=5;j++)jack(d.id+"."+j,-147+j*55,y,"P"+j,true)
   }
   s.links.forEach(([a,b],i)=>{links+=cableSvg(wirePath(coords[a],coords[b],table[a].type,i%5),table[a].type)})
   return `<svg class="wireLayer" viewBox="0 0 ${w} ${h}" fill="none" stroke-linecap="round">${links}</svg>`+out
 }
 function redraw(){
   const d=active()
   diagram=draw(s,step,d,action);action=null
   const {w,h,flat}=diagram
   world.className="rigWorld view"+step+(flat?" flat":"")
   world.style.width=w+"px";world.style.height=h+"px"
   $("#rigTargets").innerHTML=step===1&&d?board(d):step===2?rear():rackFront()
   if(step===1&&!d)$("#rigTargets").innerHTML+='<div class="emptyCover">先上架一台服务器'+btn("step:0","返回机柜","primary","left")+'</div>'
   if(step===3)$("#rigTargets").innerHTML=runScreen()
   fit()
 }

 function runScreen(){
   const {project}=diagram
   const machines=nodes(s),budget=demand(s)
   return s.units.map(d=>{
    const [x,y]=project(0,(d.u-1+height(d.kind)/2)*44)
    const ready=locked()&&phase>=0&&linked(s,d.id+".ac")
    const watts=d.kind==="node"?Math.round(budget.rows[machines.indexOf(d)].watts*ratio):d.kind==="lan"?25:75
    return `<div class="deviceScreen ${ready?'powered':''} ${boot===3?'tripped':''}" style="${pos(x,y,295,36)}"><i></i>${name(d.id)}<b>${boot===2?watts+" W":ready?"POST":boot===3?"STOP":"OFF"}</b></div>`
   }).join("")+ (s.units.length?"":'<div class="emptyCover">机柜中尚未安装设备'+btn("step:0","去上架","primary")+'</div>')
 }
 function inventory(){
   const count=nodes(s).length
   return `<div class="stocks">${item("node","2U · 双路 EPYC 9755",pending)}${item("lan","1U · 千兆以太网",pending)}${item("ib","1U · InfiniBand NDR",pending)}</div>
    <div class="rigCaption">${row("上架清单",'<small>剩余 '+(12-s.units.length-count)+' U</small>')}</div>
    <div class="rackList">${[...s.units].sort((a,b)=>b.u-a.u).map(d=>`<div class="rackLine"><span>U${d.u}${d.kind==="node"?"–"+(d.u+1):""}</span><b>${name(d.id)}</b>${d.kind==="node"?btn("node:"+d.id,"装卡","tiny","gpu"):""}${btn("remove:"+d.id,"","sqr","close","卸下 "+name(d.id))}</div>`).join("")||'<p>机柜为空。拖入 3–5 台服务器和两台不同用途的交换机。</p>'}</div>
    <div class="returnBin" data-drop="bin">${I("down")}将设备拖回此处卸架</div>
    <p class="helpText">导轨与侧边 PDU 已预装。2U 设备向上占两格，建议从底部往上装。</p>`
 }
 function cardInventory(){
   const d=active()
   if(!d)return '<p>先回到机柜上架，再为每台计算节点选择扩展卡。</p>'+btn("step:0","去上架","btn","left")
   const showCard=(k,i)=>`<div class="rackLine"><span>${i==="nic"?"HCA":"GPU "+(i+1)}</span><b>${k?title(k):"空置"}</b>${k?btn("detach:"+i,i!=="nic"&&d.aux[i]?"拔供电":"卸卡","tiny"):""}</div>`
   return `<div class="nodeBar">${nodes(s).map(n=>btn("node:"+n.id,name(n.id),n.id===d.id?"chosen":"",cardReady(n)?"check":"")).join("")}</div>
    ${linked(s,d.id+".ac")?btn("step:2",name(d.id)+" 已接电源，前往背面先拔 AC","rigError","power"):""}
    <div class="stocks compact">${item("nic","NDR400 · 计算网",pending)}${item("aux","按整卡接入",pending)}
    ${["h100","a100","a800","amd"].map(k=>item(k,cards[k].v+" GB · "+cards[k].w+" W",pending)).join("")}</div>
    <div class="rigCaption">${row(name(d.id)+" 部件",btn("nextNode","下一节点","tiny","arrow"))}</div>
    <div class="rackList">${showCard(d.nic?"nic":"", "nic")}${d.slots.map((k,i)=>showCard(k==="none"?"":k,i)).join("")}</div>
    <p class="helpText">每台装一张 RDMA 网卡，管理网口已集成。可保留纯 CPU，也可装 1–2 张 GPU。每张卡单独接辅助供电。关闭上盖由页面模拟。</p>`
 }
 function wireInventory(){
   const start=ports(s)[held]
   const choices=start?Object.values(ports(s)).filter(p=>p.end!==start.end&&p.type===start.type&&!linked(s,p.key)):[]
   return `<div class="stocks">${item("wire-ac","AC → PDU · 含交换机",pending)}${item("wire-lan","RJ45 → 管理交换机",pending)}${item("wire-ib","OSFP → IB 交换机",pending)}</div>
    ${start?'<div class="rigCaption">可用的另一端</div><div class="socketChoices">'+choices.map(p=>btn("port:"+p.key,p.label,"btn")).join("")+btn("port:"+held,"取消","sqr resetRack")+"</div>":""}
    <div class="rigCaption">${row("逐机核线","<small>点击端口拔线</small>")}</div>
    <div class="wireCheck">${[...s.units].sort((a,b)=>b.u-a.u).map(d=>row("<b>"+name(d.id)+"</b>","<div>"+(d.kind==="node"?["lan","ib","ac"]:["ac"]).map(k=>{
     const key=d.id+"."+k,p=linked(s,key),missing=k==="ib"&&!d.nic
     return btn(missing?"node:"+d.id:"port:"+key,missing?"缺卡":(k==="ac"?"AC":k==="ib"?"IB":"GE")+(p?"·"+p[1].split(".")[1]:""),"plug "+(p?"done":""),"",p?"已连接至 "+ports(s)[p[1]].label+" · 点击拔线":missing?"前往装卡":"选择端口")
    }).join("")+"</div>")).join("")||"<p>先在第一步装入设备。</p>"}</div>
    <p class="helpText">每台设备只演示一路交流供电。PDU 已接入上游，交换机各展示五个逻辑端口。整条链路由一个端口拖向另一个端口即可完成。</p>`
 }
 function trace(){
   const points=samples.map((v,i)=>(i*300/39).toFixed(1)+","+(81-73*Math.min(1,v/6000)).toFixed(1)).join(" ")
   return `<div class="terminal"><div>${boot===3?"停机前估算":"模拟交流输入"}<strong>${fmt(power)} W</strong></div><svg viewBox="0 0 300 88" fill="none"><path d="M0 81H300 M0 51H300" stroke="#344853"/><path d="M0 20.17H300" stroke="#e8a355" stroke-dasharray="3 4"/><text x="299" y="15" text-anchor="end" fill="#f1c58c" font-size="11">5 kW</text><polyline points="${points}" stroke="#43ddbb" stroke-linejoin="round" stroke-width="2.7"/></svg></div>`
 }
 function runPanel(){
   const field=(k,t,min,max,suffix)=>`<label class="field"><span class="barhead">${t}<output id="rig-${k}">${s[k]}${suffix}</output></span><input data-tune="${k}" type="range" min="${min}" max="${max}" value="${s[k]}" style="--pos:${100*(s[k]-min)/(max-min)}%" ${locked()?"disabled":""}></label>`
   const groups=diagnose(s)
   const issues=boot===3?groups[phase]?.issues||[]:[]
   return `<div id="telemetry">${trace()}</div>
   <div class="bootList">${groups.map((g,i)=>{
     const state=boot===3&&phase===i?"failed":phase>i||boot===2?"passed":phase===i?"checking":""
     return `<div class="bootStep ${state}"><i>${state==="passed"?"✓":state==="failed"?"!":i+1}</i><span>${g.label}${state==="passed"?"<small>"+g.success+"</small>":state==="checking"?"<small>正在检测…</small>":""}</span></div>`
   }).join("")}</div>
   ${issues.map((e,j)=>btn("fix:"+j,e.text+(e.step===3?" 调低负载":" 前往修复"),"rigError","info")).join("")}
   <div class="rigFields">${field("cpu","每颗 CPU 的负载假设",40,500," W")}${field("gpu","每卡参考功率占比",5,100,"%")}</div>
   <p class="helpText">启动阶段与负载曲线为教学模拟。运行后按所选负载的 92–100% 演示变化。整机估算按设定值校验，不执行真实基准测试。</p>`
 }
 function total(){
   const a=demand(s),count=nodes(s).length
   const high=a.left<0||a.peak>2000
   $(".rigTotal").innerHTML=`${row('<b>整群负载估算</b>',btn("budget","计算明细","tiny","info"))}
    ${row('<strong class="'+(high?"danger":"")+'">'+fmt(a.total)+' <small>/ 5,000 W</small></strong>',high?'<span class="pill error">'+(a.peak>2000?"单机超限":"整群超限")+'</span>':'<span class="pill">余量 '+fmt(a.left)+' W</span>')}
    <div class="rigBar"><i style="width:${Math.min(100,a.total/50)}%;background:${high?"#bc511c":"#008b7c"}"></i></div>
    <small>${count} 台计算节点　${a.gc.length} 张 GPU　单机最高 ${count?fmt(a.peak):0} W</small>`
 }
 function render(scroll=true){
   if(!live)return
   const entries=nodes(s),n=entries.length,g=diagnose(s)
   const done=[n>=3&&unit(s,"ib")&&unit(s,"lan"),n&&entries.every(cardReady),n&&s.links.length===needs(s),boot===2]
   $(".rigNav").innerHTML=`<div class="steps">${steps.map((v,i)=>btn("step:"+i,'<i>'+(done[i]?"✓":"0"+(i+1))+'</i>'+v,(i===step?"now ":"")+(done[i]?"ready":""))).join("")}</div>${btn("quick","快速配置","btn","sliders")}`
   $(".rigActions").innerHTML=`<div class="rigTags"><b>${["12U · 机柜正面",name(active()?.id||"")+" · 开盖俯视","12U · 机柜背面","ASC26 · 双网训练"][step]}</b><span class="runDot state${boot}">${statusText[boot]}</span></div><div>${btn("undo","","sqr"+(!history.length||locked()?" dim":""),"reset","撤销上一步")}${btn("redo","","sqr redo"+(!redo.length||locked()?" dim":""),"reset","重做")}${btn("reset","重置","sqr resetRack")}</div>`
   const panel=$("#workPanels"),top=panel.scrollTop
   const sub=[n+" 台 · 至少 3 台",entries.filter(cardReady).length+" / "+n+" 台",s.links.length+" / "+needs(s)+" 条",statusText[boot]]
   panel.innerHTML=row('<h2>'+["上架设备","节点器材","布线工具","启动自检"][step]+'</h2>','<span class="pill">'+sub[step]+'</span>')+
    [inventory,cardInventory,wireInventory,runPanel][step]()
   panel.scrollTop=scroll?0:top
   redraw();total()
   $("#rigNext").innerHTML=(step<3?btn("step:"+(step+1),steps[step+1]+" "+I("arrow"),"primary"):btn("power",locked()?"模拟关机":boot===3?"重新开机":"模拟开机","primary","power"))
   if(eventMsg)feedback(eventMsg,lastError)
   else $("#rigFeedback").innerHTML=I("info")+"<span>"+instruction()+"</span>"
   $("#rigFeedback").classList.toggle("bad",!!eventMsg&&lastError)
   if(step===3&&boot===3&&g[phase])feedback(g[phase].issues[0]?.text||"模拟停机",true)
 }


 function pushPower(value){
   power=value;samples.push(value);if(samples.length>40)samples.shift()
   if(live&&$("#telemetry"))$("#telemetry").innerHTML=trace()
 }
 function togglePower(){
   if(locked()){resetRun();eventMsg="";render();feedback("已模拟关机。调整硬件前还需拔掉对应的交流电源线。");return}
   resetRun()
   clearPick();boot=1;phase=0;eventMsg="";checkpoints=diagnose(s)
   const peak=demand(s).total
   render()
   clock=setInterval(()=>{
    tick++
    if(boot===2){
      ratio=.959+.027*Math.sin(tick*.59)+.013*Math.cos(tick*.29)
      const network=configuration(s).net
      pushPower(demand(s).rows.reduce((sum,r)=>sum+Math.round(r.watts*ratio),network))
      $("#rigTargets").innerHTML=runScreen()
      return
    }
    if(tick%3!==0)return
    if(checkpoints[phase].issues.length){
     if(phase===4)pushPower(peak)
     clearInterval(clock);boot=3;render();return
    }
    pushPower(Math.round(peak*[.08,.23,.33,.41,1][phase]))
    if(phase===4){
      boot=2;render();feedback("模拟启动成功，所有节点已进入负载演示。请观察功率曲线。")
    }else{phase++;render(false)}
   },265)
 }
 function unplugOrSelect(k){
   const port=ports(s)[k]
   if(!port)return feedback("端口不可用。",true)
   if(held){
    if(held===k){clearPick();eventMsg="";render(false);return}
    finishWire(held,k);return
   }
   if(linked(s,k)){
    if(pending)return feedback(port.label+" 已接线。请先取消工具选择，再点此端口拔线。",true)
    mutate({op:"unwire",key:k},port.label+" 已拔线。");return
   }
  if(pending&&pending!=="wire-"+port.type){clearPick();render(false);return feedback(port.label+" 需要"+cords[port.type]+"。",true)}
   held=k;pending="wire-"+port.type;eventMsg="";render(false)
 }
 function finishWire(from,to){
   const k=ports(s)[from].type
   const type=pending?pending.slice(5):k
   mutate({op:"wire",a:from,b:to,type},ports(s)[from].label+" 已接入 "+ports(s)[to].label+"。")
 }
 function doDrop(src,target){
  const [k,v]=target.split(":")
  const moving=src?.startsWith("lift:")?src.slice(5):""
  if(k==="missing")return feedback(name(v)+" 未安装 RDMA 网卡，请返回节点装卡。",true)
  if(k==="bin"){
    if(moving)mutate({op:"remove",id:moving},name(moving)+" 已卸架。")
    else feedback("请把机柜上已经安装的设备拖回此处。",true)
    return
  }
  if(k==="u"){
   const u=Number(v),mounted=s.units.find(x=>x.u===u)
   if(moving)mutate({op:"move",id:moving,u},name(moving)+" 已移至 U"+u+"。")
   else if(src)mutate({op:"mount",kind:src,u},key=>name(key)+" 已上架，占用 U"+u+(src==="node"?"–"+(u+1):"")+"。")
   else if(mounted?.kind==="node")go(1,mounted.id)
   else feedback(mounted?"交换机已就位。拖动设备可移动，清单中的 × 可卸架。":"先选一件设备，再点选 U 位。")
  }else if(k==="slot"){
   const i=v==="nic"?"nic":Number(v.replace("p",""))
   const d=active()
   if(!src){
    if(v.startsWith("p")&&!d.aux[i])return feedback("从器材栏拖入 GPU 供电线。")
    if(i==="nic"?d.nic:d.slots[i]!=="none")return detach(i)
    return feedback("先选一张扩展卡，再放入对应槽位。")
   }
   if(v.startsWith("p")&&src!=="aux")return feedback("这里是辅助供电口，请使用 GPU 供电线。",true)
   if(held)return
   mutate({op:"insert",id:d.id,item:src,slot:i},name(d.id)+" · "+title(src)+" 已就位。"+(cards[src]?"请再接辅助供电。":""))
  }else if(k==="port"){
   if(src?.startsWith("port:"))finishWire(src.slice(5),v)
   else{
     if(src&&held&&pending!==src)held=""
     if(src)pending=src
     unplugOrSelect(v)
   }
  }
 }
 function detach(i){
   const d=active()
   const text=i==="nic"?"网卡已卸下。":d.aux[i]?"GPU 供电已断开。再次点选卡片可卸卡。":"GPU 已卸下。"
   mutate({id:d.id,op:"detach",slot:i},text)
 }
 function files(message=""){
  modal("实操机柜 · 保存与导入",`<p>本浏览器会尝试自动保留最近的机柜。导出可把 U 位、卡槽、线缆和负载设置一起发给队友。重新载入时设备处于关机状态。</p>
    <div class="actionrow">${btn("exportRack","导出机柜","primary","down")}${btn("importRack","导入机柜","btn","up")}</div>
    <p class="danger">${esc(message)}</p>
    <div class="note">机柜文件与快速配置文件分别保存。可将已装好的节点复制到快速配置，继续调功耗或导出普通方案。快速配置中的修改不会改变此机柜。</div>
    <div class="actionrow">${btn("copyRack","复制到快速配置","btn","sliders")}</div>`)
 }
 function budget(){
  const cn=configuration(s),a=demand(s)
  modal("机柜功耗预算",`<p>采用 ASC26 历史平台和用电上限。演示机柜为 12U，每台服务器 2U，两台交换机各 1U。双网、PDU 和卡位布局属于本次训练设定。</p>
   ${a.rows.map((r,i)=>row("<b>"+name(nodes(s)[i].id)+"</b>",'<span class="'+(r.watts>2000?"danger":"")+'">'+fmt(r.watts)+' W</span>')).join("")}
   ${row("交换设备",cn.net+" W")}${row("<b>整群合计</b>",fmt(a.total)+" / 5,000 W")}
   <div class="note">${esc(a.errors.join("，")||"预计在历史功率上限内。真实值需要实机核验。")}</div>
   <h3>按负载假设估算</h3><p>每台双路 CPU 按每颗 ${s.cpu} W，GPU 取各卡参考值的 ${s.gpu}%，另计 24 × 5 W 内存和 100 W 机内其他。按 94% 电源效率折算交流输入，单机向上取整。管理交换机 25 W、IB 交换机 75 W 均为教学假设。缺线的设备也计入开机后的预算。允许每机 0–2 张 GPU，至少 3 台计算节点，单机上限 2,000 W。可在开机页调整负载。</p>`)
 }
 function fileDownload(){
   const el=document.createElement("a")
   el.href=URL.createObjectURL(new Blob([JSON.stringify(s,null,2)],{type:"application/json"}))
   el.download="ASC27-机柜实操-"+nodes(s).length+"台.json";el.click();setTimeout(()=>URL.revokeObjectURL(el.href),3000)
 }
 $("#rigLoad").onchange=async e=>{
  const file=e.target.files[0];if(!file)return
  try{
   if(locked()||file.size>65536)throw Error()
   record(restore(JSON.parse(await file.text())))
   close();selected="";go(0);feedback("机柜已恢复，可以逐台检查装卡与接线。")
  }catch{files("无法导入，请先关机并选择实操机柜导出的有效 JSON。")}
  finally{e.target.value=""}
 }
 function click(key){
   const [act,k]=key.split(":")
   switch(act){
    case "quick":quick();return
    case "copyRack":if(!nodes(s).length)return files("请先上架一台计算节点。")
      quick(configuration(s));return
    case "step":go(+k);return
    case "node":go(1,k);return
    case "nextNode":{const ns=nodes(s);go(1,ns[(ns.indexOf(active())+1)%ns.length].id);return}
    case "remove":mutate({op:"remove",id:k},name(k)+" 已卸架。可用撤销恢复。");return
    case "detach":detach(k==="nic"?k:+k);return
    case "port":unplugOrSelect(k);return
    case "budget":budget();return
    case "power":togglePower();return
    case "fix":{
      const issue=diagnose(s)[phase].issues[+k]
      if(issue.step===3){resetRun();eventMsg="";render();feedback("请调低 CPU 或 GPU 负载，再重新开机。");return}
      go(issue.step,issue.target);feedback(issue.text,true);return
    }
    case "exportRack":fileDownload();return
    case "importRack":if(locked())return files("请先模拟关机，再导入机柜。")
      $("#rigLoad").click();return
    case "undo":case "redo":{
      const source=act==="undo"?history:redo,target=act==="undo"?redo:history
      if(!source.length||locked())return
      target.push(s);s=source.pop();remember();resetRun();clearPick();eventMsg="";render(false);return
    }
    case "reset":
      if(locked())return feedback("请先模拟关机。",true)
      modal("重新开始上架",'<p>将清空当前机柜的设备和接线。可以用撤销恢复。</p><div class="actionrow">'+btn("cancel","保留机柜","btn")+btn("confirmReset","清空机柜","primary")+'</div>');return
    case "confirmReset":record(fresh());selected="";close();go(0);return
    case "cancel":close();return
   }
 }
 // Pointer-based drag and drop works with a mouse, touch, pen and the same click-to-place commands.
 const targetAt=(x,y)=>document.elementFromPoint(x,y)?.closest("[data-drop]")
 function finishDrag(){
   if(!drag)return
   drag.ghost?.remove();drag.line?.remove();drag=null
   box.querySelectorAll(".over,.noDrop,.landing").forEach(el=>el.classList.remove("over","noDrop","landing"))
   document.body.classList.remove("rigDragging")
 }
 function begin(e){
   const el=e.target.closest("[data-pick],[data-lift],[data-port]")
   if(!live||!el||!e.isPrimary||e.button!==0||locked())return
   finishDrag()
   const p=el.dataset.port
   drag={el,from:el.dataset.pick||(p?"port:"+p:"lift:"+el.dataset.lift),p,x:e.clientX,y:e.clientY,id:e.pointerId}
   el.setPointerCapture(e.pointerId)
 }
 function move(e){
   if(!drag||drag.id!==e.pointerId)return
   const {x,y,from,p}=drag
   if(!drag.ghost&&!drag.line&&Math.hypot(e.clientX-x,e.clientY-y)<5)return
   e.preventDefault()
   if(!drag.ghost&&!drag.line){
    document.body.classList.add("rigDragging")
    if(p){
       const line=document.createElementNS("http://www.w3.org/2000/svg","svg")
       line.classList.add("flyingWire");document.body.appendChild(line);drag.line=line
    }else{
       const g=document.createElement("div");g.className="dragGhost"
       const k=from.startsWith("lift:")?unit(s,from.slice(5)).kind:from
       g.innerHTML=mini(k)+title(k);document.body.append(g);drag.ghost=g
    }
   }
   if(drag.ghost)drag.ghost.style.transform=`translate(${e.clientX+7}px,${e.clientY-26}px)`
   if(drag.line)drag.line.innerHTML=cableSvg(wirePath([x,y],[e.clientX,e.clientY],"drag"),ports(s)[p].type)
   const target=targetAt(e.clientX,e.clientY)
   if(target===drag.hover)return
   box.querySelectorAll(".over,.noDrop,.landing").forEach(el=>el.classList.remove("over","noDrop","landing"))
   drag.hover=target
   if(!target)return
   const [kind,v]=target.dataset.drop.split(":")
   let ok=true
   try{
    if(kind==="u"){
     const moving=from.startsWith("lift:")?from.slice(5):"",k=moving?unit(s,moving).kind:from
     propose(s,k,+v,moving)
     if(k==="node")box.querySelector('[data-drop="u:'+(Number(v)+1)+'"]')?.classList.add("landing")
    }else if(kind==="slot")apply(clone(s),{op:"insert",slot:v==="nic"?v:Number(v.replace("p","")),item:from,id:active().id})
    else if(kind==="port"){
     if(p)apply(clone(s),{op:"wire",a:p,b:v,type:pending?pending.slice(5):ports(s)[p].type})
     else ok=from==="wire-"+ports(s)[v].type&&!linked(s,v)
    }else ok=kind==="bin"&&from.startsWith("lift:")
   }catch{ok=false}
   target.classList.add(ok?"over":"noDrop")
 }
 let skip=false
 document.addEventListener("pointerdown",()=>{skip=false},true)
 box.addEventListener("pointerdown",begin)
 box.addEventListener("pointermove",move)
 box.addEventListener("pointercancel",finishDrag)
 window.addEventListener("blur",finishDrag)
 box.addEventListener("pointerup",e=>{
  if(!drag||drag.id!==e.pointerId)return
  const {from,ghost,line,el}=drag
  const drop=targetAt(e.clientX,e.clientY)?.dataset.drop
  finishDrag()
  if(!ghost&&!line){
    if(e.pointerType==="touch"){
      skip=true
      if(el.dataset.pick)selectPart(el.dataset.pick)
      else doDrop(pending,el.dataset.drop)
    }
    return
  }
  skip=true
  if(drop)doDrop(from,drop)
  else feedback(step===0?"请对准机柜正面的槽位。":step===1?"没有对准扩展卡位或辅助电源口。":"线缆未接好，请对准端口后松开。",true)
 })
 document.addEventListener("click",e=>{
   if(!live||(skip&&e.detail>0))return
   const b=e.target.closest("[data-r],[data-pick],[data-drop]")
   if(!b)return
   if(b.dataset.r)click(b.dataset.r)
   else if(b.dataset.pick)selectPart(b.dataset.pick)
   else if(b.dataset.drop)doDrop(pending,b.dataset.drop)
 })
 document.addEventListener("keydown",e=>{
   if(!live||$("#modal").open)return
   if(e.key==="Escape"){finishDrag();clearPick();eventMsg="";render(false)}
   if(e.ctrlKey&&e.key.toLowerCase()==="z"){e.preventDefault();click(e.shiftKey?"redo":"undo")}
 })
 box.addEventListener("input",e=>{
   const el=e.target,k=el.dataset.tune
   if(!k||locked())return
   const v=+el.value
   if(!current)current=clone(s)
   s[k]=v;el.style.setProperty("--pos",(v-el.min)/(el.max-el.min)*100+"%")
   $("#rig-"+k).textContent=v+(k==="cpu"?" W":"%")
   total()
 })
 box.addEventListener("change",e=>{
   if(!e.target.dataset.tune||!current)return
   const next=s;s=current;current=null;record(next);eventMsg="";render(false)
 })
 return {
   loadExercise(data){
    if(locked()){feedback("请先模拟关机，再载入练习 C。",true);return}
    record(restore(data));selected="";go(3)
    feedback("练习 C 已载入。模拟开机，逐项记录并排除故障。")
   },
   open(){live=true;document.body.classList.add("inRig");render();if(recorded){feedback("已恢复上次机柜。可点重置，从空柜重新练习。");recorded=false}},
   hide(){if(!live)return;finishDrag();if(locked())resetRun();live=false;document.body.classList.remove("inRig")},
   files(){files()}
 }
}
