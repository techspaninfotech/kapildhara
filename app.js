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
   a.hidden=(key==='saved'&&!saved.includes(a.getAttribute('href').split('.')[0]))||!(a.textContent+' '+a.dataset.search).toLowerCase().normalize().includes(q)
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
// Widen only blank horizontal gutters between ink bands. Never resample letters.
function space(img){
 if(!img.naturalWidth)return
 const c=img.nextElementSibling?.tagName==='CANVAS'?img.nextElementSibling:document.createElement('canvas')
 img.after(c)
 const gap=Number(store.gap||0)
 c.hidden=false;img.hidden=true
 const w=c.width=img.naturalWidth,h=c.height=img.naturalHeight,x=c.getContext('2d',{willReadFrequently:true})
 x.drawImage(img,0,0)
 let pixels;try{pixels=x.getImageData(0,0,w,h).data}catch{img.hidden=false;c.hidden=true;return}
 const cuts=[0]
 let last=-1,first=h,left=w,right=0
 for(let y=0;y<h;y++){
  let j=y*w*4,end=j+w*4
  while(j<end&&pixels[j]>190)j+=4
  if(j<end){
   first=Math.min(first,y);left=Math.min(left,w-(end-j)/4)
   let k=end-4
   while(k>j&&pixels[k]>190)k-=4
   right=Math.max(right,w-(end-k)/4)
   if(last>=0&&y-last>5)cuts.push(Math.floor((last+y)/2));last=y}
 }
 // Trim outer whitespace only. Leave a margin and retain all printed matter.
 if(last<first){c.hidden=true;img.hidden=false;return}
 left=Math.max(0,left-36)
 cuts[0]=Math.max(0,first-36)
 cuts.push(Math.min(h,last+37))
 c.width=Math.min(w,right+37)-left
 c.height=cuts.at(-1)-cuts[0]+(cuts.length-2)*gap;x.fillStyle='white';x.fillRect(0,0,w,c.height)
 cuts.slice(1).forEach((y,i)=>x.drawImage(img,left,cuts[i],c.width,y-cuts[i],0,cuts[i]-cuts[0]+gap*i,c.width,y-cuts[i]))
 c.setAttribute('aria-label',img.alt)
}
function spacing(){
 b.style.setProperty('--spacing',1.7+Number(store.gap||0)/25)
 all('.scan').forEach(im=>{im.onload=()=>space(im);space(im)})
}
spacing();click('gap',()=>{store.gap=cycle([0,12,24],Number(store.gap||0));spacing()})
if($('#num')){
 const n=$('#num'),leaf=$('#leaf')
 function turn(i){n.selectedIndex=Math.max(0,Math.min(n.length-1,i));leaf.src=leaf.dataset.path+n.value+'.webp';$('#back').disabled=!n.selectedIndex;$('#forward').disabled=n.selectedIndex===n.length-1;$('.viewport').scrollLeft=0}
 n.onchange=()=>turn(n.selectedIndex);click('forward',()=>turn(n.selectedIndex+1));click('back',()=>turn(n.selectedIndex-1));turn(0)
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
