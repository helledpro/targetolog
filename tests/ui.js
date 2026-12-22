import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
import endpoint from '../api/agent.js'
const js=readFileSync('public/app.js','utf8')
runInNewContext(js.slice(0,js.lastIndexOf("click('brand'"))+";state.brief=demo;assert.equal(localPlan(7).items.length,7)",{assert,document:{getElementById(){}},sessionStorage:{getItem(){}},localStorage:{getItem(){}}})
const res={setHeader(){},status(s){this.code=s;return this},json(x){return x}}
await endpoint({method:'POST',headers:{origin:'https://test',host:'test'}},res)
assert.equal(res.code,401)
console.log('Studio checks passed')
