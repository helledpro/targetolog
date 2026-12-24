const $=id=>document.getElementById(id),root=$('root'),esc=s=>String(s??'').replace(/[&<>"']/g,k=>'&#'+k.charCodeAt(0)+';'),click=(id,fn)=>$(id).onclick=fn
const names=['Контент-план','Посты','Визуалы','Видеомонтаж','Сторис','Дизайн ВК']
const icons=[
'<rect x="7" y="10" width="36" height="32" rx="6" fill="#bb9dff"/><path d="M8 20h34M17 6v8M33 6v8M15 27h3m5 0h3m5 0h3M15 34h3m5 0h3"/>',
'<path d="M9 5h24l7 7v31H9Z" fill="#ffb7d1"/><path d="M16 14h12m-12 6h13m-13 6h6"/><path fill="#fff" d="M21 39l3-9 16-16 6 6-16 16Z"/>',
'<rect x="4" y="7" width="40" height="35" rx="6" fill="#bfebff"/><circle cx="16" cy="18" r="5" fill="#fff"/><path d="M5 35l12-9 7 6 9-12 11 13v5l-4 4H9Z" fill="#a5da76"/>',
'<rect x="6" y="16" width="37" height="26" rx="4" fill="#ffa378"/><path d="M6 17L4 9l36-6 2 8Z" fill="#ffd7bc"/><path d="M13 8l5 6m5-8 5 6M6 23h37"/><path d="M21 27l9 5-9 6Z" fill="#fff"/>',
'<rect x="8" y="6" width="26" height="37" rx="6" fill="#d3fa82" transform="rotate(-10 21 24)"/><path d="M10 14l12-2m-4 25 6-1"/><path d="M34 5Q33 21 20 23Q33 25 34 39Q36 25 47 23Q36 21 34 5Z" fill="#fff"/>',
'<rect x="4" y="8" width="41" height="33" rx="5" fill="#8bb4ff"/><path d="M5 18h39M11 13h1m5 0h1"/><circle cx="15" cy="29" r="6" fill="#fff"/><path d="M26 26h12m-12 6h8"/>']
const svg=(p,w=48)=>'<svg viewBox="0 0 48 48" width="'+w+'" height="'+w+'" fill="none" stroke="#26202e" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.4">'+p+'</svg>'
const demo='Керамика «Тёплый круг», Вологда. Хотим увеличить записи на мастер-классы через сообщения ВК. Аудитория — взрослые, которые ищут необычный способ провести выходной. Гости лепят и расписывают свою кружку. Ведущий помогает на каждом этапе. Обращаемся на «вы», пишем тепло и без пафоса.'
let provider=sessionStorage.getItem('studioProvider')||'Облачный режим'
let state={task:0,ask:true,brief:'',count:7},record=null,projects=[],selected=0,tab=0,project,code=sessionStorage.getItem('studio')||'',pending=false,toastTimer
try{projects=JSON.parse(localStorage.getItem('bm-smm-v1')||'[]')}catch{}
function notice(t){$('toast').textContent=t;$('toast').style.display='block';clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').style.display='none',4500)}
function button(id,title,cls='soft'){return '<button class="'+cls+'" id="'+id+'">'+title+'</button>'}
function modal(title,body){$('inside').innerHTML='<div class="row"><h2>'+esc(title)+'</h2>'+button('close','Закрыть','plain')+'</div>'+body;click('close',()=>$('modal').close());$('modal').showModal()}
function download(data,name,type){const a=document.createElement('a');a.href=URL.createObjectURL(data instanceof Blob?data:new Blob([data],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}
function save(){const next=[project,...projects.filter(p=>p.id!==project.id)];projects=next;try{localStorage.setItem('bm-smm-v1',JSON.stringify(next));return true}catch{notice('Память заполнена. Скачайте проект в JSON.');return false}}
function header(page){for(let id of ['home','projects'])$(id).classList.toggle('active',id===page);$('access').innerHTML='<i class="'+(code?'on':'')+'"></i>'+(code?esc(provider):'Подключить ИИ')}
function lock(b){pending=b;document.querySelectorAll('header button,main button,main select,main textarea').forEach(el=>el.disabled=b)}
function status(t){if($('status'))$('status').textContent=t;else notice(t)}
async function ai(task,text='',count=1,audio='',key=code){
 const r=await fetch('/api/agent',{method:'POST',headers:{'Content-Type':'application/json','x-studio-code':key},body:JSON.stringify({task,text,count,audio})})
 if(!r.headers.get('content-type')?.includes('application/json'))throw Error('Сервис ИИ недоступен. Попробуйте позже.')
 const o=await r.json();if(!r.ok)throw Error(o.error||'Ошибка сервера');return o
}
function auth(then){
 modal('Доступ к ИИ','<p>Введите личный код BlackMedia. Ключ OpenAI сюда вводить нельзя.</p><input id="pass" type="password" placeholder="Код из BlackMedia-Access.txt" autocomplete="off"><input type="file" id="keyfile" hidden accept=".txt"><button id="loadCode" class="plain">Загрузить код из файла</button><p class="muted">Если на сервере задан ключ OpenAI, задания и звук встречи обрабатывает OpenAI. Иначе используется Gemini через Vercel AI Gateway. Генерация оплачивается по тарифу провайдера. Получите разрешение участников встречи. Фото и клипы редактора остаются на устройстве.</p><p id="authmsg"></p><div class="row">'+button('offline',code?'Выйти из ИИ':'Без ИИ')+button('enter','Подключить','primary')+'</div>')
 click('loadCode',()=>$('keyfile').click())
 $('keyfile').onchange=async e=>{const f=e.target.files[0];if(!f)return;const value=(await f.text()).trim();if(!/^[a-f0-9]{40}$/.test(value))return $('authmsg').textContent='Выберите файл BlackMedia-Access.txt';$('pass').value=value}
 click('offline',()=>{code='';sessionStorage.removeItem('studio');sessionStorage.removeItem('studioProvider');$('modal').close();header(project?'projects':'home');if($('mode'))$('mode').textContent='Локальный режим';if(then&&!record)then()})
 click('enter',async()=>{try{let key=$('pass').value.trim();if(!/^[a-f0-9]{40}$/.test(key))throw Error('Используйте код из BlackMedia-Access.txt. Ключ OpenAI добавляется только на сервере.');$('enter').disabled=true;const access=await ai('check','',1,'',key);provider=access.provider;sessionStorage.setItem('studioProvider',provider);code=key;sessionStorage.setItem('studio',key);$('modal').close();header(project?'projects':'home');if($('mode'))$('mode').textContent=provider;if(then)then()}catch(e){$('authmsg').textContent=e.message}finally{$('enter').disabled=false}})
 $('pass').onkeydown=e=>{if(e.key==='Enter')$('enter').click()};$('pass').focus()
}
function start(){
 project=null;header('home');root.replaceChildren($('start').content.cloneNode(true))
 $('brief').value=state.brief;$('brief').oninput=e=>state.brief=e.target.value
 $('count').value=state.count;$('count').onchange=e=>state.count=+e.target.value
 $('tools').innerHTML=names.map((n,i)=>'<button class="tile" id="t'+i+'">'+svg(icons[i])+n+'<b>↗</b></button>').join('')
 $('mode').textContent=code?provider:'Локальный режим'
 $('attach').innerHTML=svg('<path d="M36 21L21 36a9 9 0 01-13-13L26 5a12 12 0 0117 17L24 41M32 13L16 29" stroke-width="3.5"/>',19)+'Телемост'
 function refresh(){
 $('ask').classList.toggle('chosen',state.ask);$('auto').classList.toggle('chosen',!state.ask)
 $('task').textContent=names[state.task]+'  ▾';$('count').hidden=state.task!==0
 names.forEach((_,i)=>$('t'+i).classList.toggle('picked',i===state.task))
 $('fileinfo').innerHTML=record?'<div class="row">'+esc(record.name)+button('remove','Убрать','plain')+'</div>':''
 if(record)click('remove',()=>{record=null;refresh()})
 }
 function choose(i){state.task=i;refresh();if(i>1){modal(names[i],'<p>Собрать по заданию или открыть редактор для своих материалов?</p><div class="row">'+button('editor','Открыть редактор')+button('bybrief','По заданию','primary')+'</div>');click('editor',()=>{$('modal').close();make({brand:'Новый проект',items:[{kind:names[i],title:'Ваш заголовок',body:'',slides:['Первая мысль','Главная деталь','Напишите нам'],shot:''}]},false)});click('bybrief',()=>{$('modal').close();$('brief').focus()})}else $('brief').focus()}
 names.forEach((_,i)=>click('t'+i,()=>choose(i)))
 click('task',()=>{modal('Что подготовить?','<div class="old">'+names.map((n,i)=>button('p'+i,n)).join('')+'</div>');names.forEach((_,i)=>click('p'+i,()=>{$('modal').close();choose(i)}))})
 click('ask',()=>{state.ask=true;refresh()});click('auto',()=>{state.ask=false;refresh()})
 click('example',()=>{state.brief=$('brief').value=demo})
 click('attach',()=>$('meeting').click())
 $('meeting').onchange=async e=>{const f=e.target.files[0];if(!f)return;e.target.value=''
 if(/\.(txt|md|vtt|srt)$/i.test(f.name)){
 const txt=(await f.text()).replace(/^.*-->.*$/gm,'').replace(/^\d+\s*$/gm,'').replace(/\n+/g,'\n')
 if(txt.length+state.brief.length>61998)return status('Расшифровка длиннее 62 000 символов. Разделите её на части.')
 state.brief=$('brief').value=(state.brief+'\n'+txt).trim();status('Текст встречи добавлен в задание.')
 }else{record=f;refresh();status('После нажатия «Создать» агент извлечёт звук записи. Для разбора нужен облачный ИИ.')}}
 click('go',()=>{if(!record&&!state.brief.trim())return status('Добавьте описание проекта или запись встречи.');if(!code)return auth(run);run()});refresh()
}
async function run(){
 if(pending)return
 lock(true)
 try{
 if(record){
 if(!code)throw Error('Для записи нужен код ИИ или расшифровка в TXT.')
 const text=await meetingNotes(record)
 if(!text.trim())throw Error('В записи не обнаружена речь.')
 if((text+state.brief).length>61990)throw Error('Слишком много вводных. Сократите текст задания.')
 state.brief=$('brief').value=(state.brief+'\n'+text).trim();record=null;$('fileinfo').innerHTML=''
 }
 if(state.ask){status('Проверяю вводные…');const qs=code?(await ai('ask',names[state.task]+'\n'+state.brief)).questions.slice(0,3):['Кому адресованы материалы?','Что особенно важно подчеркнуть?','Какое действие вы ждёте от читателя?']
 if(qs.length){status('');modal('Уточним детали',qs.map((q,i)=>'<label>'+esc(q)+'<input id="a'+i+'" placeholder="Можно пропустить"></label>').join('')+'<div class="row">'+button('skip','Реши сам')+button('continue','Подготовить','primary')+'</div>');click('skip',()=>{$('modal').close();generate()});click('continue',()=>{qs.forEach((q,i)=>{const a=$('a'+i).value.trim();if(a)state.brief+='\n'+q+' '+a});$('brief').value=state.brief;$('modal').close();generate()});return}
 }
 }catch(e){status(e.message);return}finally{lock(false)}
 generate()
}
function localPlan(count){
 const brand=state.brief.split(/[.,!\n]/)[0].slice(0,55)
 const ideas=['С чего начать','Что выбрать','Как всё устроено','Частый вопрос','Первое знакомство','Что взять с собой','Разберём детали','Как подготовиться','Сравниваем варианты','Ваша история']
 const details=state.brief.split(/[.!?\n]/).map(s=>s.trim()).filter(s=>s.length>12&&!/аудитори|хотим|задача|бренд|цель|пишем|тон|нужно|сделай|создай|обращаем/i.test(s))
 return {brand,items:ideas.slice(0,count).map((s,i)=>{const fact=details[(i+1)%details.length]||brand;const cta=['Задайте вопрос в сообщениях группы.','Расскажите, что важно для вас при выборе.','Что показать подробнее? Напишите в комментариях.'][i%3]
 return {kind:['Пост','Сторис','Клип'][i%3],title:brand+' · '+s.toLowerCase(),body:s+'?\n\n'+fact+'.\n\n'+cta,slides:[s,fact,cta],shot:'Покажите общий план, крупную деталь и результат.'}})}
}
async function generate(){
 lock(true);status(code?'Готовлю публикации и макеты…':'Собираю шаблоны…')
 try{const n=state.task===0?state.count:1
 const o=code?await ai('plan',names[state.task]+'\n'+state.brief,n):localPlan(n)
 make(o,!!code)
 }catch(e){status(e.message+' Можно отключить ИИ и создать шаблоны.')}finally{lock(false)}
}
function today(){const d=new Date();return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)}
function make(o,cloud){project={id:crypto.randomUUID(),brand:String(o.brand||'Проект'),brief:state.brief,items:o.items,color:/^#[0-9a-f]{6}$/i.test(o.color)?o.color:'#7142e8',date:today(),cloud};selected=0;tab=state.task;save();openProject()}
function dateAt(i){const d=new Date(project.date+'T12:00:00');d.setDate(d.getDate()+i);return d.toLocaleDateString('ru-RU',{day:'numeric',month:'short',weekday:'short'})}
function allProjects(){
 project=null;header('projects')
 root.innerHTML='<div class="row top"><h2>Мои проекты</h2>'+button('new','＋ Новый проект','primary')+'</div><p>Проекты сохраняются в этом браузере. Исходные фото и видео нужно выбирать заново после перезагрузки.</p><div class="old">'+projects.map((p,i)=>'<div class="panel row"><div><h3>'+esc(p.brand)+'</h3><small>'+esc(p.date)+' · Публикаций — '+p.items.length+'</small></div>'+button('open'+i,'Открыть')+'</div>').join('')+'</div><p>'+(!projects.length?'Здесь появятся созданные проекты.':'')+'</p>'+button('load','Загрузить проект JSON')+'<input hidden type="file" id="json" accept=".json">'
 click('new',reset);projects.forEach((p,i)=>click('open'+i,()=>{project=p;selected=tab=0;openProject()}));click('load',()=>$('json').click())
 $('json').onchange=async e=>{try{const x=JSON.parse(await e.target.files[0].text());if(x.format==='bm-brief-v1'){reset();state.brief=$('brief').value=[x.project,x.city,x.audience,x.copy,x.brief].filter(Boolean).join('\n');return}
 if(!Array.isArray(x.items)||!x.items.length||x.items.length>30||!x.items.every(i=>typeof i.title==='string'&&typeof i.body==='string'&&Array.isArray(i.slides)&&i.slides.length>=3&&i.slides.every(y=>typeof y==='string')))throw Error()
 state.task=0;state.brief=String(x.brief||'');make(x,false);if(/^\d{4}-\d{2}-\d{2}$/.test(x.date)){project.date=x.date;save();openProject()}
 }catch{notice('Не удалось прочитать проект')}}}
function reset(){state={task:0,ask:true,brief:'',count:7};record=null;start()}
function openProject(){
 header('projects');root.innerHTML='<div class="row top"><h2>'+esc(project.brand)+'</h2><div class="row">'+button('revise','Изменить ТЗ')+button('export','Скачать проект','primary')+'</div></div><div class="tabs">'+names.map((n,i)=>button('tab'+i,n,i===tab?'active':'')).join('')+'</div><div class="workspace"><aside class="stack">'+project.items.map((it,i)=>'<button id="sel'+i+'" class="item '+(selected===i?'active':'')+'"><small>'+dateAt(i)+' · '+esc(it.kind)+'</small>'+esc(it.title)+'</button>').join('')+'</aside><section id="editor" class="panel"></section></div>'
 click('revise',()=>{state.brief=project.brief;state.task=tab;state.count=[3,5,7,10].includes(project.items.length)?project.items.length:7;start()});click('export',()=>download(JSON.stringify(project,null,2),'BlackMedia.json','application/json'))
 names.forEach((_,i)=>click('tab'+i,()=>{tab=i;openProject()}))
 project.items.forEach((_,i)=>click('sel'+i,()=>{selected=i;openProject()}))
 const it=project.items[selected],el=$('editor')
 if(tab===0){
 el.innerHTML='<div class="row"><h2>Контент-план</h2>'+button('csv','Скачать CSV')+'</div><label>Первая публикация<input id="date" type="date" value="'+esc(project.date)+'"></label><small>Одна публикация в день · '+(project.cloud?'ИИ':'Редактируемые шаблоны')+'</small><hr><h3>'+esc(it.title)+'</h3><p class="details">'+esc(it.body)+'</p><p class="info">'+esc(it.shot)+'</p>'+button('edit','Редактировать пост','primary')
 $('date').onchange=e=>{if(e.target.value){project.date=e.target.value;save();openProject()}}
 click('edit',()=>{tab=1;openProject()});click('csv',()=>{const rows=[['Дата','Формат','Заголовок','Пост','Кадр','Сторис'],...project.items.map((i,k)=>[dateAt(k),i.kind,i.title,i.body,i.shot,i.slides.join(' / ')])];download('\ufeff'+rows.map(r=>r.map(v=>'"'+String(v??'').replace(/^([\s]*[=+@-])/,"'$1").replaceAll('"','""')+'"').join(';')).join('\r\n'),'plan.csv','text/csv')})
 }else if(tab===1){
 el.innerHTML='<h2>Текст поста</h2><label>Заголовок<input id="title" value="'+esc(it.title)+'"></label><label>Текст<textarea rows="10" id="body">'+esc(it.body)+'</textarea></label><div class="row">'+button('copy','Копировать')+button('txt','Скачать TXT')+button('visual','Сделать визуал','primary')+'</div>'
 for(let k of ['title','body'])$(k).oninput=e=>{it[k]=e.target.value;save();if(k==='title')$('sel'+selected).lastChild.textContent=it.title}
 const txt=()=>it.title+'\n\n'+it.body
 click('copy',async()=>{try{await navigator.clipboard.writeText(txt());notice('Пост скопирован')}catch{notice('Выделите текст и скопируйте вручную')}});click('txt',()=>download(txt(),'post.txt','text/plain'));click('visual',()=>{tab=2;openProject()})
 }else if(tab===3)videoEditor(el,it);else design(el,it)
 window.scrollTo(0,0)
}
click('brand',start);click('home',start);click('projects',allProjects);click('access',()=>auth());start()
if(code)ai('check').then(o=>{
 provider=o.provider;sessionStorage.setItem('studioProvider',provider)
 header(project?'projects':'home');if($('mode'))$('mode').textContent=provider
}).catch(()=>{})
