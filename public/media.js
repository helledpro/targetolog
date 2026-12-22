async function meetingNotes(file){
 if(file.size>550*1024*1024)throw Error('Для записи больше 550 МБ загрузите аудиодорожку или TXT.')
 status('Извлекаю звук встречи…')
 const ctx=new AudioContext({sampleRate:16000})
 let sound
 try{sound=await ctx.decodeAudioData(await file.arrayBuffer())}catch{throw Error('Браузер не распознал звук. Загрузите аудиодорожку в MP3, WAV или расшифровку TXT.')}finally{await ctx.close()}
 const blocks=Math.ceil(sound.duration/70)
 if(sound.duration>3600)throw Error('Разделите запись на части до 60 минут.')
 let lines=[]
 for(let i=0;i<blocks;i++){
  const start=i*70*sound.sampleRate,end=Math.min(sound.length,start+70*sound.sampleRate)
  status('Разбираю встречу · фрагмент '+(i+1)+' из '+blocks)
  const audio=wav(sound,start,end)
  const o=await ai('audio','Фрагмент '+(i+1),1,audio)
  lines.push(o.notes)
 }
 return lines.join('\n')
}
function wav(sound,start,end){
 const n=end-start,bytes=new Uint8Array(44+n*2),v=new DataView(bytes.buffer)
 function str(idx,s){[...s].forEach((c,i)=>v.setUint8(idx+i,c.charCodeAt(0)))}
 str(0,'RIFF');v.setUint32(4,36+n*2,true);str(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,sound.sampleRate,true);v.setUint32(28,sound.sampleRate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);str(36,'data');v.setUint32(40,n*2,true)
 const channels=Array.from({length:sound.numberOfChannels},(_,j)=>sound.getChannelData(j))
 for(let i=0;i<n;i++){let f=0;for(let ch of channels)f+=ch[i+start];v.setInt16(44+i*2,32767*Math.max(-1,Math.min(1,f/channels.length)),true)}
 let s='';for(let i=0;i<bytes.length;i+=16000)s+=String.fromCharCode(...bytes.subarray(i,i+16000));return btoa(s)
}
function cover(ctx,image,w,h){
 const sw=image.videoWidth||image.width,sh=image.videoHeight||image.height
 const scale=Math.max(w/sw,h/sh)
 ctx.drawImage(image,(w-sw*scale)/2,(h-sh*scale)/2,sw*scale,sh*scale)
}
function lines(c,text,x,y,w,h,size){
 let rows=[]
 do{
 c.font='bold '+size+'px Arial';rows=[];let s=''
 for(const word of String(text).split(/\s+/)){
 if(c.measureText((s+' '+word).trim()).width>w&&s){rows.push(s);s=''}
 for(const ch of word){if(c.measureText(s+ch).width>w){rows.push(s);s=''}s+=ch}
 s+=' '
 }
 rows.push(s.trim());if(rows.length*size*1.1<=h||size<15)break;size=Math.floor(size*.91)
 }while(true)
 const max=Math.max(1,Math.floor(h/(size*1.1)))
 if(rows.length>max){rows=rows.slice(0,max);rows[max-1]=rows[max-1].slice(0,-2)+'…'}
 c.textBaseline='middle';rows.forEach((s,i)=>c.fillText(s,x,y+(i-(rows.length-1)/2)*size*1.1,w))
}
function paint(c,w,h,title,brand,color,style,pic,num){
 c.save();const unit=Math.min(w,h)
 c.fillStyle=style==='2'?'#16131e':style==='1'?'#f7f4e9':color;c.fillRect(0,0,w,h)
 if(pic){cover(c,pic,w,h);const shade=c.createLinearGradient(0,0,0,h);shade.addColorStop(0,'#0006');shade.addColorStop(.8,'#000a');shade.addColorStop(1,'#0003');c.fillStyle=shade;c.fillRect(0,0,w,h)}
 else{
 c.save();c.translate(w*.89,h*.15);c.rotate(-.27)
 for(let i=0;i<12;i++){c.rotate(Math.PI/6);c.fillStyle=style==='1'?color:style==='2'?color:'#d7fa84';c.beginPath();c.ellipse(0,unit*.193,unit*.05,unit*.19,0,0,7);c.fill()}
 c.restore();c.lineWidth=unit*.012;c.strokeStyle=style==='1'?color:'#ffbbd6'
 for(let i=0;i<5;i++){c.beginPath();c.ellipse(0,h*1.02,unit*(.18+i*.06),unit*(.12+i*.045),-.55,0,7);c.stroke()}
 }
 c.fillStyle=style==='1'&&!pic?'#191524':'#fff'
 const x=w*.08
 if(brand)lines(c,brand,x,h*.14,w*.49,h*.13,unit*.046)
 lines(c,title,x,h*.555,w*.83,h*.48,unit*(w>h?.18:.105))
 c.textAlign='right';c.font='bold '+unit*.044+'px Arial';c.fillText(num,w*.92,h*.9);c.restore()
}
const photos=new Map()
function design(el,it){
 const story=tab===4,vk=tab===5
 const sizes=story?[[1080,1920,'Сторис']]:vk?[[1590,400,'Обложка'],[1080,1920,'Мобильная'],[1000,1000,'Аватар'],[376,256,'Меню'],[1920,768,'Широкая']]:[[1080,1080,'Квадрат'],[1080,1350,'Портрет'],[1200,630,'Горизонтальный']]
 let slide=0,index=0
 it.art??={}
 el.innerHTML='<div class="row"><h2>'+names[tab]+'</h2><select id="size" aria-label="Размер">'+sizes.map(([w,h,n],i)=>'<option value="'+i+'">'+n+' · '+w+'×'+h+'</option>').join('')+'</select></div>'+(story?'<div class="files">'+[0,1,2].map(i=>button('slide'+i,'Кадр '+(i+1))).join('')+'</div>':'')+'<canvas id="art"></canvas><div class="row"><input aria-label="Цвет" type="color" id="color"><select id="style" aria-label="Стиль"><option value="0">Яркий</option><option value="1">Светлый</option><option value="2">Тёмный</option></select>'+button('photo','＋ Фото')+button('imagine','✦ ИИ-фон','active')+button('clear','Без фото')+'<input hidden type="file" id="image" accept="image/*"></div><label>Надпись<textarea id="caption" rows="2"></textarea></label><div class="row"><small>Изображение и текст можно менять</small>'+button('png','Скачать PNG','primary')+'</div>'
 const c=$('art'),key=()=>[tab,index,slide].join('-'),photoKey=()=>project.id+'-'+selected+'-'+key()
 function draw(){
 const [w,h]=sizes[index];c.width=w;c.height=h
 paint(c.getContext('2d'),w,h,$('caption').value,vk&&index===2?'':project.brand,project.color,$('style').value,photos.get(photoKey()),story?'0'+(slide+1)+' / 03':'')
 }
 function sync(){
 $('color').value=project.color;$('style').value=it.art[key()]?.style||'0';$('caption').value=it.art[key()]?.text??(story?it.slides[slide]:vk&&index===2?project.brand:it.title)
 if(story)[0,1,2].forEach(i=>$('slide'+i).className=i===slide?'active':'soft')
 draw()
 }
 if(story)[0,1,2].forEach(i=>click('slide'+i,()=>{slide=i;sync()}))
 $('size').onchange=e=>{index=+e.target.value;sync()}
 for(let k of ['color','style','caption'])$(k).oninput=()=>{project.color=$('color').value;it.art[key()]={style:$('style').value,text:$('caption').value};if(story)it.slides[slide]=$('caption').value;draw();save()}
 click('imagine',()=>{
 modal('Фон для макета','<label>Описание изображения<textarea id="prompt" rows="5"></textarea></label><p class="muted">Описание будет отправлено модели изображений через Vercel AI Gateway. Применяется тариф генерации изображений. Готовый макет сохраните в PNG.</p>'+button('picture','Создать фон','primary')+'<p id="picError"></p>')
 $('prompt').value=[project.brand,it.shot,$('caption').value].filter(Boolean).join('. ')
 click('picture',async()=>{
 if(!code){$('picError').textContent='Подключите ИИ в верхнем меню и повторите.';return}
 const btn=$('picture'),err=$('picError'),key=photoKey()
 btn.disabled=true;err.textContent='Создаю изображение…'
 try{
 const result=await ai('image','Создай изображение для макета '+c.width+' × '+c.height+'. '+$('prompt').value)
 const img=new Image();img.src=result.url;await img.decode();photos.set(key,img)
 if(key===photoKey()&&c.isConnected)draw()
 if(btn.isConnected)$('modal').close()
 }catch(e){err.textContent=e.message}finally{btn.disabled=false}
 })
 })
 click('photo',()=>$('image').click());click('clear',()=>{photos.delete(photoKey());draw()})
 $('image').onchange=async e=>{const file=e.target.files[0];if(!file)return;const u=URL.createObjectURL(file),img=new Image();img.src=u;try{await img.decode();photos.set(photoKey(),img);draw()}catch{notice('Выберите JPG, PNG или WebP')}finally{URL.revokeObjectURL(u);e.target.value=''}}
 click('png',()=>c.toBlob(blob=>download(blob,'BlackMedia-'+key()+'.png')));sync()
}
const clips=new Map()
function videoEditor(el,it){
 const k=project.id+'-'+selected
 if(!clips.has(k))clips.set(k,[])
 const list=clips.get(k)
 el.innerHTML='<h2>Монтаж клипа</h2><p class="muted">Добавьте фрагменты или соберите ролик из трёх сторис. Экспорт идёт в реальном времени. Оставьте вкладку открытой.</p><p>'+esc(it.shot)+'</p><div class="row">'+button('upload','＋ Добавить видео')+'<input id="videos" type="file" multiple hidden accept="video/*"><select id="ratio" aria-label="Пропорции"><option>9:16</option><option>1:1</option><option>16:9</option></select></div><div id="clipList"></div><label>Титры по порядку, по одному на строку<textarea rows="4" id="subs"></textarea></label><label><input id="silent" type="checkbox" style="width:auto"> Убрать звук</label><video id="out" controls playsinline hidden></video><div class="row">'+button('render','Собрать ролик','primary')+button('stop','Остановить')+'</div><p id="progress" role="status"></p><a id="result" hidden>Скачать видео</a>'
 $('stop').hidden=true
 $('subs').value=it.subs??it.slides.slice(0,3).join('\n');$('subs').oninput=e=>{it.subs=e.target.value;save()}
 function show(){
 $('clipList').innerHTML=list.map((v,i)=>'<div class="info"><div class="row"><small>'+esc(v.name)+' · '+v.video.duration.toFixed(1)+' с</small>'+button('up'+i,'↑')+button('del'+i,'Убрать')+'</div><div class="files"><label>С <input type="number" step=".1" min="0" value="'+v.start+'" id="from'+i+'"></label><label>До <input type="number" step=".1" min="0" value="'+v.end+'" id="to'+i+'"></label>'+button('play'+i,'Смотреть')+'</div></div>').join('')
 list.forEach((v,i)=>{click('del'+i,()=>{URL.revokeObjectURL(v.video.src);list.splice(i,1);show()});click('up'+i,()=>{if(i){list.splice(i,1);list.splice(i-1,0,v);show()}});$('from'+i).oninput=e=>v.start=Number(e.target.value);$('to'+i).oninput=e=>v.end=Number(e.target.value);click('play'+i,()=>{const out=$('out');out.hidden=false;out.src=v.video.src;out.currentTime=v.start;out.ontimeupdate=()=>{if(out.currentTime>=v.end)out.pause()};out.play()})})
 }
 show();click('upload',()=>$('videos').click())
 $('videos').onchange=async e=>{for(let file of e.target.files){const video=document.createElement('video');video.playsInline=true;video.preload='auto';video.src=URL.createObjectURL(file);try{await loaded(video);if(!isFinite(video.duration))throw Error();list.push({name:file.name,video,start:0,end:Math.min(15,video.duration)})}catch{notice('Не читается '+file.name)}}show();e.target.value=''}
 let cancel=false
 click('stop',()=>cancel=true)
 click('render',async()=>{
 if(!window.MediaRecorder||!HTMLCanvasElement.prototype.captureStream)return notice('Откройте редактор в актуальном Chrome.')
 let duration=list.length?list.reduce((a,v)=>a+v.end-v.start,0):9
 if(duration>180||list.some(v=>!Number.isFinite(v.end-v.start)||v.start<0||v.end>v.video.duration+.001||v.end-v.start<.15))return notice('Проверьте границы фрагментов. Лимит ролика — 180 секунд.')
 const out=$('out');out.pause();out.hidden=true;out.ontimeupdate=null;$('result').hidden=true
 cancel=false;lock(true);$('stop').hidden=false;$('stop').disabled=false
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d'),[w,h]=[[720,1280],[900,900],[1280,720]][$('ratio').selectedIndex]
 canvas.width=w;canvas.height=h
 const titles=$('subs').value.split('\n'),sound=list.length&&!$('silent').checked
 let ac,rec,stream,active
 try{
 stream=canvas.captureStream(30)
 if(sound){ac=new AudioContext();await ac.resume();const dest=ac.createMediaStreamDestination();stream.addTrack(dest.stream.getAudioTracks()[0]);ac.dest=dest}
 const mimeType=['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/webm;codecs=vp8,opus','video/mp4','video/webm'].find(t=>MediaRecorder.isTypeSupported(t))
 rec=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:3600000})
 const chunks=[];rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
 const finished=new Promise(resolve=>rec.onstop=resolve)
 let offset=0
 for(const part of list.length?list:[null]){
 if(cancel)break
 const span=part?part.end-part.start:9
 if(part){active=document.createElement('video');active.playsInline=true;active.src=part.video.src;await loaded(active);active.currentTime=part.start;if(active.seeking)await new Promise((ok,bad)=>{active.onseeked=ok;active.onerror=bad});if(ac)ac.createMediaElementSource(active).connect(ac.dest);else active.muted=true;await active.play()}
 const start=performance.now()
 if(rec.state==='inactive')rec.start()
 while(!cancel){
 const t=active?Math.max(0,active.currentTime-part.start):(performance.now()-start)/1000
 if(t>=span||active?.ended)break
 if(performance.now()-start>span*1000+12000)throw Error('Задержка при чтении видео')
 const idx=Math.min(titles.length-1,Math.floor((offset+t)/duration*titles.length))
 if(active){cover(ctx,active,w,h);if(titles[idx]){ctx.fillStyle='#11111cb0';ctx.fillRect(0,h*.66,w,h*.23);ctx.fillStyle='#fff';lines(ctx,titles[idx],w*.07,h*.775,w*.86,h*.2,w*.059)}}
 else{const photo=photos.get(project.id+'-'+selected+'-4-0-'+idx);paint(ctx,w,h,titles[idx],project.brand,project.color,it.art?.['4-0-'+idx]?.style||'0',photo,'0'+(idx+1))}
 $('progress').textContent='Монтаж · '+Math.floor((offset+t)/duration*100)+'%'
 await new Promise(resolve=>setTimeout(resolve,32))
 }
 active?.pause();offset+=span
 }
 if(rec.state!=='inactive'){rec.stop();await finished}
 if(cancel){$('progress').textContent='Монтаж отменён';return}
 if(!chunks.length)throw Error()
 const url=URL.createObjectURL(new Blob(chunks,{type:rec.mimeType}))
 out.src=url;out.hidden=false;$('result').href=url;$('result').download='BlackMedia.'+(rec.mimeType.includes('mp4')?'mp4':'webm');$('result').hidden=false;$('progress').textContent='Ролик готов'
 }catch{$('progress').textContent='Не удалось собрать видео. Попробуйте Chrome и MP4 с кодеком H.264.'}
 finally{active?.pause();if(rec?.state==='recording')rec.stop();stream?.getTracks().forEach(t=>t.stop());ac?.close();lock(false);$('stop').hidden=true}
 })
}
function loaded(v){return new Promise((ok,bad)=>{v.onloadeddata=ok;v.onerror=bad})}
