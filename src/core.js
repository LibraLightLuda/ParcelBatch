import Papa from 'papaparse'
export const carriers = {
  CU: {
    reserve:'https://www.cupost.co.kr/postbox/store/general/reservationNote.cupost?returnUrl=/postbox/store/member/reservation.cupost',
    stores:'https://www.cupost.co.kr/postbox/partner/convenienceStore.cupost',
    history:'https://www.cupost.co.kr/postbox/history/cvsList.cupost?kind=store'
  },
  GS25: {
    reserve:'https://www.cvsnet.co.kr/reservation-inquiry/slow/index.do',
    stores:'https://www.cvsnet.co.kr/store/index.do?searchTp=slow',
    history:'https://www.cvsnet.co.kr/my-page/reservation/list.do'
  }
}
export const LIMIT=500
const clean = v=>String(v??'').trim()
const flat = v=>clean(v).normalize('NFKC').toUpperCase().replace(/[\s_.()\-*]/g,'')
const brandPrefix=/^(?:씨유|CU|지에스(?:\s*25)?|GS(?:\s*25)?)[\s:：_-]*/i
export function brand(v){
  const t=flat(v)
  if(/^(CU|씨유)(반값택배|편의점|끼리택배|알뜰택배)?$/.test(t))return 'CU'
  if(/^(GS|지에스)(25)?(반값택배|편의점)?$/.test(t))return 'GS25'
  return ''
}
export function branch(v){
  const t=clean(v), m=t.match(brandPrefix)
  return {company:brand(m?.[0].replace(/[:：]/g,'')),store:t.replace(brandPrefix,'').trim()}
}
export function phone(v){
  let s=clean(v)
  if(!/^[\d\s.()+\-']+$/.test(s))return s
  s=s.replace(/[\s.()'\-]/g,'').replace(/^\+82(0)?10/,'010')
  if(/^10\d{8}$/.test(s))s='0'+s
  return s.replace(/^(\d{3})(\d{4})(\d{4})$/,'$1-$2-$3')
}
export const row=(data={})=>({id:crypto.randomUUID(),name:'',phone:'',store:'',company:'CU',...data})
export const empty = r=>![r.name,r.phone,r.store].some(clean)
export const blank = n=>Array.from({length:n},()=>row())
export const tidy = r=>({...r,name:clean(r.name),phone:phone(r.phone),store:clean(r.store)})
export const keyOf = r=>[flat(r.name),flat(phone(r.phone)),r.company,flat(branch(r.store).store)].join('|')
export function validate(r){
  const errors={}
  const dest=branch(r.store)
  if(!clean(r.name))errors.name='이름을 입력하세요'
  else if(!/\p{L}/u.test(r.name)||/[<>\d]/.test(r.name)||clean(r.name).length>40)errors.name='이름을 확인하세요'
  if(!/^010-\d{4}-\d{4}$/.test(phone(r.phone)))errors.phone='010 휴대폰 번호 11자리를 확인하세요'
  if(!r.company || !Object.hasOwn(carriers,r.company))errors.company='편의점을 선택하세요'
  if(!dest.store||!/[a-z가-힣0-9]/i.test(dest.store)||dest.store.length>60)errors.store='도착 점포명을 확인하세요'
  else if(dest.company && r.company!==dest.company)errors.store='점포명과 편의점이 달라요'
  if(r.extra)errors.extra='열을 구분하지 못했어요. 정보를 확인하세요'
  return errors
}
export function review(rows,jobs=[]){
  const seen=new Set(jobs.map(keyOf))
  return rows.map(r=>{
    if(empty(r)&&!r.extra)return {r,empty:true,errors:{}}
    const errors=validate(r),key=keyOf(r)
    if(!Object.keys(errors).length){
      if(seen.has(key)&&r.allowed!==key)errors.duplicate='동일한 받는 분과 점포가 있어요'
      seen.add(key)
    }
    return {r,errors,ok:!Object.keys(errors).length}
  })
}
const aliases={
  name:['이름','성명','받는분','받는분이름','받는사람','받는사람이름','수령인','수령자','수령인명','수취인','수취인명','고객명','name'],
  phone:['번호','전화','휴대폰','휴대전화','연락처','휴대폰번호','휴대전화번호','전화번호','핸드폰번호','수취인연락처','수령인연락처','받는분연락처','받는분전화번호','phone'],
  store:['도착점포','도착점포명','도착지점','점포','편의점명칭','편의점지점','편의점지점명','지점명','지점','점포명','수령점포','수령지점','store'],
  company:['편의점','편의점명','택배사','편의점종류','브랜드','구분','company','carrier']
}
const field=v=>Object.keys(aliases).find(k=>aliases[k].some(s=>flat(s)===flat(v)))
function make(name,num,shop,co,extra=''){
  const dest=branch(shop)
  const company=brand(co) || (clean(co)?'':dest.company)
  return row({name:clean(name),phone:phone(num),company,store:dest.company&&company===dest.company?dest.store:clean(shop),extra})
}
function parseLoose(raw){
  const line=raw.trim()
  const match=line.match(/(?:\+82[\s-]?|0)?10[\s.-]?\d{3,4}[\s.-]?\d{4}(?!\d)/)
  if(!match)return make(line,'','','')
  const left=line.slice(0,match.index).trim().split(/\s+/)
  const right=line.slice(match.index+match[0].length).trim().split(/\s+/)
  let co=''
  if(brand(left[0]))co=left.shift()
  else if(brand(left.at(-1)))co=left.pop()
  else if(brand(right.at(-1)))co=right.pop()
  return make(left.join(' '),match[0],right.join(' '),co)
}
export function parseRows(table){
  const data=table.map(c=>c.map(clean)).filter(r=>r.some(Boolean))
  if(!data.length)throw Error('입력할 내용이 없어요.')
  const headers=data[0].map(field)
  if(headers.includes('company')&&!headers.includes('store'))headers[headers.indexOf('company')]='store'
  const hasHeader=headers.includes('name')&&headers.includes('phone')
  if(hasHeader)data.shift()
  if(!data.length)throw Error('제목 아래에 받는 분을 입력해 주세요.')
  if(data.length>LIMIT)throw Error('한 번에 최대 500건까지 불러올 수 있어요.')
  return data.map(c=>{
    if(hasHeader){
      const at=k=>c[headers.indexOf(k)]
      const r=make(at('name'),at('phone'),at('store'),at('company'))
      if(!headers.includes('store')||empty(r))r.extra=c.join(' / ')
      return r
    }
    if(c.length===1)return parseLoose(c[0])
    const i=c.findIndex(brand)
    let co=i<0?'':c.splice(i,1)[0]
    if(c.length===4&&!co&&!c[2])c.splice(2,1)
    if(!co && c.length===4 && c[3] && c[2])return make(c[0],c[1],c[3],c[2],c.join(' / '))
    return make(c[0],c[1],c[2],co,c.slice(3).some(Boolean)?[...c,co].join(' / '):'')
  })
}
export function parseText(text){
  const s=text.replace(/^\uFEFF/,'').trimEnd()
  const first=s.split(/\r?\n/).find(t=>t.trim())||''
  const lines=s.split(/\r?\n/).filter(t=>t.trim())
  const delimiters=['\t',',','|',';','/']
  const delimiter=delimiters.find(d=>first.includes(d))
  if(!s.includes('"') && lines.some(line=>delimiters.find(d=>line.includes(d))!==delimiter)){
    return parseRows(lines.map(line=>{
      const d=delimiters.find(ch=>line.includes(ch))
      return d?line.split(d):[line]
    }))
  }
  if(!delimiter)return parseRows(s.split(/\r?\n/).map(t=>[t]))
  const result=Papa.parse(s,{delimiter,skipEmptyLines:'greedy'})
  if(result.errors.length)throw Error('따옴표와 열 구분을 확인해 주세요.')
  return parseRows(result.data)
}
export const demo=()=>('김하늘 이서준 박지우 최유진 정민재 윤지안 강도윤 오나연 임지호 한예린 신현우 송다은 서지민 조수빈 문태오 안서연 전유나 배건우 백수아 유서진').split(' ').map((name,i)=>row({
  name,phone:phone('0100000'+String(i+1).padStart(4,'0')),company:i%2?'GS25':'CU',
  store:['연남중앙점','성수역점','서초한빛점','홍대입구점','부산해운대점','목동공원점','제주바다점','광주금남점','신촌역점','망원한강점','판교테크노점','수원시청점','청주중앙점','여의도역점','대구동성로점','일산호수점','마포역점','을지로점','전주한옥점','서울숲점'][i],
  demo:true
}))
export function csv(rows){
  return '\uFEFF'+Papa.unparse(rows,{escapeFormulae:true})
}
