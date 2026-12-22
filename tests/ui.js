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
import {createHash} from 'node:crypto'
const key=crypto.randomUUID()
process.env.STUDIO_ACCESS_HASH=createHash('sha256').update(key).digest('hex')
process.env.AI_GATEWAY_API_KEY='mock'
const headers={host:'test',origin:'https://test','x-studio-code':key}
for(const [task,obj] of Object.entries({check:{ok:true},plan:{items:[{title:'Заголовок',body:'Текст',slides:['1','2','3']}]},audio:{notes:'Разбор'},ask:{questions:['Что важно?']},image:{url:'data:image/png;base64,eA=='}})){
 globalThis.fetch=async (url,args)=>{const j=JSON.parse(args.body);assert.ok(j.model);return Response.json({choices:[{message:{content:JSON.stringify(obj),images:[{image_url:obj}]}}]})}
 assert.deepEqual(await endpoint({method:'POST',headers,body:{task,audio:'UklG'}},res),obj)
}
console.log('Agent contract checks passed')
