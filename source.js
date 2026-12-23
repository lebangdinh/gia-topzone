// Browser refresh uses ordinary CORS requests only. The server mirror supplies the full catalog.
const PriceSource=(()=>{
const base="https://raw.githubusercontent.com/lebangdinh/gia-topzone/prices/data/"
const hosts={tz:"api.topzone.vn/gw/bus-topzone-tmdt",tgdd:"api.thegioididong.com/gw/bus-tgdd-tmdt",dmx:"api.dienmayxanh.com/gw/bus-dmx-tmdt"}
const category={"tgdd":["dtdd","laptop","may-tinh-bang","dong-ho-thong-minh","dong-ho","phu-kien","sac-dtdd","sac-cap","tai-nghe","loa","chuot-may-tinh","ban-phim","the-nho","usb","pc-may-in","man-hinh-may-tinh","may-in","camera","op-lung-dien-thoai","mieng-dan-man-hinh"],"dmx":["tivi","tu-lanh","may-giat","may-lanh","may-say-quan-ao","may-loc-nuoc","noi-com-dien","may-loc-khong-khi","bep-dien","quat","gia-dung","may-nuoc-nong","tu-dong","robot-hut-bui","laptop","dien-thoai","dong-ho","phu-kien","loa-ldp"],"tz":["iphone","mac-apple","mac","imac","ipad","apple-watch","tai-nghe","loa","phu-kien","am-thanh","camera-hanh-trinh-hanh-dong","flycam","adapter-sac","sac-du-phong","airtag","phim-but","op-lung-iphone"]}
const dateVN=()=>new Date(Date.now()+25200000).toISOString().slice(0,19)
const checks={}
function label(d){
 if(!d?.at)return 'chưa tải'
 let t=d.at.slice(11,16)+' '+d.at.slice(0,10).split('-').reverse().join('/')
 return t+(d.manual?' · nhập tay':d.at.slice(0,10)!==dateVN().slice(0,10)?' · bản lưu ngày trước':d.origin==='direct'?' · đã thu thập':' · bản lưu')+(Date.now()-Date.parse(d.at)>86400000?' · quá 24 giờ':'')+(d.liveCount?' · '+d.liveCount+' mã kiểm tra lúc '+(d.liveAt||'').slice(11,16):'')
}
function convert(product,now){
 const list=product.productPrices?.filter(x=>x.price>0)||[]
 if(product.hiddenPrice||!product.productPEId||!list.length)return
 const p=list.slice(1).find(x=>x.isCanBuy&&(!x.startDate||x.startDate<=now)&&(!x.endDate||x.endDate>=now))||list[0]
 const c=String(product.productPEId)
 if(!/^\d{8,16}$/.test(c)||!p.isCanBuy)return
 return {i:product.id+'-'+c,c,n:product.name||product.modelName,u:product.url||'',b:product.brand?.brandName||'',g:product.cateName||'Khác',p:+p.price,l:+p.sysPrice||+p.price,d:+p.discountPercent||0,st:p.stock,ok:1,sd:0,r:product.rate||0,rn:product.totalRate||0,q:String(p.promotions?.boxTitle||'').slice(0,160),e:(p.endDate||'').slice(0,10),im:String(product.avatar||'').replace('https://cdn.tgdd.vn/',''),checked:now+'+07:00'}
}
async function direct(site,doc){
 const now=dateVN(),map=new Map()
 const result=checks[site]={n:0,reason:'Đang kiểm tra',time:now.slice(11,16)}
 let received=0,reason=''
 if(doc?.origin==='direct'&&!doc.liveCount&&Date.now()-Date.parse(doc.at)<10800000){result.reason='Dùng giá máy chủ dưới 3 giờ';return doc}
 const key='tz351-live-'+site
 try{
 const stored=JSON.parse(sessionStorage.getItem(key)||'null')
 if(stored&&Date.now()-stored.time<(stored.rows.length?3600000:300000)&&stored.base===doc?.at){result.reason=stored.rows.length?"Đã dùng kết quả kiểm tra trước":stored.reason||"Chưa có giá mới";if(stored.rows.length)return merge(doc,site,stored.rows);return doc}
 }catch{}
 for(const name of category[site]){
 try{
 const res=await fetch('https://'+hosts[site]+'/api/Cate/GetproductCateV2',{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json'},body:JSON.stringify({pageIndex:0,pageSize:100,provinceId:1020,urlCate:name,cateId:'',filters:[{filterId:1,filterTypeId:6,sortName:'FEATURED_PRODUCTS',url:''}]}),signal:AbortSignal.timeout(12000)})
 if(!res.ok){reason='HTTP '+res.status;break}
 const products=(await res.json()).data?.products||[]
 received+=products.length
 for(let raw of products){const w=convert(raw,now);if(w&&w.n)map.set(w.c,w)}
 await new Promise(ok=>setTimeout(ok,550))
 }catch(e){reason=e.name==='TimeoutError'||e.name==='AbortError'?'Hết thời gian chờ':e.name==='SyntaxError'?'Phản hồi không phải JSON':e.name==='TypeError'?'Trình duyệt không đọc được phản hồi':'Không đọc được dữ liệu';break}
 }
 const rows=[...map.values()]
 result.n=rows.length
 result.reason=(rows.length?rows.length+' mã có giá'+(reason?' · '+reason:''):reason||(received?'Không có mã đủ điều kiện':'Danh mục không trả sản phẩm'))
 try{sessionStorage.setItem(key,JSON.stringify({time:Date.now(),base:doc?.at,reason:result.reason,rows}))}catch{}
 return rows.length?merge(doc,site,rows):doc
}
function merge(doc,site,rows){
 const m=new Map(rows.map(x=>[x.c,x]))
 let items=(doc?.items||[]).map(x=>{let y=m.get(String(x.c));if(!y)return x;return {...x,...y,i:x.i,sd:x.sd||0,g:x.g||y.g}});for(let x of items)m.delete(String(x.c))
 return {...(doc||{site,province:1020,origin:'direct',date:rows[0].checked.slice(0,10),at:rows[0].checked}),liveAt:rows[0].checked,liveCount:rows.length,items:items.concat([...m.values()])}
}
async function get(file){
 const res=await fetch(base+file+'?t='+Math.floor(Date.now()/300000),{cache:'no-store',signal:AbortSignal.timeout(25000)})
 if(!res.ok)throw Error(file+' HTTP '+res.status)
 return res.json()
}
function reset(){try{for(let k of Object.keys(hosts))sessionStorage.removeItem('tz351-live-'+k)}catch{}}
return {base,get,label,direct,reset,checks}
})()

