import {createHash,timingSafeEqual} from 'node:crypto'
import drafts from '../lib/drafts.js'
const hash=s=>createHash('sha256').update(s).digest()
export function storage({get,put}){
 return {
  async get(path){
   const file=await get(path,{access:'private',useCache:false})
   if(!file)return null
   if(!file.blob.etag)throw Error('Missing version')
   return {etag:file.blob.etag,json:()=>new Response(file.stream).json()}
  },
  async put(path,body,{onlyIf}){
   const etag=onlyIf.etagMatches
   try{return await put(path,body,{access:'private',addRandomSuffix:false,contentType:'application/json',allowOverwrite:Boolean(etag),...(etag?{ifMatch:etag}:{})})}
   catch(e){if(e.name==='BlobPreconditionFailedError')return null;throw e}
  }
 }
}
export default async function endpoint(req,res){
 res.setHeader('Cache-Control','private, no-store')
 const password=process.env.DRAFTS_PASSWORD
 if(!password||password.length<20||!(process.env.BLOB_READ_WRITE_TOKEN||process.env.BLOB_STORE_ID))return res.status(503).json({error:'Не настроено приватное хранилище.'})
 const expected='Basic '+Buffer.from('owner:'+password).toString('base64')
 if(!timingSafeEqual(hash(req.headers.authorization||''),hash(expected))){
  res.setHeader('WWW-Authenticate','Basic realm="BlackMedia", charset="UTF-8"')
  return res.status(401).json({error:'Требуется вход.'})
 }
 if(!['GET','POST'].includes(req.method))return res.status(405).end()
 const headers=new Headers()
 for(const k of ['origin','content-type'])if(req.headers[k])headers.set(k,req.headers[k])
 const url='https://'+req.headers.host+'/api/drafts'
 const body=req.method==='POST'?JSON.stringify(req.body):undefined
 const response=await drafts.fetch(new Request(url,{method:req.method,headers,body}),{BUCKET:storage(await import('@vercel/blob'))})
 return res.status(response.status).json(await response.json())
}
