const {chromium}=require("playwright"), {pathToFileURL}=require("url"),fs=require('fs')
const file=pathToFileURL(process.cwd()+'/dist/ASC27-超算硬件实验室.html').href
;(async()=>{
const b=await chromium.launch({channel:"chrome",args:["--enable-unsafe-swiftshader"]})
try{
const p=await b.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce',acceptDownloads:true})
p.setDefaultTimeout(6500)
p.on("pageerror",e=>console.log("ERROR",e.message,e.stack?.slice(0,400)))
p.on("console",e=>{if(['error','warning'].includes(e.type()))console.log(e.text().slice(0,240))})
const click=async a=>{await p.locator('[data-act="'+a+'"]:visible').first().click()}
const snap=async name=>{await p.waitForTimeout(430);await p.screenshot({path:'check/'+name+'.png'});console.log(name)}
await p.goto(file,{timeout:18000})
await snap("home")
if(process.argv[2]==="home")return
await click("part:gpu");await snap("gpu")
await click("next");await snap("cpu")
await click("back");await click("explode");await snap("exploded")
await click("tab:cluster");await snap("rack")
await click("tab:blade");await snap("blade");await click("view:back");await snap("rear")
await click("mode:build");await p.locator('[data-r=quick]').click();await snap("build");await click("max");await click("power");await snap("budget");await click("close")
await click("mode:learn");await click("cases");await snap("cases");await click("case:sj")
await p.setViewportSize({width:1280,height:720});await snap("small")
await p.setViewportSize({width:390,height:844});await snap("phone")
await click("mode:build");await p.locator('[data-r=quick]').click();await snap("phonebuild")
await click("mode:quiz");await snap("quiz")
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
