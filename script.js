'use strict';
const $=id=>document.getElementById(id);
const bgCanvas=$('bgScene'), bgCtx=bgCanvas.getContext('2d',{alpha:false});
const canvas=$('scene'), c=canvas.getContext('2d',{alpha:true});
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const PI=Math.PI, TAU=PI*2, {sin,cos,pow,sqrt,abs}=Math;
const sat=x=>Math.min(1,Math.max(0,x));
const smooth=x=>(x=sat(x),x*x*(3-2*x));
let seed=12625;
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function normal(){return rand()+rand()+rand()-1.5}
function surface(w,h=w){let s=document.createElement('canvas');s.width=w;s.height=h;return s}
const bg=surface(1), b=bg.getContext('2d');
let W,H,D,S,C,base,topY,starY,rad,scale,night,snow,lights,digits;
function sprite(rgb,kind=0){
  const s=surface(64),g=s.getContext('2d'),grad=g.createRadialGradient(32,32,0,32,32,32);
  const stops=kind===1?[[0,1],[.13,.95],[.23,.46],[.42,.17],[.7,.06],[1,0]]:
   kind===2?[[0,.9],[.56,.72],[.85,.25],[1,0]]:[[0,1],[.27,.98],[.52,.56],[.8,.16],[1,0]];
  for(const [at,a] of stops) grad.addColorStop(at,'rgba('+rgb+','+a+')');
  g.fillStyle=grad;g.fillRect(0,0,64,64);return s;
}
const pearl=sprite('255,250,211'),gold=sprite('255,192,77'),ice=sprite('207,255,246'),green=sprite('42,206,128'),mint=sprite('134,255,185'),rose=sprite('255,85,52');
const glow=sprite('255,172,53',1),ivory=sprite('255,240,154',1),aqua=sprite('32,215,139',1),ruby=sprite('255,48,18',1),haze=sprite('255,209,106',2);
function dot(g,s,x,y,r,a=1){if(a<.004||r<=0)return;g.globalAlpha=Math.min(1,a);g.drawImage(s,x-r,y-r,2*r,2*r)}
function flare(g,x,y,r,a){
  dot(g,glow,x,y,r*1.8,a*.62);
  g.globalAlpha=a;g.drawImage(pearl,x-r*1.35,y-r*.055,r*2.7,r*.11);
  g.drawImage(pearl,x-r*.053,y-r,r*.106,r*2);
  dot(g,pearl,x,y,r*.24,a);
}
function flake(g,x,y,r,angle,a){
  g.save();g.translate(x,y);g.rotate(angle);g.scale(r,r);g.lineWidth=.052;g.strokeStyle='#dcfaeb';g.globalAlpha=a;
  g.beginPath();for(let j=0;j<6;j++){
    g.rotate(PI/3);g.moveTo(0,0);g.lineTo(0,1);
    for(let u of [.4,.68]){g.moveTo(-.19,u+.17);g.lineTo(0,u);g.lineTo(.19,u+.17)}
    g.moveTo(0,.32);g.lineTo(.277,.16);
  }g.stroke();g.restore()
}
// Vẽ sẵn nền trời và các vòng bụi sáng để giảm tải cho điện thoại.
function background(){
  seed=352;
  bg.width=canvas.width;bg.height=canvas.height;b.setTransform(D,0,0,D,0,0);
  const gradient=b.createRadialGradient(C,H*.41,0,C,H*.41,Math.max(W*.61,H*.72));
  gradient.addColorStop(0,'#073024');gradient.addColorStop(.38,'#031911');gradient.addColorStop(.78,'#010a08');gradient.addColorStop(1,'#010505');
  b.fillStyle=gradient;b.fillRect(0,0,W,H);
  b.globalCompositeOperation='lighter';
  const density=Math.min(2,W/H);
  for(let i=0;i<1600*density+390;i++){
    let x=rand()*W,y=rand()*H,sz=(.32+pow(rand(),6)*1.36)*scale;
    dot(b,[gold,pearl,ice,mint][i%4],x,y,sz,.12+rand()*.59)
  }
  for(let i=0;i<95;i++){
    let x=rand()*W,y=rand()*H;
    if(abs(x-C)<rad*.95)continue;
    dot(b,i%4?haze:aqua,x,y,(2+rand()*17)*scale,.016+rand()*.064)
  }
  // Bụi sao trên mặt đất, chiếu thành các vòng elip có chiều sâu.
  for(let i=0;i<12500*density+4500;i++){
    let a=rand()*TAU,r=(.42+pow(rand(),1.8)*Math.max(2.3,C/rad*1.45))*rad;
    let x=C+r*cos(a),y=base+r*.166*sin(a)+normal()*rad*.19;
    if(x<0||x>W)continue;
    let fade=(.23+.77*Math.min(1,rad*1.6/r))*(1-.91*smooth((y-base)/(.11*H))*(1-smooth((abs(x-C)-S*.5)/S)));
    const v=rand();
    dot(b,[gold,pearl,green,ice,gold,mint][i%6],x,y,(.48+v**5*1.85)*scale,(.07+.52*v)*fade);
  }
  for(let j=0;j<3;j++){
    for(let i=0;i<1900;i++){
      let a=rand()*TAU,u=sin(a),r=rad*(1.035+j*.255+.13*cos(a+.5*j)+normal()*(.022+rand()**4*.14));
      let x=C+r*cos(a),y=base+r*.169*u+normal()*scale*2;
      dot(b,i%4?gold:pearl,x,y,(.45+rand()**2*1.35)*scale,(.22+rand()*.65)*(.68+.29*sin(3*a+j*1.8))*(1-.19*j));
    }
  }
  b.globalAlpha=1;
  night=Array.from({length:Math.round(180*density+100)},(_,i)=>({x:rand()*W,y:rand()*H,z:rand(),p:rand()*TAU}));
  snow=Array.from({length:Math.round(85*density+50)},(_,i)=>({x:rand()*W,y:rand()*(H+40),z:rand(),p:rand()*TAU}));
  lights=Array.from({length:155},()=>{let a=rand()*TAU,r=(.8+rand()*2)*rad;return {x:C+cos(a)*r,y:base+sin(a)*r*.17+normal()*rad*.1,p:rand()*TAU}});
}
function sky(t){
  bgCtx.globalCompositeOperation='source-over';bgCtx.globalAlpha=1;bgCtx.drawImage(bg,0,0,W,H);bgCtx.globalCompositeOperation='lighter';
  night.forEach(({x,y,z,p},i)=>{
    const v=.45+.4*sin(p+t*(.46+z));
    if(i%12===0)flare(bgCtx,x,y,(3+7*z)*scale,v*.83);
    else dot(bgCtx,i%3?ivory:aqua,x,y,(2+6*z)*scale,v)
  });
  lights.forEach(({x,y,p},i)=>{
    const v=pow(.5+.5*sin(p+t*1.8),3)*.72;
    if(i%9)dot(bgCtx,i%3?glow:ivory,x,y,7*scale,v);
    else flare(bgCtx,x,y,10*scale,v)
  })
}
function snowfall(t){
  snow.forEach(({x,y,z,p},i)=>{
    y=(y+t*(8+z*22)*scale)%(H+50)-25;
    x+=scale*(sin(p+t*.45)*13+cos(p+t*.27)*11);
    let opacity=.19+z*.47;
    if(y>H*.635&&abs(x-C)<S*.74)opacity*=.32;
    if(i%16===1)flake(c,x,y,(5+z*13)*scale,t*.21+p,opacity*.54);
    else dot(c,i%4?ice:pearl,x,y,(.66+z*z*2.15)*scale,opacity)
  });
}

// Vòng tròn ánh vàng bao quanh các hộp quà dưới chân cây thông (như hình mẫu).
function baseRing(t,progress){
  if(progress<=0||heartMix>.85)return;
  const alpha=smooth(progress/.25)*(1-smooth(heartMix/.75));
  if(alpha<=.01)return;
  const rx=rad*1.32,ry=rad*.35,cy=base+rad*.12;
  bgCtx.save();
  bgCtx.globalCompositeOperation='lighter';
  // Đường ray đôi màu vàng đồng lấp lánh
  for(const [k,lw,col,op] of [[1.04,2.2*scale,'#c88e35',.52],[.96,1.8*scale,'#f7d37e',.62]]){
    bgCtx.beginPath();bgCtx.ellipse(C,cy,rx*k,ry*k,0,0,TAU);
    bgCtx.lineWidth=lw;bgCtx.strokeStyle=col;bgCtx.globalAlpha=op*alpha;bgCtx.stroke();
  }
  // Thanh ngang nhỏ dọc theo vòng tròn
  const ties=54;
  bgCtx.lineWidth=1.3*scale;bgCtx.strokeStyle='#b87c2a';bgCtx.globalAlpha=.42*alpha;
  bgCtx.beginPath();
  for(let i=0;i<ties;i++){
    const a=(i/ties)*TAU+t*.03;
    bgCtx.moveTo(C+cos(a)*rx*.94,cy+sin(a)*ry*.94);
    bgCtx.lineTo(C+cos(a)*rx*1.06,cy+sin(a)*ry*1.06);
  }
  bgCtx.stroke();
  bgCtx.restore();
}

// Mỗi hạt có độ cao h tính từ đỉnh, góc a và bán kính r quanh trục đứng.
const body=[],ribbon=[],bulbs=[];
seed=2512;
for(let i=0;i<5800;i++){
  let h=pow(rand(),.69),a=rand()*TAU;
  const tier=((h*7+sin(a*5)*.065)%1);
  let r=(.024+.97*h)*(.81+.21*tier)*(.35+.67*sqrt(rand()));
  let v=rand(),s=v<.42?green:v<.69?mint:v<.84?gold:v<.955?pearl:ice;
  body.push({h,a,r,s,z:.55+rand()**2*1.38,p:rand()*TAU})
}
for(let i=0;i<3500;i++){
  let u=rand(),a=u*TAU*4.15+.77,h=.018+.945*u+normal()*(i%3===0?.043:.014);
  let r=(.036+.973*h)*(1+normal()*.055)+normal()*.02;
  ribbon.push({h,a,r,s:i%7===0?mint:i%3===0?gold:pearl,z:.65+rand()**2*1.56,p:rand()*TAU})
}
for(let i=0;i<170;i++){
  let h=.065+.92*sqrt((i+.5)/170),a=i*2.399963+normal()*.31;
  bulbs.push({a,h,r:.02+h*(.9+.105*rand()),s:[ruby,ivory,glow,aqua,ivory,glow,ruby][i%7],z:1+rand(),p:rand()*TAU})
}

// Các chấm sáng vây quanh cây thông (theo hiệu ứng 3.html: 4 vệt sao băng xoắn ốc + bụi chấm xoay quanh cây).
const SHOOTING_ARMS=4, TRAIL_LEN=34, SPIRAL_LOOPS=4.2;
seed=9012;
const trailNoise=Array.from({length:SHOOTING_ARMS*TRAIL_LEN},()=>({
  ox:(rand()-.5)*2, oy:(rand()-.5)*2, p:rand()*TAU
}));
const orbitDots=Array.from({length:160},(_,i)=>({
  p:rand(),
  arm:i%SHOOTING_ARMS,
  speed:.065+rand()*.06,
  spread:.96+rand()*.36,
  phase:rand()*TAU,
  z:.75+rand()*1.35,
  s:i%5===0?ice:i%3===0?gold:pearl
}));

function drawShootingStarsAndOrbitDots(t,age,buildProgress,theta){
  if(age<2.28||heartMix>.95)return;
  const fadeHeart=1-smooth(heartMix/.85);
  const sz=S/365;
  const postAge=Math.max(0,age-4.58);

  // 1. 4 dải sao băng xoắn ốc: lúc đầu chạy từ gốc lên đỉnh để tạo cây thông,
  // sau khi tạo xong vẫn tiếp tục luân phiên xoắn vây quanh cây thông hiện tại.
  for(let s=0;s<SHOOTING_ARMS;s++){
    let hp;
    if(buildProgress<1){
      hp=buildProgress;
    }else{
      // Chuyển mượt từ đỉnh sang vòng lặp liên tục có độ lệch pha giữa 4 nhánh
      const loopCycle=1.24;
      hp=(1.0+postAge*.22+s*(loopCycle/SHOOTING_ARMS))%loopCycle;
    }
    const armOffset=s*(PI/2);
    const orbitSpin=-t*.2+rotation;

    for(let k=0;k<TRAIL_LEN;k++){
      const lag=k*.0046;
      const p=hp-lag;
      if(p<0||p>1.04)continue;
      const clampedP=sat(p);
      const radius=rad*(1.05*(1-clampedP)+.04);
      const densityCurve=pow(clampedP,.5);
      const angle=densityCurve*TAU*SPIRAL_LOOPS+armOffset+orbitSpin;
      const front=sin(angle);
      const noise=trailNoise[s*TRAIL_LEN+k];
      const tailRatio=k/TRAIL_LEN;
      const spreadPx=tailRatio*11*sz;
      const x=C+cos(angle)*radius+noise.ox*spreadPx;
      const y=base-S*clampedP+radius*front*.182+noise.oy*spreadPx;

      // Làm mờ mượt ở đầu/cuối vòng lặp sau khi đã dựng xong cây
      let edgeFade=1;
      if(buildProgress>=1){
        if(p<.08)edgeFade=p/.08;
        else if(p>.94)edgeFade=sat((1.04-p)/.1);
      }
      const depth=.52+.48*front;
      const brightness=(1-tailRatio)*depth*edgeFade*fadeHeart;
      if(brightness<=.01)continue;

      const r=(6.8*(1-tailRatio*.78))*sz;
      const sp=k<4?pearl:(k%2?ivory:gold);
      dot(c,sp,x,y,r,brightness*.95);
      if(k===0){
        dot(c,ivory,x,y,r*2.4,brightness*.75);
        flare(c,x,y,r*1.9,brightness*.85);
      }else if(k%4===0){
        dot(c,pearl,x,y,r*.55,brightness);
      }
    }
  }

  // 2. Các chấm sáng nhỏ lấp lánh chạy vây quanh thân cây thông (như bụi hạt quay quanh cây ở 3.html)
  const revealLimit=buildProgress>=1?1:buildProgress;
  for(let i=0;i<orbitDots.length;i++){
    const d=orbitDots[i];
    const p=(d.p+t*d.speed)%1;
    if(p>revealLimit+.05)continue;
    const radius=rad*(1-p)*d.spread+rad*.08;
    const angle=pow(p,.5)*TAU*SPIRAL_LOOPS+d.arm*(PI/2)-t*.28+rotation+d.phase*.35;
    const front=sin(angle);
    const x=C+cos(angle)*radius;
    const y=base-S*p+radius*front*.182+sin(t*2+d.phase)*2.5*sz;
    const edge=smooth(p/.08)*(1-smooth((p-.92)/.08));
    const twinkle=.55+.45*sin(t*3.2+d.phase*3);
    const alpha=(.35+.65*sat((front+1)*.5))*edge*twinkle*fadeHeart;
    dot(c,d.s,x,y,(1.25+d.z*1.35)*sz,alpha*.9);
    if(i%11===0&&front>.2)dot(c,ivory,x,y,5.5*sz,alpha*.42);
  }
}

function star(t,amount){
  if(amount<=0)return;
  let r=S*.096*amount*(1+.025*sin(2*t));
  c.save();c.translate(C,starY);c.rotate((1-amount)*2);
  dot(c,glow,0,0,r*4,.78);dot(c,ivory,0,0,r*1.85,.8);
  c.globalAlpha=.52;c.drawImage(gold,-r*3.3,-r*.049,r*6.6,r*.098);
  c.drawImage(gold,-r*.04,-r*2,r*.08,r*4);
  c.globalCompositeOperation='source-over';
  let vertices=Array.from({length:10},(_,j)=>[sin(PI*j/5)*r*(j%2?.46:1),-cos(PI*j/5)*r*(j%2?.46:1)]);
  c.globalAlpha=1;c.lineWidth=.7;
  for(let j=0;j<10;j++){
    let v=vertices[j],w=vertices[(j+1)%10],end=j%2?w:v;
    let g=c.createLinearGradient(0,0,...end);
    g.addColorStop(0,'#ffffff');g.addColorStop(.39,j%2?'#fff6c4':'#ffe288');g.addColorStop(1,j%2?'#ffdf79':'#e79e23');
    c.fillStyle=g;c.strokeStyle=g;c.beginPath();c.moveTo(0,0);c.lineTo(...v);c.lineTo(...w);c.closePath();c.fill();c.stroke();
  }
  c.globalCompositeOperation='lighter';dot(c,pearl,0,0,r*.55,.54);c.restore()
}

// Cấu hình 7 hộp quà quanh gốc cây (màu sắc & bố cục theo hình mẫu) và 6 khung ảnh Polaroid.
const packing=JSON.parse($('keepsakes').textContent);
const titles=[
  'Nụ cười của cậu',
  'Kèo trà sữa',
  'Phiếu xả buồn',
  'Phiếu nghỉ ngơi',
  'Mùa đông ấm áp',
  'Bình yên nhé',
  'Mãi là bạn thân'
];
const defaultWishes=[
  'Cậu cười lên xinh lắm đó Vy. Mong năm mới có thật nhiều chuyện làm cậu cười tít mắt.',
  'Trong hộp là một chầu trà sữa, tớ bao. Thèm lúc nào cứ hú tớ, nhớ chọn full topping nha.',
  'Có gì bực hay buồn cứ xả hết với tớ. Cậu vừa kể vừa mếu cũng được, tớ lo khăn giấy với đồ ăn vặt.',
  'Phiếu nghỉ ngơi: tắt thông báo, đắp chăn, ngủ một giấc. Thế giới đợi cậu một chút cũng không sao đâu.',
  'Trời lạnh nhớ mặc ấm, uống gì đó nóng nóng. Đừng mải làm mà bỏ bữa nha.',
  'Mong những ngày áp lực qua thật nhanh. Cậu cứ đi chậm cũng được, miễn là cậu thấy ổn.',
  'Cảm ơn cậu vì đã là bạn của tớ. Vui hay mếu thì tớ vẫn ở đây.'
];
const wishes=titles.map((_,i)=>packing.wishes[i]||defaultWishes[i]);
const defaultPhotos=[1,2,3,4,5].map(n=>'images/'+n+'.jpg');
const photos=Array.from({length:titles.length},(_,i)=>packing.photos[i]||defaultPhotos[i]||'');
let selected=0;

// 7 màu hộp quà giống hình mẫu: trắng-đỏ, xanh dương-trắng, tím-vàng, hồng-trắng, xanh lá-đỏ, vàng-đỏ, đỏ-vàng
const wraps=[
  ['#ff7460','#cb2533','#670c1c','#fff7ba','#ffc050','#935114'], // 0: Đỏ - nơ vàng (phải sau)
  ['#fff59d','#f5b935','#b56910','#ff7961','#d92332','#7a0b19'], // 1: Vàng - nơ đỏ (phải giữa)
  ['#56d49f','#0b8e5b','#044a30','#ff8470','#d42535','#780b18'], // 2: Xanh lá - nơ đỏ (phải trước)
  ['#ff9ec4','#ee4f8e','#9c1c52','#ffffff','#ffd8e8','#b85c82'], // 3: Hồng - nơ trắng (trước giữa trái)
  ['#c084fc','#7e3af2','#43168c','#fff5b8','#f7c548','#9c6412'], // 4: Tím - nơ vàng (trái trước)
  ['#6cb4ff','#1d6de5','#0d3880','#ffffff','#d9ecff','#6b97cc'], // 5: Xanh dương - nơ trắng (trái giữa)
  ['#ffffff','#e8edf5','#9eaac0','#ff7866','#d92332','#7a0b19']  // 6: Trắng - nơ đỏ (trái sau)
];
const giftLabels=[
  'Mở hộp quà đỏ','Mở hộp quà vàng','Mở hộp quà xanh lá',
  'Mở hộp quà hồng','Mở hộp quà tím','Mở hộp quà xanh dương','Mở hộp quà trắng'
];
// 7 hộp quà chia đều trọn 360° quanh vòng tròn dưới chân cây (có cả phía trước lẫn phía sau cây)
const giftLayout=[
  {angle:0*TAU/7, rMult:0.96, s:0.94, d:0.35}, // 0: đỏ
  {angle:1*TAU/7, rMult:0.88, s:0.96, d:0.20}, // 1: vàng
  {angle:2*TAU/7, rMult:0.98, s:1.08, d:0.08}, // 2: xanh lá
  {angle:3*TAU/7, rMult:0.90, s:1.04, d:0.16}, // 3: hồng
  {angle:4*TAU/7, rMult:0.97, s:0.95, d:0.26}, // 4: tím
  {angle:5*TAU/7, rMult:0.89, s:0.96, d:0.30}, // 5: xanh dương
  {angle:6*TAU/7, rMult:0.95, s:0.92, d:0.40}  // 6: trắng
];

// 6 ảnh Polaroid chia đều 360° xoay 3D quanh cây thông & trái tim (mỗi khung 1 ảnh riêng từ 1..6)
const polaroidLayout=[
  {angle:0*TAU/6+.30, rMult:1.28, yFrac:0.30, rot: 4.5, d:0.15, phase:0.4},
  {angle:1*TAU/6+.30, rMult:1.18, yFrac:0.82, rot:-3.5, d:0.22, phase:1.6},
  {angle:2*TAU/6+.30, rMult:1.36, yFrac:0.54, rot: 3.0, d:0.28, phase:2.8},
  {angle:3*TAU/6+.30, rMult:1.26, yFrac:0.28, rot:-5.0, d:0.34, phase:4.1},
  {angle:4*TAU/6+.30, rMult:1.18, yFrac:0.84, rot: 3.5, d:0.42, phase:5.0},
  {angle:5*TAU/6+.30, rMult:1.36, yFrac:0.56, rot:-4.0, d:0.48, phase:0.9}
];

function box(i){
  const [light,mid,dark,silk,goldC,shadow]=wraps[i%wraps.length],id='g'+i;
  const fill=k=>'url(#'+id+k+')';
  const grad=(key,colors,vertical=false)=>'<linearGradient id="'+id+key+'" x2="'+(vertical?0:1)+'" y2="'+(vertical?1:0)+'">'+colors.map((v,j)=>'<stop offset="'+j/(colors.length-1)+'" stop-color="'+v+'"/>').join('')+'</linearGradient>';
  return `<svg viewBox="0 0 120 120" aria-hidden="true">
    <defs>
      ${grad('a',[mid,light,mid,dark])}${grad('b',[light,mid,dark],true)}
      ${grad('s',[goldC,silk,goldC,shadow])}${grad('r',[silk,goldC,shadow,goldC],true)}
      <pattern id="${id}pat" width="15" height="15" patternUnits="userSpaceOnUse">
       <path fill="#fff7c8" d="M4 0 5 3 8 4 5 5 4 8 3 5 0 4 3 3Z"/><circle cx="11" cy="11" r="1.4" fill="#fff4a8"/>
      </pattern>
    </defs>
    <ellipse cx="59" cy="108" rx="57" ry="9" fill="#0a0906" opacity=".64"/>
    <path d="M12 53 92 57 108 48V98L91 111 12 105Z" fill="${dark}"/>
    <path d="M12 53 92 57V111L12 105Z" fill="${fill('a')}"/>
    <path d="M12 53 92 57V111L12 105Z" fill="${fill('pat')}" opacity=".45"/>
    <path d="M98 58 103 53V101L98 105Z" fill="${goldC}"/>
    <path d="M44 55 61 56V109L44 108Z" fill="${fill('s')}"/>
    <path d="M12 55 92 59V68L12 64Z" fill="#280909" opacity=".33"/>
    <g class="lid">
      <path d="M7 43 26 32 113 36 94 50Z" fill="${light}"/>
      <path d="M7 43 94 48 113 36 112 53 94 63 7 58Z" fill="${dark}"/>
      <path d="M7 43 94 48V63L7 58Z" fill="${fill('b')}"/>
      <path d="M7 43 94 48" fill="none" stroke="#fff3ba" stroke-width="1.4"/>
      <path d="M42 45 59 46V61L42 60Z" fill="${fill('s')}"/>
      <path d="M42 45 61 34 78 35 59 46ZM16 38 24 33 107 40 99 45Z" fill="${goldC}"/>
      <path d="M99 45 107 40V56L99 60Z" fill="${fill('r')}"/>
      <path d="M60 36Q47 31 31 46L31 32 21 38Q40 21 60 33M60 33Q94 28 96 45L84 40 83 50Z" fill="${fill('r')}"/>
      ${[0,1].map(j=>`<g transform="${j?'translate(120 0) scale(-1 1)':''}">
       <path d="M61 36C49 4 26 1 20 15 11 38 47 40 61 36Z" fill="${fill('r')}" stroke="${silk}" stroke-width=".8"/>
       <path d="M56 34Q28 15 23 23T56 34Z" fill="${shadow}"/>
       <path d="M55 31Q40 9 26 14Q43 9 55 31" fill="${silk}"/>
      </g>`).join('')}
      <rect x="52" y="25" width="16" height="16" rx="6" fill="${fill('s')}"/>
    </g>
  </svg>`
}
// Khi chưa có ảnh, hiển thị tranh Giáng sinh thay cho khung ảnh trống.
function winterScene(i){
  let idx=i%3,accent=['#962e47','#344555','#085957'][idx],moon=[72,158,234][idx];
  const pines=Array.from({length:14},(_,n)=>{let x=n*26-7,k=.55+(n*29%11)/11;
    if(Math.abs(x-158)<48)k=.5;
    return `<g transform="translate(${x} ${145+sin(n)*11}) scale(${k})"><path fill="#092b2b" d="M0 -68 -13 -36 -8 -38 -19 -19 -12 -22 -24 0H24L12 -22 19 -19 8 -38 13 -36Z"/><path fill="#e0efe7" d="M0 -68 -11 -42 0 -49 10 -43ZM-8 -39 -17 -21 -7 -29 2 -26 -4 -32Z"/></g>`}).join('');
  return `<svg viewBox="0 0 320 200" aria-hidden="true">
    <defs><linearGradient id="sky${i}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#08192a"/><stop offset=".7" stop-color="${accent}"/><stop offset="1" stop-color="#ffc78f"/></linearGradient></defs>
    <rect width="320" height="200" fill="url(#sky${i})"/>
    <circle fill="#fff5cc" cx="${moon}" cy="49" r="23"/><circle fill="#fff2cd" opacity=".1" cx="${moon}" cy="49" r="32"/>
    <path d="M0 107 43 88 57 99 100 66 142 105 185 90 224 110 277 71 320 112V170H0Z" fill="#9ab3b8" opacity=".45"/>
    ${pines}
    <path fill="#dae8ee" d="M0 141Q52 120 120 142T320 133V200H0Z"/>
    <path d="M119 154V120L143 97 168 120V154Z" fill="#ac4b28"/><path d="M168 120H214V154H168Z" fill="#652222"/>
    <path d="M180 102V84H190V105Z" fill="#9c3e26"/><path d="M143 95H192L220 122H169Z" fill="#b9cccc"/>
    <path d="M114 122 143 94H193L219 121M144 95 170 122" fill="none" stroke="#fff9ed" stroke-width="6"/>
    <path d="M131 153V128H144V153M178 130H188V141H178ZM196 130H206V141H196Z" fill="#ffdc81"/>
    <path d="M0 160Q96 132 175 158T320 143V200H0Z" fill="#faf6ee"/>
    <path d="M48 202Q190 166 137 151Q214 167 118 202Z" fill="#f6dfc0"/>
    ${Array.from({length:110},(_,j)=>`<circle cx="${(j*137)%320}" cy="${(j*j*13+7*j+14)%189}" r="${.52+j%4*.35}" fill="white" opacity=".76"/>`).join('')}
    <path d="M164 80C140 65 157 55 164 65 171 55 188 65 164 80" fill="#ffada0"/>
  </svg>`
}
function getPhotoForSlot(i){
  if(photos[i])return photos[i];
  const available=photos.filter(Boolean);
  return available.length?available[i%available.length]:'';
}
function previewArt(parent,i){
  const src=getPhotoForSlot(i);
  if(!src){parent.innerHTML=winterScene(i);return}
  let img=new Image();img.alt='Kỷ niệm của chúng mình · '+(i+1);img.src=src;parent.replaceChildren(img)
}
function showGift(i){
  selected=i%titles.length;
  $('giftTitle').textContent=titles[selected];
  $('wish').textContent=wishes[selected];
  previewArt($('photo'),selected);
  if(!$('memory').open)$('memory').showModal();
  $('memory').scrollTop=0;
  if(heartTarget)startSlideshow()
}

// Tạo 7 hộp quà quanh gốc cây
const parcelsEl=$('parcels');
const buttons=giftLayout.map((cfg,i)=>{
  const btn=document.createElement('button');
  btn.className='parcel';
  btn.setAttribute('aria-label',giftLabels[i]);
  btn.style.setProperty('--s',cfg.s);
  btn.style.setProperty('--z',cfg.z);
  btn.style.setProperty('--d',cfg.d+'s');
  btn.innerHTML=box(i);
  btn.onclick=()=>showGift(i);
  parcelsEl.appendChild(btn);
  return btn;
});

// Tạo 6 ảnh Polaroid bay quanh cây thông
const polaroidsEl=$('polaroids');
const polaroidEls=polaroidLayout.map((cfg,i)=>{
  const btn=document.createElement('button');
  btn.className='polaroid';
  btn.setAttribute('aria-label','Xem kỷ niệm '+(i+1));
  btn.style.setProperty('--rot',cfg.rot+'deg');
  btn.style.setProperty('--z',cfg.z);
  btn.style.setProperty('--d',cfg.d+'s');
  const inner=document.createElement('span');
  inner.className='polaroid-inner';
  btn.appendChild(inner);
  btn.onclick=()=>showGift(i);
  polaroidsEl.appendChild(btn);
  return {btn,inner,cfg};
});
function refreshPolaroids(){
  polaroidEls.forEach(({inner},i)=>previewArt(inner,i));
}
function layoutDecorations(timeNow){
  if(!W||!H)return;
  const orbitTheta=.22*timeNow+rotation;
  const ringCy=base+rad*.12;
  const ringRx=rad*.96, ringRy=rad*.245;

  // 7 hộp quà xoay 3D gọn bên trong vòng đường ray dưới chân cây (hộp sau cây có z-index < 5 nên bị tán cây che thật)
  buttons.forEach((btn,i)=>{
    const cfg=giftLayout[i];
    const a=cfg.angle+orbitTheta;
    const front=sin(a); // -1 (sau cây) -> +1 (trước cây)
    const depth=(front+1)*.5;
    const x=C+cos(a)*ringRx*cfg.rMult;
    const y=ringCy+front*ringRy*cfg.rMult;
    const sc=cfg.s*(.72+.34*depth);
    btn.style.left=x.toFixed(1)+'px';
    btn.style.top=y.toFixed(1)+'px';
    btn.style.zIndex=String(front<0?Math.round(1+depth*5):Math.round(6+depth*6));
    btn.style.transform=`translate(-50%,-86%) scale(${sc.toFixed(3)})`;
    const bright=.68+.32*depth;
    btn.style.filter=`brightness(${bright.toFixed(2)}) drop-shadow(0px 5px 6px #000a) drop-shadow(0 0 8px #ffcf6538)`;
  });

  // 6 ảnh Polaroid xoay 3D thật quanh thân cây thông, và khi hóa trái tim sẽ thu nhỏ xoay vòng quanh viền trái tim để lộ rõ trái tim ở giữa
  const pad=Math.min(58,W*.12);
  const readyFade=completed?1:0;
  const hm=smooth(heartMix);
  const heartCy=topY+.49*S;
  const heartOrbitR=Math.min(W*.42,S*.76);
  polaroidEls.forEach(({btn,cfg},i)=>{
    const a=cfg.angle+orbitTheta;
    const ca=cos(a), sa=sin(a); // sa: -1 (sau) -> +1 (trước)
    const depth=(sa+1)*.5;
    const bob=reduced?0:sin(timeNow*1.45+cfg.phase)*4.5*scale;

    // Vị trí quỹ đạo quanh cây thông
    const coneFactor=.78+.34*cfg.yFrac;
    const treeOrbitR=rad*cfg.rMult*coneFactor;
    const treeX=C+ca*treeOrbitR;
    const treeY=topY+cfg.yFrac*S+sa*treeOrbitR*.21+bob;
    const treeSc=.66+.42*depth;

    // Vị trí quỹ đạo thu nhỏ chạy vòng quanh trái tim (vòng rộng & hơi nghiêng để nhìn trọn trái tim ở giữa)
    const heartA=i*(TAU/polaroidEls.length)+orbitTheta*1.15;
    const hca=cos(heartA), hsa=sin(heartA);
    const hDepth=(hsa+1)*.5;
    const heartX=C+hca*heartOrbitR;
    const heartY=heartCy+hsa*S*.19+hca*S*.09+bob*.7;
    const heartSc=.44+.24*hDepth;

    // Nội suy mượt giữa chế độ cây thông (hm=0) và trái tim (hm=1)
    const rawX=treeX+(heartX-treeX)*hm;
    const x=Math.max(pad*.75,Math.min(W-pad*.75,rawX));
    const y=treeY+(heartY-treeY)*hm;
    const sc=treeSc+(heartSc-treeSc)*hm;
    const effSa=sa+(hsa-sa)*hm;
    const effCa=ca+(hca-ca)*hm;
    const effDepth=(effSa+1)*.5;
    const rotY=(-effCa*32).toFixed(1);
    const rotZ=(cfg.rot*(.5+.5*effDepth)*(1-.4*hm)).toFixed(1);

    btn.style.left=x.toFixed(1)+'px';
    btn.style.top=y.toFixed(1)+'px';
    btn.style.zIndex=String(effSa<0?Math.round(1+effDepth*5):Math.round(8+effDepth*8));
    btn.style.transform=`translate(-50%,-50%) perspective(850px) rotateY(${rotY}deg) rotateZ(${rotZ}deg) scale(${sc.toFixed(3)})`;
    const op=readyFade*(.72+.28*effDepth);
    btn.style.opacity=op.toFixed(3);
    const bright=.66+.34*effDepth;
    btn.style.filter=`brightness(${bright.toFixed(2)})`;
  });
}

$('next').onclick=()=>showGift((selected+1)%titles.length);
for(const panel of [$('memory'),$('composer')].filter(Boolean)){
  panel.querySelector('.dismiss').onclick=()=>panel.close();
  panel.onclick=e=>{if(e.target!==panel)return;let r=panel.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)panel.close()}
}

// Chuyển hạt sáng của cây thành một khối trái tim. Mỗi hạt giữ vị trí riêng.
const roseHalo=sprite('255,90,86',1),blush=sprite('255,184,151');
let heartTarget=0,heartMix=0,slideshow=0,photoOrder=[],heartIndex=-1;
const cloudAll=[...body,...ribbon,...bulbs];
seed=337;
cloudAll.forEach((pt,i)=>{
  const a=rand()*TAU,z=2*rand()-1;
  const shell=i<body.length?.55+.46*sqrt(rand()):.98+.04*normal();
  const u=pow(1-z*z,.26)*shell;
  pt.hx=sin(a)**3*u;
  pt.hy=-(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a)+2)*u/16;
  pt.hz=z*.37;pt.hs=i%9===0?pearl:i%4===0?blush:i%3===0?gold:rose
});
function startSlideshow(){
  const unique=[];
  for(let k=0;k<titles.length;k++){
    const idx=(selected+k)%titles.length;
    if(photos[idx]&&!unique.includes(photos[idx]))unique.push(photos[idx]);
  }
  photoOrder=unique;
  slideshow=t;heartIndex=-1
}
function updatePhoto(){
  // Ẩn ảnh tròn lớn ở giữa để nhìn trọn vẹn trái tim, các ảnh nhỏ sẽ xoay 3D vòng quanh trái tim
  $('heartPhoto').hidden=true;
}
function toggleHeart(value){
  return; // đã tắt hiệu ứng trái tim
  if(!completed)return;
  heartTarget=value;
  $('card').classList.toggle('heart-mode',!!value);
  $('treeTap').setAttribute('aria-pressed',String(!!value));
  $('treeTap').setAttribute('aria-label',value?'Trở về cây thông':'Xem trái tim kỷ niệm');
  if(value)startSlideshow();
  if(reduced){heartMix=value;draw(performance.now())}
}
$('treeTap').onclick=()=>toggleHeart(1-heartTarget);
function morph(dt){
  heartMix=sat(heartMix+dt*(heartTarget?1:-1)*.93);
  updatePhoto()
}
function pointOfHeart(pt,t,amount,x,y){
  let k=smooth(amount),j=sin(k*PI),a=.25*sin(t*.84)+rotation*.24;
  let size=S*.485*(1+.023*sin(t*3.5)),q=cos(a),f=sin(a);
  let xx=C+size*(pt.hx*q+pt.hz*f),yy=topY+.49*S+pt.hy*size;
  return [x+(xx-x)*k+j*rad*.53*cos(pt.p+t),y+(yy-y)*k+j*rad*.41*sin(pt.p+t)]
}

let rotation=0,velocity=0,drag=null;
function tree(t,progress,age){
  if(progress<=0)return;
  const theta=.22*t+rotation,sz=S/365;
  // Hiện dần từ gốc lên đỉnh theo đúng bước chạy của 4 vệt sao băng xoắn ốc (tương tự 3.html)
  const reveal=(h)=>progress>=1?1:smooth((progress-(1-h)+.06)/.14);
  const spin=cos(theta),side=sin(theta);
  baseRing(t,progress);
  for(let layer=0;layer<3;layer++){
    const cloud=[body,ribbon,bulbs][layer];
    for(let i=0;i<cloud.length;i++){
      const pt=cloud[i],{h,r,s,z,p}=pt;
      let u=reveal(h);if(u===0)continue;
      let a=pt.a;
      let front=sin(a)*spin+cos(a)*side;
      let x=C+(cos(a)*spin-sin(a)*side)*(rad*r);
      let y=base-S*(1-h)+rad*r*front*.182;
      if(heartMix>0){
        [x,y]=pointOfHeart(pt,t,heartMix,x,y);
        if(heartMix>.36){
          const bright=(.52+.43*sin(p+2*t)**2)*(.68+.42*pt.hz)*smooth((heartMix-.36)/.64);
          dot(c,pt.hs,x,y,z*sz*1.25,bright);
          if(i%17===0)dot(c,roseHalo,x,y,sz*10,bright*.67);
          if(layer===2)dot(c,ivory,x,y,sz*9,bright);
        }
        u*=1-smooth((heartMix-.15)/.58);
        if(!u)continue
      }
      let intensity=.66+.34*sin(t*(1.55+z)+p),depth=.67+.33*front;
      if(layer===0){
        dot(c,s,x,y,z*sz*(1+depth*.34),u*intensity*depth*.93);
        if(i%47===0)dot(c,aqua,x,y,13*sz,depth*u*.29)
      }else if(layer===1){
        let al=u*(front<-.15?.16:.37+depth*.63)*(.6+.4*intensity);
        dot(c,s,x,y,z*sz*(1.04+.23*depth),al);
        if(i%5===0)dot(c,ivory,x,y,9*sz,al*.52)
      }else{
        if(front<-.1)continue;
        let al=u*intensity*sat((front+.1)*2);
        let radius=(5.6+z*5.1)*sz;
        dot(c,s,x,y,radius,al*.97);dot(c,s,x,y,radius*.72,al*.85);
        dot(c,s===ruby?rose:pearl,x,y,sz*z*1.7,al);
        dot(c,pearl,x,y,sz*z*.95,al);
        if(i%4===0&&intensity>.58)flare(c,x,y,radius*.87,al*(intensity-.58)*2)
      }
    }
  }
  // Một sợi chỉ mảnh đan giữa các hạt nhũ trên dây đèn.
  if(heartMix<=.5){
    c.lineCap='round';
    for(let j=0;j<3;j++){
      c.beginPath();let last=false;
      for(let i=0;i<=480;i++){
        let u=i/480,h=.018+.945*u+.005*(j-1)+.006*sin(u*43+j);
        let a=u*TAU*4.15+.77+theta,r=(.036+.973*h)*rad;
        if(sin(a)<-.16||reveal(h)<.99){last=false;continue}
        let x=C+cos(a)*r,y=base-S*(1-h)+.182*r*sin(a);
        if(last)c.lineTo(x,y);else c.moveTo(x,y);last=true;
      }
      c.lineWidth=sz*(j===1?1.3:.65);c.strokeStyle='#ffe698';c.globalAlpha=(j===1?.68:.41)*(1-2*heartMix);c.stroke()
    }
    star(t,smooth((progress-.88)/.12)*(1-2*heartMix))
  }
  drawShootingStarsAndOrbitDots(t,age,progress,theta);
}
function numberCloud(n){
  let s=surface(260,310),g=s.getContext('2d');g.fillStyle='white';g.font='italic bold 305px Georgia,serif';g.textAlign='center';g.fillText(n,130,252);
  let pixels=g.getImageData(0,0,260,310).data,points=[];
  for(let k=0;k<3000;k++){
    let x,y;do{x=Math.floor(rand()*260);y=Math.floor(rand()*310)}while(!pixels[4*(y*260+x)+3]);
    points.push([(x-130)/310,(y-150)/310,rand(),rand()*TAU])
  }return points
}
function countdown(elapsed,t){
  const q=elapsed/.81,n=Math.floor(q);if(n>=3)return;
  const f=q-n,disperse=(1-smooth(f/.18))*.33+smooth((f-.68)/.32);
  let size=S*.86;
  for(let i=0;i<digits[n].length;i++){
    let [x,y,v,p]=digits[n][i],r=disperse*v;
    let a=C+size*(x+r*cos(p+t)*.91),b=H*.34+size*(y+r*sin(p+t)*.66);
    dot(c,i%3?gold:pearl,a,b,(.65+v*1.63)*scale,(.5+.5*sin(t*6+p)**2)*(1-.88*disperse));
    if(i%37===0)dot(c,ivory,a,b,9*scale,(1-disperse)*.65)
  }
  dot(c,glow,C,base,scale*55,.95);dot(c,ivory,C,base,scale*23,.95)
}
function resize(){
  W=canvas.clientWidth;H=canvas.clientHeight;D=Math.min(devicePixelRatio||1,2,Math.sqrt(3600000/(W*H)));
  const pw=Math.round(W*D), ph=Math.round(H*D);
  bgCanvas.width=pw;bgCanvas.height=ph;bgCtx.setTransform(D,0,0,D,0,0);
  canvas.width=pw;canvas.height=ph;c.setTransform(D,0,0,D,0,0);
  scale=Math.min(1.55,Math.max(.78,H/810));
  C=W/2;base=H*(H<=460?.465:H<=600?.485:.504);S=Math.min(H*(H<=460?.325:H<=600?.347:.375),W*.95);rad=.471*S;
  topY=base-S;starY=topY-.059*S;
  background();
  layoutDecorations(t);
}
// Phát trực tiếp file nhạc Mashup trong thư mục music/ (mặc định bật sẵn khi mở thiệp)
const DEFAULT_SONG='music/'+encodeURIComponent('Mashup 5in1 Track 6 x Chờ Chút x Nơi Này Có Anh (Tuấn Siêu Mix) [kVrz_bxGT2Q].mp3');
const scene=$('card'),intro=$('intro'),music=$('sound'),gate=$('gate'),enterBtn=$('enter');
const track=new Audio();
track.loop=true;track.volume=.72;track.preload='auto';track.autoplay=true;track.playsInline=true;
let interacted=false, userPaused=false, started=false;
let start=performance.now(),prev=0,progress=0,t=0,completed=false;
function syncSong(){
  const playing=!track.paused;
  music.setAttribute('aria-pressed',String(playing));
  music.title=playing?'Tắt nhạc':'Bật nhạc';
  music.setAttribute('aria-label',music.title);
  if(playing){interacted=true;$('hint').style.opacity='0'}
}
function chooseTrack(src){
  track.pause();packing.song=src;
  if(src){track.src=src;track.load()}
  music.hidden=!src;$('tune').hidden=!!src;
  $('hint').hidden=true;
  syncSong()
}
function beginCard(fromUser){
  if(!started){
    started=true;
    start=performance.now();
  }
  if(gate&&!gate.hidden){
    gate.classList.add('out');
    setTimeout(()=>{gate.hidden=true},480);
  }
  if(fromUser&&!userPaused&&packing.song){
    track.play().then(syncSong).catch(syncSong);
  }
}
track.onplaying=track.onpause=syncSong;
chooseTrack(packing.song||DEFAULT_SONG);
// Luôn hiện phong bì Noel ở màn đầu; chạm mở phong bì là nhạc bật sẵn và bắt đầu hiệu ứng ngay.
if(gate){
  gate.onclick=()=>beginCard(true);
}
if(enterBtn){
  enterBtn.onclick=e=>{e.stopPropagation();beginCard(true)};
}
music.onclick=()=>{
  interacted=true;
  if(!started)beginCard(true);
  if(track.paused){userPaused=false;track.play().then(syncSong).catch(syncSong)}
  else{userPaused=true;track.pause()}
};

digits=['3','2','1'].map(numberCloud);
function draw(now){
  let dt=Math.min(.06,Math.max(0,(now-prev)/1000));prev=now;
  if(!reduced||drag)t+=dt;
  if(!drag){rotation+=velocity*dt;velocity*=Math.exp(-3.6*dt)}
  sky(t);
  c.clearRect(0,0,W,H);
  c.globalCompositeOperation='lighter';
  if(!started){
    snowfall(t);
    return;
  }
  const age=reduced?10:Math.max(0,(now-start)/1000);
  countdown(age,t);
  progress=sat((age-2.28)/2.30);
  morph(dt);tree(t,progress,age);
  snowfall(t);
  layoutDecorations(t);
  intro.style.opacity=smooth((age-2.85)/.63)*(1-smooth((age-4.4)/.55));
  if(age>4.65&&!completed){scene.classList.add('ready');completed=true}
}
function loop(now){
  if(!document.hidden&&now-prev>1000/45)draw(now);
  if(!reduced)requestAnimationFrame(loop)
}
function fit(){resize();draw(performance.now())}
window.addEventListener('resize',fit);fit();if(!reduced)requestAnimationFrame(loop);
$('again').onclick=()=>{
  heartTarget=heartMix=0;rotation=0;velocity=0;updatePhoto();
  $('card').classList.remove('heart-mode');
  $('treeTap').setAttribute('aria-pressed','false');$('treeTap').setAttribute('aria-label','Xem trái tim kỷ niệm');
  if(reduced){rotation+=PI/2;draw(performance.now());return}
  completed=false;scene.classList.remove('ready');start=performance.now();rotation=velocity=0;
  if(!track.paused)track.currentTime=0;
};
if(reduced){$('again').title='Xoay cây thông';$('again').setAttribute('aria-label','Xoay cây thông')}
bgCanvas.onpointerdown=e=>{bgCanvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,x0:e.clientX,y0:e.clientY,when:e.timeStamp};velocity=0};
bgCanvas.onpointermove=e=>{
  if(!drag||drag.id!==e.pointerId)return;
  let d=(e.clientX-drag.x)*3.2/S;
  rotation+=d;velocity=Math.max(-4,Math.min(4,d*1000/Math.max(12,e.timeStamp-drag.when)));
  drag.x=e.clientX;drag.when=e.timeStamp;
  if(reduced)draw(performance.now())
};
bgCanvas.onpointerup=e=>{
  if(drag&&Math.hypot(e.clientX-drag.x0,e.clientY-drag.y0)<8&&Math.abs(e.clientX-C)<rad*1.08&&e.clientY>starY-.1*S&&e.clientY<base+.05*S){
    rotation=velocity=0;toggleHeart(1-heartTarget)
  }
};
bgCanvas.onlostpointercapture=()=>{drag=null};
$('open').onclick=()=>{$('letter').showModal();$('letter').scrollTop=0};
$('close').onclick=()=>$('letter').close();
$('letter').onclick=e=>{let r=$('letter').getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)$('letter').close()};

// Tự dò ảnh trong thư mục images/ (1.jpg, 2.jpg, ..., 7.jpg). Ảnh thiếu sẽ tự xoay vòng ảnh sẵn có.
async function findPhoto(i){
  for(let ext of ['jpg','jpeg','png','webp','JPG','JPEG','PNG','WEBP']){
    const src='images/'+(i+1)+'.'+ext;
    let probe=new Image();probe.src=src;
    try{
      await probe.decode();photos[i]=src;
      refreshPolaroids();
      if($('memory').open&&selected===i)previewArt($('photo'),i);
      if(heartTarget)startSlideshow();
      return
    }catch(e){}
  }
}
refreshPolaroids();
titles.forEach((_,i)=>{if(!photos[i])findPhoto(i)});
