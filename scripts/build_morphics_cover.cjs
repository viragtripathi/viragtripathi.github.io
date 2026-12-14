const fs=require('fs'), zlib=require('node:zlib'),clamp=(x,l,h)=>Math.max(l,Math.min(x,h));
// Use the same point cloud as the interactive article for its static journal cover.
const path=require('node:path');
const dir=path.join(__dirname,'..','journal','morphics');
const html=fs.readFileSync(path.join(dir,'index.html'),'utf8');
const start=html.indexOf('function createSculpture()');
const stop=html.indexOf('function mountCover()',start);
if(start<0 || stop<0) throw Error('Cover renderer not found');
const art=new Function('clamp',html.slice(start,stop)+';return createSculpture()')(clamp);
const w=1040,h=744;
const img={width:w,height:h,data:new Uint8ClampedArray(w*h*4)};
art(img,-.78,.68,0);
let rgba=img.data, data=Buffer.alloc((3*w+1)*h);
for(let i=0,j=0;i<rgba.length;i+=4){if(i%(w*4)==0)j++;let a=rgba[i+3]/255;for(let c=0;c<3;c++)data[j++]=rgba[i+c]*a+[10,16,23][c]*(1-a)}
let uint=x=>{const u=Buffer.alloc(4);u.writeUInt32BE(x);return u}
function ch(t,d){let tag=Buffer.from(t);return Buffer.concat([uint(d.length),tag,d,uint(zlib.crc32(d,zlib.crc32(tag)))])}
fs.writeFileSync(path.join(dir,'knot.png'),Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),ch('IHDR',Buffer.concat([uint(w),uint(h),Buffer.from([8,2,0,0,0])])),ch('IDAT',zlib.deflateSync(data)),ch('IEND',Buffer.alloc(0))]));
