const $=id=>document.getElementById(id),fmt=n=>n.toLocaleString('vi-VN'),money=n=>n?fmt(n)+'₫':'—',esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'),norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\s]/g,'').replaceAll('đ','d')
const icon=d=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+d+'"/></svg>',star='M12 2 15 8.5 22 9.5 17 14.5 18.3 22 12 18.3 5.7 22 7 14.5 2 9.5 9 8.5Z',cube='M12 2 22 7 12 12 2 7Z M2 7V17L12 22 22 17V7M12 12V22',shop='M4 12v9h16v-9M2 9l2-6h16l2 6q-2 5-5 1-2 4-5 0-3 4-5 0-3 4-5-1M10 21v-6h4v6'
$('nav').innerHTML=['Bảng giá','Theo dõi','Giá siêu thị'].map((t,i)=>'<button onclick="tab('+i+')">'+icon(['M3 4h18v16H3ZM3 10h18M10 10v10',star,shop][i])+t+'</button>').join('')
$('sync').insertAdjacentHTML('afterbegin',icon('M21 4v6h-6M3 20v-6h6M21 10A9 9 0 0 0 4 7M3 14a9 9 0 0 0 17 3'))
$('exportBtn').insertAdjacentHTML('afterbegin',icon('M12 3v12m-5-5 5 5 5-5M3 16v5h18v-5'))
$('query').before(Object.assign(document.createElement('span'),{innerHTML:icon('M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0M16 16l6 6')}))
const names=['TopZone','TGDD','ĐMX','Siêu thị','CellphoneS'],keys=['tz','tgdd','dmx'],hosts=['www.topzone.vn','www.thegioididong.com','www.dienmayxanh.com','','cellphones.com.vn'],db=[],fav=new Set(JSON.parse(localStorage.tzFav||'[]'))
let cpsFeed=null;let rows=[],filtered=[],mode=0,page=1,timer,shopData=JSON.parse(localStorage.tzStore||'null')
function toast(s){$('toast').textContent=s;clearTimeout(timer);timer=setTimeout(()=>$('toast').textContent='',4800)}
function tab(i){if(i===2){importForm();return}scope=0;$('scope').value=0;mode=i;$('title').textContent=i?'Sản phẩm theo dõi':'So sánh giá bán';[...$('nav').children].forEach((b,j)=>b.classList.toggle('on',i===j));$('query').value=$('group').value=$('diff').value='';render()}
function rebuild(){
let m=new Map()
;[...db.slice(0,3),shopData].forEach((d,i)=>{for(let x of d?.items||[]){if(!/^\d{9,16}$/.test(x.c)||!x.n||!(x.p>0)||x.ok===0)continue
let c=String(x.c),r=m.get(c)||{c,n:x.n,g:x.g||'Khác',a:[],p:[],search:norm(x.n+c)}
if(!r.p[i]||x.p<r.p[i]){r.p[i]=+x.p;r.a[i]=x}m.set(c,r)}})
for(let [c,x] of Object.entries(cpsFeed?.m||{})){let row=m.get(c);if(row&&x[0]>0){row.a[4]={p:x[0],l:x[1],n:x[2],u:x[3],q:'Ghép theo model · kiểm tra phiên bản: '+x[2]};row.p[4]=x[0]}}
rows=[...m.values()];for(let r of rows){r.min=Math.min(...r.p.filter(Boolean));let other=Math.min(...r.p.slice(1).filter(Boolean));r.gap=r.p[0]&&isFinite(other)?r.p[0]-other:null;r.sale=Math.max(0,...r.a.filter(Boolean).map(x=>(x.l||0)-x.p));r.rank=/^iPhone \d/i.test(r.n)?0:r.p[0]?1:2}
rows.sort((a,b)=>a.rank-b.rank||(a.rank===0?(b.p[0]||0)-(a.p[0]||0):0)||a.n.localeCompare(b.n,'vi',{numeric:true}))
let old=$('group').value;$('group').innerHTML='<option value="">Tất cả nhóm hàng</option>'+[...new Set(rows.map(x=>x.g))].sort().map(g=>'<option>'+esc(g)+'</option>').join('');$('group').value=old;if(!$('group').value)$('group').selectedIndex=0
$('status').textContent=keys.map((k,i)=>names[i]+' '+PriceSource.label(db[i])).concat('CellphoneS '+PriceSource.label(cpsFeed)).join('  ·  ')
$('sources').textContent='Mã khu vực '+[...new Set(db.filter(Boolean).map(x=>x.province))].join(', ')+' · Giá tham khảo, cần xác nhận theo địa phương.'+(shopData?' Đã nhập '+shopData.items.length+' giá siêu thị.':'')
$('gapHead').parentNode.innerHTML='<th></th><th>Sản phẩm</th><th style="color:#305cea">TopZone</th><th>TGDD</th><th>ĐMX</th>'+(shopData?'<th>Siêu thị</th>':'')+'<th>CellphoneS</th><th id="gapHead">Chênh lệch</th>'
annotate();render()}
function render(reset=true){
if(reset)page=1
let q=norm($('query').value),g=$('group').value,d=$('diff').value,s=$('sort').value
let base=rows.filter(r=>selected(r)&&(!mode||fav.has(r.c))&&(!g||r.g===g)&&(r.search.includes(q)||(q.length>1&&r.a.some(x=>norm(String(x.q||'')).includes(q))))),both=base.filter(r=>r.gap!==null),lt=both.filter(r=>r.gap<0).length,gt=both.filter(r=>r.gap>0).length
$('stats').innerHTML=[['Sản phẩm',base.length,'Mã hàng duy nhất',cube,'#345fea',base.length],['Đủ giá so sánh',both.length,'Có giá TopZone và bên khác','M4 5h16m-5-4 5 4-5 4M20 19H4l5-4m-5 4 5 4','#7752d9',base.length],['TopZone rẻ hơn',lt,'Trong nhóm đủ giá','M3 5l7 8 4-4 7 9m-7 0h7v-7','#07956c',both.length],['TopZone cao hơn',gt,'Trong nhóm đủ giá','M3 19l7-8 4 4 7-9m-7 0h7v7','#df6245',both.length]].map(([t,n,l,i,c,total])=>'<div class="card"><span>'+t+'</span><i style="color:'+c+';background:'+c+'15">'+icon(i)+'</i><strong>'+fmt(n)+'</strong><small>'+l+'</small><div class="bar"><div style="background:'+c+';width:'+100*n/(total||1)+'%"></div></div></div>').join('')
filtered=base.filter(({gap:x})=>!d||({lt:x<0,gt:x>0,eq:x===0,ne:x!=null&&x!==0,na:x==null})[d])
if(s!=='default')filtered.sort((a,b)=>({low:a.min-b.min,high:b.min-a.min,gap:(b.gap==null?-1:Math.abs(b.gap))-(a.gap==null?-1:Math.abs(a.gap)),sale:b.sale-a.sale})[s])
let n=filtered.length,last=Math.max(1,Math.ceil(n/20));page=Math.min(last,page);let start=(page-1)*20
$('list').innerHTML=filtered.slice(start,start+20).map((r,j)=>{let x=r.gap,k=start+j;return '<tr onclick="detail('+k+')"><td><button aria-label="Theo dõi" aria-pressed="'+fav.has(r.c)+'" class="star '+(fav.has(r.c)?'fav':'')+'" onclick="event.stopPropagation();toggle('+k+')">'+icon(star)+'</button></td><td><div class="flex">'+pic(r,k)+'<div><button style="white-space:normal;display:block;text-align:left;height:auto;padding:0;border:none;background:none;font-size:14px">'+esc(r.n)+'</button><small>'+esc(r.c)+' · '+esc(r.g)+esc(extras(r))+'</small></div></div></td>'+names.map((t,i)=>i===3&&!shopData?'':'<td data-label="'+t+'">'+(r.p[i]?(i?'<b>':'<strong>')+money(r.p[i])+(i?'</b>':'</strong>'):'—')+'</td>').join('')+'<td data-label="Chênh lệch">'+(x==null?'—':'<span class="tag '+(x<0?'down':x>0?'up':'same')+'">'+(x?(x>0?'+':'−')+money(Math.abs(x)):'Bằng giá')+'</span>')+'</td></tr>'}).join('')||'<tr><td colspan="7" style="text-align:center;padding:45px;width:100%;position:static;grid-column:1/-1">'+(mode&&!fav.size?'Bấm ngôi sao trong Bảng giá để theo dõi sản phẩm.':'Không có sản phẩm phù hợp.')+'</td></tr>'
$('count').textContent=(n?fmt(start+1)+' – '+fmt(Math.min(n,start+20)):'0')+' / '+fmt(n)+' sản phẩm'
$('pages').innerHTML='<button '+(page===1?'disabled':'')+' onclick="go(-1)">‹ Trước</button> '+page+' / '+last+' <button '+(page===last?'disabled':'')+' onclick="go(1)">Sau ›</button>'}
function pic(r,k){if(!/^iPhone \d/i.test(r.n))return '<div class="pic">'+icon(cube)+'</div>';let c=['#f58d46','#8997ac','#484e70','#bf9a87','#a6abb2'][k%5];return '<div class="pic"><svg viewBox="0 0 40 44"><rect x="15" y="3" width="22" height="38" rx="5" fill="#191c2b"/><rect x="16" y="4" width="20" height="36" rx="4" fill="'+c+'"/><path d="M17 29Q35 12 36 10V25L21 40H17" fill="#ffffff55"/><rect x="22" y="5" width="8" height="2" rx="1"/><rect x="3" y="4" width="21" height="37" rx="4" fill="'+c+'" stroke="#ffffff88"/><rect x="4" y="5" width="19" height="13" rx="3" fill="#0002"/><g fill="#1b2133" stroke="#eee" stroke-width=".6"><circle cx="8" cy="9" r="3"/><circle cx="8" cy="15" r="3"/><circle cx="14" cy="12" r="3"/></g><circle cx="20" cy="8" r="1.3" fill="white"/></svg></div>'}
function go(i){page+=i;render(false);document.querySelector('.panel').scrollIntoView()}
function toggle(k){let c=filtered[k].c;fav.has(c)?fav.delete(c):fav.add(c);localStorage.tzFav=JSON.stringify([...fav]);render(false)}
for(let id of ['query','group','sort','diff'])$(id).oninput=()=>render()
function show(t,h){$('modal').innerHTML='<div class="row"><b>'+t+'</b><button onclick="document.getElementById(\'modal\').close()">Đóng ×</button></div>'+h;$('modal').showModal()}
function detail(k){let r=filtered[k];show('Chi tiết giá','<h2>'+esc(r.n)+'</h2><small>'+esc(r.c)+' · '+esc(r.g)+esc(extras(r))+'</small>'+r.a.map((x,i)=>'<div class="row">'+(x.u?'<a target="_blank" rel="noopener" href="https://'+hosts[i]+'/'+esc(String(x.u).replace(/^\/+/,''))+ (i===4?'':(x.u.includes('?')?'&code=':'?code=')+encodeURIComponent(r.c))+'">'+names[i]+' ↗</a>':names[i])+'<span>'+(x.l>x.p?'<s class="muted">'+money(x.l)+'</s> ':'')+'<b>'+money(x.p)+'</b></span></div><small>'+esc(x.q)+(x.checked?' · Kiểm tra trực tiếp '+esc(x.checked.slice(11,16)):i<3?' · '+esc(PriceSource.label(db[i])):i===4?' · '+esc(PriceSource.label(cpsFeed)):'')+'</small>').join('')+'<hr><div class="row"><label for="channel">Giá sau khuyến mãi</label><select id="channel">'+r.a.map((x,i)=>'<option value="'+i+'">'+names[i]+'</option>').join('')+'</select></div><div class="row"><label for="qty">Số lượng</label><input type=number min=1 max=999 id="qty" value="1" style="width:110px"></div><div class="row"><label for="extra">Giảm thêm cả đơn (₫)</label><input type=number min=0 id="extra" value="0" style="width:155px"></div><div class="notice" id="result"></div><button class="primary" id="copy">Sao chép báo giá</button>')
let msg;function calc(){let x=r.a[+$('channel').value],n=+$('qty').value,e=+$('extra').value,total=x.p*n-e,ok=Number.isInteger(n)&&n>0&&n<=999&&Number.isInteger(e)&&e>=0&&total>=0;$('copy').disabled=!ok;$('result').textContent=ok?'Thành tiền · '+fmt(total)+'₫':'Kiểm tra số lượng và mức giảm thêm.';msg=[r.n+' × '+n,x.l?'Giá niêm yết: '+money(x.l):'','Giá bán '+names[$('channel').value]+': '+money(x.p),e?'Ưu đãi thêm: '+money(e):'','Tổng: '+fmt(total)+'₫','Giá tham khảo, xác nhận lại khi đặt hàng.'].filter(Boolean).join('\n')}
$('modal').oninput=calc;calc();attachDetail(r);$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(msg);$('copy').textContent='Đã sao chép ✓'}catch{prompt('Sao chép báo giá',msg)}}}
function importForm(){imports()}
async function load(remote,manual=false){
 $('sync').disabled=true
 $('checkReport')?.remove()
 try{
 let incoming=await Promise.all([...keys,'cps'].map(k=>PriceSource.get(k+'.json').catch(()=>null)))
 for(let i=0;i<3;i++){let d=incoming[i];if(d?.items?.length&&d.site===keys[i]&&d.province===1020&&(!db[i]||db[i].manual||d.at>=db[i].at))db[i]=d}
 if(incoming[3]?.m){cpsFeed=incoming[3];persist('cps',cpsFeed).catch(()=>{})}else cpsFeed=await persist('cps').catch(()=>null)
 rebuild()
 let direct=await Promise.all(keys.map((k,i)=>PriceSource.direct(k,db[i]).catch(()=>db[i])))
 direct.forEach((d,i)=>{if(d)db[i]=d})
 rebuild()
 try{await persist('web',db);await snapshot()}catch{toast('Không lưu được lịch sử')}
 const notes=keys.map((k,i)=>[names[i],PriceSource.checks?.[k]?.reason||'Chưa xác nhận'])
 const n=keys.reduce((sum,k)=>sum+(PriceSource.checks?.[k]?.n||0),0)
 notes.push(['CellphoneS',incoming[3]?.m?'Đọc từ kho giá · '+Object.keys(incoming[3].m).length+' mã khớp':'Không tải được kho giá'])
 const box=document.createElement('details');box.id='checkReport';box.className='notice';box.style.marginTop='0'
 const title=document.createElement('summary')
 title.textContent=n?'Trình duyệt kiểm tra được '+n+' mã MWG · Xem chi tiết':'Chưa lấy được giá MWG mới · Xem chi tiết'
 box.append(title)
 for(const [label,value] of notes){let row=document.createElement('div');row.className='row';let name=document.createElement('b');name.textContent=label;let status=document.createElement('span');status.textContent=value;row.append(name,status);box.append(row)}
 const help=document.createElement('small');help.textContent='Giờ ở đầu trang là thời điểm thu thập giá. Trước khi báo khách, chọn sản phẩm rồi bấm tên nhà bán lẻ để xác nhận giá.';box.append(help)
 box.open=!!manual
 $('stats').before(box)
 }finally{$('sync').disabled=false}
}
$('sync').onclick=()=>{PriceSource.reset();load(true,true)};boot()

