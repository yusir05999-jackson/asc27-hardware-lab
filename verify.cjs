const {chromium}=require("playwright"), {pathToFileURL}=require("url"),fs=require('fs'),assert=require('node:assert/strict')
const file=pathToFileURL(process.cwd()+'/dist/ASC27-超算硬件实验室.html').href
;(async()=>{
const b=await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader"]})
try{
const p=await b.newPage({viewport:{width:1366,height:768},acceptDownloads:true})
p.setDefaultTimeout(7000)
const errors=[]
p.on("pageerror",e=>{errors.push(e.message);console.log(e.stack?.slice(0,400))})
p.on("request",r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
const click=async a=>p.locator((await p.locator("dialog").isVisible()?'dialog ':'')+'[data-act="'+a+'"]:visible').first().click()
const has=async (sel,t)=>assert.ok((await p.locator(sel).textContent()).includes(t),sel+' missing '+t)
const option=async (sel,v)=>p.locator('select[data-select="'+sel+'"]').selectOption(v)
const snap=async name=>{await p.waitForTimeout(400);await p.screenshot({path:'check/'+name+'.png'})}
await p.goto(file)
await has('#budget','4,756')
await p.locator('.pointer',{hasText:'GPU'}).click()
await has('#panel','卡位 2')
await click('slot:1');await click('back')
await click('tour');await p.waitForTimeout(1300);await snap('lid');await click('tour')
await click('pct:24');await p.waitForTimeout(420)
await click('tab:cluster');await click('wire:ib');await click('tryWiring')
await snap('wiring')
await click('jack:ib');await has('#panel','需要 IB')
await click('jack:eth');await click('patch:ib');await has('#panel','不匹配')
for(let i=0;i<4;i++)for(let k of ['eth','ib']){
 await click('cable:'+k);await click('jack:'+k);await click('patch:'+k)
}
await has('#panel','全部连通');await snap('wired')
await click('endWiring')
await click('openNode')
console.log("Teardown, tour, 8 links OK")
await click("mode:quiz")
await click('part:ram');await has('#panel','再看一眼')
for(const k of ['cpu','ram','fan','nic','ssd','psu','gpu']){
 await click('part:'+k);await has('#panel','回答正确');await click('quizNext')
}
await has('#panel','已完成')
await click("mode:learn")
for(let k of ['sj','fz','ts','zj']){
 await click('cases');await click('case:'+k)
 if(k==='zj'){await option('idx','3');await snap('amd')}
 if(k==='fz'){await click('part:gpu');await snap('a800');await click('back')}
}
console.log("Quiz and team cases OK")
await click("caseInfo");await click("copy");await has("#budget","4,542")
await click("remove");await click("remove");await click("remove");await has("#budget","还需 1")
await click("add");await option('card0','none');await option('card1','none');await click('sync');await click("max")
await has("#budget","3,994")
await option('card1','h100');await p.locator('.pointer',{hasText:'GPU'}).click();await has('#panel','卡位 2')
await click('back')
await option('card0','h100');await click('sync');await has("#budget","超过单机")
await option("platform","25");await has("#budget","4,000")
await click("files");await p.fill('#name','示例001');await click("save");await has('#content','已保存')
const wait=p.waitForEvent('download');await click('export');const download=await wait
const exported=JSON.parse(fs.readFileSync(await download.path(),'utf8'))
assert.equal(exported.nodes.length,3);assert.equal(exported.year,25)
await click("close");await click("remove")
await click("files");await click("load:0")
assert.equal(await p.locator(".nodes button").count(),3)
await click("files");await p.locator("#import").setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{"version":1}')})
await p.getByText('无法导入',{exact:false}).waitFor()
await p.locator('#import').setInputFiles(await download.path())
await p.locator('dialog').waitFor({state:'hidden'})
await click("tab:blade");await click("view:back");await snap("bladeback")
await click('part:blade');await snap('bladeunit')
await click("mode:learn")
await click('docs');await has("#content","ASC26");await click('close')
console.log("Custom setup, rules, local save, download and import OK")
for(const [filename,before,value,after] of [['练习A-电力预算','5,056','61','4,728'],['练习B-单机排查','4,739','94','4,694']]){
 await click("files");await p.locator('#import').setInputFiles('dist/'+filename+'.json')
 await p.locator('dialog').waitFor({state:'hidden'})
 await has('#budget',before)
 await p.locator('input[data-range=gpu]').fill(value)
 await has('#budget',after)
 await click('power');await has('#content',after);await click('close')
}
console.log("Both distributed scenarios and adjustments OK")
for(const [key,t] of [["a","5,056"],["b","4,739"],["c","模拟开机"]]){
 await click("training");await click("try:"+key);await click("exercise:"+key)
 await has(key==="c"?"#rigNext":"#budget",t)
}
console.log("Embedded training sheet and three scenarios OK")
await click("mode:learn")
await p.setViewportSize({width:390,height:844})
await p.locator(".pointer",{hasText:"GPU"}).click()
await snap("phone-gpu")
await click("back");await click("mode:build");await p.locator('[data-r=quick]').click();await option("card1","a100")
await click("mode:learn")
for(let width of [320,375,430,760,920,1024,1280,1920]){
 await p.setViewportSize({width,height:850})
 const overflow=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth)
 assert.equal(overflow,0,'horizontal overflow '+width)
}
console.log("Responsive widths and offline checks passed")
const low=await b.newPage()
await low.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...args){return k==="webgl2"?null:get.call(this,k,...args)}})
await low.goto(file)
assert.ok(await low.locator(".fallback").isVisible())
await low.locator('[data-piece=cpu]').click();assert.ok((await low.locator("#panel").textContent()).includes('物理核'))
console.log("WebGL fallback OK")
assert.deepEqual(errors,[])
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
