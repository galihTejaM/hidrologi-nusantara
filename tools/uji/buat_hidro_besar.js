const fs=require('fs'),crypto=require('crypto');const N=Number(process.argv[2]||2200)*1048576,out=(require('./folder').TMP+'/big/uji_')+process.argv[2]+'mb.hidro';
const oct=(n,len)=>n.toString(8).padStart(len-1,'0')+'\0';
function th(name,size){const h=Buffer.alloc(512);h.write(name,0);h.write('0000644\0',100);h.write('0000000\0',108);h.write('0000000\0',116);h.write(oct(size,12),124);h.write(oct(Math.floor(Date.now()/1000),12),136);h.write('        ',148);h[156]=48;h.write('ustar\0',257);h.write('00',263);let c=0;for(const b of h)c+=b;h.write(c.toString(8).padStart(6,'0')+'\0 ',148);return h}
const pad=n=>Buffer.alloc((512-n%512)%512);const fd=fs.openSync(out,'w');
const head=Buffer.from(JSON.stringify({format:'hidro-tar-1',project:{name:'Uji besar',desc:'',meta:{},created:'2026-12-07',updated:'2026-12-07',fields:{'#iCN':'70'},tab:0,order:['dem','kml'],files:{}},berkas:{dem:[{name:'dem.tif',type:'image/tiff',last:Date.now(),size:N,path:'berkas/0'}],kml:[{name:'das.kml',type:'application/vnd.google-earth.kml+xml',last:Date.now(),size:5,path:'berkas/1'}]}}));
fs.writeSync(fd,th('hidro.json',head.length));fs.writeSync(fd,head);fs.writeSync(fd,pad(head.length));fs.writeSync(fd,th('berkas/0',N));
const hs=[];const S=64*1048576;for(let o=0;o<N;o+=S){const b=crypto.randomBytes(Math.min(S,N-o));hs.push(crypto.createHash('sha256').update(b).digest()[0]);fs.writeSync(fd,b)}
fs.writeSync(fd,pad(N));fs.writeSync(fd,th('berkas/1',5));fs.writeSync(fd,Buffer.from('<kml>'));fs.writeSync(fd,pad(5));fs.writeSync(fd,Buffer.alloc(1024));fs.closeSync(fd);
console.log(out,fs.statSync(out).size,hs.join(','));
