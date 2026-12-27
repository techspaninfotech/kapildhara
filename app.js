const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)]
const b=document.body,key=b.dataset.page,store=localStorage
const click=(id,f)=>{const el=$('#'+id);if(el)el.onclick=f}
const cycle=(list,x)=>list[(list.indexOf(x)+1)%list.length]
b.dataset.mode=store.mode||'light'
click('mode',()=>b.dataset.mode=store.mode=cycle(['light','sepia','dark'],b.dataset.mode))
click('menu',()=>$('#drawer').showModal())
all('dialog').forEach(d=>{
 d.querySelector('.close').onclick=()=>d.close()
 d.onclick=e=>{if(e.target===d && !d.matches(':hover'))d.close()
 if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}}
})
all('a[href="'+key+'.html"]').forEach(a=>a.setAttribute('aria-current','page'))
const update=()=>{$('progress').value=scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)}
addEventListener('scroll',update)
let saved=JSON.parse(store.saved||'[]')
if($('#resume')&&store.last&&/^p\d+$/.test(store.last)){
 $('#resume').href=store.last+'.html';$('#resume').textContent='पुढे वाचा →'
}
if($('#order')){
 const rows=all('.row'),search=$('input[type=search]')
 function filter(){
  const q=search.value.toLowerCase().normalize().trim()
  let count=0
  const sorted=$('#order').selectedIndex?[...rows].sort((a,c)=>a.dataset.title.localeCompare(c.dataset.title,'mr')):rows
  for(const a of sorted){
   a.hidden=(key==='saved'&&!saved.includes(a.getAttribute('href').split('.')[0]))||!(a.textContent+' '+a.dataset.search).toLowerCase().normalize().replace(/\s+/g,' ').includes(q.replace(/\s+/g,' '))
   if(!a.hidden)count++
   $('.list').append(a)
  }
  $('[role=status]').textContent=count?count.toLocaleString('mr')+' कविता':'कविता सापडली नाही'
 }
 search.oninput=$('#order').onchange=filter;filter()
}
if($('#mark')){
 store.last=key
 const show=()=>$('#mark').textContent=saved.includes(key)?'♥ जतन केले':'♡ जतन'
 click('mark',()=>{saved=saved.includes(key)?saved.filter(s=>s!==key):[...saved,key];store.saved=JSON.stringify(saved);show()});show()
}
click('focus',()=>b.classList.toggle('focus'))
click('full',async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
 catch{b.classList.toggle('focus')}
})
addEventListener('keydown',e=>{if(e.key==='Escape')b.classList.remove('focus')})
function zoom(delta){
 const z=Math.min(3,Math.max(.7,Math.round((Number(store.zoom||1)+delta)*10)/10))
 store.zoom=z;b.style.setProperty('--zoom',z)
}
zoom(0);click('minus',()=>zoom(-.2));click('plus',()=>zoom(.2))
function spacing(){
 b.style.setProperty('--spacing',1.75+Number(store.gap||0)/25)
}
spacing()
click('gap',()=>{store.gap=cycle([0,12,24],Number(store.gap||0));spacing()})
if($('#num')){
 const n=$('#num')
 function turn(i){
  n.selectedIndex=Math.max(0,Math.min(n.length-1,i))
  all('article').forEach(a=>a.hidden=a.id!==n.value)
  store.last=n.value
  $('#back').disabled=!n.selectedIndex
  $('#forward').disabled=n.selectedIndex===n.length-1
  history.replaceState(null,'','#'+n.value)
  scrollTo(0,0)
 }
 n.onchange=()=>turn(n.selectedIndex)
 click('forward',()=>turn(n.selectedIndex+1))
 click('back',()=>turn(n.selectedIndex-1))
 turn([...n.options].findIndex(option=>option.value===location.hash.slice(1)))
}
if($('#grid')){
 const data=JSON.parse($('#images').textContent),light=$('#light'),filter=$('#filter')
 let list=[],current
 function view(i){
  current=list[(i+list.length)%list.length]
  $('#photo').src=current.src;$('#photo').alt=current.caption
  $('#caption').textContent=[current.caption,current.date,current.location].filter(Boolean).join(' · ')
  if(!light.open)light.showModal()
 }
 function draw(){
  list=data.filter(g=>!filter.value||filter.value===g.category).sort((a,c)=>(a.date||'').localeCompare(c.date||''))
  $('#grid').replaceChildren()
  list.forEach((g,i)=>{
   const btn=document.createElement('button'),im=new Image()
   im.loading='lazy';im.alt=g.caption;im.src=g.src;btn.append(im,g.caption);btn.onclick=()=>view(i);$('#grid').append(btn)
  })
 }
 filter.onchange=draw;draw()
 const move=d=>view(list.indexOf(current)+d)
 click('prev',()=>move(-1));click('next',()=>move(1))
 let start
 light.ontouchstart=e=>start=e.touches[0].clientX
 light.ontouchend=e=>{const x=start-e.changedTouches[0].clientX;if(Math.abs(x)>50)move(Math.sign(x))}
 light.onkeydown=e=>{if(e.key==='ArrowLeft')move(-1);if(e.key==='ArrowRight')move(1)}
 if(data[Number(location.hash.slice(1))-1])view(list.indexOf(data[Number(location.hash.slice(1))-1]))
 light.onclose=()=>history.replaceState(null,'',location.pathname)
 light.querySelector('.share').onclick=()=>share(new URL('gallery.html#'+(data.indexOf(current)+1),location.href).href)
}
function share(url){
 $('#address').value=url;$('#wa').href='https://wa.me/?text='+encodeURIComponent(url);$('#fb').href='https://www.facebook.com/sharer/sharer.php?u='+encodeURIComponent(url)
 $('#native').hidden=!navigator.share;$('#copy').textContent='दुवा प्रत करा'
 click('native',()=>navigator.share({url,title:document.title}).catch(()=>{}))
 click('copy',async()=>{try{await navigator.clipboard.writeText(url);$('#copy').textContent='प्रत केली'}catch{$('#address').select()}})
 $('#send').showModal()
}
all('.share').forEach(btn=>btn.onclick??=()=>share(location.href))
function setupRecording(){
 const verse=$(key==='reader'?'#p71 .verse':'article .verse')
 if(!verse || !['p71','reader'].includes(key))return
 const panel=document.createElement('div')
 panel.className='recording'
 panel.innerHTML='<div>ध्वनिमुद्रण · नितीनकुमार चव्हाण</div><audio controls preload="none" aria-label="सदगुरुची आठवण" src="assets/audio/sadguru.mp3"></audio><button hidden>▶ कविता ऐका</button><div role="status"></div>'
 verse.before(panel)
 const audio=panel.querySelector('audio'),start=panel.querySelector('button')
 const active=()=>!verse.closest('article').hidden
 function play(){
  audio.play().catch(error=>{
   if(active() && error.name!=='AbortError')start.hidden=false
  })
 }
 function stop(){
  audio.pause()
  audio.currentTime=0
 }
 start.onclick=play
 audio.onplay=()=>{start.hidden=true}
 audio.onerror=()=>{panel.lastChild.textContent='ऑडिओ सुरू झाला नाही. कृपया पुन्हा प्रयत्न करा.'}
 if(key==='reader')new MutationObserver(()=>active()?play():stop()).observe(verse.closest('article'),{attributes:true,attributeFilter:['hidden']})
 if(active())play()
 addEventListener('pagehide',stop)
 addEventListener('pageshow',e=>{if(e.persisted&&active())play()})
}
setupRecording()
