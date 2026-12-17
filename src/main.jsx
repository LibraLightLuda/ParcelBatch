import React, {useEffect, useRef, useState} from 'react'
import {createRoot} from 'react-dom/client'
import { ArrowRight, ArrowUpRight, Check, CheckCircle2, ChevronDown, CircleAlert, CircleHelp, ClipboardPaste, Copy, Download, FileSpreadsheet, FileUp, Info, ListChecks, LockKeyhole, MapPin, Package, PenLine, Plus, RotateCcw, ScanLine, Search, ShieldCheck, Sparkles, Trash2, X } from 'lucide-react'
import {readSheet} from 'read-excel-file/browser'
import {carriers, blank, demo, empty, keyOf, LIMIT, row, phone, parseRows, parseText, review, tidy, csv, branch} from './core'
import {PhotoInput,StoreSearch} from './Intake.jsx'
import Delivery from './Delivery'
import logoXml from './mark.svg?raw'
import template from './template.xlsx?url'
import './style.css'

const BRANDS=Object.keys(carriers)
const states={held:'미제출',unknown:'예약 확인 필요'}
function recover(r){
  if(r.state==='submitting')return {...r,state:'unknown',detail:'기존 예약 내역을 확인하세요.'}
  if(['working','queued'].includes(r.state))return {...r,state:'held',detail:'예약 여부를 확인하세요.'}
  return r
}
const cache='moa-v1'
function restored(){
  try {return JSON.parse(sessionStorage.getItem(cache))}catch{return null}
}
const initial=restored()
const formatTime=()=>new Date().toLocaleString('ko-KR',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})
function Brand({co}){return co==='CU'?<b className="cu">CU</b>:<b className="gs">GS<span>25</span></b>}
function Dialog({title,children,close}){
  const ref=useRef()
  useEffect(()=>{const d=ref.current;d.showModal();return ()=>d.close()},[])
  return <dialog ref={ref} onCancel={close} onClick={e=>{if(e.target===ref.current)close()}} aria-label={title}>
    <div className="dialog-content"><div className="spread"><h2>{title}</h2><button className="icon" aria-label="닫기" onClick={close}><X/></button></div>{children}</div>
  </dialog>
}
const example='김하늘\t010-0000-0001\tCU\t연남중앙점\n이서준\t010-0000-0002\tGS25\t성수역점'
function Paste({add,close,notify}){
  const [value,set]=useState('')
  const [company,choose]=useState('')
  function apply(){
    try{
      const parsed=parseText(value)
      add(parsed.map(r=>r.company||!company?r:{...r,company}))
    }catch(e){notify(e.message)}
  }
  return <>
    <p>한 줄에 한 명씩 입력하세요. 엑셀 표를 그대로 붙여넣거나 쉼표, 슬래시, 공백으로 구분해도 돼요.</p>
    <label className="caption" htmlFor="bulk">받는 분 · 휴대폰 번호 · 편의점 · 도착 점포명</label>
    <textarea id="bulk" autoFocus value={value} onChange={e=>set(e.target.value)} placeholder={example}/>
    <div className="spread"><label htmlFor="default">편의점이 없는 행에 적용</label>
      <select id="default" value={company} onChange={e=>choose(e.target.value)}><option value="">나중에 선택</option><option>CU</option><option>GS25</option></select>
    </div>
    <div className="actions"><button className="btn" onClick={close}>취소</button><button className="btn blue" disabled={!value.trim()} onClick={apply}>목록에 추가</button></div>
  </>
}
function CopyButton({label,value,notify,small=false}){
  return <button className={small?'icon':'copy'} disabled={!value} title={label+' 복사'} aria-label={label+' 복사'} onClick={async()=>{
    try{await navigator.clipboard.writeText(value);notify(label+' 복사 완료')}
    catch{window.prompt(label+' 복사',value)}
  }}>{!small&&value}<Copy/></button>
}
function Guide(){
  return <div className="guide">
    <h3>1. 명단을 한 번에 추가하세요</h3>
    <p>엑셀 양식에 입력하거나 표의 첫 칸에 여러 행을 붙여넣으세요. XLSX 첫 시트와 CSV, TSV, TXT 파일을 최대 500건까지 읽습니다. 한 줄에 한 명씩 아래처럼 넣어도 됩니다.</p>
    <pre>김하늘 / 010-0000-0001 / CU 연남중앙점{'\n'}이서준 01000000002 GS25 성수역점</pre>
    <p>사진으로 입력을 누르면 촬영한 명단이나 캡처에서 한 줄씩 정보를 읽어요. 원본과 대조하고 인식된 원문을 수정한 다음 목록에 추가하세요.</p>
    <h3>2. 입력 오류와 중복을 확인하세요</h3>
    <p>체크한 행의 편의점을 한 번에 변경할 수 있어요. 점포명 옆 돋보기를 누르면 실제 점포명이나 주소로 검색해 선택할 수 있어요. 점포 운영 여부와 수령 가능 여부는 공식 사이트에서 확인해 주세요.</p>
    <h3>3. 예약 명단을 활용하세요</h3>
    <p>예약 시작하기를 누르면 명단이 진행 내역으로 이동하고 공식 예약 페이지가 열립니다. 항목을 눌러 복사한 뒤 공식 사이트에서 직접 입력하고 예약하세요. 예약번호를 확인한 후 완료로 표시할 수 있습니다.</p>
    <h3>개인정보 관리</h3>
    <p>명단은 현재 브라우저 탭에 저장됩니다. 공용 PC에서는 작업 후 전체 삭제를 누르고 내려받은 파일과 클립보드를 정리하세요.</p>
  </div>
}
function App(){
  const [rows,setRows]=useState(()=>initial?.rows||blank(5))
  const [jobs,setJobs]=useState(()=>(initial?.jobs||[]).map(recover))
  const [page,setPage]=useState(initial?.jobs?.length&&initial.page==='jobs'?'jobs':'edit')
  const [modal,setModal]=useState(null)
  const [toast,setToast]=useState('')
  const [picked,pick]=useState([])
  const [filter,filterBy]=useState('전체')
  const [drag,setDrag]=useState(false)
  const [busy,setBusy]=useState(false)
  const [saved,setSaved]=useState(true)
  const [undo,setUndo]=useState(null)
  const file=useRef(),timer=useRef()
  const edit=page==='edit'
  const checked=review(rows,jobs)
  const filled=checked.filter(x=>!x.empty)
  const ready=filled.filter(x=>x.ok)
  const bad=filled.length-ready.length
  const demoMode=filled.some(x=>x.r.demo)
  const waiting=jobs.filter(r=>!r.done)
  const done=jobs.filter(r=>r.done)
  const visible=jobs.filter(r=>filter==='전체'||(filter==='예약 완료'?r.done:!r.done))
  const close=()=>{setToast('');setModal(null)}
  function notify(text,revert=null){
    clearTimeout(timer.current)
    setToast(text);setUndo(revert?()=>revert:null)
    timer.current=setTimeout(()=>{setToast('');setUndo(null)},revert?7000:3400)
  }
  function nav(p){
    setPage(p);filterBy('전체');pick([]);window.scrollTo(0,0)
    setUndo(null);setToast('')
  }
  function update(id,patch){
    setRows(list=>list.map(r=>r.id===id?{...r,...('company' in patch||'store' in patch?{storeAddress:''}:{}),...patch}:r))
  }
  function reset(list){setRows(list.length?list:blank(5));pick([])}
  function remove(ids){
    const removed=rows.filter(r=>ids.includes(r.id))
    reset(rows.filter(r=>!ids.includes(r.id)))
    if(removed.some(r=>!empty(r)))notify(removed.length+'개 행을 삭제했어요.',()=>setRows(list=>[...list.filter(r=>!empty(r)),...removed]))
  }
  function addLines(n){
    if(rows.length+n>LIMIT)return notify('목록은 최대 500행까지 만들 수 있어요.')
    setRows([...rows,...blank(n)])
    requestAnimationFrame(()=>document.getElementById('r'+rows.length)?.focus())
  }
  function add(list){
    
    const keep=rows.filter(r=>(!empty(r)||r.extra)&&!r.demo)
    if(keep.length+list.length>LIMIT)return notify('기존 명단을 포함해 최대 500건까지 입력할 수 있어요.')
    reset([...keep,...list]);close();nav('edit');notify(list.length+'건을 불러왔어요.')
  }
  async function loadFile(f){
    if(!f||busy)return
    if(f.size>5*1024*1024)return notify('5MB 이하의 파일을 선택하세요.')
    setBusy(true)
    try{
      let records
      if(/\.xlsx$/i.test(f.name)){
        let table
        try{table=await readSheet(f)}catch{throw Error('엑셀 파일을 읽지 못했어요. XLSX 양식을 확인하세요.')}
        records=parseRows(table)
      }else if(/\.(csv|txt|tsv)$/i.test(f.name)){
        const bytes=await f.arrayBuffer()
        let text=new TextDecoder().decode(bytes)
        if(text.includes('\uFFFD'))text=new TextDecoder('euc-kr').decode(bytes)
        records=parseText(text)
      }else throw Error('XLSX, CSV, TSV, TXT 파일을 선택하세요.')
      add(records)
    }catch(e){notify(e.message)}finally{setBusy(false)}
  }
  function pasteTable(e){
    const raw=e.clipboardData.getData('text/plain')
    if(!/[\t\n\r]/.test(raw.trim())&&!(raw.match(/[,/|;]/g)?.length>=2))return
    e.preventDefault()
    try{add(parseText(raw))}catch(err){notify(err.message)}
  }
  useEffect(()=>{
    try{
      if(!jobs.length&&!rows.some(r=>!empty(r)))sessionStorage.removeItem(cache)
      else sessionStorage.setItem(cache,JSON.stringify({jobs,rows,page}))
    }catch{setSaved(false)}
  },[rows,jobs,page])
  function markDone(id){
    setJobs(list=>list.map(r=>r.id===id?{...r,done:true,time:formatTime()}:r))
  }
  function launch(co){
    window.open(carriers[co].reserve,'_blank','noopener,noreferrer')
  }
  function start(){
    const next=[...jobs,...ready.map(({r})=>({...tidy(r),time:formatTime(),done:false}))]
    setJobs(next);reset([]);nav('jobs');close()
    const brands=BRANDS.filter(co=>ready.some(({r})=>r.company===co))
    if(brands.length)launch(brands[0])
  }
  function returnToEdit(id){
    const item={...jobs.find(r=>r.id===id),state:undefined,detail:'',number:''}
    if(rows.filter(r=>!empty(r)).length>=LIMIT)return notify('입력 목록의 공간을 확보하세요.')
    setJobs(jobs.filter(r=>r.id!==id));reset([row({...item,done:false}),...rows.filter(r=>!empty(r))]);nav('edit')
  }
  function exportList(){
    const list=edit?filled.map(x=>x.r):jobs
    const blob=new Blob([csv([['받는 분','휴대폰 번호','편의점','도착 점포명','상태','처리 시각','예약번호','확인 사항'],...list.map(r=>[r.name,phone(r.phone),r.company,r.store,edit?'작성 중':r.done?'예약 완료':states[r.state]||'대기',r.time||'',r.number||'',r.detail||''])])],{type:'text/csv;charset=utf-8'})
    const url=URL.createObjectURL(blob),a=document.createElement('a')
    a.href=url;a.download='택배모아_'+(edit?'입력목록':'진행내역')+'.csv';a.click()
    setTimeout(()=>URL.revokeObjectURL(url),3000)
  }
  function jumpError(){
    const issue=checked.find(x=>!x.empty&&!x.ok)
    const tr=document.getElementById(issue.r.id)
    tr.scrollIntoView({block:'center',behavior:'smooth'})
    tr.querySelector('.invalid input, .invalid button, .problem button, input[type=text]')?.focus({preventScroll:true})
    notify(Object.values(issue.errors)[0])
  }
  const summaryList=edit?filled.map(x=>x.r):jobs.filter(j=>!j.done)
  const selected=picked.length>0
  const confirmAction=(title,body,button,ok)=>setModal({title,body,button,ok})
  function clearAll(){confirmAction('모든 정보를 삭제할까요?','입력 목록과 진행 내역을 지워요. 공식 사이트에 이미 등록한 예약은 유지됩니다.','전체 삭제',()=>{
    reset([]);setJobs([]);nav('edit')
  })}
  const openGuide=()=>setModal('guide')
  return <>
    <header><div className="wrap header">
      <button className="wordmark" onClick={()=>nav('edit')}><img src={'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(logoXml)} alt=""/>택배모아</button>
      <nav><button aria-current={edit?'page':undefined} onClick={()=>nav('edit')}>일괄 등록</button>
        <button aria-current={!edit?'page':undefined} onClick={()=>nav('jobs')}>진행 내역{waiting.length>0&&<span className="count">{waiting.length}</span>}</button></nav>
      <div className="tools"><span><LockKeyhole/>{saved?'이 탭에만 저장':'저장 안 됨'}</span><i/><button onClick={openGuide}><CircleHelp/>사용 가이드</button></div>
    </div></header>
    <main className="wrap" onDragOver={e=>{e.preventDefault();if(edit)setDrag(true)}} onDragLeave={e=>{if(!e.currentTarget.contains(e.relatedTarget))setDrag(false)}} onDrop={e=>{e.preventDefault();setDrag(false);if(edit)loadFile(e.dataTransfer.files[0])}}>
      {edit?<section className="hero">
        <Delivery/><div className="hero-inner">
        <h1>편의점 택배 일괄 등록</h1>
        <p>CU와 GS25 반값택배, 받는 분 정보를 한 번에 입력하세요.</p>
        <div className="hero-btns">
          <button className="btn blue" onClick={()=>setModal('paste')}><ClipboardPaste/>여러 건 붙여넣기</button>
          <button className="btn photo-btn" onClick={()=>setModal('photo')}><ScanLine/>사진으로 입력</button>
          <button className="btn" onClick={()=>file.current.click()} disabled={busy}><FileSpreadsheet/>{busy?'읽는 중…':'엑셀 불러오기'}</button>
          <a href={template} download="택배모아_입력양식.xlsx"><Download/>양식 다운로드</a>
          <input ref={file} aria-label="엑셀 파일" hidden type="file" accept=".xlsx,.csv,.tsv,.txt" onChange={e=>{loadFile(e.target.files[0]);e.target.value=''}}/>
        </div></div>
      </section>:<div className="history-head"><h1>진행 내역</h1><p>공식 사이트에서 예약번호를 받은 건만 완료로 표시해 주세요.</p>{waiting.length>0&&<div className="openers">{BRANDS.map(co=>waiting.some(r=>r.company===co)&&<button key={co} className="btn" onClick={()=>launch(co)}><Brand co={co}/> 예약 창 열기<ArrowUpRight/></button>)}</div>}</div>}
      <div className="layout">
        {edit?<section className="panel recipients">
          <div className="toolbar spread">
            <h2>받는 분 목록 <span className="count">{filled.length}건</span></h2>
            <div className="inline">
            {filled.length===0?<button onClick={()=>reset(demo())}><Sparkles/>예시 20건</button>:<button onClick={exportList}><Download/>CSV 저장</button>}
            <i/><button className="link" onClick={()=>addLines(1)}><Plus/>행 추가</button>
            </div>
          </div>
          {demoMode&&<div className="notice"><Info/>연습용 명단이에요. 새 명단을 불러오면 예시는 사라져요.<button onClick={()=>reset(rows.filter(r=>!r.demo))}>예시 지우기</button></div>}
          {selected&&<div className="selection"><b>{picked.length}개 선택</b>{BRANDS.map(co=><button key={co} onClick={()=>{setRows(rows.map(r=>picked.includes(r.id)?{...r,company:co,storeAddress:''}:r));pick([])}}>{co}로 변경</button>)}<button onClick={()=>remove(picked)}><Trash2/>삭제</button><button className="icon" aria-label="선택 해제" onClick={()=>pick([])}><X/></button></div>}
          <div className="table" role="group" aria-label="받는 분 정보" onPaste={pasteTable}>
            <div className="grid th">
              <input type="checkbox" aria-label="전체 선택" ref={el=>{if(el)el.indeterminate=selected&&picked.length!==rows.length}} checked={picked.length===rows.length} onChange={e=>pick(e.target.checked?rows.map(r=>r.id):[])}/>
              <span>No.</span><span>받는 분</span><span>휴대폰 번호</span><span>편의점</span><span>도착 점포명</span><span/>
            </div>
            {checked.map(({r,errors,ok},i)=>{
              const hasError=Object.keys(errors).length>0
              const err=errors.duplicate||errors.extra||Object.values(errors)[0]
              const field=(k,placeholder,label)=><div className={'cell '+k+(errors[k]?' invalid':'')}>
                <input id={k==='name'?'r'+i:undefined} type={k==='phone'?'tel':'text'} autoComplete="off" aria-label={(i+1)+'행 '+label} value={r[k]} placeholder={placeholder} aria-invalid={!!errors[k]} onChange={e=>update(r.id,{[k]:e.target.value})}
                  onBlur={()=>{if(k==='phone')update(r.id,{phone:phone(r.phone)})
                    if(k==='store'){
                      const d=branch(r.store)
                      if(d.company&&(!r.company||d.company===r.company))update(r.id,{company:d.company,store:d.store})
                    }}}
                  onKeyDown={e=>{if(e.key==='Enter'){
                    e.preventDefault();if(i===rows.length-1)addLines(1);else document.getElementById('r'+(i+1)).focus()
                  }}}/>
                {k==='store'&&<button className="icon lookup" title="점포 검색" aria-label={(i+1)+'행 점포 검색'} onClick={()=>setModal({title:'도착 점포 검색',recipient:r})}><Search/></button>}
              </div>
              return <div id={r.id} key={r.id} className={'row '+(picked.includes(r.id)?'picked':'')}>
                <div className="grid">
                  <input type="checkbox" aria-label={(i+1)+'행 선택'} checked={picked.includes(r.id)} onChange={e=>pick(e.target.checked?[...picked,r.id]:picked.filter(v=>v!==r.id))}/>
                  <span className="num">{ok?<CheckCircle2 aria-label="입력 완료"/>:i+1}</span>
                  {field('name','이름','받는 분')}{field('phone','010-0000-0000','휴대폰 번호')}
                  <div className={'switch'+(errors.company?' invalid':'')}>{BRANDS.map(co=>
                    <button key={co} aria-label={(i+1)+'행 '+co} aria-pressed={r.company===co} onClick={()=>update(r.id,{company:co})}><Brand co={co}/></button>)}</div>
                  {field('store','점포명 입력','도착 점포명')}
                  <button className="icon delete" title="행 삭제" aria-label={(i+1)+'행 삭제'} onClick={()=>remove([r.id])}><Trash2/></button>
                </div>
                {r.storeAddress&&<div className="address"><MapPin/>{r.storeAddress}</div>}
                {hasError&&<div className="problem"><CircleAlert/>{err} {errors.duplicate&&<button onClick={()=>update(r.id,{allowed:keyOf(r)})}>별도 발송으로 허용</button>}
                {errors.extra&&<><span>{r.extra}</span><button onClick={()=>update(r.id,{extra:''})}>확인했어요</button></>}</div>}
              </div>
            })}
          </div>
          <button className="more" onClick={()=>addLines(5)}><Plus/>5행 추가</button>
        </section>:<section className="panel progress">
          <div className="toolbar spread"><h2>예약 목록 <span className="count">{jobs.length}건</span></h2>
            <div className="inline">{jobs.length>0&&<button onClick={exportList}><Download/>CSV 저장</button>}
              <select aria-label="상태 필터" value={filter} onChange={e=>filterBy(e.target.value)}>{['전체','대기','예약 완료'].map(s=><option key={s}>{s}</option>)}</select></div></div>
          {!visible.length&&<div className="empty"><ListChecks/><h3>{jobs.length?'해당하는 내역이 없어요':'진행 중인 예약이 없어요'}</h3><button className="btn" onClick={()=>jobs.length?filterBy('전체'):nav('edit')}>{jobs.length?'전체 보기':'명단 입력하기'}</button></div>}
          {visible.map(r=><div key={r.id} className="job">
            <div className="spread">
              <div className="inline"><Brand co={r.company}/><span className={r.done?'complete':'pending'}>{r.done?'예약 완료':states[r.state]||'대기'}</span><small>{r.time}</small></div>
              <div className="inline">{r.number?<b className="receipt">예약번호 {r.number}</b>:r.state==='held'?<button onClick={()=>returnToEdit(r.id)}><PenLine/>수정</button>:r.state==='unknown'&&!r.done?<a className="link" href={carriers[r.company].history} target="_blank" rel="noreferrer">공식 내역 확인<ArrowUpRight/></a>:!r.done?<><button onClick={()=>returnToEdit(r.id)}><PenLine/>수정</button>
                <button className="link" onClick={()=>confirmAction('예약번호를 받으셨나요?',r.name+' · '+r.company+' '+r.store+' 건을 완료로 기록합니다. 이 버튼으로 공식 예약이 제출되지는 않아요.','예약 완료 표시',()=>markDone(r.id))}><Check/>완료 표시</button></>:<button onClick={()=>setJobs(jobs.map(j=>j.id===r.id?{...j,done:false}:j))}><RotateCcw/>대기로 변경</button>}</div>
            </div>
            {r.detail&&!r.done&&<p className="job-detail">{r.detail}</p>}
            {r.state==='unknown'&&<div className="resolve"><button onClick={()=>{
              const number=window.prompt('공식 내역에서 확인한 예약번호를 입력하세요.')?.trim()
              if(!number)return
              if(!/^[A-Za-z0-9-]{6,30}$/.test(number)||jobs.some(j=>j.number===number))return notify('예약번호가 잘못됐거나 이미 등록됐어요.')
              setJobs(jobs.map(j=>j.id===r.id?{...j,number,state:'done',done:true,detail:'',time:formatTime()}:j))
            }}>예약번호 기록</button><button onClick={()=>confirmAction('공식 내역에서 미접수를 확인했나요?', '이미 접수된 건을 다시 보내면 중복 예약됩니다.','미접수 확인',()=>setJobs(jobs.map(j=>j.id===r.id?{...j,id:crypto.randomUUID(),state:'held',detail:'미접수 직접 확인'}:j)))}>미접수 확인</button></div>}
            {r.storeAddress&&<div className="address"><MapPin/>{r.storeAddress}</div>}
            <div className="fields">{['name','phone','store'].map((k,i)=><CopyButton key={k} label={['이름','번호','점포명'][i]} value={r[k]} notify={notify}/>)}</div>
          </div>)}
        </section>}
        <aside>
          <section className="panel summary">
            <h2><Package/>{edit?'예약 요약':'예약 진행'}</h2>
            {BRANDS.map(co=>{
              const count=summaryList.filter(r=>r.company===co).length
              return <div className="sumrow" key={co}><span><span className={'badge '+co}><Brand co={co}/></span> 반값택배</span>
                {!edit&&waiting.some(r=>r.company===co)?<button className="link" onClick={()=>launch(co)}>공식 예약 열기<ArrowUpRight/></button>:<strong>{count}건</strong>}</div>
            })}
            <hr/>
            {edit?<><div className="sumrow"><span><em className="amber"/>확인 필요</span>
              {bad?<button className="error-count" onClick={jumpError}>{bad}건<ChevronDown/></button>:<strong>0건</strong>}</div>
              <div className="sumrow total"><span><em/>예약 준비 완료</span><strong>{ready.length}건</strong></div>
              <button className="btn blue primary" onClick={()=>{
                if(!filled.length){setToast('');setModal('paste');return}
                if(bad){jumpError();return}
                setToast('');setModal('review')
              }}>{bad?'입력 오류 확인':demoMode?'예시 미리보기':'예약 시작하기'}<ArrowRight/></button>
              <p className="note">정리한 명단을 공식 예약 사이트에서 직접 등록하세요.</p></>:<>
              <div className="sumrow total"><span>예약 완료</span><strong>{done.length} / {jobs.length}건</strong></div>
              <progress value={done.length} max={jobs.length||1}/>
              <p>편의점별 공식 예약 사이트를 열고 목록에서 이름, 번호, 점포명을 클릭해 복사하세요.</p>
              <button className="btn primary" onClick={()=>nav('edit')}><Plus/>명단 추가하기</button>
            </>}
          </section>
          <div className="hint"><ShieldCheck/><div><h3>개인정보 보호</h3><p>명단은 이 기기에서만 보관해요. 공용 PC에서는 이용 후 전체 삭제를 눌러 주세요.</p></div></div>
        </aside>
      </div>
      <footer><span>택배모아 <span>·</span> 비공식 편의점 택배 예약 도우미</span>
        <button onClick={clearAll}><Trash2/>전체 삭제</button></footer>
    </main>
    {drag&&<div className="drop"><FileUp/>여기에 파일을 놓으세요</div>}
    {modal&&<Dialog key={modal.title||modal} title={modal.title||{photo:'사진으로 입력',paste:'여러 건 붙여넣기',guide:'사용 가이드',review:demoMode?'예시 명단 미리보기':'예약 정보 확인'}[modal]} close={close}>
      {modal.recipient?<StoreSearch recipient={modal.recipient} select={patch=>{update(modal.recipient.id,patch);close()}}/>:modal==='photo'?<PhotoInput add={add} close={close}/>:modal==='paste'?<Paste add={add} close={close} notify={notify}/>:modal==='guide'?<Guide/>:modal==='review'?<>
        <p>{demoMode?'연습용 명단은 실제 예약에 사용되지 않아요.':'명단을 진행 내역에 저장하고 공식 예약 사이트를 엽니다. 각 항목을 복사해 직접 등록하세요.'}</p>
        <div className="preview">{ready.map(({r})=><div key={r.id}><Brand co={r.company}/><span>{r.name}</span><span>{phone(r.phone)}</span><span>{r.store}{r.storeAddress&&<small>{r.storeAddress}</small>}</span></div>)}</div>
        <p className="light">점포 운영 여부는 공식 사이트에서 확인하세요. 예약번호 발급 전에는 예약이 완료되지 않습니다.</p>
        <div className="actions"><button className="btn" onClick={close}>돌아가기</button>
          {demoMode?<button className="btn blue" onClick={()=>{reset(rows.filter(r=>!r.demo));setModal('paste')}}>내 명단 입력하기</button>:<button className="btn blue" onClick={start}>{ready.length}건 예약 진행<ArrowRight/></button>}</div>
      </>:<><p>{modal.body}</p><div className="actions"><button className="btn" onClick={close}>취소</button><button className="btn blue" onClick={()=>{modal.ok();close()}}>{modal.button}</button></div></>}
      {toast&&<div role="status" className="feedback">{toast}</div>}
    </Dialog>}
    {!modal&&toast&&<div className="toast" role="status">{toast}{undo&&<button onClick={()=>{undo();setToast('')}}>실행 취소</button>}</div>}
  </>
}
createRoot(document.getElementById('root')).render(<App/>)