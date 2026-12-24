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
delete process.env.OPENAI_API_KEY
process.env.AI_GATEWAY_API_KEY='mock'
const headers={host:'test',origin:'https://test','x-studio-code':key}
for(const [task,obj] of Object.entries({check:{ok:true,provider:'Vercel AI Gateway'},plan:{items:[{title:'Заголовок',body:'Текст',slides:['1','2','3']}]},audio:{notes:'Разбор'},ask:{questions:['Что важно?']},image:{url:'data:image/png;base64,eA=='}})){
 globalThis.fetch=async (url,args)=>{const j=JSON.parse(args.body);assert.ok(j.model);return Response.json({choices:[{message:{content:JSON.stringify(obj),images:[{image_url:obj}]}}]})}
 assert.deepEqual(await endpoint({method:'POST',headers,body:{task,audio:'UklG'}},res),obj)
}
console.log('Agent contract checks passed')
process.env.OPENAI_API_KEY='test-only'
const run=task=>endpoint({method:'POST',headers,body:{task,audio:'UklG',text:'demo'}},res)
assert.equal((await run('check')).provider,'OpenAI')
let hits=[]
globalThis.fetch=async (url,args)=>{
 assert.ok(url.startsWith('https://api.openai.com/v1/'))
 assert.equal(args.headers.Authorization,'Bearer test-only')
 hits.push(url.split('/').pop())
 if(url.endsWith('/transcriptions')){
  assert.equal(args.body.get('file').type,'audio/wav')
  return Response.json({text:'meeting'})
 }
 if(url.endsWith('/generations'))return Response.json({data:[{b64_json:'dGVzdA=='}]})
 const payload=JSON.parse(args.body)
 assert.equal(payload.store,false)
 const content=JSON.stringify({notes:'brief',questions:['q'],items:[{title:'header',body:'text',slides:['A','B','C']}]})
 return Response.json({choices:[{message:{content}}]})
}
assert.equal((await run('audio')).notes,'brief')
assert.equal((await run('image')).url,'data:image/jpeg;base64,dGVzdA==')
assert.equal((await run('ask')).questions.length,1)
assert.equal((await run('plan')).items.length,1)
assert.deepEqual(hits,['transcriptions','completions','generations','completions','completions'])
globalThis.fetch=async()=>Response.json({error:{code:'insufficient_quota',message:'sensitive'}},{status:429})
assert.match((await run('ask')).error,/баланс OpenAI/)
console.log('OpenAI tests OK')
