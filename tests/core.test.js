import {test} from 'node:test'
import assert from 'node:assert/strict'
import {parseRows,parseText,review,phone,brand,branch,demo,blank,keyOf,csv} from '../src/core.js'
test('20 mixed recipients, no actual submission',()=>{
 const data=demo()
 assert.equal(data.length,20)
 assert.equal(data.filter(r=>r.company==='CU').length,10)
 assert.ok(review(data).every(x=>x.ok&&x.r.demo))
 assert.ok(review(blank(3)).every(x=>x.empty&&!x.ok))
})
test('Korean spreadsheet with numeric phone and reordered columns',()=>{
 const rows=parseRows([['순번','전화번호','편의점','받는 분','지점명'],[1,1000000001,'지에스','이해솔','해솔점'],[2,'010 0000 0002','씨유','박나래','CU강남점']])
 assert.deepEqual(rows.map(r=>[r.name,r.phone,r.company,r.store]),[['이해솔','010-0000-0001','GS25','해솔점'],['박나래','010-0000-0002','CU','강남점']])
})
test('chat text, slash, whitespace, tabs and CSV in one list',()=>{
 const list=parseText('김하늘 / 010-0000-0001 / CU 연남중앙점\n이서준 01000000002 GS25 성수역점\n성진,01000000003,판교점,GS\n윤서\t01000000004\t씨유\t동탄점')
 assert.ok(review(list).every(x=>x.ok))
 assert.deepEqual(list.map(r=>r.store),['연남중앙점','성수역점','판교점','동탄점'])
})
test('brand aliases and phone normalization',()=>{
 assert.equal(brand('GS 25'),'GS25')
 assert.equal(branch('지에스25 강변점').store,'강변점')
 assert.equal(phone('+82 10-0000-0012'),'010-0000-0012')
 assert.equal(phone('010123'),'010123')
})
test('same shipment needs explicit confirmation, including pending and done',()=>{
 const r=parseText('박서준,01000000001,CU,연희점')[0]
 assert.ok(review([r,r])[1].errors.duplicate)
 assert.ok(review([r],[{...r,done:true}])[0].errors.duplicate)
 assert.ok(review([{...r,allowed:keyOf(r)}],[r])[0].ok)
})
test('missing or conflicting carrier and malformed mobile stay blocked',()=>{
 const rows=parseText('이사람,010-0000-0003,홍대점\n이사람,010-0000-0004,CU,GS25 연남점\n이사람,0103333,CU,잠실점')
 const issues=review(rows)
 assert.ok(issues[0].errors.company&&issues[1].errors.store&&issues[2].errors.phone)
 assert.ok(!issues.some(x=>x.ok))
})
test('quoted CSV, BOM and roundtrip',()=>{
 const r=parseText('\uFEFF이름,전화번호,점포명,편의점\r\n"김하늘",01000000001,"해솔,본점",cu')
 assert.equal(r[0].store,'해솔,본점')
 assert.match(csv([['=SUM(A1:A4)']]),/'=/)
 assert.throws(()=>parseRows([]));assert.throws(()=>parseRows(Array(501).fill(['1'])))
})
