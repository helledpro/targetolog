import w from '../lib/drafts.js'
import assert from 'node:assert/strict'
let doc=null
const env={BUCKET:{get:async()=>doc,put:async(k,val,{onlyIf:c})=>{
 if(doc?c.etagMatches!==doc.etag:c.etagDoesNotMatch!=='*')return null
 return doc={etag:crypto.randomUUID(),json:async()=>JSON.parse(val)}
}}}
const root='https://test.example',call=(b,origin=root)=>w.fetch(new Request(root+'/api/drafts',b?{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(b)}:{}),env)
const b={data:{project:'Тест',days:'7',budget:'1000'},brief:'Тест'}
assert.deepEqual((await (await call()).json()).items,[])
assert.equal((await call(b,'https://other.example')).status,403)
assert.equal((await call({...b,data:{...b.data,budget:'-100'}})).status,422)
assert.equal((await call({...b,data:{...b.data,url:'javascript:abc'}})).status,422)
const x=await (await call(b)).json()
assert.equal(x.version,1)
x.data.project='Тест 2'
assert.equal((await call(x)).status,200)
assert.equal((await call(x)).status,409)
const {items}=await (await call()).json()
assert.equal(items.length,1)
assert.equal(items[0].data.project,'Тест 2')
assert.equal(items[0].version,2)
console.log('OK')
import endpoint,{storage} from '../api/drafts.js'
const res={setHeader(){},status(s){this.code=s;return this},json(x){return x}}
delete process.env.DRAFTS_PASSWORD
await endpoint({headers:{}},res)
assert.equal(res.code,503)
process.env.DRAFTS_PASSWORD=crypto.randomUUID()
process.env.BLOB_STORE_ID='test'
await endpoint({headers:{}},res)
assert.equal(res.code,401)
let fake=storage({get:async()=>({blob:{etag:'abc'},stream:'[]'}),put:async(k,b,o)=>o})
assert.deepEqual(await (await fake.get('x')).json(),[])
assert.equal((await fake.put('x','[]',{onlyIf:{etagMatches:'abc'}})).ifMatch,'abc')
