function studio(set=filtered.slice(0,6)){
 if(!set.length){toast('Chọn sản phẩm trước');return}
 openBox('Tạo ảnh và bài đăng','<p>Chọn tối đa 6 sản phẩm đầu tiên trong bảng lọc. Bấm vào một sản phẩm để tạo ảnh riêng.</p><div id="pick">'+set.map((r,i)=>'<label><input type="checkbox" checked value="'+i+'"> '+esc(r.n)+'</label><br>').join('')+'</div><div class="row"><select id="adSrc">'+names.map((s,i)=>'<option value="'+i+'">'+s+'</option>').join('')+'</select><select id="theme"><option value="#193cc3">Xanh biển</option><option value="#8c1429">Đỏ Tết</option><option value="#143f39">Xanh ngọc</option><option value="#202129">Than chì</option></select></div><input id="headline" maxlength="37" value="Ưu đãi hôm nay"><input id="contact" maxlength="60" placeholder="Tên siêu thị · Liên hệ"><p>Ảnh sản phẩm hoặc logo</p><input type="file" id="photo" accept="image/png,image/jpeg,image/webp"><canvas id="poster" width="1080" height="1080" style="width:100%;border-radius:16px;margin:12px 0"></canvas><textarea id="caption"></textarea><div class="row">'+act('Tải PNG','downloadPoster()')+'<button id="copyPost">Sao chép</button><button id="savePost">Lưu nháp</button></div>')
 let img,canvas=$('poster'),ctx=canvas.getContext('2d')
 $('adSrc').selectedIndex=set[0].p.findIndex(Boolean)
 function draw(){
 const src=+$('adSrc').value,items=[...$('pick').querySelectorAll(':checked')].map(t=>set[t.value]).filter(r=>r.p[src]),title=$('headline').value,contact=$('contact').value,col=$('theme').value
 let grad=ctx.createLinearGradient(0,0,900,1080);grad.addColorStop(0,col);grad.addColorStop(1,'#0e1428');ctx.fillStyle=grad;ctx.fillRect(0,0,1080,1080)
 const line=(s,x,y,size,color='#fff',w=960)=>{ctx.fillStyle=color;ctx.font='bold '+size+'px Arial';ctx.fillText(s,x,y,w)}
 line(names[src].toUpperCase(),60,85,34,'#dce9ff');line(title,60,185,74,'#fff',img?720:960)
 if(img){let k=Math.min(190/img.width,175/img.height);ctx.drawImage(img,816,28,img.width*k,img.height*k)}
 if(!items.length)line('Chọn sản phẩm có giá tại nguồn này',60,535,42)
 items.forEach((r,i)=>{
 let step=Math.min(342,700/items.length),y=245+i*step+(items.length===1?120:0),big=items.length<=3
 ctx.fillStyle='#ffffff';ctx.beginPath();ctx.roundRect(55,y,970,step-13,22);ctx.fill()
 line(r.n,85,y+(big?70:43),big?43:33,'#162340',900)
 line(money(r.p[src]),85,y+(big?150:86),big?65:38,col,540)
 let l=r.a[src].l;if(l>r.p[src])line('Giảm '+money(l-r.p[src]),655,y+(big?146:85),29,'#087254',330)
 })
 line(contact||'Liên hệ để xác nhận ưu đãi',60,1010,36)
 $('caption').value=[title,...items.map(r=>r.n+' · '+money(r.p[src])+(r.a[src].q?'\n'+r.a[src].q:'')),contact,'Giá tham khảo tại '+names[src]+'. Vui lòng xác nhận trước khi đặt hàng.'].join('\n\n')
 for(let el of $('modal').querySelectorAll('.row:last-child button'))el.disabled=!items.length
 }
 $('modal').oninput=e=>{if(!['caption','photo'].includes(e.target.id))draw()}
 $('photo').onchange=async()=>{img=await createImageBitmap($('photo').files[0]);draw()}
 $('copyPost').onclick=async()=>{try{await navigator.clipboard.writeText($('caption').value);$('copyPost').textContent='Đã chép'}catch{$('caption').select()}}
 $('savePost').onclick=()=>{pref.posts.unshift({text:$('caption').value,date:day(),result:''});save();posts()}
 draw()
}
function downloadPoster(){let a=document.createElement('a');a.href=$('poster').toDataURL();a.download='Uu-dai-'+day()+'.png';a.click()}
function posts(){openBox('Bài nháp và kết quả đăng','<p>Lưu nội dung để tự đăng. Sau khi đăng, ghi lại liên kết, lượt tương tác hoặc đơn hàng.</p>'+act('Tạo bài mới','studio()')+pref.posts.map((x,i)=>'<h3>'+esc(x.date)+'</h3><textarea id="post'+i+'">'+esc(x.text)+'</textarea><div class="row"><input id="result'+i+'" placeholder="Kết quả hoặc link bài" value="'+esc(x.result)+'">'+act('Lưu','recordPost('+i+')')+'</div>').join(''))}
function recordPost(i){Object.assign(pref.posts[i],{text:$('post'+i).value,result:$('result'+i).value});save();$('modal').close();toast('Đã lưu bài và kết quả')}
function settings(){openBox('Điều khiển','<p>Tự cập nhật khi mở trang. Chỉ kiểm tra định kỳ khi tab đang chạy.</p><select id="minutes">'+[0,15,30,60,120].map(n=>'<option value="'+n+'" '+(pref.minute===n?'selected':'')+'>'+(n?n+' phút':'Tắt cập nhật định kỳ')+'</option>').join('')+'</select><p>Kho giá riêng 351 · mã khu vực 1020. CellphoneS dùng giá trên trang danh mục. Xem thời điểm cập nhật từng nguồn ở đầu bảng. Bản sao lưu có thể chứa dữ liệu nội bộ. Chỉ mở tệp sao lưu của chính bạn.</p><div class="grid">'+act('Sao lưu JSON','backup()')+act('Nhập Excel','imports()')+act('Kiểm tra giá','checks()')+'</div><p>Khôi phục dữ liệu trên máy</p><input type="file" id="restore" accept=".json"><p id="restoreMsg"></p>')
 $('minutes').onchange=()=>{pref.minute=+$('minutes').value;save();schedule()}
 $('restore').onchange=async()=>{try{let x=JSON.parse(await $('restore').files[0].text());if(x.version!==3||![x.inventory,x.archive,x.favorite,x.pref?.lists,x.pref?.posts].every(Array.isArray)||!x.pref.targets)throw Error();if(!confirm('Thay dữ liệu trên trình duyệt bằng bản sao này?'))return;await Promise.all([persist('erp',x.shopData),persist('history',x.archive),persist('stock',x.inventory)]);localStorage.tzPrefs=JSON.stringify(x.pref);localStorage.tzFav=JSON.stringify(x.favorite);location.reload()}catch{$('restoreMsg').textContent='Không thể khôi phục, kiểm tra lại tệp.'}}
}
function schedule(){clearInterval(interval);if([15,30,60,120].includes(pref.minute))interval=setInterval(()=>{if(!$('sync').disabled&&!$('modal').open)load(true)},pref.minute*60000)}
function backup(){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({version:3,shopData,inventory,archive,favorite:[...fav],pref})],{type:'application/json'}));a.download='Du-lieu-rieng-'+day()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)}
async function boot(){
 plusInit();tab(0)
 try{let data=await Promise.all(['web','erp','history','stock'].map(k=>persist(k)));db.push(...(data[0]||[null,null,null]));shopData=data[1]||null;archive=data[2]||[];inventory=data[3]||[];rebuild()}catch{db.length=3;toast('Không thể đọc bộ nhớ trình duyệt')}
 schedule();await load(true)
}
