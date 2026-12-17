import React, {useEffect,useMemo,useRef,useState} from 'react'
import {ArrowUpRight,Camera,ImagePlus,MapPin,Search} from 'lucide-react'
import {createWorker} from 'tesseract.js'
import {branch,carriers,LIMIT,review} from './core'
import {indexStores,parseOcrText,searchStores} from './intake'

let catalog
function loadCatalog(){
  catalog??=fetch('./stores.json').then(r=>{
    if(!r.ok)throw Error()
    return r.json()
  }).then(indexStores).catch(error=>{catalog=null;throw error})
  return catalog
}

export function StoreSearch({recipient,select}){
  const seed=branch(recipient.store)
  const [query,setQuery]=useState(seed.store)
  const [filter,setFilter]=useState(seed.company||recipient.company)
  const [index,setIndex]=useState(null)
  const [error,setError]=useState(false)
  const [limit,setLimit]=useState(30)
  const input=useRef()
  function load(){
    setError(false)
    loadCatalog().then(setIndex).catch(()=>setError(true))
  }
  useEffect(()=>{load();input.current.focus();input.current.select()},[])
  const matches=useMemo(()=>searchStores(index||[],query,filter,limit+1),[index,query,filter,limit])
  const active=branch(query).company||filter
  return <div className="finder">
    <div className="brands">{['','CU','GS25'].map(co=><button key={co} aria-pressed={active===co} onClick={()=>{
      setFilter(co);setQuery(branch(query).store);setLimit(30);input.current.focus()
    }}>{co||'전체'}</button>)}</div>
    <div className="query"><Search/><input type="search" ref={input} aria-label="점포명 또는 주소" placeholder="점포명 또는 주소로 검색" value={query} onChange={e=>{setQuery(e.target.value);setLimit(30)}}/></div>
    <div className="matches" key={query+active}>
      {error?<p role="alert">점포 목록을 불러오지 못했어요. <button className="link" onClick={load}>다시 시도</button></p>
        :!index?<p role="status">점포 목록을 불러오는 중…</p>
        :!branch(query).store?<p>점포명이나 동네를 입력하세요. 예를 들어 ‘성수’ 또는 ‘강남구 역삼동’으로 검색할 수 있어요.</p>
        :!matches.length?<p role="status">검색 결과가 없어요. 다른 검색어나 전체 편의점으로 검색해 보세요. 목록에 직접 입력할 수도 있어요.</p>
        :matches.slice(0,limit).map(({company,store,address,dong},i)=>
          <button key={i} onClick={()=>select({company,store,storeAddress:address})}>
            <span className={'badge '+company}>{company}</span>
            <span><strong>{store}</strong><small>{address}{dong&&!address.includes(dong)?' ('+dong+')':''}</small></span>
          </button>)}
      {matches.length>limit&&<button className="more" onClick={()=>setLimit(limit+30)}>결과 더 보기</button>}
    </div>
    <p className="source"><a href="https://www.data.go.kr/data/15083033/fileData.do" target="_blank" rel="noreferrer">소상공인시장진흥공단 상가정보 · 2026년 9월</a><br/>점포 운영 및 반값택배 수령 가능 여부는 공식 사이트에서 확인하세요.</p>
    <div className="official">{Object.entries(carriers).map(([co,c])=><a key={co} href={c.stores} target="_blank" rel="noreferrer"><MapPin/>{co} 점포 찾기<ArrowUpRight/></a>)}</div>
  </div>
}

async function prepareImage(file){
  const image=new Image()
  const url=URL.createObjectURL(file)
  try{
    image.src=url
    await image.decode()
    const {naturalWidth:w,naturalHeight:h}=image
    const scale=Math.min(3,Math.max(1,1200/w),2400/w,6000/h,Math.sqrt(7500000/(w*h)))
    const canvas=document.createElement('canvas')
    canvas.width=Math.round(w*scale)
    canvas.height=Math.round(h*scale)
    const ctx=canvas.getContext('2d')
    ctx.fillStyle='white'
    ctx.fillRect(0,0,canvas.width,canvas.height)
    ctx.drawImage(image,0,0,canvas.width,canvas.height)
    return canvas
  }finally{URL.revokeObjectURL(url)}
}

export function PhotoInput({add,close}){
  const [text,setText]=useState(null)
  const [fallback,setFallback]=useState('')
  const [known,setKnown]=useState(null)
  const [status,setStatus]=useState('')
  const [error,setError]=useState('')
  const camera=useRef(), gallery=useRef(),task=useRef(),editor=useRef()
  useEffect(()=>()=>{task.current?.worker?.terminate();task.current=null},[])
  const rows=useMemo(()=>parseOcrText(text||'',fallback),[text,fallback])
  const checked=review(rows).map(item=>{
    const {company,store}=item.r
    const key=store.toUpperCase().replace(/[\s()._-]/g,'').replace(/점$/,'')
    return {...item,unmatched:known&&company&&store&&!known.has(company+'|'+key)}
  })
  const bad=checked.filter(x=>!x.ok||x.unmatched).length
  function editLine(line){
    const lines=text.split('\n')
    const from=lines.slice(0,line).reduce((n,s)=>n+s.length+1,0)
    const el=editor.current
    el.focus()
    el.setSelectionRange(from,from+lines[line].length)
    el.scrollTop=line*parseFloat(getComputedStyle(el).lineHeight)
  }
  async function scan(e){
    const file=e.target.files[0]
    e.target.value=''
    if(!file||task.current)return
    setError('')
    if(file.size>25*1024*1024)return setError('25MB 이하의 사진을 선택하세요.')
    const job={}
    task.current=job
    setStatus('사진을 여는 중…')
    let canvas
    try{
      canvas=await prepareImage(file)
      if(task.current!==job)return
      if(!known)loadCatalog().then(list=>setKnown(new Set(list.map(r=>r.company+'|'+r.key.replace(/점$/,''))))).catch(()=>{})
      setStatus('한글 인식 도구를 불러오는 중…')
      const root=new URL('./ocr/',document.baseURI).href
      const worker=job.worker=await createWorker('kor+eng',1,{
        workerPath:root+'worker.min.js',corePath:root,langPath:root,workerBlobURL:false,
        logger:({status,progress})=>{
          if(task.current===job&&status==='recognizing text')setStatus('명단 인식 중 '+Math.round(progress*100)+'%')
        },
        errorHandler:()=>{}
      })
      if(task.current!==job)return
      await worker.setParameters({tessedit_pageseg_mode:'6',preserve_interword_spaces:'1',user_defined_dpi:'300'})
      const {data}=await worker.recognize(canvas)
      if(task.current!==job)return
      if(!data.text.trim())setError('글자를 찾지 못했어요. 명단만 선명하게 잘라 다시 선택하세요.')
      else setText(data.text.trim())
    }catch{
      if(task.current===job)setError(canvas?'인식에 실패했어요. 인터넷 연결을 확인하고 더 작은 사진으로 시도해 주세요.':'사진을 열 수 없어요. JPG 또는 PNG로 다시 선택하세요.')
    }finally{
      if(canvas)canvas.width=canvas.height=0
      job.worker?.terminate()
      if(task.current===job){task.current=null;setStatus('')}
    }
  }
  return <div className="photo">
    <p>한 줄에 한 명씩 이름, 휴대폰 번호, 도착 점포명이 보이도록 찍거나 캡처해 주세요.</p>
    <div className="sample">김하늘 010-0000-0001 CU 연남중앙점<br/>이서준 010-0000-0002 GS25 성수역점</div>
    <div className="photo-buttons">
      <button className="btn blue" disabled={!!status} onClick={()=>gallery.current.click()}><ImagePlus/>사진 선택</button>
      <button className="btn" disabled={!!status} onClick={()=>camera.current.click()}><Camera/>사진 촬영</button>
      <input type="file" hidden ref={gallery} accept="image/*" aria-label="사진 파일" onChange={scan}/>
      <input type="file" hidden ref={camera} accept="image/*" capture="environment" aria-label="카메라 촬영" onChange={scan}/>
    </div>
    <p className="source">사진은 기기에서만 처리해요. 처음에는 인식 도구를 내려받아 시간이 걸릴 수 있어요.</p>
    {status?<p role="status" className="scanning">{status}</p>:null}
    {error&&<p role="alert">{error}</p>}
    {!status&&text!==null&&<>
      <label htmlFor="recognized">인식된 원문 · 미리보기에서 수정할 줄을 누르세요</label>
      <textarea id="recognized" ref={editor} spellCheck="false" value={text} onChange={e=>setText(e.target.value)}/>
      <div className="spread"><label htmlFor="fallback">편의점이 없는 행에 적용</label>
        <select id="fallback" value={fallback} onChange={e=>setFallback(e.target.value)}><option value="">나중에 선택</option><option>CU</option><option>GS25</option></select>
      </div>
      <h3>입력 미리보기 {rows.length}건 {bad>0&&<span> · 확인 필요 {bad}건</span>}</h3>
      <div className="parsed">{checked.slice(0,LIMIT).map(({r,errors,unmatched},i)=><button key={i} onClick={()=>editLine(r.lineIndex)}>
        <strong>{i+1}. {r.name||'이름 누락'}</strong> {r.phone||'번호 누락'}<br/>{r.company||'편의점 미정'} {r.store||'점포명 누락'}
        {Object.keys(errors).length>0?<small>{Object.values(errors)[0]}</small>:unmatched&&<small>점포 목록에 없는 이름이에요. 추가 후 돋보기로 확인하세요.</small>}
      </button>)}</div>
      <p className="source">{rows.length>LIMIT?'한 번에 500건까지 추가할 수 있어요.':'원본과 이름, 번호, 점포명을 대조하세요. 추가 후에도 수정할 수 있어요.'}</p>
    </>}
    <div className="actions"><button className="btn" onClick={close}>취소</button>
      <button className="btn blue" disabled={!!status||!rows.length||rows.length>LIMIT} onClick={()=>add(rows.map(({lineIndex,...r})=>r))}>{rows.length||''}{rows.length?'건 ':''}목록에 추가</button>
    </div>
  </div>
}
