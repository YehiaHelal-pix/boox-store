const sharp = require('sharp')
const fs = require('node:fs/promises')
async function main() {
  const input='public/images/iphone-official/iphone-17-pro-max-cosmic-orange-front-back.jpg'
  const {data,info}=await sharp(input).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  const {width:w,height:h}=info, seen=new Uint8Array(w*h), queue=new Int32Array(w*h)
  let head=0,tail=0
  function add(i) {
    if(i<0||i>=w*h||seen[i]) return
    seen[i]=1
    const k=i*4, r=data[k],g=data[k+1],b=data[k+2]
    if(Math.min(r,g,b)<225 || Math.max(r,g,b)-Math.min(r,g,b)>22) return
    data[k+3]=0; queue[tail++]=i
  }
  for(let x=0;x<w;x++){add(x);add((h-1)*w+x)}
  for(let y=0;y<h;y++){add(y*w);add(y*w+w-1)}
  while(head<tail){const i=queue[head++],x=i%w,y=Math.floor(i/w);if(x>0)add(i-1);if(x<w-1)add(i+1);if(y>0)add(i-w);if(y<h-1)add(i+w)}
  const file='public/images/iphone-cutouts/iphone-17-pro-max-cosmic-orange-pair.webp'
  const cutout=await sharp(data,{raw:{width:w,height:h,channels:4}}).trim({threshold:12}).png().toBuffer()
  await sharp(cutout).extend({top:45,bottom:45,left:45,right:45,background:{r:0,g:0,b:0,alpha:0}}).webp({quality:90}).toFile(file)
  const src='/images/iphone-cutouts/iphone-17-pro-max-cosmic-orange-pair.webp'
  const manifest=JSON.parse(await fs.readFile('src/lib/optimized-images.json','utf8'))
  const meta=await sharp(file).metadata(), id=Buffer.from(src).toString('base64url')
  manifest[src]=[]
  for(const width of [360,720,Math.min(1200,meta.width)].filter((v,i,a)=>v<=meta.width&&a.indexOf(v)===i)){
    const name=id+'-'+width+'.webp'
    await sharp(file).resize({width}).webp({quality:85}).toFile('public/images/optimized/'+name)
    manifest[src].push({width,src:'/images/optimized/'+name})
  }
  await fs.writeFile('src/lib/optimized-images.json',JSON.stringify(manifest))
  console.log('Created transparent front/back',meta.width,meta.height)
}
main().catch(e=>{console.error(e);process.exitCode=1})
