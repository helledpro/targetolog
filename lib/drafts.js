const json=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}})
const fail=(s,error)=>json({error},s)
const key='campaigns/v1/drafts.json'
const limits={project:160,url:2048,city:250,goal:50,budget:15,period:35,days:5,audience:500,keywords:5000,headline:300,copy:5000}
async function handle(req,env){
 const {pathname,origin}=new URL(req.url)
 if(pathname!=='/api/drafts')return fail(404,'Неизвестный адрес')
 if(!['GET','POST'].includes(req.method))return fail(405,'Метод недоступен')
 if(req.method==='POST'&&(req.headers.get('Origin')!==origin||req.headers.get('Content-Type')!=='application/json'))return fail(403,'Проверьте адрес сайта')
 try{
 const object=await env.BUCKET.get(key),items=object?await object.json():[]
 if(req.method==='GET')return json({items})
 if(Number(req.headers.get('Content-Length'))>80000)return fail(413,'ТЗ слишком большое')
 const text=await req.text()
 if(text.length>26000)return fail(413,'Сократите ТЗ')
 let body
 try{body=JSON.parse(text)}catch{return fail(400,'Ошибка формата')}
 if(!body?.data||typeof body.brief!=='string'||body.brief.length>10000)return fail(400,'Проверьте ТЗ. Допустимо до 10 000 символов.')
 const data={}
 for(const [name,max] of Object.entries(limits)){
 let val=body.data[name]??''
 if(typeof val!=='string'||val.length>max)return fail(422,'Проверьте длину полей')
 data[name]=val.trim()
 }
 if(!data.project)return fail(422,'Укажите название')
 if(data.url){let u=URL.parse?URL.parse(data.url):null
 if(!URL.parse){try{u=new URL(data.url)}catch{}}
 if(!u||!['https:','http:'].includes(u.protocol)||u.username||u.password)return fail(422,'Проверьте ссылку')}
 for(const [k,max] of [['budget',1000000000],['days',3650]])if(data[k]&&(!/^[1-9][0-9]*$/.test(data[k])||Number(data[k])>max))return fail(422,'Проверьте бюджет и срок')
 if(!['','В день','На весь срок'].includes(data.period)||!['','Заявки','Сообщения','Переходы','Подписки','Продажи'].includes(data.goal))return fail(422,'Проверьте цель и период')
 const old=items.find(x=>x.id===body.id)
 if(body.id&&(!old||old.version!==body.version))return fail(409,'Черновик изменён. Обновите страницу перед повторным сохранением.')
 const saved={id:old?.id||crypto.randomUUID(),version:(old?.version||0)+1,brief:body.brief,data,status:'draft',updatedAt:new Date().toISOString()}
 const next=JSON.stringify([saved,...items.filter(x=>x.id!==saved.id)])
 if(next.length>3000000)return fail(413,'Хранилище заполнено. Скачайте JSON.')
 const result=await env.BUCKET.put(key,next,{onlyIf:object?{etagMatches:object.etag}:{etagDoesNotMatch:'*'}})
 return result?json(saved):fail(409,'Параллельное изменение. Обновите список.')
 }catch{return fail(503,'Хранилище временно недоступно')}
}
export default {fetch: handle}
