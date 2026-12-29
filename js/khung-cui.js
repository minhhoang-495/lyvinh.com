/* Đoạn khung cửi cuối trang cau-chuyen.html (kiểu dáng ở css/khung-cui.css).
   Mọi thứ phụ thuộc p = số màn hình đã cuộn kể từ lúc khung hình được ghim:
     0,1–0,75  nền tối dần, ảnh 1 hiện tại chỗ       3,1        câu trích dẫn trên ảnh 3
     0,66      đoạn chữ 1                            3,85–4,35  ảnh 3 tắt, câu trích dẫn đứng một mình
     1,98      đoạn chữ 2 trên ảnh 2                 4,8–5,45   trích dẫn lùi ra sau, nền sáng lên, câu kết hiện */
(function(){
'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],cl=v=>Math.min(1,Math.max(0,v)),ease=t=>t*t*(3-2*t);
const san=$('#khung-cui');if(!san)return;
const still=matchMedia('(prefers-reduced-motion: reduce)').matches,root=document.documentElement;
const khung=$('.kc-khung'),nen=$('.kc-nen'),A=$$('.kc-anh'),L=$$('.kc-loi'),chi=$('.kc-chi'),ket=$('.kc-ket');
const TOI=[27,19,14],SANG=[241,232,214];
const vaoAnh=[0,1.9,3.0],vaoChu=[.58,1.9,3.0],raChu=[1.72,2.75,9],F=.22;
const tron=(a,b,t)=>'rgb('+a.map((x,i)=>Math.round(x+(b[i]-x)*t))+')';
// nâu trung gian khi chuyển từ nền be sang nâu đen
let goc=SANG;
const nenTrang=()=>{const m=goc=(getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g)||goc).map(Number).slice(0,3);return m[0]+m[1]+m[2]<300?[30,23,17]:[146,112,82]};
let giua=nenTrang();

function ve(){
  const h=khung.offsetHeight||innerHeight,r=san.getBoundingClientRect(),p=-r.top/h;
  // 1. nền: phủ mờ dần lên cuối chương 3, tối hẳn; cuối đoạn thì sáng trở lại
  const e=ease(cl((p-.08)/.67)),s=ease(cl((p-5)/.45));
  nen.style.opacity=Math.min(1,e*2);
  nen.style.background=p<4?tron(giua,TOI,cl(e*2-1)):s<.5?tron(TOI,[146,112,82],s*2):tron([146,112,82],SANG,s*2-1);
  // 2. ảnh: ảnh 1 hiện tại chỗ và rõ hẳn trước khi nền tối hết; ảnh 3 chìm vào nền khi câu trích dẫn còn đó
  const o=A.map((_,i)=>i?cl((p-vaoAnh[i]+.1)/.4):ease(cl((p-.1)/.55))),tat=1-ease(cl((p-3.85)/.5));
  A.forEach((el,i)=>{el.style.opacity=o[i+1]>=1?0:o[i]*tat;if(!still)el.style.transform='scale('+(1.09-.07*cl((p-vaoAnh[i])/1.6))+')'});
  // 3. chữ: cả ba đoạn hiện cùng một kiểu
  L.forEach((el,i)=>{
    const v=cl((p-vaoChu[i]-.08)/F),ra=cl((p-raChu[i])/F),lui=i===2?ease(cl((p-4.8)/.4)):0,q=v*(1-cl(ra*1.4))*(1-lui);
    el.style.opacity=q;el.classList.toggle('hien',q>.7||lui>0);
    if(!still){el.style.setProperty('--y',(1-v)*26-ra*18+'px');
      if(i===2){el.style.setProperty('--z',1-lui*.16);el.style.filter=lui>0?'blur('+(lui*7).toFixed(1)+'px)':'none'}}});
  // 4. sợi chỉ: đầu trên là chỗ sợi chỉ của chương 3 chạm mép trái, đi lên cùng trang; đầu dưới dài dần tới đáy
  const tren=Math.max(0,1-p),duoi=.8+.2*cl(p/4.4);
  chi.style.visibility=duoi>tren&&p<5.3?'visible':'hidden';
  chi.style.transform='translateY('+tren*h+'px) scaleY('+Math.max(0,duoi-tren)+')';
  chi.style.opacity=1-cl((p-4.8)/.4);
  // 5. câu kết
  ket.classList.toggle('vao',p>(ket.classList.contains('vao')?5.2:5.3));
  // 6. thanh đầu trang đổi màu theo nền
  // (sang = nền sáng, toi = nền tối, roi = khung hình đã rời ghim nên thanh cần nền để chữ không chồng nhau)
  const hd=$('.dau-trang'),con=r.bottom>(hd?hd.offsetHeight:0),nenToi=giua[0]<100,cu=root.dataset.khung||'';
  const moi=!con||e<=.02?'':s>.5?(r.bottom<h-1?'roi':'sang'):e>.42||nenToi?'toi':'sang';
  // lúc nền mới tối dần, thanh mang đúng màu nền lúc đó để che chữ của chương 3 trôi bên dưới
  if(hd)hd.style.background=con&&e>.02&&e<.5?tron(goc,giua,e*2):'';
  if(moi!==cu){if(moi)root.dataset.khung=moi;else delete root.dataset.khung;if(window.lvHeader)window.lvHeader()}
}
let cho=false;const goi=()=>{if(!cho){cho=true;requestAnimationFrame(()=>{cho=false;ve()})}};
addEventListener('scroll',goi,{passive:true});addEventListener('resize',goi);addEventListener('load',goi);
const io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){io.disconnect();san.classList.add('tai')}},{rootMargin:'150% 0px'});io.observe(san);

// ---------- nút hình chiếc khăn kì lưng ----------
// dệt sẵn một tấm phẳng (chữ thêu nằm trong vải) rồi vẽ từng dải hẹp nhấp nhô theo sóng
{const cv=$('#kc-khan'),a=cv.parentNode,x=cv.getContext('2d'),flat=document.createElement('canvas'),flatD=document.createElement('canvas'),CHU='Các mẫu khăn dệt thủ công';
const NEN=['#FBF8F3','#E9E2D8'],SOC=[['#2B3C59','#1E2C45'],['#2468AE','#1A5596'],['#4AA5DB','#358FC6']];
let W,H,D,L0,R0,w,h,tua=[],hov=0,muc=0,mo=0,t0=0,thay=false,chay=false,cu=0;
const rnd=(n=>()=>(n=(n*16807)%2147483647)/2147483647)(77);
// màu sợi dọc theo khoảng cách tới mép khăn: xanh than, xanh lam, xanh da trời
const mau=v=>{const m=Math.min(v,1-v),k=[.075,.16,.245].findIndex(b=>m>=b&&m<b+.054);return k<0?NEN:SOC[k]};
function det(flat,net){                                              // mặt vải dệt chéo ô nhỏ như ảnh sản phẩm
  const g=flat.getContext('2d'),c=1.6,q=2.7;flat.width=w*D;flat.height=h*D;g.scale(D,D);g.fillStyle='#DED5C9';g.fillRect(0,0,w,h);
  for(let j=0;j*c<h;j++){const m=mau((j+.5)*c/h),nen=m===NEN;for(let i=0;i*q<w;i++){const up=(i+j)%2;
    g.fillStyle=up?m[0]:nen?m[1]:((i+j*3)%8<2?'#CFD3D6':m[1]);g.fillRect(i*q+.2,j*c+.2,q+(up?.9:-.3),c-.45)}}
  // chữ thêu bằng sợi xanh than: mũi chỉ chéo, có bóng nhỏ dưới chân chữ
  const t=document.createElement('canvas');t.width=flat.width;t.height=flat.height;const k=t.getContext('2d');k.scale(D,D);k.textAlign='center';k.textBaseline='middle';
  let co=19;const phong=()=>k.font=net+' '+co+"px 'Be Vietnam Pro',sans-serif";k.font='700 '+co+"px 'Be Vietnam Pro',sans-serif";co=Math.min(co,co*(w-34)/k.measureText(CHU).width);phong();
  k.fillStyle='#22324E';k.fillText(CHU,w/2,h/2+1);k.globalCompositeOperation='source-atop';k.lineWidth=.6;
  for(let X=-h;X<w+h;X+=1.7){k.strokeStyle=(X/1.7|0)%2?'rgba(116,146,190,.62)':'rgba(12,20,36,.5)';k.beginPath();k.moveTo(X,h);k.lineTo(X+h*.55,0);k.stroke()}
  g.save();g.shadowColor='rgba(60,42,28,.5)';g.shadowBlur=1.6*D;g.shadowOffsetY=1.1*D;g.drawImage(t,0,0,w,h);g.restore();
}
function co(){W=a.clientWidth;H=a.clientHeight;D=Math.min(2,devicePixelRatio||1);cv.width=W*D;cv.height=H*D;
  const f=W<340?22:30;L0=f;R0=W-f;w=R0-L0;h=H-38;tua=[];
  const N=Math.round(h/2);for(let k=0;k<2;k++)for(let i=0;i<N;i++){const v=(i+.5)/N;tua.push({k,v,m:mau(v)[0],l:f*(.62+rnd()*.34),b:(rnd()-.5)*9,c:(rnd()-.5)*7,r:rnd()*6.3})}
  det(flat,500);det(flatD,700);veKhan(still?0:cu/1000)}
const song=(u,t)=>{const s=1+muc*.9;return (Math.sin(u*5.2+t*.9)*3+Math.sin(u*11.5-t*.7+1)*.95)*s+(u-.5)*(u-.5)*6-1.4};
function veKhan(t){
  x.setTransform(D,0,0,D,0,0);x.clearRect(0,0,W,H);const y0=(H-h)/2,hi=L0+w*mo;
  // tua: sợi cong mềm, đong đưa; rê chuột thì xoè thêm
  x.lineCap='round';for(const e of tua){if(e.k&&mo<.98)continue;if(!e.k&&mo<=0)continue;
    const u=e.k,d=e.k?1:-1,X=e.k?R0-1:L0+1,Y=y0+e.v*h+song(u,t),q=e.k?cl((mo-.98)/.02):1,l=e.l*q*(1+muc*.14),lac=Math.sin(t*1.3+e.r)*(1.1+muc*2.2),xo=(e.v-.5)*(4+muc*9);
    for(const b of [1,0]){x.strokeStyle=b?'rgba(70,48,30,.2)':e.m;x.lineWidth=b?1.6:1.15;const z=Y+b*1.6;x.beginPath();x.moveTo(X,z);x.bezierCurveTo(X+d*l*.35,z+e.c*.3,X+d*l*.7,z+e.c+lac*.6+xo*.4,X+d*l,z+e.b+lac+xo);x.stroke()}}
  // mặt vải
  const B=1;for(let X=0;X<w*mo;X+=B){const u=X/w,b=Math.min(B,w*mo-X),y=song(u,t),dy=song(u+.012,t)-y;
    for(const [z,m] of [[2,.13],[5,.08],[9,.05]]){x.fillStyle='rgba(70,48,30,'+m+')';x.fillRect(L0+X,y0+y+h-4,b,z+4)}
    x.drawImage(flat,X*D,0,b*D,h*D,L0+X,y0+y,b+.4,h);
    if(muc>.02){x.globalAlpha=Math.min(1,muc*1.15);x.drawImage(flatD,X*D,0,b*D,h*D,L0+X,y0+y,b+.4,h);x.globalAlpha=1}
    const s=dy*.42;x.fillStyle=s>0?'rgba(40,28,20,'+Math.min(.11,s*.17)+')':'rgba(255,255,255,'+Math.min(.22,-s*.36)+')';x.fillRect(L0+X,y0+y,b+.4,h)}
  if(mo>0&&mo<1){x.strokeStyle='#C4525A';x.lineWidth=2;x.beginPath();x.moveTo(hi,y0+song(mo,t)-5);x.lineTo(hi,y0+h+song(mo,t)+5);x.stroke()}
}
function buoc(ts){if(!chay)return;const dt=Math.min(50,ts-cu);cu=ts;muc+=(hov-muc)*Math.min(1,dt*.006);
  if(thay&&mo<1){if(!t0)t0=ts;const z=cl((ts-t0-650)/1500);mo=z*z*(3-2*z)}veKhan(ts/1000);requestAnimationFrame(buoc)}
['pointerenter','focus'].forEach(e=>a.addEventListener(e,()=>hov=1));['pointerleave','blur'].forEach(e=>a.addEventListener(e,()=>hov=0));
new ResizeObserver(co).observe(a);
document.fonts.ready.then(()=>Promise.all([500,700].map(n=>document.fonts.load(n+" 19px 'Be Vietnam Pro'",CHU)))).then(co);
// chỉ chạy khi câu kết đang hiện
new MutationObserver(()=>{const v=ket.classList.contains('vao');if(still){mo=1;veKhan(0);return}
  if(v&&!chay){thay=true;chay=true;cu=performance.now();requestAnimationFrame(buoc)}else if(!v)chay=false}).observe(ket,{attributes:true,attributeFilter:['class']});
}
// phím Tab đi tới chiếc khăn hoặc nút xem lại khi câu kết chưa hiện: cuộn tới đúng lúc nó hiện ra
ket.addEventListener('focusin',()=>{if(ket.classList.contains('vao'))return;const y=san.getBoundingClientRect().top+scrollY+khung.offsetHeight*5.6;if(window.lvScroll)window.lvScroll.sync();scrollTo({top:y,behavior:'instant'})});
ve();
})();
