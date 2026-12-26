import {teams,preset,assess,validate,fields,platforms,sources,cards,id,list,fmt} from './model.mjs'
import {icon as I} from './icons.mjs'
import {lessons,quiz} from './lessons.mjs'
import {viewer} from './viewer.mjs'
import {createBench} from './bench.mjs'
const $=s=>document.querySelector(s)
const put=(s,h)=>$(s).innerHTML=h
const escape=s=>String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;")
const bt=(key,label,icon="",css="",title="")=>`<button data-act="${key}" class="${css}" ${title?'title="'+title+'" aria-label="'+title+'"':""}>${I(icon)}${label}</button>`
const opt=(v,t,on)=>`<option value="${v}" ${on?"selected":""}>${t}</option>`
const link=k=>`<a href="${sources[k][1]}" target="_blank" rel="noopener noreferrer">${sources[k][0]} ${I("external")}</a>`
const line=(a,b,cls="row")=>`<div class="${cls}">${a}${b}</div>`
const heading=(a,b='')=>line("<h2>"+a+"</h2>",b)
const note=(title,body)=>`<div class="note"><h3>${title}</h3>${body}</div>`
const spec=(a,b)=>line("<span>"+a+"</span>","<b>"+b+"</b>","spec")
const rule='<div class="rule"></div>'
const pill=(s,cl='')=>`<span class="pill ${cl}">${s}</span>`
const summarize=a=>`<div class="statrow">${a.map(([v,t])=>`<div><b>${v}</b><small>${t}</small></div>`).join("")}</div>`
const TABS={server:["计算节点","server"],cluster:["集群互联","cluster"],blade:["刀片机箱","blade"]}
const MODES={learn:["拆解学习","box"],build:["自定义组装","sliders"],quiz:["训练任务","learn"]}
let c=preset(),draft=null,selected="ts",idx=0,mode="learn",tab="server",focus="",show=true,wire="both",pct=51,slot=0
let question=0,solved=false,wrong="",attempts=0,tour=0,timer=0,msgTimer=0,quizStart=false,planName=""
const art=viewer($("#art"),pick,stopTour)
const exercises=JSON.parse($("#exercises").textContent)
const trainingButton=()=>bt("training","训练包","learn","trainingLink")
let updates=null, updateNotice=""
const desktop=location.origin==="https://asc27-lab.example" && window.chrome?.webview
function updatePanel(){
 if(!desktop||!updates)return ""
 const {state,current,latest,autoCheck}=updates
 const busy=["checking","downloading","verified"].includes(state)
 const text={
   idle:"可从 GitHub 检查最新正式版。",checking:"正在检查 GitHub 正式版…",current:"当前已是最新版本。",
   available:"发现 v"+escape(latest)+"，下载后会校验文件，安装前会请你确认。",
   downloading:"正在下载并校验 v"+escape(latest)+"，可以继续训练。",verified:"文件校验通过，等待安装确认。",
   offline:"暂时无法连接 GitHub，离线训练不受影响。",failed:"未能完成更新，请重试或从发布页下载。",
   unverified:"版本信息或文件校验未通过，已停止更新。"
 }[state]
 const install=latest&&!busy
 return '<section class="updateBox" aria-label="软件更新">'+
    line('<b>桌面版 v'+escape(current)+'</b>','<a href="https://github.com/yusir05999-jackson/asc27-hardware-lab/releases/latest" target="_blank" rel="noopener noreferrer">发布记录 '+I("external")+'</a>')+
    '<p role="status">'+text+'</p>'+
    line('<button role="switch" aria-checked="'+!!autoCheck+'" data-act="update:toggle" '+(busy?"disabled":"")+'><i></i>启动时自动检查</button>',
     busy?'':bt(install?"update:download":"update:check",install?"下载更新":"检查更新","",install?"primary":"btn"))+
    '</section>'
}
if(desktop)desktop.addEventListener("message",({data})=>{
 if(data?.channel!=="lab-updates")return
 updates=data
 const panel=$("#updateArea")
 if(panel)panel.innerHTML=updatePanel()
 document.body.classList.toggle("hasUpdate",!!data.latest)
 if(data.state==="available"&&data.latest!==updateNotice){
   updateNotice=data.latest
   const banner=document.createElement("div")
   banner.className="updateToast"
   banner.innerHTML='<b>新版本 v'+escape(data.latest)+'</b>'+bt("docs","查看更新","","tiny")+bt("dismissUpdate","","close","sqr","稍后提醒")
   document.body.append(banner)
   setTimeout(()=>banner.remove(),14000)
 }
})
let practice=null
let bench
function enterBench(){
 stopTour();close()
 if(mode==="build")draft=c
 mode="rig";focus=""
 document.body.classList.remove("full")
 put("#modes",Object.entries(MODES).map(([k,[t,i]])=>bt("mode:"+k,t,i,k==="build"?"on":"")).join(""))
 put("#files",trainingButton()+bt("docs","资料与规则","book")+bt("files","保存机柜","folder","btn"))
 bench??=createBench({modal,close,quick:cfg=>{
    if(cfg)openPlan(cfg,"机柜实操 · "+cfg.nodes.length+" 台")
    else switchMode("build",false,true)
 }})
 bench.open()
}
const lesson=()=>lessons(c,idx)
const items=()=>tab==="blade"?lesson().blade:lesson().node
const sequence=()=>tab==="blade"?Object.keys(items()):lesson().order
const questions=()=>quiz.filter(q=>lesson().node[q[0]])
function toast(s){clearTimeout(msgTimer);$("#toast").textContent=s;msgTimer=setTimeout(()=>$("#toast").textContent="",2800)}
function modal(title,html){
 put("#modalhead","<h2>"+title+"</h2>"+bt("close","","close","sqr","关闭"))
 put("#content",html);if(!$("#modal").open)$("#modal").showModal();$("#content").scrollTop=0
}
function close(){$("#modal").close()}
const exerciseNames={a:"练习 A · 电力预算",b:"练习 B · 单机排查",c:"练习 C · 机柜排障"}
function training(){
 modal("队内训练包",'<p>练习和训练单已内置，可直接离线使用。A、B 使用快速配置，C 使用机柜实操。</p>'+
   Object.entries(exerciseNames).map(([k,name])=>line('<b>'+name+'</b>',bt("try:"+k,"载入","arrow","tiny"),"spec")).join("")+
   '<h3>训练单</h3><div class="sheetText">'+escape(exercises.sheet.replace(/^[^\n]*\n[─]+\n/,""))+'</div>')
}
function updateStage(){
 const nav=(source,active,prefix)=>Object.entries(source).map(([k,[t,i]])=>bt(prefix+k,t,i,active===k?"on":"")).join("")
 put("#modes",nav(MODES,mode,"mode:"))
 put("#files",trainingButton()+bt("docs","资料与规则","book")+bt("files","我的方案","folder","btn"))
 put("#tabs",nav(TABS,tab,"tab:"))
 const full=document.body.classList.contains("full")
 put("#toolbar",bt("labels","","tag",show&&mode!=="quiz"?"on":"","切换部件标注")+bt("view","","box","","切换视角")+bt("reset","","reset","","复位视角")+bt("full","",full?"exit":"full","",full?"退出全屏":"全屏模型"))
 put("#corner",bt("zoom+","","plus","sqr","放大")+bt("zoom-","","minus","sqr","缩小"))
 let info=tab==="server"?`<span>${id(idx)} / ${String(c.nodes.length).padStart(2,"0")}</span> 双路机架式服务器 · 2U 示意`:tab==="cluster"?`<span>${c.nodes.length} NODES</span> 机架后视 · 走线示意`:"<span>B04</span> 半高刀片 · 独立教学模型"
 if(focus)info=bt("back","返回"+TABS[tab][0],"left")+"<b>"+items()[focus][1]+"</b>"
 if(mode==="quiz")info=quizStart?"<span>练习完成</span>答对 "+attempts+" / "+questions().length:"<span>训练 "+(question+1)+" / "+questions().length+"</span> "+(solved?"已找到 · "+items()[questions()[question][0]][1]:questions()[question][1])
 put("#caption",info)
 dock()
 art.set(c,idx,tab,focus,pct,{show,wire,quiz:mode==="quiz",slot,practice})
 if(art.fallback)$("#toolbar").hidden=true
}
function slider(key,v,min,max,step,label){
 return `<input type="range" data-range="${key}" min="${min}" max="${max}" step="${step}" value="${v}" aria-label="${label}" style="--pos:${100*(v-min)/(max-min)}%">`
}
function dock(){
 const group=(arr)=>arr.map(([a,b])=>bt("pct:"+b,a,"",Math.abs(pct-b)<5?"on":"")).join("")
 const fine=focus&&["gpu","cpu"].includes(focus)
 let html=""
 if(tab==="cluster"&&practice){
   html=bt("endWiring","返回拓扑","left","sqr")+bt("cable:eth","CAT6","","btn "+(practice.cable==="eth"?"on":""))+bt("cable:ib","IB 铜缆","","btn "+(practice.cable==="ib"?"on":""))
 }else if(tab==="cluster"){
   html=`<div class="seg">${["both","ib","eth"].map((k,i)=>bt("wire:"+k,["全部","计算网","管理网"][i],"",wire===k?"on":"")).join("")}</div>`+bt("openNode","进入 "+id(idx),"server","primary")
 }else if(mode==="quiz"&&quizStart){
   html=bt("again","再练一次","reset","btn")+bt("copy","配置训练","sliders","primary")
 }else if(mode==="quiz"){
   html=bt("hint","获取提示","info","sqr")+bt("quizNext",solved?question===questions().length-1?"查看成绩":"下一题":"跳过本题","arrow","primary")
 }else if(focus&&!fine){
   html=bt("back","返回总览","left","sqr")+bt("prev","上一部件","","sqr")+bt("next","下一部件","arrow","primary")
 }else{
   const blade=tab==="blade"
   const labels=fine?[["装配",0],["拆分",100]]:blade?[["推入",0],["抽出",100]]:[["合盖",0],["开盖",24],["完全拆解",100]]
   html=bt("explode",pct>94?blade?"推回机箱":"还原装配":blade?"抽出刀片":"一键拆解","layers","primary")+
    `<div class="track"><div class="barhead">${group(labels)}</div>${slider('progress',pct,0,100,1,"拆解进度")}</div><div class="sep"></div>`+
    (focus?bt("next","下一部件","arrow","sqr"):bt("tour",tour?"暂停":"自动导览",tour?"pause":"play","sqr"))
 }
 const tip=tour?`<span>${I("play")} ${tourText()} · 操作模型即可暂停</span>`:`<span>${I("rotate")}拖动旋转</span><span>${I("mouse")}${matchMedia("(pointer:coarse)").matches?"双指":"滚轮"}缩放</span><span>${I("cursor")}${practice?"点击端口接线":tab==="cluster"?"点击节点查看":focus?"Shift 拖动平移":"点击部件查看"}</span>`
 put("#dock",art.fallback?'':`<div class="hint">${tip}</div><div class="dockrow">${html}</div>`)
}
const hues=["#008b7d","#4c79c4","#da9348","#81949f","#b0a5d3"],names=["CPU","GPU","机内其他","损耗","网络"]
const gauge=a=>`<div class="gauge">${a.groups.map((g,i)=>g?`<i style="width:${g/Math.max(a.total,c.limit)*100}%;background:${hues[i]}" title="${names[i]} ${fmt(g)} W"></i>`:"").join("")}</div>`
const key=(i,t)=>`<span class="key"><i style="background:${hues[i]}"></i>${t}</span>`
function budget(){
 const a=assess(c),bad=a.errors.length
 const cls=bad?"error":a.near?"warn":""
 const status=bad?a.errors.join(" · "):"余量 "+fmt(a.left)+" W"
 let block=heading('整群功耗估算',bt('power','查看明细 '+I("next"),'','tiny'))+
 line(`<div class="value ${bad?"danger":""}">${fmt(a.total)} <small>/ ${fmt(c.limit)} W</small></div>`,pill(status,cls),"budgettitle")+
 gauge(a)+'<div class="legend">'+a.groups.map((g,i)=>g?key(i,names[i]):"").join("")+"</div>"
 if(tab==="blade")block=heading("机箱结构对照",bt("tab:server","回到比赛节点","left","tiny"))+"<p>刀片机箱不参与当前比赛方案的功耗估算。</p>"
 put("#budget",block)
}
function selector(){
 return `<select class="nodeSelect" data-select="idx" aria-label="选择计算节点">${c.nodes.map((a,i)=>opt(i,id(i),i===idx)).join("")}</select>`
}
function piece(k){
 const [ico,name,info,count]=items()[k]
 return `<button data-act="part:${k}" class="partrow"><i>${I(ico)}</i><span>${name}<small>${info}</small></span><b>×${count}</b>${I("next")}</button>`
}
function partPanel(){
 const [ico,name,sub,n,body,task,cmd,specs]=items()[focus]
 const chips=focus==="gpu"?`<div class="nodes" style="grid-template-columns:1fr 1fr">${c.nodes[idx].map((k,j)=>k==="none"?"":bt("slot:"+j,"卡位 "+(j+1)+" · "+cards[k].name.split(" ")[0],"",j===slot?"on":"")).join("")}</div>`:""
 return bt("back","返回"+TABS[tab][0],"left","tiny")+
  `<div class="bigicon">${I(ico)}</div>`+line("<h1>"+name+"</h1>",pill("× "+n))+
  '<p style="margin-top:4px">'+sub+'</p>'+(chips||rule)+`<p>${body}</p>`+
  '<div style="margin:12px 0">'+(specs||[]).map(r=>spec(...r)).join("")+'</div>'+
  note("试一试",task+(cmd?`<p style="margin-top:8px">真机核对命令</p><code>${cmd}</code>`:""))+
  (tab==="server"?'<p style="margin-top:10px" class="muted">命令仅供有对应环境的 Linux 节点参考。</p>':'')+
  '<div class="actionrow">'+bt("prev","上一部件","left","btn")+bt("next","下一部件","arrow","primary")+"</div>"
}
function wiringPanel(){
 const {eth,ib,cable,port,message}=practice,n=c.nodes.length
 const done=eth.filter(Boolean).length+ib.filter(Boolean).length
 const good=done===n*2
 const report=!eth[idx]&&!ib[idx]?"两条线路均未接通。":!eth[idx]?"已接入计算网，仍缺管理网。":!ib[idx]?"已接入管理网，仍缺计算网。":"两条线路已接通。"
 return heading("布线练习",pill(done+" / "+n*2))+
 `<p style="margin:9px 0">给每台服务器接两条线。选线材，点节点端口，再点对应交换机。可直接点击模型标注。</p>
 <div class="nodes">${c.nodes.map((_,i)=>bt("patchNode:"+i,id(i)+"<small>"+(+eth[i]+Number(ib[i]))+" / 2</small>","",i===idx?"on":"")).join("")}</div>
 <h3>1　选择线材</h3><div class="actionrow">${bt("cable:eth","CAT6","","btn "+(cable==="eth"?"on":""))}${bt("cable:ib","IB 铜缆","","btn "+(cable==="ib"?"on":""))}</div>
 <h3>2　${id(idx)} 节点端口</h3><div class="actionrow">${bt("jack:eth","RJ45",eth[idx]?"check":"","btn "+(port==="eth"?"on":""))}${bt("jack:ib","OSFP",ib[idx]?"check":"","btn "+(port==="ib"?"on":""))}</div>
 <h3>3　选择交换机</h3><div class="actionrow">${bt("patch:ib","IB 交换机","","btn")}${bt("patch:eth","管理交换机","","btn")}</div>`+
 note(good?"全部连通 · "+n+" 台双网接线完成":id(idx)+"　"+report,good?"接线练习通过。实机还需检查接口状态、IP 与路由、IB 子网管理及实际带宽。":message||"这里按每台一根管理线和一根计算线演示，交换机自动分配同号逻辑端口。")+
 '<div class="actionrow">'+bt("tryWiring","清空练习","reset","btn")+bt("endWiring","返回拓扑","left","btn")+"</div>"
}
function connect(action,k){
 const names={eth:"管理网",ib:"计算网"}
 function feedback(s){practice.message=s;toast(s);render(false)}
 if(action==="patchNode"){idx=Number(k);practice.port="";practice.message="";render(false);return}
 if(action==="cable"){practice.cable=k;practice.port="";practice.message="";render(false);return}
 if(action==="jack"){
   if(practice[k][idx])return feedback("这个端口已接好，请选择另一个空端口。")
   if(practice.cable!==k)return feedback(k==="ib"?"OSFP 计算口需要 IB 铜缆。":"RJ45 管理口需要 CAT6。")
   practice.port=k;return feedback("节点端已选，请找到对应交换机。")
 }
 if(!practice.port)return feedback("请先选线材和节点端口。")
 if(practice.port!==k)return feedback("交换机类型不匹配，请核对线路用途。")
 practice[k][idx]=true;practice.port=""
 const msg=id(idx)+" "+names[k]+"已接通。"
 if(practice.eth[idx]&&practice.ib[idx]){
   const next=c.nodes.findIndex((_,i)=>!practice.eth[i]||!practice.ib[i])
   if(next!==-1){idx=next;return feedback(msg+" 继续连接 "+id(idx))}
 }
 feedback(msg)
}
function rackPanel(){
 if(practice)return '<div class="wiring">'+wiringPanel()+'</div>'
 const a=assess(c)
 return heading("集群互联",pill("后视图"))+`<p style="margin:7px 0 16px">每个计算节点连接两套网络。切换下方线路，追踪同一台主机的两个端口。</p>`+
  [["ib","InfiniBand 计算网","高速网卡 ↔ Quantum-2 · MPI / RDMA","#008b7d"],["eth","以太管理网","RJ45 ↔ 千兆交换机 · 登录与部署","#1879db"]].map(([k,t,d,color])=>
  `<button class="partrow" data-act="wire:${k}"><i style="color:${color}">${I("cluster")}</i><span>${t}<small>${d}</small></span>${I(wire===k?"check":"next")}</button>`).join("")+rule+
  bt("tryWiring","开始布线练习","link","btn stretch")+rule+heading("节点清单",bt("openNode","进入 "+id(idx),"server","tiny"))+
  a.rows.map((r,i)=>`<button class="spec" data-act="select:${i}">${pill(r.id,idx===i?"":"plain")} <span>${list(r.pair).map(k=>cards[k].name.split(" ")[0]).join(" + ")||"纯 CPU"}</span><b class="mono">${r.watts} W</b></button>`).join("")+
  note("排障练习",wire==="eth"?"所有节点都能 SSH 登录，但 MPI 仍慢。切到计算网，继续查端口、线缆和实际传输路径。":"找到 "+id(idx)+" 的青色高速线。先用 ibstat 查看链路，再用 MPI 微基准确认通信性能。图中每根线表示一条逻辑连接。")
}
function learnPanel(){
 const t=teams[selected],a=assess(c)
 return line('<span class="eyebrow">往届方案 · 教学复原</span>',bt("cases","切换方案","swap","tiny"))+
  line("<h1>"+t.name+"</h1>",pill("ASC"+t.year+" · "+t.award),"row teamtitle")+
  bt("caseInfo",t.fact.replace(/。$/,"")+" "+I("info"),"","muted tiny")+
  summarize([[a.n,"示例节点"],[fmt(a.cores),"物理核心"],[a.gc.length,"GPU 总数"]])+
  heading("节点部件",selector())+
  '<div class="partlist">'+sequence().map(piece).join("")+'</div>'+note("方案推演",t.task)+
  '<div class="actionrow">'+bt("copy","以此方案开始组装","sliders","primary")+'</div>'
}
function bladePanel(){
 return heading("刀片服务器",pill("结构对照"))+
  '<p style="margin:9px 0 15px">参考 HPE Synergy 12000 机箱。抽出 B04 计算模块，再转到后面，观察多片刀片如何共用电源、散热与互联。</p>'+
  bt("view:back","转到机箱背面","rotate","tiny")+
  '<div class="partlist">'+sequence().map(piece).join("")+'</div>'+note("与赛方清单的区别","ASC26 写明采用双路服务器，未注明刀片机型。这里用机架式节点演示比赛平台，用刀片机箱对照共享结构。")
}

const labels={cpu:"每颗 CPU 负载",gpu:"每卡参考功率占比",net:"网络设备合计",dimm:"每条内存",eff:"电源效率",aux:"主板 / 风扇 / 网卡 / 盘（每台）",limit:"整群功率上限"}
const units=k=>(k==="eff"||k==="gpu")?"%":" W"
const field=k=>{
 const [lo,max]=fields[k],hi=k==="cpu"?platforms[c.year].tdp:max
 return `<label class="field"><span class="barhead">${labels[k]}<output id="val-${k}">${fmt(c[k])}${units(k)}</output></span>${slider(k,c[k],lo,hi,k==="limit"?50:1,labels[k])}</label>`
}
function buildPanel(){
 const a=assess(c),p=platforms[c.year]
 const slot=j=>`<label class="row">卡位 ${j+1}<select data-select="card${j}" aria-label="卡位 ${j+1}">${Object.entries(cards).map(([k,v])=>opt(k,v.name+(v.w?" · "+v.w+" W":""),k===c.nodes[idx][j])).join("")}</select></label>`
 return heading("快速配置",bt("mode:build","进入机柜实操","server","tiny"))+
  `<div class="block"><label class="row">硬件平台<select data-select="platform" aria-label="硬件平台">${[26,25].map(y=>opt(y,"ASC"+y+" · "+platforms[y].cpu,y===c.year)).join("")}</select></label>
  <small>每机双路 · ${p.cores*2} 核 · ${p.slots*32} GB · 两个 GPU 卡位</small>
  ${line("<small>起始方案 · "+teams[c.base].name+"</small>",bt("cases","查看往届方案","swap","tiny"))}</div>`+
  line("<h3>计算节点</h3>",`<div class="seg">${bt("remove","","minus","","移除所选节点")}<b style="padding:0 7px">${a.n}</b>${bt("add","","plus","","新增相同节点")}</div>`)+
  `<div class="nodes">${a.rows.map((r,i)=>`<button class="${idx===i?"on":""}" data-act="select:${i}">${r.id}<small data-node="${i}" class="${r.watts>2000?"danger":""}">${r.watts} W</small></button>`).join("")}</div>`+
  line("<h3>"+id(idx)+" · PCIe 加速卡</h3>",bt("sync","应用到全部节点","swap","tiny"))+
  '<div class="block">'+slot(0)+slot(1)+'</div>'+rule+
  heading("负载假设",bt("max","按参考功率估算","power","tiny"))+
  '<div class="block">'+field("cpu")+(a.gc.length?field("gpu"):"")+field("limit")+
  `<small id="reason">${reason()}</small></div>`+
  '<details id="more"><summary>其他开销与效率</summary><div class="block">'+["dimm","aux","net","eff"].map(field).join("")+'</div></details>'+
  '<div class="actionrow">'+bt("official","恢复历史上限","","btn")+bt("check","检查方案","check","primary")+'</div>'+
  note("训练边界","调整的是平均负载假设，不能当成 BIOS 或驱动的可设功率。可添加 1–12 个节点用于试错，12 台是本页的演示容量。换平台保留卡位并重置功率上限。")
}
function reason(){
 const p=platforms[c.year]
 return (c.limit===p.limit?"按 ASC"+c.year+" 历史上限。":"自定上限，ASC"+c.year+" 为 "+fmt(p.limit)+" W。")+"单机 ≤ 2,000 W，至少 3 台。按负载估算，未做实测。"
}
function quizPanel(){
 const qs=questions(),q=qs[question]
 if(quizStart)return heading("部件辨认",pill("已完成"))+
 summarize([[attempts, "答对"],[qs.length-attempts,"跳过"],[qs.length,"题目"]])+note("再练一次","尝试换一支队伍，比较不同机器的卡位和内存分布。")+
 '<div class="actionrow">'+bt("again","重新练习","reset","primary")+bt("mode:build","配置训练","sliders","btn")+'</div>'
 return heading("部件辨认",pill((question+1)+" / "+qs.length))+
 `<h2 style="margin:16px 0 9px">${q[1]}</h2><p>选择模型中的实物，或从下方列表选择。标注已隐藏。</p>`+
 (solved?note("回答正确",q[2]):wrong?note("再看一眼",wrong):"")+
 '<div class="nodes" style="grid-template-columns:1fr 1fr">'+sequence().filter(k=>!["lid","board"].includes(k)).map(k=>bt("part:"+k,items()[k][1],items()[k][0],solved&&q[0]===k?"on":"")).join("")+'</div>'+
 bt("quizNext",solved?"继续":"跳过本题","arrow","btn stretch")+rule+
 heading("功耗挑战")+`<p style="margin:8px 0">${teams[selected].task}</p>`+bt("copy","进入自定义组装","sliders","tiny")
}
function render(scroll=true){
 let last=$("#panel").scrollTop,details=$("#more")?.open
 updateStage()
 put("#panel",mode==="quiz"?quizPanel():focus?partPanel():tab==="cluster"?rackPanel():tab==="blade"?bladePanel():mode==="build"?buildPanel():learnPanel())
 if($("#more")&&details&&!scroll)$("#more").open=true
 $("#panel").scrollTop=scroll?0:last
 budget()
}
function chooseCase(){
 modal("选择往届方案",Object.entries(teams).map(([k,t])=>`<div class="option ${selected===k&&mode!=="build"?"on":""}">
 ${line("<h2>"+t.name+" "+pill("ASC"+t.year+" · "+t.award)+"</h2>",bt("case:"+k,"载入 "+I("next"),"","tiny"))}
 <p><b>${t.tag}</b> · ${t.fact}</p><p class="muted">教学假设　${t.inferred}</p>
 </div>`).join("")+"<p>选择后进入拆解学习。自定义草稿会在本次打开期间保留。</p>")
}
function info(){
 const t=teams[selected]
 modal(t.name+" · ASC"+t.year,note("可查证的信息",t.fact+" "+link(selected)+link("result"+t.year))+
 note("教学假设",t.inferred+" 机箱位置、布线和所有功耗读数均为示意。")+note("队内讨论",t.task)+
 '<div class="actionrow">'+bt("cases","其他方案","swap","btn")+bt("copy","复制到组装台","sliders","primary")+"</div>")
}
function docs(){
 $(".updateToast")?.remove()
 modal("资料与规则",`<div id="updateArea">${updatePanel()}</div><p>本实验室为 ASC27 备赛设计。ASC27 决赛硬件与功耗规则尚未核实，以下只引用历史通知。</p>
 <h3>机柜实操</h3><p>进入“自定义组装”，拖动器材到机柜，也可先点器材再点位置。服务器自下而上占两个 U 位。先装网卡和可选的 GPU，再给每张 GPU 接上辅助供电。背面可从端口直接拖线，或先选线材，再依次点选两端。已接线时点端口可拔线。实训机柜按双网、每台设备单路交流输入设计。上架的主机已装好处理器、内存、系统盘，导轨和上游配电已预置。这些是练习设定。切换模式会停止模拟运行并保留硬件。</p>
 ${link("asc27")}${link("teardown")}
 <h3>ASC26 · 无锡</h3>
 <p>决赛运行阶段整群 5,000 W，单节点上限 2,000 W，至少三台计算节点，每机最多两张 GPU。通知要求指定比赛阶段保持平台不变，设备持续通电。页面以 5,000 W 为上限，等于上限会警示，实操应留余量。</p>
 <p>赛方清单为双 EPYC 9755、24 条 32 GB DDR5、960 GB SATA SSD 与 NDR400 网卡。通知另列 NDR 200 线缆，并提及赞助方 W7900D。模型用有公开规格的 W7900 双槽版作近似。</p>
 ${link("rule26")}${link("result26")}
 <h3>ASC25 · 西宁</h3><p>整群 4,000 W，单节点 2,000 W，至少三台，每机最多两张 GPU。每机双 Xeon 6760P、16 条 32 GB DDR5、480 GB SATA SSD 和 NDR200 网卡。</p>
 ${link("rule25")}${link("result25")}
 <h3>赛队公开资料</h3>${Object.entries(teams).map(([k,t])=>`<p><b>${t.name}</b>　${t.fact}${t.inferred}</p>${link(k)}`).join("")}
 <h3>实物与图纸</h3><p>2U 开盖结构参考同类服务器，比赛机箱型号未核实。加速卡按双槽横置绘制，芯片、供电线、风扇、转接板、机架深度与刀片内部均简化。数量按方案联动。动画仅供识别结构，不能作为实机拆装步骤。</p>
 ${["rack","blade","cpu26","cpu25","h100","a100","a800","amd"].map(link).join("")}
 <h3>如何操作</h3><p>拖动旋转，滚轮或双指缩放，Shift 加拖动可平移。部件标注可点，放大时会自动隐藏。按 Esc 退出全屏或返回整机。自动导览需手动开始。保存的方案留在本机浏览器，分发时请导出 JSON。</p>
 ${note("关于读数","所有功率为经验参数下的算术估计。机箱铭牌、TDP 与实际交流输入不同。本页未测量性能、峰值或温度，亦未验证卡型兼容性。")}`)
}
function power(){
 const a=assess(c),p=platforms[c.year]
 const bad=a.errors.length,near=a.near
 const b=assess({...c,limit:p.limit})
 modal("功耗明细与校验",line("<h1>"+fmt(a.total)+" / "+fmt(c.limit)+" W</h1>",pill(bad?"需要调整":near?"余量较小":"估算在限内",bad?"error":near?"warn":""))+
 `<p style="margin:9px 0">${bad?a.errors.join("，"):"单节点最高 "+fmt(a.peak)+" W，整群余量 "+fmt(a.left)+" W。"}${near&&!bad?" 任一余量小于约 5% 时预警。":""}</p>`+
 gauge(a)+a.groups.map((v,i)=>spec(key(i,names[i]),fmt(v)+" W")).join("")+
 '<h3>逐机估算</h3>'+a.rows.map(r=>spec(r.id+" · "+(list(r.pair).map(k=>cards[k].name.split(" ")[0]).join(" + ")||"纯 CPU"),`<span class="${r.watts>2000?"danger":""}">${fmt(r.watts)} W</span>`)).join("")+
 note("ASC"+c.year+" 历史规则对照",`${a.n} 台 / 至少 3 台，每台最多 2 张卡，单节点 ≤ 2,000 W。按历史整群 ${fmt(p.limit)} W 校验，${b.errors.join("，")||(b.near?"余量偏小":"估算在限内")}。${link("rule"+c.year)}`)+
 `<h3>怎么算出来的</h3><p>单机直流负载 = 2 × ${c.cpu} W（CPU） + 各卡参考功率之和 × ${c.gpu}% + ${p.slots} × ${c.dimm} W（内存） + ${c.aux} W（主板、风扇、网卡和盘）。</p>
 <p>单机交流功率按直流负载除以 ${c.eff}% 后向上取整，整群再加 ${c.net} W 网络设备。分项按整数显示。网络开销为可改的预算假设，场地计量范围待确认。</p>
 <p>参考功率采用单颗 CPU 的 ${p.tdp} W TDP 和 GPU 规格值。各节点用同一组负载假设，百分比不是利用率或可设功率下限。须用实机功率计复核瞬时峰值。</p>
 <div class="actionrow">${bt(mode==="build"?"adjust":"copy","调整配置","sliders","primary")}</div>`)
}


const storage="asc27-cluster-v1"
function saved(){
 try{
  const a=JSON.parse(localStorage.getItem(storage)||"[]")
  if(!Array.isArray(a))return []
  return a.map(e=>({name:String(e.name).slice(0,50),data:validate(e.data)}))
 }catch{return []}
}
function files(msg=""){
 modal("我的方案",`<p>将当前配置保存到这台设备，或导出 JSON 让队友在同一网页中导入。</p>
 <div class="block"><input type="text" maxlength="50" aria-label="方案名称" id="name" value="${escape(planName||((mode==="build"?"自定义":teams[selected].name)+" · "+c.nodes.length+" 节点"))}"></div>
 <div class="actionrow">${bt("save","保存副本","folder","primary")}${bt("export","导出","down","btn")}${bt("import","导入","up","btn")}</div>
 <p role="status" style="color:var(--teal);margin-top:12px">${escape(msg)}</p><h3>本机已存方案</h3>`+
 (saved().map(({name,data},i)=>line(`<div style="overflow-wrap:anywhere">${escape(name)}<small>ASC${data.year} · ${data.nodes.length} 台 · ${fmt(assess(data).total)} W</small></div>`,bt("load:"+i,"载入","arrow","tiny"),"spec")).join("")||"<p>暂无记录。更换浏览器、移动 HTML 或清理数据后，本机记录可能无法访问，请导出重要方案。</p>"))
}
function openPlan(data,name){
 bench?.hide()
 c=validate(data);planName=name;draft=c;mode="build";idx=0;tab="server";base();close();render()
}
$("#import").onchange=async e=>{
 let file=e.target.files[0];if(!file)return
 try{if(file.size>64000)throw Error("size")
 const data=JSON.parse(await file.text());openPlan(data,file.name.replace(/\.json$/i,'').slice(0,50));toast("方案已导入")
 }catch{files("无法导入，请使用实验台导出的有效 JSON。")}finally{e.target.value=""}
}
function stopTour(){
 if(!tour)return
 clearInterval(timer);tour=0;dock()
}
function tourText(){
 return (tab==="blade"?["前部是十二个计算槽位","抽出 B04 观察内部","后部上、下两排为共享风扇","收回模块，对照共享机箱"]:["先看前面板与上盖","移开上盖，辨认风扇墙","抬起加速区，对照插槽","俯看两组处理器和内存","从背面辨认网卡与电源","回到开盖视图"])[tour-1]
}
function startTour(){
 if(tour){stopTour();return}
 show=true;art.labels(true);const b=tab==="blade"
 function step(){
   tour++
   if(tour>(b?4:6)){stopTour();return}
   art.reset((b?["front","iso","back","iso"]:["front","iso","iso","top","back","iso"])[tour-1])
   pct=(b?[0,100,100,0]:[0,24,100,60,45,51])[tour-1]
   art.progress(pct);dock()
 }
 step();timer=setInterval(step,4300)
}
function setPct(v){pct=v;art.progress(pct);dock()}
function base(){focus="";pct=tab==="blade"?74:51;wire="both";show=true;practice=null}
function beginQuiz(){solved=false;quizStart=false;question=0;wrong="";attempts=0;idx=0}
function pick(key,clickedSlot){
 stopTour()
 if(key==="gpu")slot=clickedSlot??c.nodes[idx].findIndex(k=>k!=="none")
 if(mode==="quiz"){
  if(solved||quizStart)return
  const answer=questions()[question]
  if(key===answer[0]){solved=true;attempts++;focus=key;pct=65;toast("回答正确 · "+items()[key][1])}
  else {wrong="你刚才选了"+(items()[key]?.[1]||"其他区域")+"，请再试一次。";toast(wrong)}
  render(false);return
 }
 if(tab==="cluster"){
  if(practice){
    if(key.startsWith("node"))connect("patchNode",key.slice(4))
    if(key.startsWith("jack"))connect("jack",key.slice(4))
    if(["ib","eth"].includes(key))connect("patch",key)
    return
  }
  if(key.startsWith("node")){idx=Number(key.slice(4));tab="server";base()}
  else if(["eth","ib"].includes(key))wire=key===wire?"both":key
 }else if(!focus&&items()[key]){focus=key;pct=key==="gpu"||key==="cpu"?78:0}
 else return
 render()
}
function switchMode(next,copy=false,quick=false){
 if(next==="build"&&!copy&&!quick){enterBench();return}
 bench?.hide()
 if(mode==="build")draft=c
 mode=next;tab="server";base()
 if(next==="build"){
   if(copy||!draft){draft=preset(selected);planName=""}
   c=draft
 }else c=preset(selected)
 idx=0;beginQuiz();close();render()
}
function saveCurrent(){
 const name=$("#name").value.trim()||"未命名方案"
 try{localStorage.setItem(storage,JSON.stringify([{name,data:c},...saved()]));files("已保存到本机。")}
 catch{files("无法写入本地存储，请使用导出。")}
}
function download(){
 const a=document.createElement("a")
 a.href=URL.createObjectURL(new Blob([JSON.stringify(c,null,2)],{type:"application/json"}))
 a.download=($("#name").value.trim().replace(/[<>:"/\\|?*\x00-\x1F]/g,"_")||"ASC27")+".json"
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
document.addEventListener("click",e=>{
 const button=e.target.closest("[data-act]");if(!button)return
 const [act,k]=button.dataset.act.split(":")
 if(act!=="tour")stopTour()
 switch(act){
  case "mode":switchMode(k);return
  case "tab":
    if(mode==="quiz"&&k!=="server")mode="learn"
    tab=k;base();break
  case "labels":
    if(mode==="quiz"){toast("辨认时隐藏标注，可使用下方提示");return}
    show=!show;art.labels(show);button.classList.toggle("on",show);return
  case "zoom+":case "zoom-":art.zoom(act==="zoom+"?1.2:1/1.2);return
  case "reset":art.reset();return
  case "view":
    if(k){close();art.reset(k);return}
    modal("选择视角",'<div class="nodes">'+[["iso","斜视"],["front","前视"],["back","后视"],["top","俯视"]].map(([v,t])=>bt("view:"+v,t,"box")).join("")+"</div>");return
  case "full":document.body.classList.toggle("full");updateStage();return
  case "pct":setPct(Number(k));return
  case "explode":setPct(pct>94?focus||tab==="blade"?0:24:100);return
  case "tour":startTour();return
  case "part":pick(k);return
  case "prev":case "next":{
    const arr=sequence(),j=arr.indexOf(focus)
    focus="";pick(arr[(j+(act==="next"?1:-1)+arr.length)%arr.length]);return
  }
  case "back":base();break
  case "wire":wire=k;break
  case "tryWiring":
    base();idx=0;practice={eth:c.nodes.map(()=>false),ib:c.nodes.map(()=>false),cable:"eth",port:"",message:""};break
  case "endWiring":base();break
  case "patchNode":case "patch":case "jack":case "cable":connect(act,k);return
  case "slot":slot=Number(k);render(false);return
  case "openNode":tab="server";base();break
  case "select":idx=Number(k);render(false);return
  case "cases":chooseCase();return
  case "case":selected=k;switchMode("learn");return
  case "caseInfo":info();return
  case "docs":docs();return
  case "dismissUpdate":$(".updateToast")?.remove();return
  case "update":if(desktop&&["toggle","check","download"].includes(k))desktop.postMessage("lab."+k);return
  case "training":training();return
  case "try":
   modal(exerciseNames[k],'<p>'+(k==="c"?"将载入一台待排障的教学机柜，替换当前机柜。可通过撤销恢复。":"将替换快速配置草稿。请先保存需要保留的方案。")+'</p><div class="actionrow">'+bt("close","取消","","btn")+bt("exercise:"+k,"开始练习","play","primary")+"</div>")
   return
  case "exercise":
   if(k==="c"){enterBench();bench.loadExercise(exercises.c)}
   else openPlan(exercises[k],exerciseNames[k])
   return
  case "power":case "check":power();return
  case "close":close();return
  case "files":if(mode==="rig")bench.files();else files();return
  case "save":saveCurrent();return
  case "load":{const s=saved()[Number(k)];if(s)openPlan(s.data,s.name);return}
  case "export":download();return
  case "import":$("#import").click();return
  case "copy":switchMode("build",true);return
  case "adjust":close();tab="server";base();break
  case "add":
    if(c.nodes.length>=12){toast("演示容量为 12 台");return}
    c.nodes.push([...c.nodes[idx]]);idx=c.nodes.length-1;render(false);return
  case "remove":
    if(c.nodes.length<=1){toast("至少保留一台模型");return}
    c.nodes.splice(idx,1);idx=Math.min(idx,c.nodes.length-1);render(false);return
  case "sync":c.nodes=c.nodes.map(()=>[...c.nodes[idx]]);render(false);toast("已同步全部节点的卡位");return
  case "max":c.cpu=platforms[c.year].tdp;c.gpu=100;render(false);return
  case "official":c.limit=platforms[c.year].limit;render(false);return
  case "again":beginQuiz();base();break
  case "hint":wrong="留意这个部件的规格或位置　"+items()[questions()[question][0]][2];toast(wrong);render(false);return
  case "quizNext":
    if(quizStart){beginQuiz();base();break}
    if(question===questions().length-1)quizStart=true
    else question++
    solved=false;wrong="";base();break
  default:return
 }
 render()
})
document.addEventListener("input",e=>{
 const el=e.target,k=el.dataset.range
 if(!k)return
 const v=Number(el.value);stopTour()
 el.style.setProperty("--pos",(v-el.min)/(el.max-el.min)*100+"%")
 if(k==="progress"){pct=v;art.progress(v,true);return}
 c[k]=v
 $("#val-"+k).textContent=fmt(v)+units(k)
 $("#reason").textContent=reason()
 for(const [j,r] of assess(c).rows.entries()){
   const x=$('[data-node="'+j+'"]');x.textContent=r.watts+" W";x.classList.toggle("danger",r.watts>2000)
 }
 budget()
})
document.addEventListener("change",e=>{
 const el=e.target,k=el.dataset.select,v=el.value
 if(el.dataset.range==="progress"){dock();return}
 if(!k)return
 stopTour()
 if(k==="idx")idx=Number(v)
 else if(k==="platform"){
    c.year=Number(v);c.limit=platforms[c.year].limit;c.cpu=Math.min(c.cpu,platforms[c.year].tdp)
 }else c.nodes[idx][Number(k.slice(-1))]=v
 render(false)
})
$("#modal").addEventListener("click",e=>{if(e.target===$("#modal"))close()})
document.addEventListener("keydown",e=>{
 if($("#modal").open)return
 stopTour()
 if(e.key==="Escape"){
   if(document.body.classList.contains("full")){document.body.classList.remove("full");updateStage()}
   else if(focus&&mode!=="quiz"){base();render()}
 }
})
render()
if(location.hash==="#rack"||document.body.hasAttribute("data-rack"))enterBench()
