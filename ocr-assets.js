import {copyFileSync, mkdirSync, readFileSync} from 'node:fs'
import {resolve} from 'node:path'

const assets=new Map()
for(const suffix of ['','simd-','relaxedsimd-']){
  const file='tesseract-core-'+suffix+'lstm.wasm.js'
  assets.set(file,'tesseract.js-core/'+file)
}
for(const file of ['worker.min.js','worker.min.js.LICENSE.txt']){
  assets.set(file,'tesseract.js/dist/'+file)
}
for(const lang of ['kor','eng']){
  const file=lang+'.traineddata.gz'
  assets.set(file,'@tesseract.js-data/'+lang+(lang==='kor'?'/4.0.0/':'/4.0.0_best_int/')+file)
}
assets.set('LICENSE.txt','tesseract.js/LICENSE.md')
const source=file=>resolve('node_modules',assets.get(file))
export default {
  name:'local-ocr',
  configureServer(server){
    server.middlewares.use('/ocr',(req,res,next)=>{
      const file=req.url.slice(1).split('?')[0]
      if(!assets.has(file))return next()
      res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':'application/octet-stream')
      res.end(readFileSync(source(file)))
    })
  },
  writeBundle({dir}){
    mkdirSync(resolve(dir,'ocr'),{recursive:true})
    for(const file of assets.keys())copyFileSync(source(file),resolve(dir,'ocr',file))
  }
}
