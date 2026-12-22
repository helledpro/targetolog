const sample='Проект: Студия керамики\nСсылка: https://example.com\nГород: Вологда\nЦель: сообщения\nБюджет: 1 500 ₽ в день на 7 дней\nАудитория: женщины 23–45\nОффер: Создайте свою первую кружку на мастер-классе в субботу.\nКлючи: гончарная мастерская, лепка из глины'
function parseBrief(t){
 const field=k=>(t.match(new RegExp('(?:^|[;\\n])\\s*(?:'+k+')\\s*[:=—-]\\s*([^;\\n]+)','i'))||[])[1]?.trim()||''
 const project=field('проект|название|услуга')||'',city=field('гео|город|регион|география'),url=t.match(/https?:\/\/[^\s,;]+/i)?.[0].replace(/[.)]+$/,'')||''
 const goal=['Сообщения','Заявки','Подписки','Переходы','Продажи'].find((s,i)=>[/сообщ|диалог/i,/заяв|лид/i,/подпис/i,/трафик|переход|клик/i,/продаж|покупк/i][i].test(field('цель')||t))||''
 const b=field('бюджет|лимит')||t
 const amount=b.match(/(\d+(?:[ \u00a0]\d{3})*)\s*(тыс\.?|к(?=\s|$))?\s*(?:₽|руб|р\.|в день|за весь)/i)||b.match(/^(\d+(?:[ \u00a0]\d{3})*)\s*(тыс\.?)?\s*$/i)
 const budget=amount?Number(amount[1].replace(/\s/g,''))*(amount[2]?1000:1):''
 const period=/в день|сутки|дневн|ежеднев|\/день/i.test(b)?'В день':/общий|на весь|всего|за весь|на \d+ д/i.test(b)?'На весь срок':''
 const days=t.match(/(\d+)\s*(?:дней|дня|день|суток)/i)?.[1]||field('срок').match(/^\d+$/)?.[0]||''
 const audience=field('аудитория|ца')||t.match(/(?:женщины|мужчины|все)\s*\d+\s*[-–—]\s*\d+/i)?.[0]||''
 const offer=field('оффер|предложение'),cta={'Сообщения':'Напишите нам, чтобы узнать подробности.','Заявки':'Оставьте заявку.','Подписки':'Подпишитесь на сообщество.','Переходы':'Подробнее на сайте.','Продажи':'Перейдите к покупке.'}
 return {project,url,city,goal,budget,period,days,audience,keywords:field('ключи|ключевые фразы'),headline:field('заголовок')||[project,city].filter(Boolean).join(' · '),copy:field('текст|объявление')||[offer,cta[goal]].filter(Boolean).join('\n')}
}
function total(d){return d.period&&d.days>0&&d.budget>0?d.budget*(d.period==='В день'?d.days:1):0}
if(typeof document!=='undefined'){
const $=id=>document.getElementById(id),f=$('settings'),data=()=>Object.fromEntries(new FormData(f)),money=n=>n.toLocaleString('ru-RU')+' ₽'
let drafts=[],id=null,online=false
try{drafts=JSON.parse(localStorage.getItem('bm-v1')||'[]')}catch{}
function update(){
 const d=data(),n=total(d)
 $('total').textContent=n?money(n):'—'
 $('math').textContent=n?d.days+' дн. · '+money(+(n/d.days).toFixed(2))+' в день в среднем':'Укажите бюджет и срок'
 $('preview').textContent=[d.headline,d.copy,d.url].join('\n\n')
 $('notice').textContent=''
}
function fill(d){f.reset();for(const k of Object.keys(d))if(f.elements.namedItem(k))f.elements.namedItem(k).value=d[k];update()}
$('example').onclick=()=>{$('brief').value=sample;$('message').textContent='Пример готов. Нажмите «Разобрать ТЗ».'}
$('parse').onclick=()=>{const t=$('brief').value.trim();if(!t)return $('message').textContent='Сначала добавьте задание.';fill(parseBrief(t));id=null;$('message').textContent='Проверьте поля и дополните пропуски.';if(innerWidth<780)f.scrollIntoView()}
f.oninput=update
function list(){
 $('list').replaceChildren()
 if(!drafts.length)$('list').textContent='Сохранённых кампаний пока нет'
 for(const x of drafts){const b=document.createElement('button');b.textContent=(x.version?'':'На устройстве · ')+x.data.project+' · '+money(total(x.data));b.onclick=()=>{id=x.id;$('brief').value=x.brief;fill(x.data);$('message').textContent='Черновик открыт'};$('list').append(b)}
}
$('reset').onclick=()=>{id=null;fill({});$('brief').value='';$('message').textContent='';$('brief').focus()}

async function api(options){
 const r=await fetch('/api/drafts',options)
 if(!r.headers.get('content-type')?.includes('application/json'))throw Error('Обновите страницу и войдите в аккаунт')
 const result=await r.json()
 if(!r.ok)throw Error(result.error||'Ошибка сервера')
 return result
}
async function loadDrafts(){
 $('save').disabled=true
 try{
 const {items}=await api();online=true
 drafts=[...items,...drafts.filter(x=>!x.version)]
 const selected=items.find(x=>x.id===location.hash.slice(1))
 if(selected&&!id&&!$('brief').value&&!data().project){id=selected.id;$('brief').value=selected.brief;fill(selected.data);$('message').textContent='Черновик открыт. Проверьте условия и текст объявления.'}
 $('sync').textContent='На сервере · '+items.length
 }catch{online=false;drafts=drafts.filter(x=>!x.version);$('sync').textContent='Хранилище не подключено. Работает локальное сохранение.'}
 finally{$('save').disabled=false;list()}
}
$('save').onclick=async()=>{
 const d=data()
 if(!d.project.trim())return f.elements.project.focus()
 const old=drafts.find(x=>x.id===id)
 if(!online){
  const next={id:old?.id||crypto.randomUUID(),brief:$('brief').value,data:d}
  const items=[next,...drafts.filter(x=>!x.version&&x.id!==next.id)]
  try{localStorage.setItem('bm-v1',JSON.stringify(items));drafts=items;id=next.id;list();$('notice').textContent='Сохранено на этом устройстве.'}
  catch{$('notice').textContent='Не удалось сохранить. Скачайте JSON.'}
  return
 }
 const request={id:old?.version?id:null,version:old?.version,brief:$('brief').value,data:d}
 $('save').disabled=true
 $('notice').textContent='Сохранение…'
 try{
 const x=await api({method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(request)})
 drafts=[x,...drafts.filter(y=>y.id!==x.id)]
 if(id===(old?.id??null)&&$('brief').value===request.brief){id=x.id;$('notice').textContent=JSON.stringify(data())===JSON.stringify(d)?'Черновик сохранён на сервере.':'Сохранена предыдущая версия. Сохраните изменения ещё раз.'}
 $('sync').textContent='На сервере · '+drafts.filter(y=>y.version).length
 list()
 }catch(e){$('notice').textContent='Не сохранено. '+e.message}
 finally{$('save').disabled=false}
}
$('connect').onclick=loadDrafts
$('import').onclick=()=>$('file').click()
$('file').onchange=async()=>{
 const file=$('file').files[0];if(!file)return
 try{
 if(file.size>100000)throw Error()
 const x=JSON.parse(await file.text())
 if(x.format!=='bm-brief-v1'||typeof x.project!=='string')throw Error()
 const d={}
 for(const k of Object.keys(data()))if(typeof x[k]==='string')d[k]=x[k]
 id=null;fill(d);$('brief').value=typeof x.brief==='string'?x.brief:'';$('message').textContent='Импортировано. Проверьте поля и нажмите «Сохранить».'
 }catch{$('message').textContent='Нужен JSON конструктора BlackMedia.'}
 $('file').value=''
}
f.onsubmit=e=>{e.preventDefault();const d=data(),a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({format:'bm-brief-v1',status:'draft',brief:$('brief').value,...d,totalRub:total(d)},null,2)],{type:'application/json'}));a.download='campaign.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}
list();update()
}
