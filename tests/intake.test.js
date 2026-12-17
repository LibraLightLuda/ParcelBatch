import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {indexStores, searchStores, parseOcrText} from '../src/intake.js'
import {review} from '../src/core.js'

const stores=indexStores(JSON.parse(readFileSync(new URL('../public/stores.json',import.meta.url),'utf8')))

test('전국 CU와 GS25 검색 자료에 점포명과 주소 포함',()=>{
  for(const brand of ['CU','GS25']){
    assert.ok(stores.filter(r=>r.company===brand).length>14000)
  }
  assert.ok(stores.every(r=>r.store&&r.address))
  assert.equal(searchStores(stores,'').length,0)
  assert.ok(searchStores(stores,'강남구 역삼동','CU').every(r=>r.company==='CU'))
  const [result]=searchStores(stores,'GS 25 성수 역점','CU')
  assert.equal(result.store,'성수역점')
  assert.match(result.address,/아차산로/)
  assert.equal(searchStores(stores,'논현평화','CU')[0].store,'논현평화점')
})

test('동명 점포는 주소별로 유지하고 정확한 점포명 우선',()=>{
  const list=indexStores([['CU','신중앙점','서울',''],['CU','중앙점','부산',''],['CU','중앙점','울산','']])
  assert.deepEqual(searchStores(list,'중앙', '',2).map(r=>r.address),['부산','울산'])
  assert.equal(searchStores(list,'중앙','GS25').length,0)
})

test('OCR 공백과 구분 기호, 회사명, 기본 편의점 처리',()=>{
  const result=parseOcrText('이름 휴대폰 번호 점포명\n1. 김 하 늘 / 010 - 0000 - 0001_ C U 논현 평화점\n이서준 01000000002 G S 2 5 성수역점\n박하나 010.0000.0003 연남점','CU')
  assert.deepEqual(result.map(r=>[r.name,r.phone,r.company,r.store]),[
    ['김하늘','010-0000-0001','CU','논현평화점'],
    ['이서준','010-0000-0002','GS25','성수역점'],
    ['박하나','010-0000-0003','CU','연남점']
  ])
})

test('오인식된 줄도 버리지 않고 전화번호 오류와 중복을 알림',()=>{
  const text='김하늘 070-0000-0001 CU 논현평화점\n불완전한 줄\n이서준 010-0000-0002 GS25 성수역점'
  const rows=parseOcrText(text+'\n'+text.split('\n')[2])
  assert.equal(rows.length,4)
  assert.equal(rows[0].phone,'070-0000-0001')
  assert.equal(rows[0].store,'논현평화점')
  const checked=review(rows)
  assert.ok(checked[0].errors.phone && checked[1].errors.phone && checked[3].errors.duplicate)
})

test('20줄을 순서대로 독립적인 명단으로 변환',()=>{
  const lines=Array.from({length:20},(_,i)=>'김하늘 010-0000-00'+String(i).padStart(2,'0')+' CU 논현평화점')
  const rows=parseOcrText(lines.join('\n'))
  assert.equal(rows.length,20)
  assert.equal(rows[19].phone,'010-0000-0019')
  assert.ok(review(rows).every(x=>x.ok))
})
