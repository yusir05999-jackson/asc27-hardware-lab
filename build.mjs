import {readFileSync as read, writeFileSync, mkdirSync} from 'node:fs'
import {buildSync} from 'esbuild'
import {preset,validate} from './model.mjs'
import {fresh,apply,restore} from './rig.mjs'
const load=p=>read(p,'utf8')
const js=buildSync({entryPoints:['app.mjs'],bundle:true,minify:true,target:'es2021',write:false,legalComments:'none'}).outputFiles[0].text
const shell=load('shell.html').replace('/*css*/',()=>load('style.css')+load('bench.css')).replace('/*js*/',()=>js.replaceAll(/<\/script/ig,"<\\/script"))
mkdirSync("dist",{recursive:true})
const path='dist/ASC27-超算硬件实验室.html'
const license='\n<!--\n'+load('node_modules/three/LICENSE')+'\n-->'
const a={...preset(),gpu:72}
const b={...preset(),cpu:500,gpu:100,nodes:[['h100','h100'],['none','none'],['none','none']]}
for(const [name,data] of [["练习A-电力预算",a],["练习B-单机排查",b]])
 writeFileSync('dist/'+name+'.json',JSON.stringify(validate(data),null,2))
writeFileSync("dist/队内训练单.txt","\ufeff"+load("队内训练单.txt").replace(/\r?\n/g,"\r\n"))
const challenge={...fresh(),cpu:500,gpu:100}
for(const [kind,u] of [["node",1],["node",3],["node",5],["ib",11],["lan",12]]){
 const id=apply(challenge,{op:"mount",kind,u})
 if(kind!=="node")continue
 apply(challenge,{op:"insert",id,item:"nic",slot:"nic"})
 if(id==="n02"){
   for(const slot of [0,1])apply(challenge,{op:"insert",id,item:"h100",slot})
   apply(challenge,{op:"insert",id,item:"aux",slot:1})
 }
}
challenge.units.forEach(({id,kind},i)=>{
 apply(challenge,{op:"wire",a:id+".ac",b:"pdu."+(i+1),type:"ac"})
 if(kind==="node"){
  apply(challenge,{op:"wire",a:id+".lan",b:"lan."+(i+1),type:"lan"})
  if(id!=="n03")apply(challenge,{op:"wire",a:id+".ib",b:"ib."+(i+1),type:"ib"})
 }
})
writeFileSync("dist/练习C-机柜排障.json",JSON.stringify(restore(challenge),null,2))
const pack={sheet:load("队内训练单.txt"),a,b,c:challenge}
const html=shell.replace('<!--practice-->',()=>'<script type="application/json" id="exercises">'+JSON.stringify(pack).replaceAll('<','\\u003c')+'</script>')
writeFileSync(path,html+license)
writeFileSync('dist/ASC27-机柜实操.html',html.replace("<body>","<body data-rack>")+license)
console.log(path, Math.round(Buffer.byteLength(html)/1024)+' KiB')
