import {cards,assess,preset,fmt} from './model.mjs'

export const types={node:'双路服务器',lan:'管理交换机',ib:'IB 交换机'}
export const cords={ac:'交流电源线',lan:'CAT6 网线',ib:'IB 铜缆'}
export const title=k=>types[k]||cards[k]?.name||({nic:"RDMA 网卡",aux:"GPU 供电线",power:"电源线",net:"网线",...Object.fromEntries(Object.entries(cords).map(([k,v])=>['wire-'+k,v]))})[k]||"设备"
export const fresh=()=>({format:"ASC-rack-1",units:[],links:[],cpu:220,gpu:62})
export const nodes=s=>s.units.filter(x=>x.kind==="node").sort((x,y)=>x.id.localeCompare(y.id))
export const unit=(s,key)=>s.units.find(d=>d.id===key)
export const name=k=>types[k]||k.toUpperCase()
export const height=k=>k==="node"?2:1
export const at=(s,u)=>s.units.find(d=>u>=d.u&&u<d.u+height(d.kind))
export const cardsOn=d=>d.slots.filter(k=>k!=="none")
export const linked=(s,p)=>s.links.find(x=>x.includes(p))
export const clone=x=>JSON.parse(JSON.stringify(x))
const requireOK=(cond,text)=>{if(!cond)throw Error(text)}
export function propose(s,kind,u,skip=""){
 requireOK(Object.hasOwn(types,kind)&&Number.isInteger(u)&&u>=1&&u<=12,"请将设备拖到可用的机柜槽位。")
 if(kind==="node"){
  requireOK(u<12,"服务器需要连续 2U。U12 上方已到柜顶，请从 U11 或更低处放入。")
  requireOK(skip||nodes(s).length<5,"这座 12U 教学机柜为两台交换机预留 2U，最多上架 5 台服务器。")
 }else requireOK(skip||!unit(s,kind),"已安装"+types[kind]+"。需要换位置时，拖动已上架的设备。")
 for(let j=u;j<u+height(kind);j++){
   const owner=at(s,j)
   requireOK(!owner||owner.id===skip,`U${j} 已被 ${name(owner?.id||"")} 占用。${kind==="node"?"请选择连续两个空位。":"请选择其他空位。"}`)
 }
}
export function ports(s){
 const result={}
 function add(key,type,end,label){result[key]={key,type,end,label}}
 for(let j=1;j<=8;j++)add("pdu."+j,"ac",1,"PDU "+j)
 for(const d of s.units){
  add(d.id+".ac","ac",0,name(d.id)+" 电源")
  if(d.kind==="node"){
   add(d.id+".lan","lan",0,name(d.id)+" RJ45")
   if(d.nic)add(d.id+".ib","ib",0,name(d.id)+" OSFP")
  }else for(let j=1;j<=5;j++)add(d.id+"."+j,d.kind,1,name(d.id)+" P"+j)
 }
 return result
}
export function connect(s,a,b,cable){
 const table=ports(s),p=table[a],q=table[b]
 requireOK(p&&q,"请将线缆另一端放到有效端口。未装网卡的节点没有 OSFP 端口。")
 requireOK(a!==b,"线缆必须连接两个不同的端口。")
 requireOK(p.type===cable,`${p.label} 需要${cords[p.type]}。`)
 requireOK(q.type===cable,`${q.label} 需要${cords[q.type]}，不能接${cords[cable]}。`)
 requireOK(p.end!==q.end,cable==="ac"?"电源输入口应连接到 PDU 插座。":"请把节点端口接到对应交换机，不能两端都接在同一侧。")
 for(const x of [p,q])requireOK(!linked(s,x.key),x.label+" 已占用。先拔掉原线，再尝试连接。")
 s.links.push(p.end?[b,a]:[a,b])
}
export function unplugged(s,key){
 return !s.links.some(pair=>pair.some(x=>x.startsWith(key+".")))
}
export function apply(s,a){
 const d=unit(s,a.id)
 if(a.op==="mount"){
  propose(s,a.kind,a.u)
  const node=a.kind==="node"
  const key=node?["n01","n02","n03","n04","n05"].find(k=>!unit(s,k)):a.kind
  s.units.push({id:key,kind:a.kind,u:a.u,...(node?{slots:["none","none"],aux:[false,false],nic:false}:{})})
  return key
 }
 if(a.op==="wire"){connect(s,a.a,a.b,a.type);return}
 if(a.op==="unwire"){
  const pair=linked(s,a.key)
  requireOK(pair,"此端口还没有接线。")
  s.links.splice(s.links.indexOf(pair),1);return
 }
 requireOK(d,"请先给服务器上架，再选择要操作的节点。")
 if(a.op==="move"||a.op==="remove"){
   requireOK(unplugged(s,a.id),"这台设备仍接有外部线缆。请先到背面拔线。")
   if(a.op==="move"){propose(s,d.kind,a.u,d.id);d.u=a.u}
   else s.units.splice(s.units.indexOf(d),1)
   return
 }
 requireOK(d.kind==="node","只有计算节点能安装扩展卡。")
 requireOK(!linked(s,d.id+".ac"),name(d.id)+" 已连接交流电源。请先在背面拔掉该节点的电源线。")
 if(a.slot==="nic"){
   if(a.op==="detach"){
    requireOK(d.nic,"网卡槽为空。")
    requireOK(!linked(s,d.id+".ib"),"请先拔掉这张网卡的 IB 铜缆。")
    d.nic=false;return
   }
   requireOK(a.item==="nic","此槽位留给 RDMA 网卡。GPU 应放入双槽转接位。")
   requireOK(!d.nic,"网卡已就位。每个节点仅设一个高速网卡位。")
   d.nic=true;return
 }
 const i=a.slot
 requireOK(i===0||i===1,"请将部件拖入对应的扩展槽。")
 if(a.op==="detach"){
   requireOK(d.slots[i]!=="none","加速卡位为空。")
   if(d.aux[i]){d.aux[i]=false;return}
   d.slots[i]="none";return
 }
 requireOK(a.item!=="nic","此处是 GPU 转接位。请将网卡放到 HCA 专用槽。")
 if(a.item==="aux"){
   requireOK(d.slots[i]!=="none","请先装入 GPU，再把机内供电线接到这张卡上。")
   requireOK(!d.aux[i],"这张卡已经连接辅助供电。")
   d.aux[i]=true;return
 }
 requireOK(Object.hasOwn(cards,a.item)&&a.item!=="none","请从器材栏选择一张 PCIe 加速卡。")
 requireOK(d.slots[i]==="none","卡位已占用。先拔辅助供电，再卸下原卡。")
 d.slots[i]=a.item
}
export function configuration(s){
 return {...preset(),nodes:nodes(s).map(d=>[...d.slots]),cpu:s.cpu,gpu:s.gpu,net:25*Number(!!unit(s,"lan"))+75*Number(!!unit(s,"ib"))}
}
export const demand=s=>assess(configuration(s))
export const needs=s=>s.units.length+2*nodes(s).length
export const cardReady=d=>d.nic&&d.slots.every((k,i)=>k==="none"||d.aux[i])
export function diagnose(s){
 const machines=nodes(s),power=demand(s)
 const phases=["机柜与交流供电","POST · PCIe 枚举","系统启动与管理网","InfiniBand 链路","模拟负载与功耗"]
 const groups=phases.map(label=>({label,issues:[]}))
 const flag=(stage,step,target,text)=>groups[stage].issues.push({step,target,text})
 if(machines.length<3)flag(0,0,"","还需上架 "+(3-machines.length)+" 台计算节点。")
 for(const k of ["lan","ib"])if(!unit(s,k))flag(0,0,"","缺少"+name(k)+"。")
 for(const d of s.units){
  const k=d.id
  if(!linked(s,k+".ac"))flag(0,2,k,name(k)+" 的交流输入未接 PDU。")
  if(d.kind!=="node")continue
  const tag=name(k)+" · "
  if(!d.nic)flag(1,1,k,tag+"未检测到 RDMA 网卡，双网训练需要此卡。")
  for(let i=0;i<2;i++)if(d.slots[i]!=="none"&&!d.aux[i])flag(1,1,k,tag+"GPU "+(i+1)+" 缺少辅助供电。")
  if(!linked(s,k+".lan"))flag(2,2,k,tag+"管理网未连接，请检查 RJ45。")
  if(d.nic&&!linked(s,k+".ib"))flag(3,2,k,tag+"计算网未连接，请检查 OSFP。")
 }
 for(const [j,r] of power.rows.entries())if(r.watts>2000)flag(4,3,machines[j].id,name(machines[j].id)+" 单机 "+fmt(r.watts)+" W，超出 "+fmt(r.watts-2000)+" W。")
 if(power.left<0)flag(4,3,"","整群估计 "+fmt(power.total)+" W，超过 5,000 W 上限 "+fmt(-power.left)+" W。")
 return groups.map((g,j)=>({...g,success:[
  s.units.length+" 台设备接入 PDU",
  machines.length*2+" 颗 CPU · "+power.gc.length+" 张 GPU · "+machines.length+" 张 HCA",
  machines.length+" 台系统就绪 · 管理网连通",
  machines.length+" 条高速链路就绪",
  "估计 "+fmt(power.total)+" W · 余量 "+fmt(power.left)+" W"
 ][j]}))
}
// Reconstruct each part and connection through the same checks as manual assembly.
export function restore(data){
 const s=fresh(),bad="机柜文件格式错误或数据超出教学范围。"
 requireOK(data?.format===s.format&&Array.isArray(data.units)&&data.units.length<=7&&Array.isArray(data.links)&&data.links.length<=17,bad)
 for(const [k,min,max] of [["cpu",40,500],["gpu",5,100]]){
  requireOK(Number.isInteger(data[k])&&data[k]>=min&&data[k]<=max,bad)
  s[k]=data[k]
 }
 for(const d of data.units){
   requireOK(typeof d.id==="string"&&!unit(s,d.id)&&typeof d.kind==="string"&&Object.hasOwn(types,d.kind),bad)
   requireOK(d.kind==="node"?/^n0[1-5]$/.test(d.id):d.id===d.kind,bad)
   const key=apply(s,{op:"mount",u:d.u,kind:d.kind})
   if(d.kind!=="node")continue
   unit(s,key).id=d.id
   requireOK(typeof d.nic==="boolean"&&[d.slots,d.aux].every(a=>Array.isArray(a)&&a.length===2),bad)
   if(d.nic)apply(s,{op:"insert",slot:"nic",item:"nic",id:d.id})
   for(let i=0;i<2;i++){
     requireOK(typeof d.aux[i]==="boolean"&&typeof d.slots[i]==="string"&&Object.hasOwn(cards,d.slots[i]),bad)
     if(d.slots[i]!=="none")apply(s,{op:"insert",id:d.id,slot:i,item:d.slots[i]})
     if(d.aux[i])apply(s,{op:"insert",id:d.id,slot:i,item:"aux"})
   }
 }
 for(const link of data.links){
   requireOK(Array.isArray(link)&&link.length===2&&link.every(k=>typeof k==="string"&&Object.hasOwn(ports(s),k)),bad)
   connect(s,...link,ports(s)[link[0]].type)
 }
 return s
}
