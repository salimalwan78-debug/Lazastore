// Set to the store's verified international WhatsApp number (digits only).
const phone=''
let products=[
 ['حقيبة شانيل 25',14000,0,111,'رائج','model','wine','colors'],
 ['شانيل ميني كيلي',8500,0,112,'الأكثر مبيعاً'],
 ['شانيل كلاسيك روغان',15000,1,113,'رائج'],
 ['شانيل كلاسيك',15000,1,114],
 ['سيلين رويال',15000,1,115],
 ['تودوس مات',10500,0,116],
 ['هيرميس كيلي 21 سم',11500,1,2605,'','k4','k3','k2','k1','k0','kelly'],
 ['حقيبة كلوي توت',13500,1,118,'كمية محدودة'],
 ['حقيبة بولين صغيرة',7000,2,119],
 ['حقيبة هيكسيس',7000,0,120]
]
let countries=['🇹🇷 تركيا','🇨🇳 الصين','🇮🇷 إيران'],all=products.map((_,i)=>i)
const icons=[
 'M3 10L12 3 21 10V19Q21 21 19 21H5Q3 21 3 19Z M12 17V14',
 'M18 10A8 8 0 1 1 2 10A8 8 0 1 1 18 10M16 16L22 22',
 'M4 22V3H20V22L16 19 12 22 8 19Z M8 8H16M8 12H14',
 'M17 7A5 5 0 1 1 7 7A5 5 0 1 1 17 7M3 22Q3 15 12 15T21 22',
 'M5 10Q5 3 12 3T19 10V14L21 17H3L5 14Z M10 20Q12 23 14 20',
 'M3 21L5 16A9 9 0 1 1 9 20Z M9 8Q8 14 16 16L17 14 14 13 13 14 10 11 11 10Z',
 'M3 7H8M12 7H21M3 17H13M17 17H21M8 5H12V9H8ZM13 15H17V19H13Z',
 'M5 10V21H19V10 M12 14V2L8 6M12 2L16 6'
]
const icon=i=>'<svg viewBox="0 0 24 24"><path d="'+icons[i]+'"/></svg>'
const $=s=>document.querySelector(s),main=$('main'),nav=$('nav'),modal=$('aside')
const money=n=>n.toLocaleString('en-US')+' د.ع'
const img=(n,cls='',click='')=>`<img class="${cls}" src="${typeof cloudImage==='function'?cloudImage(n):n+'.jpg'}" onclick="${click}" alt="">`
const btn=(label,click,cls='')=>`<button class="${cls}" onclick="${click}">${label}</button>`
let page=0,id=0,pos=0,country=-1,sort=0,query='',slide=0,stack=[],photos=[],fav=JSON.parse(localStorage.fav||'[]')
document.body.classList.toggle('light',localStorage.theme==='light')
let recent=[]
function support(){location.href='https://github.com/salimalwan78-debug/Lazastore/issues'}
function go(p,n=0){
 if(p===4&&!all.includes(n))return;
 if(p===4)recent=[n,...recent.filter(i=>i!==n)]
 stack.push({page,id,pos,y:scrollY})
 page=p;id=n;pos=0;render();scrollTo(0,0)
}
function tab(p){
 stack=[];country=-1;query='';page=p;render();scrollTo(0,0)
}
function closeModal(){modal.hidden=true;modal.innerHTML=''}
function backPage(){
 if(page===9&&typeof adminReturn!=='undefined')adminReturn=false;
 if(!modal.hidden){closeModal();if(typeof cloudActive!=='undefined'&&cloudActive&&page<2)render();return true}
 if(stack.length){
 let prev=stack.pop();page=prev.page;id=prev.id;pos=prev.pos;render();scrollTo(0,prev.y);return true
 }
 if(page){tab(0);return true}
 return false
}
function intro(){
 modal.hidden=false
 modal.innerHTML=`<div class="popup">${btn('×','closeModal()','round close')}${img('intro')}<strong>Lazastore</strong>${btn('عرض الحقيبة　←','closeModal();go(4,6)','cta wide')}</div>`
}
function contact(n){
 const txt='مرحباً Lazastore، '+(n==null?'أود الاستفسار عن المنتجات':'أود طلب '+products[n][0]+' #'+products[n][3]+' بسعر '+money(products[n][1]))
 location.href='https://wa.me/'+phone+'?text='+encodeURIComponent(txt)
}
function heart(i){return fav.includes(i)?'♥':'♡'}
function toggle(i){
 fav=fav.includes(i)?fav.filter(x=>x!==i):fav.concat(i)
 localStorage.fav=JSON.stringify(fav)
 if(page===6)render()
 document.querySelectorAll('.f'+i).forEach(b=>b.textContent=heart(i))
}
function cards(ids,grid=false){
 return '<div class="'+(grid?'grid':'strip')+'">'+ids.filter(i=>all.includes(i)).map(i=>{
 let [name,price,c,,tag]=products[i]
 return `<article onclick="go(4,${i})">${img(i)}${tag?'<span class="tag">'+tag+'</span>':''}
 ${grid?btn(heart(i),'event.stopPropagation();toggle('+i+')','heart f'+i):''}
 <small class="brand">Lazastore ${countries[c].split(' ')[0]}</small><b>${name}</b><b>${money(price)}</b>${typeof adminEditButton==='function'?adminEditButton(i):''}</article>`
 }).join('')+'</div>'
}
function renderList(){
 const ids=all.filter(i=>(country<0||products[i][2]===country)&&products[i][0].includes(query.trim()))
 if(sort)ids.sort((a,b)=>sort*(products[a][1]-products[b][1]))
 $('#list').innerHTML=`<div class="tabs">${['الكل',...countries].map((v,i)=>btn(v,'country='+(i-1)+';renderList()',country===i-1?'selected':'')).join('')}</div>
 <div class="row"><h3>المعرض <small> · ${ids.length}</small></h3>${btn(['الترتيب المميز','الأقل سعراً','الأعلى سعراً'][sort===-1?2:sort]+' ↓','sort=sort===0?1:sort===1?-1:0;renderList()','pill')}</div>
 ${ids.length?cards(ids.slice(0,2),true):'لا توجد نتائج'}

 ${cards(ids.slice(2),true)}`
}
function hero(){
 const items=typeof featuredIds==='function'?featuredIds():[0,1,6];
 if(!items.length){$('.hero').innerHTML='لا توجد منتجات متاحة';$('.hero').onclick=null;return}
 const i=items[slide%items.length]
 $('.hero').innerHTML=img(typeof cloudHero==='function'?cloudHero(i,slide):slide?i:'banner')+(slide||typeof cloudActive!=='undefined'&&cloudActive?'':'<strong>Lazastore</strong><img class="edge" src="edge.jpg">')+
 `<div class="row"><b>${products[i][0]}<br>${money(products[i][1])}</b><span class="round">←</span></div><div class="dots">${[0,1,2].map(x=>slide===x?'━':'•').join('')}</div>`
 $('.hero').onclick=()=>go(4,i)
}

function catalog(){
 main.innerHTML=`<header class="${page?'':'float'}"><div class="search">${icon(1)}<input placeholder="عن ماذا تبحث؟" oninput="query=this.value;renderList()">${btn(icon(6),"document.getElementById('list').scrollIntoView()")}</div>
 ${btn(icon(4)+(localStorage.read?'':'<sup>2</sup>'),'go(5)','round')}${btn(icon(5),'contact()','round green')}</header>
 ${page?'':`<div class="hero"></div><div class="row"><h3>وصل حديثاً</h3>${btn('عرض الكل ←','tab(1)','pill')}</div>${cards(all.slice(0,5))}
 <div class="row"><h3>اختيارات المتجر</h3>${btn('عرض الكل ←','tab(1)','pill')}</div>${cards(typeof featuredIds==='function'?featuredIds():[8])}
 <h3>المنتجات الرائجة</h3>${cards(typeof popularIds==='function'?popularIds():[0,6,7,2])}
 <div class="strip">${(typeof storyIds==='function'?storyIds():['story','red','grey']).map(n=>img(n,'story',"zoom('"+n+"')")).join('')}</div>`}
 <section id="list" style="scroll-margin-top:calc(64px + var(--top))"></section>`
 $('input').value=query
 if(!page){hero();$('input').onfocus=()=>{tab(1);$('input').focus()}}
 renderList()
}
setInterval(()=>{if(!page&&modal.hidden&&scrollY<100){slide=(slide+1)%3;hero()}},4500)
function zoom(n){
 modal.hidden=false
 modal.innerHTML=btn('×','closeModal()','close round')+img(n,'','closeModal()')
 $('aside img').style='max-height:90vh;object-fit:contain'
 if(page===4&&n===photos[pos])swipe($('aside img'),d=>{change(pos+d);zoom(photos[pos])})
}
function swipe(el,cb){
 let x
 el.ontouchstart=e=>x=e.touches[0].clientX
 el.ontouchend=e=>{let dx=e.changedTouches[0].clientX-x;if(Math.abs(dx)>45)cb(Math.sign(dx))}
}
function change(n){
 pos=(n+photos.length)%photos.length
 $('.photo').innerHTML=img(photos[pos],'','zoom(photos[pos])')+`<span class="count" dir="ltr">${pos+1}/${photos.length}</span>`
 $('.thumbs').innerHTML=photos.map((p,i)=>img(p,'thumb '+(pos===i?'chosen':''),'change('+i+')')).join('')
 swipe($('.photo'),d=>change(pos+d))
}
function detail(){
 const [name,price,c,code,,...extra]=products[id]
 photos=[id,...extra]
 const desc=(typeof cloudDescription==='function'&&cloudDescription(id))||(id===0?'تأتي بواجهة مبطنة بنقشة ماسية، مع سلسلتين ذهبيتين وإغلاق كبس وحلية متدلية على الجانب.':id===6?'حقيبة صغيرة بمقبض علوي وقفل دوّار ذهبي وحزام مخطط قابل للفصل. الأبعاد 21 × 15 × 7 سم.':'تواصل معنا لمعرفة الألوان المتاحة والمقاسات قبل الطلب.')
 main.innerHTML=`<header class="float">${btn('❯','backPage()','round')}<span style="flex:1"></span>${btn(icon(7),'share()','round')}${btn('⤢','zoom(photos[pos])','round')}</header>
 <div class="photo"></div><div class="strip thumbs" style="margin-top:14px"></div>
 <section class="box">${typeof adminEditButton==='function'?adminEditButton(id,'cta wide'):''}<div class="row brand">Lazastore ── <span>#${code}</span></div>
 <div class="row"><h2>${name}</h2>${btn(heart(id),'toggle('+id+')','round f'+id)}</div>
 <span class="pill">صنع في ${countries[c]}</span><hr style="border:1px solid var(--line);margin:16px 0">
 <small>سعر الجملة</small><h2 style="font-size:23px;margin:0">${money(price)}</h2>
 <div class="row box"><b>سعر الدزن<br><small>12 قطعة</small></b><b>${money(price*12)}</b></div></section>
 ${extra.length?'<section class="box"><h3>نظرة عن قرب</h3><div class="tabs">'+btn('الألوان','change(photos.length-1);zoom(photos[pos])','selected')+btn('التفاصيل','zoom(photos[0])')+'</div>'+img(extra[extra.length-1],'','zoom(photos[photos.length-1])')+'</section>':''}
 <section class="box"><b>الوصف</b><p>${name} · ${desc}</p><details><summary>اقرأ المزيد</summary>سعر القطعة ${money(price)}. للاستفسار عن التوافر اذكر رقم المنتج #${code}.</details></section>
 <h3>قد يعجبك أيضاً</h3>${cards(all.filter(i=>i!==id))}
 <footer><b><small>سعر الجملة</small><br>${money(price)}</b>${btn(icon(5)+' مشاركة الطلب','contact('+id+')','buy')}</footer>`
 change(pos)
}
function share(){if(!all.includes(id))return;const name=typeof cloudRows!=='undefined'?cloudRows[id].name:products[id][0];location.href='share://item?text='+encodeURIComponent('Lazastore · '+name+' #'+products[id][3]+' · '+money(products[id][1]))}
function render(){
 closeModal()
 nav.hidden=page===4||page===9
 nav.innerHTML=['الرئيسية','بحث','شاهدت مؤخرًا','حسابي'].map((s,i)=>btn(icon(i)+s,'tab('+i+')',i===page?'active':'')).join('')
 if(page<2)return catalog()
 if(page===4){if(all.includes(id))return detail();page=0;return render()}
 if(page===9&&typeof adminPage==='function'){adminPage();if(token&&!busy&&!restoring&&!adminReturn)refreshAdmin();return}
 main.innerHTML='<header><h2>'+['','','شاهدت مؤخرًا','حسابي','','الإشعارات','المفضلة','سياسة الخصوصية','عن Lazastore'][page]+'</h2>'+(page>4?btn('❮','backPage()','round'):'')+'</header>'
 if(page===2)main.innerHTML+=recent.some(i=>all.includes(i))?cards(recent,true):'<div class="box">ستجد هنا آخر المنتجات التي شاهدتها خلال هذه الجلسة.</div>'
 if(page===3)main.innerHTML+='<small>التسوق</small><div class="box">'+btn('♡　 المفضلة','go(6)','line')+'</div><small>التفضيلات</small><div class="box">اللغة　 العربية'+btn('☾　 المظهر　 '+(document.body.classList.contains('light')?'فاتح':'داكن'),'theme()','line')+btn('☆　 التعريف بالتطبيق','intro()','line')+'</div><small>المساعدة</small><div class="box">'+btn('عن Lazastore','go(8)','line')+btn(icon(5)+' واتساب','contact()','line')+'</div>'+btn('سياسة الخصوصية','go(7)','cta wide')+'<center><h3>Lazastore</h3>v1.14</center>'+btn('إدارة المتجر','go(9)','cta wide')+'<div id="syncstatus"></div>'
 if(page===5){localStorage.read=1;main.innerHTML+='<small>منتجات مختارة</small>'+all.slice(0,2).map(i=>'<div class="box" onclick="go(4,'+i+')"><b>صباح الخير لرجال وسيدات الأعمال ☀️</b><p>اكتشفوا أحدث الموديلات من Lazastore · '+products[i][0]+'</p></div>').join('')}
 if(page===6)main.innerHTML+=fav.some(i=>all.includes(i))?cards(fav,true):'لم تحفظ أي منتج بعد'
 if(page===7)main.innerHTML+='<section class="box"><h3>خصوصية Lazastore</h3><p>يجلب التطبيق بيانات المنتجات والصور من خدمة سحابية. يتطلب حساب المدير فقط تسجيل الدخول، وتحفظ جلسة المدير مشفرة على الجهاز حتى تسجيل الخروج أو إبطالها. لا يستخدم التطبيق إعلانات أو أدوات تتبّع. تبقى المفضلة والمظهر وحالة الإشعارات على جهازك حتى مسح بيانات التطبيق. يزول سجل المشاهدة عند إعادة تحميل التطبيق.</p><p>عند اختيار واتساب أو المشاركة تنتقل تفاصيل المنتج إلى التطبيق الخارجي الذي تختاره وتخضع لسياسة خصوصيته. اختر المستلم قبل إرسال رسالتك.</p><p>للاستفسار عن الخصوصية استخدم رابط الدعم أدناه دون نشر معلوماتك الشخصية.</p></section>'+btn('دعم Lazastore','support()','cta wide')
 if(page===8)main.innerHTML+='<div class="box">Lazastore لتصفح حقائب الجملة ومقارنة الأسعار والطلب عبر واتساب. الأسعار استرشادية. اختر مستلم الطلب في واتساب وتحقق من التوفر والسعر معه قبل الشراء.</div>'
}
function theme(){localStorage.theme=document.body.classList.toggle('light')?'light':'dark';render()}
render()
