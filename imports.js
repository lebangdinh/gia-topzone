// Read the first worksheet locally, including shared and inline strings.
async function sheet(file){
 if(!/\.xlsx$/i.test(file.name)){
 const text=(await file.text()).replace(/^\uFEFF/,'')
 if(/\.json$/i.test(file.name)){
 const d=JSON.parse(text);return (d.items||d).map(x=>[x.code||x.c,x.sale||x.p,x.name||x.n,x.list||x.l,x.promo||x.q])}
 return text.trim().split(/\r?\n/).map(l=>l.split(/\t|;|,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(v=>v.replace(/^"|"$/g,'')))
 }
 const b=await file.arrayBuffer(),d=new DataView(b),u=i=>d.getUint16(i,true),v=i=>d.getUint32(i,true),decoder=new TextDecoder(),parts=new Map()
 let i=b.byteLength-22
 while(i>0&&v(i)!==0x06054b50)i--
 if(!i)throw Error('Tệp Excel không hợp lệ')
 let pos=v(i+16)
 for(let j=0;j<u(i+10);j++){
 let start=v(pos+42),len=v(pos+20),offset=start+30+u(start+26)+u(start+28),path=decoder.decode(b.slice(pos+46,pos+46+u(pos+28)))
 parts.set(path,[offset,len,u(pos+10),v(pos+24)])
 pos+=46+u(pos+28)+u(pos+30)+u(pos+32)
 }
 async function part(path){
 if(!parts.has(path))return ''
 let [start,len,method,size]=parts.get(path)
 if(size>95000000)throw Error('Hãy lọc theo siêu thị trước khi nhập tệp lớn')
 let bytes=b.slice(start,start+len)
 return method?await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text():decoder.decode(bytes)
 }
 const decode=s=>s.replace(/<[^>]+>/g,'').replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&quot;','"').replaceAll('&amp;','&')
 const dict=Array.from((await part('xl/sharedStrings.xml')).matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g),m=>decode(m[1]))
 const data=await part('xl/worksheets/sheet1.xml')||await part([...parts.keys()].find(k=>/^xl\/worksheets\/sheet\d+.xml$/.test(k)))
 let records=[]
 for(const line of data.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)){
 let row=[]
 for(const cell of line[1].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)){
 let col=cell[1].match(/\br="([A-Z]+)/)?.[1];if(!col||!cell[2])continue
 let idx=Array.from(col).reduce((a,c)=>26*a+c.charCodeAt(0)-64,0)-1
 let val=cell[2].match(/<v>(.*?)<\/v>/)?.[1]??decode(cell[2])
 row[idx]=/\bt="s"/.test(cell[1])?dict[+val]:val
 }
 records.push(row)
 }
 return records
}
const priceInt=v=>Number(String(v||'').replace(/[.,\s₫đ]/g,'')),sku=v=>String(v??'').trim().replace(/^'/,'').padStart(13,'0')
function convert(lines,kind){
 let output=[],columns=[],miss=0
 for(let a of lines){
 if(!a.length)continue
 let h=a.map(v=>norm(String(v)))
 if(h.some(v=>['mãsảnphẩm','masanpham','masp','mahang','ma'].includes(v))){columns=h;continue}
 const at=(pattern,fallback)=>{let j=columns.findIndex(v=>pattern.test(v));return a[j<0?fallback:j]}
 if(kind==='stock'){
 let c=sku(at(/^(masanpham|masp|mahang)$/,2)),store=String(at(/^(masieuthi|makho)$/,0)||''),qty=Number(at(/^(soluongton|ton|slton)$/,5)),transit=Number(at(/hangdid[uư]ong/,7)||0)
 if(!store||!Number.isFinite(qty)||!/^0*\d{9,}$/.test(c)||!+c){miss++;continue}
 output.push({c,store,qty,transit,n:at(/tensanpham/,3)||c,state:at(/tinhtrang/,4)||''});continue
 }
 let fields=[at(/^(ma|masp|mahang|masanpham)$/,0),at(/^(gia|giaban|giasaukm|giasaukhuyenmai)$/,1),at(/^(ten|tensp|tensanpham)$/,2),at(/gianiemyet/,3),at(/khuyenmai|uudai/,4)]
 if(/^\d{13}\s*-/.test(a[28]))fields=[a[28].slice(0,13),a[17],a[27],a[16],a.slice(31,35).join(' ')]
 else if(/^\d{12,13}$/.test(a[36]))fields=[a[36],a[5],a.slice(0,2).join(' '),a[4],a[7]]
 else if(/^\d{12,13}$/.test(a[6])&&a.length>=19)fields=[a[6],a[20],a[0],a[18],a[7]]
 let [code,sale,name,list,promo]=fields,c=sku(code),l=priceInt(list),p=priceInt(sale)||l
 if(!/^\d{13}$/.test(c)||!+c||!Number.isSafeInteger(p)||p<=0){miss++;continue}
 output.push({c,p,l:l||p,n:String(name||c),q:String(promo||''),g:'ERP'})
 }
 if(!output.length)throw Error('Không có dòng hợp lệ. Kiểm tra mẫu và trang tính đầu tiên.')
 return {output,miss}
}
