import assert from 'node:assert/strict'
import {assess,preset,validate,teams,platforms} from './model.mjs'
const known={ts:[4756,8],zj:[4542,9],fz:[3780,6],sj:[3775,0]}
for(const k in teams){
 const c=preset(k),r=assess(c)
 assert.deepEqual(validate(c),c)
 assert.equal(r.total,known[k][0])
 assert.equal(r.gc.length,known[k][1])
 assert.ok(!r.errors.length)
 assert.equal(r.groups.reduce((s,n)=>s+n),r.total)
 assert.equal(r.cores,platforms[c.year].cores*2*c.nodes.length)
}
const c=preset()
assert.equal(assess({...c,cpu:500,gpu:100}).peak,2043)
assert.equal(assess({...c,cpu:500,gpu:100}).total,8272)
assert.equal(assess({...c,cpu:500,gpu:100}).errors.length,2)
assert.equal(assess({...c,limit:4756}).near,true)
assert.equal(assess({...c,limit:4756}).errors.length,0)
assert.equal(assess({...c,limit:4755}).errors.length,1)
assert.equal(assess({...c,nodes:c.nodes.slice(0,2)}).errors.length,1)
assert.equal(assess({...c,limit:20000,cpu:500,gpu:100}).errors.length,1)
for(const change of [{nodes:[]},{nodes:[['h100','a100','amd']]},{nodes:[['none','constructor']]},{nodes:Array(13).fill(c.nodes[0])},{eff:0},{year:27},{cpu:300.5},{year:25,cpu:500},{gpu:105},{limit:NaN}])
 assert.throws(()=>validate({...c,...change}))
console.log('Four configurations, power boundaries and input checks passed')
