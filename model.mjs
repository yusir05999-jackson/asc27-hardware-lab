export const platforms={
  26:{limit:5000, cpu:"AMD EPYC 9755", cores:128, tdp:500, slots:24, ssd:960, hca:"MCX75310AAS-NEAT",net:"NDR400", socket:"SP5"},
  25:{limit:4000, cpu:"Intel Xeon 6760P", cores:64, tdp:330, slots:16, ssd:480, hca:"ConnectX-7",net:"NDR200", socket:"LGA4710"}
}
export const cards={
  none:{name:"空置",w:0,v:0},h100:{name:"H100 PCIe",w:350,v:80},
  a100:{name:"A100 PCIe",w:300,v:80},a800:{name:"A800 Active",w:240,v:40,fan:true},
  amd:{name:"W7900 双槽",w:295,v:48,fan:true}
}
export const sources={
  rule26:["ASC26 决赛通知 · 第 1–3 页","https://www.asc-events.net/StudentChallenge/ASC26/static/ASC26FinalCompetitionNotification.pdf"],
  result26:["ASC26 官方获奖名单","https://asc-events.net/StudentChallenge/ASC26/final-competition.php"],
  rule25:["ASC25 决赛通知 · 第 1–3 页","https://www.asc-events.net/StudentChallenge/ASC25/static/ASC25_Final_Competition_Notification.pdf"],
  result25:["ASC25 官方获奖名单","https://www.asc-events.net/StudentChallenge/History/2025/index.html"],
  ts:["清华大学 · 赛场采访及简介","https://www.youtube.com/watch?v=QT4HshoJPTo"],
  zj:["浙江大学 · 赛场采访及简介","https://www.youtube.com/watch?v=xOv_fbqSea8"],
  sj:["上海交通大学 · HPCwire 专访","https://www.hpcwire.com/2025/06/25/asc25-meet-the-teams-revel-in-the-hpc/"],
  fz:["福州大学 · 赛场采访及简介","https://www.youtube.com/watch?v=NDHtos8y3i0"],
  cpu26:["AMD EPYC 9755","https://www.amd.com/en/products/processors/server/epyc/9005-series/amd-epyc-9755.html"],
  cpu25:["Intel Xeon 6760P","https://www.intel.com/content/www/us/en/products/sku/241836/intel-xeon-6760p-processor-320m-cache-2-20-ghz/specifications.html"],
  h100:["H100 PCIe · 规格与图纸","https://www.nvidia.com/content/dam/en-zz/Solutions/gtcs22/data-center/h100/PB-11133-001_v01.pdf"],
  a100:["A100 PCIe · 规格与图纸","https://www.nvidia.com/content/dam/en-zz/Solutions/Data-Center/a100/pdf/PB-10577-001_v02.pdf"],
  a800:["A800 40 GB Active","https://www.nvidia.com/en-us/products/workstations/a800/"],
  amd:["Radeon PRO W7900 Dual Slot","https://www.amd.com/en/products/graphics/workstations/radeon-pro/w7900-dual-slot.html"],
  rack:["Lenovo SR665 V3 · 图 4 与图 5","https://lenovopress.lenovo.com/lp1608-thinksystem-sr665-v3-server"],
  blade:["HPE Synergy 12000 · 第 1–2 页","https://www.hpe.com/psnow/downloadDoc/HPE%20Synergy%2012000%20Frame%20QuickSpecs-c04815113.pdf?id=c04815113"],
  asc27:["ASC27 官网 · 报名与赛程","https://www.asc-events.net/StudentChallenge/ASC27/Register.php"],
  teardown:["Elvar · teardown 交互设计参考","https://github.com/elvarofficial/teardown"]
}
export const teams={
  ts:{year:26,name:"清华大学",award:"亚军",tag:"八卡并行",layout:["hh","hh","hh","hh"],cpu:220,gpu:62,
    fact:"队伍在赛场采访中提到带了 8 张 H100。",inferred:"按每机两卡推演为 4 节点，选用 PCIe 80 GB 版。实际节点数、卡型细分与功耗未核实。",
    task:"保留 8 张卡，把每卡负载调高 10 个百分点。观察先触发整群还是单机限制，再想办法留出 250 W 余量。"},
  zj:{year:26,name:"浙江大学",award:"应用创新奖",tag:"混合架构",layout:["aa","aa","a-","ww","ww"],cpu:160,gpu:55,
    fact:"现场采访简介记录了 5 张 NVIDIA A100 和 4 张 AMD GPU。",inferred:"按五节点分组，A100 选 80 GB 版，AMD 用 W7900 双槽代入。两种卡的具体版本和摆放均未确认。",
    task:"分别找到 A100 和 AMD 节点。讨论如何按 CUDA、ROCm 环境分配作业，为什么九张卡的显存不能直接当作一块显存。"},
  sj:{year:25,name:"上海交通大学",award:"冠军",tag:"纯 CPU",layout:["--","--","--","--","--"],cpu:255,gpu:65,
    fact:"HPCwire 报道该队为兼顾赛题与功耗选择纯 CPU 路线。",inferred:"用 5 个双路节点举例，实际节点数量与调功参数未核实。",
    task:"给其中一台装两张加速卡，保留原来的 CPU 负载。看功耗变化，再讨论只有部分任务能利用 GPU 时是否值得。"},
  fz:{year:25,name:"福州大学",award:"一等奖",tag:"四机六卡",layout:["bb","bb","b-","b-"],cpu:225,gpu:65,
    fact:"采访记录了 4 个节点与 6 张 A800。",inferred:"按 2 + 2 + 1 + 1 排布，采用 40 GB Active 作替代。真实卡型、插槽分布及功耗未核实。",
    task:"将六张卡改排成 2 + 2 + 2 + 0。比较总功耗、单节点最高值和运行双卡作业时可用的节点数。"}
}
const code={h:"h100",a:"a100",b:"a800",w:"amd","-":"none"}
export function preset(k="ts"){
 const t=teams[k]
 return {version:1,base:k,year:t.year,nodes:t.layout.map(row=>[...row].map(c=>code[c])),cpu:t.cpu,gpu:t.gpu,
   dimm:5,aux:100,net:100,eff:94,limit:platforms[t.year].limit}
}
export const id=i=>"N"+String(i+1).padStart(2,"0")
export const list=a=>a.filter(x=>x!=="none")
export const fmt=n=>n.toLocaleString("en-US")
export const fields={cpu:[40,500],gpu:[5,100],dimm:[2,12],aux:[40,400],net:[0,1000],eff:[80,99],limit:[1000,20000]}
export function validate(cfg){
 const fail=()=>{throw Error("文件内容不符合实验台方案格式，请检查版本、参数范围与每台的两个卡位。")}
 if(!cfg||cfg.version!==1||!Object.hasOwn(teams,cfg.base)||typeof cfg.base!=="string"||![25,26].includes(cfg.year))fail()
 if(!Array.isArray(cfg.nodes)||cfg.nodes.length<1||cfg.nodes.length>12)fail()
 for(const a of cfg.nodes)if(!Array.isArray(a)||a.length!==2||a.some(k=>typeof k!=="string"||!Object.hasOwn(cards,k)))fail()
 const clean={version:1,base:cfg.base,year:cfg.year,nodes:cfg.nodes.map(pair=>[...pair])}
 for(const [k,[lo,hi]] of Object.entries(fields)){
   if(!Number.isInteger(cfg[k])||cfg[k]<lo||cfg[k]>hi)fail()
   clean[k]=cfg[k]
 }
 if(cfg.cpu>platforms[cfg.year].tdp)fail()
 return clean
}
export function assess(cfg){
 const p=platforms[cfg.year], n=cfg.nodes.length, perCPU=cfg.cpu*2, rest=p.slots*cfg.dimm+cfg.aux
 const rows=cfg.nodes.map((pair,i)=>{
   const hundredths=pair.reduce((s,k)=>s+cards[k].w,0)*cfg.gpu
   const input=(perCPU+rest)*100+hundredths
   return {id:id(i),gpu:hundredths/100,dc:input/100,watts:Math.ceil(input/cfg.eff),pair}
 })
 const total=rows.reduce((s,v)=>s+v.watts,cfg.net),left=cfg.limit-total
 const watts=rows.map(v=>v.watts),peak=Math.max(...watts),ns=rows.filter(v=>v.watts>2000)
 const errors=[]
 if(n<3)errors.push("还需 "+(3-n)+" 个计算节点")
 if(ns.length)errors.push(ns.map(v=>v.id).join("、")+" 超过单机 2,000 W")
 if(left<0)errors.push("整群超出 "+fmt(-left)+" W")
 const gc=list(cfg.nodes.flat()),gpu=Math.round(rows.reduce((s,r)=>s+r.gpu,0)),cpu=n*perCPU
 return {n,rows,total,left,peak,errors,near:left<cfg.limit*.05||peak>1900,gc,cores:p.cores*n*2,mem:p.slots*32*n,
   groups:[cpu,gpu,rest*n,total-cpu-gpu-rest*n-cfg.net,cfg.net]}
}
