const cacheDB=new Promise((resolve,reject)=>{let t=indexedDB.open('gia-topzone-v3',1);t.onupgradeneeded=()=>t.result.createObjectStore('records');t.onsuccess=()=>resolve(t.result);t.onerror=()=>reject(t.error)})
async function persist(k,v){let db=await cacheDB;return new Promise((ok,no)=>{let tx=db.transaction('records','readwrite'),s=tx.objectStore('records'),q=v===undefined?s.get(k):s.put(v,k);tx.oncomplete=()=>ok(q.result);tx.onabort=()=>no(tx.error)})}
const pref=JSON.parse(localStorage.tzPrefs||'{"lists":[],"targets":{},"posts":[],"minute":0}'),save=()=>localStorage.tzPrefs=JSON.stringify(pref),day=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Ho_Chi_Minh'})
let archive=[],inventory=[],scope='all',activeStore='',oldIndex=1,interval,activeList=null,webCopy,activeSource=0
const labels=['Tất cả','Giá ERP','Đối chiếu TGDD','Giảm giá','Tăng giá','Đạt giá mục tiêu','Phiếu mua hàng','Còn hàng','Hết hàng','Đã lưu']
const navItems=['Phân tích','Lịch sử','Tồn kho','Tạo ảnh & bài đăng','Điều khiển']
const act=(label,fn)=>'<button onclick="'+fn+'">'+label+'</button>'
function openBox(title,body){$('modal').oninput=null;show(title,body)}
function plusInit(){
 $('nav').insertAdjacentHTML('beforeend','<button onclick="menu()">Tiện ích ▾</button>')
 $('stats').insertAdjacentHTML('afterend','<div class="row extras" id="extras">'+navItems.map((x,i)=>act(x,'action('+i+')')).join('')+'<select id="scope" aria-label="Lọc nâng cao">'+labels.map((s,i)=>'<option value="'+i+'">'+s+'</option>').join('')+'</select></div><div id="alertBar"></div>')
 $('scope').onchange=()=>{scope=+$('scope').value;if(scope===9&&activeList===null)lists();render()}
 document.addEventListener('keydown',e=>{if(e.ctrlKey&&e.key.toLowerCase()==='k'){e.preventDefault();menu()}})
}
function action(i){[analysisBox,historyBox,stockBox,studio,settings,lists,checks,posts,imports][i]()}
function menu(){openBox('Tiện ích · Ctrl K','<div class="grid">'+[...navItems,'Danh sách đã lưu','Kiểm tra dữ liệu','Kết quả đăng','Nhập Excel / CSV'].map((x,i)=>act(x,'action('+i+')')).join('')+'</div><p>Chọn bộ lọc nâng cao trên bảng giá để xem phiếu mua hàng, tăng giảm, ERP hoặc đối chiếu TGDD.</p>')}
function filterScope(i){scope=i;$('scope').value=i;$('modal').close();render()}
function selected(r){switch(scope){case 1:return r.p[3];case 2:return r.p[1]&&(r.p[3]||r.p[0]);case 3:return r.change<0;case 4:return r.change>0;case 5:return r.hit;case 6:return r.a.some(x=>/phiếu mua hàng|\bpmh\b/i.test(x.q));case 7:return r.qty>0;case 8:return r.qty<=0;case 9:return activeList?.has(r.c);default:return true}}
function annotate(){
 let qty=new Map()
 for(let x of inventory)if(!activeStore||activeStore===x.store)qty.set(x.c,(qty.get(x.c)||0)+x.qty)
 let last=archive[oldIndex]?.values||{},alerts=0
 for(let r of rows){
 r.qty=qty.get(r.c);let old=last[r.c]?.[activeSource],now=r.p[activeSource]
 r.change=old&&now?now-old:null;r.hit=!!(r.p[0]&&pref.targets[r.c]&&r.p[0]<=pref.targets[r.c])
 if(r.hit||fav.has(r.c)&&r.change<0)alerts++
 }
 $('alertBar').innerHTML=(alerts?'<div class="notice">Có '+alerts+' mã đạt giá mục tiêu hoặc giảm giá trong danh sách theo dõi. '+act('Xem cảnh báo','checks()')+'</div>':'')+(scope===9&&activeList?'<small>Đang lọc danh sách đã lưu</small>':'')
}
function extras(r){return (r.qty!=null?' · Tồn '+r.qty:'')+(r.change?' · '+names[activeSource]+' '+(r.change>0?'+':'')+money(r.change):'')+(r.hit?' · Đạt mục tiêu':'')+(scope===2&&r.p[3]?' · ERP − TGDD '+fmt(r.p[3]-r.p[1])+'₫':'')}
async function snapshot(){
 if(!rows.length)return
 const values=Object.fromEntries(rows.map(r=>[r.c,r.p])),at=db.map(x=>x?.at||'').join('|')+'|'+(shopData?.at||'')
 if(archive[0]?.at===at)return
 let date=db.filter(Boolean).map(d=>d.date).sort().pop()||day()
 archive.unshift({date,at,stamp:new Date().toLocaleString('vi-VN'),values});archive.length=Math.min(archive.length,31)
 oldIndex=1;await persist('history',archive);annotate();render(false)
}
function bars(values){
 let mx=Math.max(1,...values.map(a=>a[1]))
 return values.map(([s,n])=>'<div class="row"><span>'+esc(s)+'</span><b>'+fmt(n)+'</b></div><div class="bar"><div style="width:'+n/mx*100+'%;background:#4066ef"></div></div>').join('')
}
function analysisBox(){
 let buckets=[0,1,5,10,20,30],groups={},a=filtered.map(r=>{groups[r.g]=(groups[r.g]||0)+1;return r.min}).sort((a,b)=>a-b)
 openBox('Phân tích · '+fmt(a.length)+' mã','<h2>Phân khúc giá</h2><small>Theo giá thấp nhất từng mã trong bộ lọc hiện tại.</small>'+bars(buckets.map((v,i)=>[(buckets[i+1]?v+' – dưới '+buckets[i+1]:'Từ '+v)+' triệu',a.filter(p=>p>=v*1e6&&p<(buckets[i+1]||Infinity)*1e6).length]))+'<p>Trung vị '+money(a.length?Math.round((a[Math.floor((a.length-1)/2)]+a[Math.floor(a.length/2)])/2):0)+'</p><h3>Nhóm hàng phổ biến</h3>'+bars(Object.entries(groups).sort((a,b)=>b[1]-a[1]).slice(0,7))+'<div class="row">'+act('So sánh hai lần tải','historyBox()')+act('Lưu bộ sản phẩm','saveList()')+'</div>')
}
function historyBox(){
 let a=rows.filter(r=>r.change!=null),drops=a.filter(r=>r.change<0).sort((a,b)=>a.change-b.change)
 openBox('Lịch sử và xu hướng','<p>Lưu tối đa 31 lần dữ liệu thay đổi trên trình duyệt này. Chọn sản phẩm trong bảng để xem biểu đồ riêng.</p><div class="row"><select id="src">'+names.map((n,i)=>'<option value="'+i+'" '+(activeSource===i?'selected':'')+'>'+n+'</option>').join('')+'</select><select id="before">'+archive.map((s,i)=>i?'<option value="'+i+'" '+(oldIndex===i?'selected':'')+'>'+esc(s.stamp)+'</option>':'').join('')+'</select></div>'+(archive.length<2?'<p>Cần thêm một lần thay đổi giá để so sánh. Đã lưu '+archive.length+' mốc.</p>':bars([['Giảm',drops.length],['Tăng',a.filter(r=>r.change>0).length],['Giữ giá',a.filter(r=>r.change===0).length]])+'<div class="row">'+act('Xem giảm','filterScope(3)')+act('Xem tăng','filterScope(4)')+'</div>'+drops.slice(0,8).map(r=>'<p>'+esc(r.n)+' · '+money(r.change)+'</p>').join('')))
 $('src').onchange=()=>{activeSource=+$('src').value;annotate();render();historyBox()}
 $('before').onchange=()=>{oldIndex=+$('before').value;annotate();render();historyBox()}
}
function historyItem(r){
 let a=archive.slice().reverse().map(s=>[s.stamp,s.values[r.c]?.[activeSource]]).filter(x=>x[1]),p=a.map(x=>x[1]),lo=Math.min(...p),hi=Math.max(...p)
 return '<details><summary>Lịch sử '+names[activeSource]+' và cảnh báo</summary>'+(p.length>1?'<svg style="width:100%;height:95px" viewBox="0 0 400 95"><polyline stroke="#305cea" fill="none" stroke-width="3" points="'+p.map((v,i)=>(5+390*i/(p.length-1))+','+(85-75*(v-lo)/(hi-lo||1))).join(' ')+'"/></svg>':'')+a.reverse().map(x=>'<div class="row">'+esc(x[0])+'<b>'+money(x[1])+'</b></div>').join('')+'<label>Giá mục tiêu TopZone (₫)<input type="number" id="targetPrice" min="0" value="'+(+pref.targets[r.c]||0)+'"></label><button id="setTarget">Lưu cảnh báo · 0 để tắt</button></details>'
}
function attachDetail(r){
 $('modal').insertAdjacentHTML('beforeend','<div class="row"><button id="design">Tạo ảnh và bài đăng</button></div>'+historyItem(r))
 $('design').onclick=()=>studio([r])
 $('setTarget').onclick=()=>{let v=+$('targetPrice').value;if(!Number.isSafeInteger(v)||v<0)return;pref.targets[r.c]=v;save();annotate();render(false);$('modal').close();toast('Đã lưu mức giá')}
}
function saveList(){let name=prompt('Tên cho '+filtered.length+' mã đang lọc');if(!name)return;pref.lists.push({name,codes:filtered.map(x=>x.c)});save();lists()}
function lists(){openBox('Danh sách đã lưu',act('Lưu kết quả đang lọc','saveList()')+pref.lists.map((l,i)=>'<div class="row">'+esc(l.name)+' · '+l.codes.length+act('Mở','useList('+i+')')+act('Xóa','removeList('+i+')')+'</div>').join(''))}
function useList(i){activeList=new Set(pref.lists[i].codes);tab(0);filterScope(9)}
function removeList(i){if(confirm('Xóa danh sách này?')){pref.lists.splice(i,1);save();lists()}}
function checks(){
 let a=rows.filter(r=>r.hit||fav.has(r.c)&&r.change<0)
 openBox('Kiểm tra dữ liệu','<h2>'+a.length+' cảnh báo giá</h2>'+a.slice(0,50).map(r=>'<p>'+esc(r.n)+' · '+money(r.hit?r.p[0]:r.p[activeSource])+'</p>').join('')+bars([['Giá bán vượt giá niêm yết',rows.filter(r=>r.a.some(x=>x.l&&x.p>x.l)).length],['ERP cao hơn TGDD',rows.filter(r=>r.p[3]>r.p[1]).length],['ERP chưa có giá web',rows.filter(r=>r.p[3]&&!r.p.slice(0,3).some(Boolean)).length],['Mã tồn chưa khớp bảng giá',new Set(inventory.filter(x=>!archive[0]?.values[x.c]).map(x=>x.c)).size]])+'<p>'+esc($('status').textContent)+'</p>'+act('Lọc phiếu mua hàng','filterScope(6)'))
}
function stockBox(){
 let stores=[...new Set(inventory.map(x=>x.store))].sort(),a=inventory.filter(x=>!activeStore||x.store===activeStore)
 openBox('Tồn kho',act('Nhập tồn kho','imports(1)')+'<div class="row"><select id="store"><option value="">Tất cả siêu thị</option>'+stores.map(x=>'<option '+(x===activeStore?'selected':'')+'>'+esc(x)+'</option>').join('')+'</select></div>'+bars([['Mã sản phẩm',new Set(a.map(x=>x.c)).size],['Tồn kho',a.reduce((s,x)=>s+x.qty,0)],['Đang về',a.reduce((s,x)=>s+x.transit,0)]])+'<div class="row">'+act('Còn hàng','filterScope(7)')+act('Hết hàng','filterScope(8)')+'</div><input id="findStock" placeholder="Tên hoặc mã hàng"><div id="stockRows"></div>')
 $('store').onchange=()=>{activeStore=$('store').value;annotate();render();stockBox()}
 $('findStock').oninput=()=>{$('stockRows').innerHTML=a.filter(x=>norm(x.n+x.c).includes(norm($('findStock').value))).slice(0,50).map(x=>'<p>'+esc(x.n)+' · '+esc(x.store)+' · '+esc(x.state)+' · '+x.qty+'</p>').join('')};$('findStock').oninput()
}
function imports(type=0){
 openBox('Nhập dữ liệu nội bộ','<p>Chỉ lưu trong trình duyệt này. Đọc trang đầu của Excel. Chọn nhiều tệp cùng loại để gộp.</p><select id="kind"><option value="erp">Giá ERP</option><option value="stock">Tồn kho</option><option value="tgdd">Giá TGDD thủ công</option></select><p id="guide"></p><input type="file" multiple id="files" accept=".xlsx,.csv,.json,.tsv"><p id="summary"></p><button id="commitData" disabled>Thay bảng hiện tại</button>')
 let pending
 $('kind').selectedIndex=type
 $('kind').onchange=()=>{$('files').value='';$('commitData').disabled=true;$('guide').textContent=$('kind').value==='stock'?'Mã siêu thị, siêu thị, mã sản phẩm, tên sản phẩm, tình trạng, số lượng tồn.':'Mẫu giá 58, 97, 81 hoặc các cột mã, giá bán, tên, giá niêm yết, khuyến mãi.'};$('kind').onchange()
 $('files').onchange=async()=>{let kind=$('kind').value,arr=[],miss=0;$('commitData').disabled=true;$('summary').textContent='Đang đọc…';try{for(let f of $('files').files){let b=convert(await sheet(f),kind);arr.push(...b.output);miss+=b.miss}
 let unique=new Map(arr.map(x=>[x.c,x]));pending=kind==='stock'?arr:[...unique.values()];$('summary').textContent=pending.length+' dòng hợp lệ · bỏ qua '+miss+' dòng · '+(arr.length-pending.length)+' mã trùng lấy dòng cuối.';$('commitData').disabled=!pending.length||kind!==$('kind').value}catch(e){$('summary').textContent=e.message}}
 $('commitData').onclick=async()=>{let kind=$('kind').value
 if(kind==='stock'){await persist('stock',pending);inventory=pending;activeStore=''}
 else{let d={items:pending,at:new Date().toISOString(),date:day(),province:1020}
 if(kind==='erp'){await persist('erp',d);shopData=d;delete localStorage.tzStore}else{db[1]=d;d.manual=true}}
 $('modal').close();rebuild();await snapshot();toast('Đã nhập '+pending.length+' dòng')}
}
