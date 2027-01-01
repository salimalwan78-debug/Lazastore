// Cloud catalog uses stable numeric slots; removed slots are never reused.
const cfg=window.LAZA_CONFIG||{};
const cloudReady=/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(cfg.url||'')&&!!cfg.key&&!cfg.key.startsWith('sb_secret_');
const base=cloudReady?cfg.url.replace(/\/$/,''):'';
const fallback=products.map((p,i)=>({name:p[0],price:p[1],country:p[2],code:p[3],tag:p[4]||'',images:[String(i),...p.slice(5)],description:'',visible:true,featured:[0,1,6].includes(i),order:i}));
let draftRevision=-1, cloudActive=false, cloudRows=fallback, cloudRevision=-1, cloudStories=['story','red','grey'], cloudCountries=countries.slice(), cloudPhone=phone, token='', busy=false, syncBusy=false, syncState='', editIndex=-1;
const esc=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const validImage=v=>typeof v==='string'&&(/^[a-zA-Z0-9_-]+$/.test(v)||(cloudReady&&v.startsWith(base+'/storage/v1/object/public/catalog-images/')&&/^[a-zA-Z0-9_./:-]+$/.test(v)));
function cloudImage(n){
 let v=typeof n==='number'?(cloudRows[n]?.images?.[0]||String(n)):String(n);
 if(v.startsWith('storyslot-'))v=cloudStories[Number(v.slice(10))]||'story';
 if(!validImage(v))v='banner';
 return esc(v.startsWith('https://')?v:v+'.jpg');
}
function cloudDescription(i){return esc(cloudRows[i]?.description||'')}
function featuredIds(){return all.filter(i=>cloudRows[i].featured).slice(0,10).concat(all).filter((v,i,a)=>a.indexOf(v)===i).slice(0,3)}
function popularIds(){return all.filter(i=>cloudRows[i].tag).slice(0,8)}
function storyIds(){return cloudStories.map((_,i)=>'storyslot-'+i)}
function cloudHero(i,s){return cloudActive?i:s?i:'banner'}
function validateCatalog(c){
 if(!c||!Array.isArray(c.products)||!Array.isArray(c.countries)||!c.countries.length||c.countries.length>50||c.products.length>5000)throw Error('بيانات الكتالوج غير صالحة');
 if(!c.countries.every(x=>typeof x==='string'&&x.trim()&&x.length<=80))throw Error('أقسام غير صالحة');
 for(const p of c.products)if(p!==null&&(!p||typeof p.name!=='string'||!p.name.trim()||p.name.length>200||!Number.isSafeInteger(p.price)||p.price<0||!Number.isSafeInteger(p.code)||p.code<0||!Number.isInteger(p.country)||p.country<0||p.country>=c.countries.length||!Array.isArray(p.images)||!p.images.length||p.images.length>12||!p.images.every(validImage)||typeof p.visible!=='boolean'||typeof p.featured!=='boolean'||!Number.isFinite(p.order)))throw Error('منتج غير صالح');
 if(!Array.isArray(c.stories)||c.stories.length>12||!c.stories.every(validImage))throw Error('صور الإعلانات غير صالحة');
 return c;
}
function snapshot(){return {products:cloudRows,countries:cloudCountries,stories:cloudStories,phone:cloudPhone}}
function applyCatalog(c,rev){
 validateCatalog(c);cloudRows=c.products;cloudCountries=c.countries;cloudStories=c.stories;cloudPhone=/^\d{7,15}$/.test(c.phone||'')?c.phone:'';cloudRevision=rev;cloudActive=true;
 countries=cloudCountries.map(esc);
 products=cloudRows.map(p=>p?[esc(p.name),p.price,p.country,p.code,esc(p.tag||''),...p.images.slice(1)]:null);
 all=cloudRows.map((p,i)=>p&&p.visible?i:-1).filter(i=>i>=0).sort((a,b)=>cloudRows[a].order-cloudRows[b].order||a-b);
 if(country>=countries.length)country=-1;
 if(page===4&&!all.includes(id)){page=0;stack=[]}
 if(page!==9&&modal.hidden&&!(page<2&&document.activeElement?.tagName==='INPUT'))render();
}
async function api(path,{method='GET',body,auth=false,headers={}}={}){
 if(!cloudReady)throw Error('لم يتم ربط الخدمة السحابية بعد');
 const r=await fetch(base+path,{method,headers:{apikey:cfg.key,...(auth?{Authorization:'Bearer '+token}:{}),...headers},body,cache:'no-store'});
 if(!r.ok)throw Error('تعذر تنفيذ الطلب ('+r.status+')');
 return r.status===204?null:r.json();
}
function showStatus(){const el=document.getElementById('syncstatus');if(el)el.textContent=syncState}
async function syncCatalog(){
 if(!cloudReady||syncBusy||busy||(page===9&&token))return;
 syncBusy=true;
 try{
  const rows=await api('/rest/v1/catalog?id=eq.1&select=data,revision');
  if(rows.length!==1)throw Error('لم تتم تهيئة الكتالوج');
  if(rows[0].revision!==cloudRevision){
   applyCatalog(rows[0].data,rows[0].revision);
   try{localStorage.setItem('lazaCatalog',JSON.stringify(rows[0]))}catch(_){}
  }
  syncState='الكتالوج متزامن';
 }catch(e){syncState='تعذر الاتصال؛ تُعرض آخر بيانات متاحة'}
 finally{syncBusy=false;showStatus()}
}
const originalContact=contact;
contact=function(n){
 const txt='مرحباً Lazastore، '+(n==null?'أود الاستفسار عن المنتجات':'أود طلب '+cloudRows[n].name+' #'+cloudRows[n].code+' بسعر '+money(cloudRows[n].price));
 location.href='https://wa.me/'+cloudPhone+'?text='+encodeURIComponent(txt)
};
function adminNotice(msg){const e=document.getElementById('adminmsg');if(e)e.textContent=msg}
async function adminLogin(){
 const email=document.getElementById('adminemail').value.trim(),password=document.getElementById('adminpass').value;
 if(!email||!password)return adminNotice('أدخل البريد وكلمة المرور');
 if(busy)return;busy=true;
 try{
  const result=await api('/auth/v1/token?grant_type=password',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password})});
  token=result.access_token;
  const allowed=await api('/rest/v1/rpc/is_catalog_admin',{method:'POST',auth:true,headers:{'Content-Type':'application/json'},body:'{}'});
  if(allowed!==true)throw Error('الحساب لا يملك صلاحية الإدارة');
  const rows=await api('/rest/v1/catalog?id=eq.1&select=data,revision');
  if(rows.length!==1)throw Error('لم تتم تهيئة الكتالوج');
  applyCatalog(rows[0].data,rows[0].revision);
  editIndex=-1;adminPage();
 }catch(e){token='';adminNotice('فشل تسجيل الدخول أو لا توجد صلاحية إدارة')}
 finally{busy=false;syncCatalog()}
}
function adminLogout(){token='';editIndex=-1;adminPage()}
function adminPage(){
 main.innerHTML='<header><h2>إدارة Lazastore</h2>'+btn('رجوع','backPage()','pill')+'</header><div class="box"><p id="adminmsg" role="status"></p></div>';
 if(!cloudReady){adminNotice('يلزم إعداد Supabase في الإصدار قبل استخدام الإدارة.');return}
 if(!token){
  main.innerHTML+='<section class="box adminform"><label>البريد الإلكتروني<input id="adminemail" type="email" autocomplete="username"></label><label>كلمة المرور<input id="adminpass" type="password" autocomplete="current-password"></label>'+btn('دخول المدير','adminLogin()','cta wide')+'</section>';return
 }
 main.innerHTML+='<div class="box">'+btn('تسجيل الخروج','adminLogout()','pill')+btn('إضافة منتج','editProduct(-1)','cta wide')+btn('الأقسام والإعلانات ورقم واتساب','editSettings()','line')+'</div><section id="admineditor"></section><section class="box"><h3>المنتجات</h3>'+cloudRows.map((p,i)=>p?'<div class="row"><b>'+esc(p.name)+' · '+money(p.price)+(p.visible?'':' (مخفي)')+'</b>'+btn('تعديل','editProduct('+i+')','pill')+'</div>':'').join('')+'</section>';
 if(cloudRevision<0)adminNotice('اتصل بالخدمة وتحقق من تشغيل ملف SQL قبل النشر.');
}
function editProduct(i){
 if(busy)return;editIndex=i;draftRevision=cloudRevision;
 const p=i<0?{name:'',price:0,code:0,country:0,tag:'',description:'',visible:true,featured:false,order:cloudRows.length,images:[]}:cloudRows[i];
 if(!p)return;
 document.getElementById('admineditor').innerHTML='<section class="box adminform"><h3>'+(i<0?'منتج جديد':'تعديل المنتج')+'</h3>'+[['name','الاسم'],['price','السعر'],['code','رقم المنتج'],['tag','وسم العرض أو التخفيض'],['description','الوصف'],['order','ترتيب الظهور']].map(([k,l])=>'<label>'+l+'<input id="p_'+k+'" '+(['price','code','order'].includes(k)?'type="number" min="0" step="1"':'type="text"')+' value="'+esc(p[k]??'')+'"></label>').join('')+
 '<label>القسم / بلد المنشأ<select id="p_country">'+cloudCountries.map((c,n)=>'<option value="'+n+'" '+(p.country===n?'selected':'')+'>'+esc(c)+'</option>').join('')+'</select></label><label><input id="p_visible" type="checkbox" '+(p.visible?'checked':'')+'> ظاهر للعملاء</label><label><input id="p_featured" type="checkbox" '+(p.featured?'checked':'')+'> منتج مميز</label><label>الصور الحالية (صورة بكل سطر، الأولى رئيسية)<textarea id="p_images">'+esc(p.images.join('\n'))+'</textarea></label><label>رفع صور جديدة<input id="p_files" type="file" accept="image/jpeg,image/png,image/webp" multiple></label>'+btn('حفظ ونشر','saveProduct()','cta wide')+(i>=0?btn('حذف المنتج','removeProduct()','line'):'')+'</section>';
 document.getElementById('admineditor').scrollIntoView();
}
async function uploadImages(files){
 const urls=[];
 for(const file of files){
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>12*1024*1024)throw Error('اختر صورة JPG أو PNG أو WebP بحجم أقل من 12 ميغابايت');
  const bitmap=await new Promise((resolve,reject)=>{const im=new Image();const u=URL.createObjectURL(file);im.onload=()=>{URL.revokeObjectURL(u);resolve(im)};im.onerror=()=>{URL.revokeObjectURL(u);reject(Error('صورة تالفة'))};im.src=u});
  const scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',0.82));if(!blob)throw Error('تعذر ضغط الصورة');
  const key=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')+'.jpg';
  await api('/storage/v1/object/catalog-images/'+key,{method:'POST',auth:true,headers:{'Content-Type':'image/jpeg','x-upsert':'false'},body:blob});
  urls.push(base+'/storage/v1/object/public/catalog-images/'+key);
 }
 return urls
}
async function publish(c){
 if(cloudRevision<0||draftRevision!==cloudRevision)throw Error('تغير الكتالوج؛ أعد تسجيل الدخول وحاول مجدداً');
 validateCatalog(c);
 const rows=await api('/rest/v1/catalog?id=eq.1&revision=eq.'+cloudRevision,{method:'PATCH',auth:true,headers:{'Content-Type':'application/json',Prefer:'return=representation'},body:JSON.stringify({data:c,revision:cloudRevision+1})});
 if(rows.length!==1){token='';adminPage();throw Error('تم تعديل الكتالوج من جهاز آخر؛ أعد تسجيل الدخول وحاول مجدداً');}
 applyCatalog(rows[0].data,rows[0].revision);
 try{localStorage.setItem('lazaCatalog',JSON.stringify(rows[0]))}catch(_){}
}
async function saveProduct(){
 if(busy)return;busy=true;
 try{
  const value=k=>document.getElementById('p_'+k).value;
  const p={name:value('name').trim(),price:Number(value('price')),code:Number(value('code')),country:Number(value('country')),tag:value('tag').trim(),description:value('description').trim(),order:Number(value('order')),visible:document.getElementById('p_visible').checked,featured:document.getElementById('p_featured').checked,images:value('images').split('\n').map(s=>s.trim()).filter(Boolean)};
  if(!p.name||!value('price').trim()||!value('code').trim()||!Number.isSafeInteger(p.price)||p.price<0||!Number.isSafeInteger(p.code)||p.code<0||!Number.isSafeInteger(p.order)||p.order<0||!p.images.every(validImage))throw Error('تحقق من بيانات المنتج');
  if(cloudRows.some((x,i)=>x&&i!==editIndex&&x.code===p.code))throw Error('رقم المنتج مستخدم سابقاً');
  const files=Array.from(document.getElementById('p_files').files);
  if(p.images.length+files.length>12||!p.images.length&&!files.length)throw Error('أضف من صورة واحدة إلى 12 صورة');
  adminNotice('جارٍ رفع الصور وحفظ المنتج...');
  p.images.push(...await uploadImages(files));
  const c=JSON.parse(JSON.stringify(snapshot()));if(editIndex<0)c.products.push(p);else c.products[editIndex]=p;
  await publish(c);editIndex=-1;adminPage();adminNotice('تم نشر المنتج');
 }catch(e){adminNotice(e.message)}
 finally{busy=false;syncCatalog()}
}
async function removeProduct(){
 if(busy||editIndex<0||!confirm('هل تريد حذف المنتج من الكتالوج؟'))return;busy=true;
 try{const c=JSON.parse(JSON.stringify(snapshot()));c.products[editIndex]=null;await publish(c);editIndex=-1;adminPage();adminNotice('تم حذف المنتج')}catch(e){adminNotice(e.message)}finally{busy=false;syncCatalog()}
}
function editSettings(){
 if(busy)return;draftRevision=cloudRevision;
 document.getElementById('admineditor').innerHTML='<section class="box adminform"><h3>الأقسام والإعلانات</h3><label>أسماء الأقسام (حافظ على ترتيب الأقسام الحالية؛ أضف في النهاية)<textarea id="s_countries">'+esc(cloudCountries.join('\n'))+'</textarea></label><label>صور الإعلانات الحالية<textarea id="s_stories">'+esc(cloudStories.join('\n'))+'</textarea></label><label>رفع صور الإعلانات<input id="s_files" type="file" accept="image/jpeg,image/png,image/webp" multiple></label><label>رقم واتساب الدولي بالأرقام فقط<input id="s_phone" value="'+esc(cloudPhone)+'" inputmode="numeric"></label>'+btn('حفظ ونشر','saveSettings()','cta wide')+'</section>';
}
async function saveSettings(){
 if(busy)return;busy=true;
 try{const c=JSON.parse(JSON.stringify(snapshot()));c.countries=document.getElementById('s_countries').value.split('\n').map(s=>s.trim()).filter(Boolean);if(c.countries.length<cloudCountries.length)throw Error('لا تحذف أقساماً مرتبطة بالمنتجات؛ أعد تسميتها بدلاً من ذلك');c.stories=document.getElementById('s_stories').value.split('\n').map(s=>s.trim()).filter(Boolean);c.phone=document.getElementById('s_phone').value.trim();if(c.phone&&!/^\d{7,15}$/.test(c.phone))throw Error('رقم واتساب غير صحيح');const files=Array.from(document.getElementById('s_files').files);if(!c.stories.every(validImage)||c.stories.length+files.length>12)throw Error('تحقق من صور الإعلانات');c.stories.push(...await uploadImages(files));await publish(c);adminPage();adminNotice('تم نشر الإعدادات')}catch(e){adminNotice(e.message)}finally{busy=false;syncCatalog()}
}
if(cloudReady){
 try{const cached=JSON.parse(localStorage.getItem('lazaCatalog')||'null');if(cached)applyCatalog(cached.data,cached.revision)}catch(_){}
 syncCatalog();setInterval(()=>{if(!document.hidden)syncCatalog()},15000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncCatalog()});
 window.addEventListener('online',syncCatalog);
}else syncState='الكتالوج المحلي – الخدمة السحابية غير مهيأة';
