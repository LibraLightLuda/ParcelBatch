import {branch, phone, row} from './core.js'

const compact=s=>s.normalize('NFKC').toUpperCase().replace(/[\s()._-]/g,'')
export function indexStores(records){
  return records.map(([company,store,address,dong])=>({
    company,store,address,dong,key:compact(store),location:compact(address+' '+dong)
  }))
}

export function searchStores(index,query,filter='',limit=30){
  const {company,store}=branch(query.normalize('NFKC'))
  const brand=company||filter
  const term=compact(store)
  if(!term)return []
  const words=store.split(/\s+/).map(compact).filter(Boolean)
  const groups=[[],[],[],[]]
  for(const item of index){
    if(brand && item.company!==brand)continue
    const {key,location}=item
    let rank
    if(key===term || key+'점'===term || term+'점'===key)rank=0
    else if(key.startsWith(term))rank=1
    else if(key.includes(term))rank=2
    else if(words.every(w=>key.includes(w)||location.includes(w)))rank=3
    else continue
    groups[rank].push(item)
  }
  return groups.flat().slice(0,limit)
}

const strip=s=>s.replace(/^[\s_:|,;·/—-]+|[\s_:|,;·/—-]+$/g,'')
const joinKorean=s=>s.replace(/([가-힣])\s+(?=[가-힣])/g,'$1')
export function parseOcrText(text,fallback=''){
  const lines=text.normalize('NFKC').split(/\r?\n/).map((s,lineIndex)=>({raw:s.trim(),lineIndex}))
  return lines.filter(({raw:s})=>s&&!(/^(이름|성명|받는\s*(분|사람)|수령인)/.test(s)&&/(번호|연락처)/.test(s)&&!/\d/.test(s))).map(({raw,lineIndex})=>{
    const line=raw.replace(/[‐‑‒–—−~]/g,'-').replace(/^\s*\d{1,3}[.)]\s*(?=[가-힣a-z])/i,'')
    // Anchor each row on its phone. Never infer a digit from a similar-looking letter.
    const match=line.match(/(?:\+82[\s-]*(?:0[\s-]*)?|0[\s-]*)?[1-9][\s-]*0(?:[\s.()-]*\d){7,8}(?!\d)/)
    if(!match)return row({lineIndex,name:raw,company:fallback})
    let name=strip(line.slice(0,match.index)).replace(/^(?:이름|성명|받는\s*(?:분|사람)|수령인)\s*[:：]\s*/,'')
    name=strip(name.replace(/(?:휴대폰(?:번호)?|연락처|전화번호)\s*$/,''))
    let dest=strip(line.slice(match.index+match[0].length)).replace(/^(?:도착\s*)?(?:점포명?|지점명?)\s*:\s*/,'')
    dest=joinKorean(dest).replace(/^C\s*U/i,'CU').replace(/^G\s*S\s*2\s*5/i,'GS25')
    const {company,store}=branch(dest)
    return row({lineIndex,name:joinKorean(name),phone:phone(match[0]),company:company||fallback,store:strip(store)})
  })
}
