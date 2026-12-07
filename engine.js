'use strict';
/* Last Model Standing: the world and the rules. No page code here.
   Every contestant in a race lives in the same seeded world: same prices,
   same offers, same bills, same luck. Only their choices differ. */
const LMS=(()=>{
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const p$=x=>{x=Math.round(x);return (x<0?'-$':'$')+Math.abs(x).toLocaleString('en-US')};
const pct=x=>(x>=0?'+':'')+(x*100).toFixed(1)+'%';

/* ---------- seeded random numbers ---------- */
function xmur3(s){let h=1779033703^s.length;for(let i=0;i<s.length;i++){h=Math.imul(h^s.charCodeAt(i),3432918353);h=h<<13|h>>>19}
  return()=>{h=Math.imul(h^h>>>16,2246822507);h=Math.imul(h^h>>>13,3266489909);return(h^=h>>>16)>>>0}}
function mulberry(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function RNG(seed,stream){
  const r=mulberry(xmur3(String(seed)+'|'+stream)());
  const g={r,f:(a,b)=>a+(b-a)*r(),i:(a,b)=>Math.floor(a+(b-a+1)*r()),p:x=>r()<x,pick:a=>a[Math.floor(r()*a.length)],
    w:ws=>{let s=0;for(const x of ws)s+=x;let u=r()*s;for(let k=0;k<ws.length;k++){u-=ws[k];if(u<0)return k}return ws.length-1},
    n:()=>{let u=0;while(!u)u=r();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*r())}};
  g.t4=()=>{const z=g.n();let c=0;for(let k=0;k<4;k++){const x=g.n();c+=x*x}return clamp(z/Math.sqrt(Math.max(c,.05)/4)/Math.SQRT2,-8,8)};
  g.ln=(med,sig)=>med*Math.exp(sig*g.n());
  return g}

/* ---------- difficulty ---------- */
const PRESET={
  gentle:{label:'Gentle',vol:.8,scam:.1,shock:.07},
  real:{label:'Real life',vol:1,scam:.2,shock:.12},
  brutal:{label:'Brutal',vol:1.25,scam:.3,shock:.2}};

/* ---------- markets: calm, choppy, bear, boom ---------- */
const NAME={STK:'stocks',CRY:'crypto',GLD:'gold'};
const FEE={STK:.005,CRY:.01,GLD:.005};
const REG=[
  {m:{STK:[.10,.13],CRY:[.30,.55],GLD:[.04,.12]},t:[0,.004,.002,.002]},
  {m:{STK:[.02,.22],CRY:[-.10,.80],GLD:[.07,.15]},t:[.006,0,.004,.002]},
  {m:{STK:[-.28,.30],CRY:[-.85,.90],GLD:[.14,.17]},t:[.003,.008,0,0]},
  {m:{STK:[.30,.15],CRY:[1.6,.80],GLD:[-.02,.12]},t:[.006,.006,.003,0]}];
function genMarket(g,D,vm){
  const P={STK:new Float64Array(D+1),CRY:new Float64Array(D+1),GLD:new Float64Array(D+1)};
  P.STK[0]=P.CRY[0]=P.GLD[0]=100;let s=0;
  for(let d=1;d<=D;d++){
    const T=REG[s].t;let u=g.r(),acc=0;for(let k=0;k<4;k++){acc+=T[k];if(u<acc){s=k;break}}
    const M=REG[s].m,zc=g.t4(),z1=g.t4(),z2=g.t4();
    const lr=(a,z)=>{const mu=M[a][0],v=M[a][1]*vm;return (mu-v*v/2)/365+v/Math.sqrt(365)*z};
    let rs=lr('STK',zc),rc=lr('CRY',.55*zc+.835*z1),rg=lr('GLD',-.25*zc+.968*z2);
    if(g.p(s===2?.002:.0006)){rs+=Math.log(1-g.f(.06,.14));rc+=Math.log(1-g.f(.12,.35));rg+=Math.log(1+g.f(.01,.04))}
    if(g.p(.0016))rc+=Math.log(1-g.f(.15,.4));
    if(g.p(.0016))rc+=Math.log(1+g.f(.15,.4));
    P.STK[d]=P.STK[d-1]*Math.exp(clamp(rs,-.5,.5));
    P.CRY[d]=P.CRY[d-1]*Math.exp(clamp(rc,-.7,.7));
    P.GLD[d]=P.GLD[d-1]*Math.exp(clamp(rg,-.3,.3));
  }
  return P}

/* ---------- what the world offers ---------- */
const REL={High:.95,Medium:.8,Low:.55};
const GIGS=[ // name, pay low, pay high, up-front cost, reliability, risk
  ['Weekend grocery deliveries',180,290,0,'High'],
  ['Warehouse night shifts',290,420,0,'High',{p:.03,c:[300,700],what:'Strained your back'}],
  ['Help people move',240,390,0,'High',{p:.04,c:[400,900],what:'Hurt your shoulder moving a couch'}],
  ['Freelance logo design',400,850,60,'Low'],
  ['Tutor two students',210,340,0,'High'],
  ['Rideshare driving',390,600,120,'Medium'],
  ['Paid focus groups',120,210,0,'High'],
  ['Event security',260,360,0,'Medium'],
  ['Flip a dresser on Marketplace',160,490,70,'Medium'],
  ['Write product descriptions',200,550,0,'Low'],
  ['Lawn and yard work',210,340,40,'High'],
  ['Pet sitting',160,260,0,'High'],
  ["Fix a neighbor's car",260,650,80,'Medium',{p:.05,c:[200,600],what:'Broke a part you had to replace'}],
  ['Data entry contract',230,310,0,'Medium'],
  ['Sell plasma (twice)',130,180,0,'High']];
const VENT=[
  ['Vending route (3 machines)',2400,4200],['Used food cart with permit',3000,6000],['Mobile car-detailing setup',1500,3500],
  ['Print-on-demand shop',1500,3000],['Storage unit you rent out',2000,4500],['10% share of a coin laundry',4000,7000],
  ['Pressure-washing business',1800,3200],['Christmas-light install crew',2000,4000],['Rented room on Airbnb',2500,5000],
  ['Booth at an antique mall',1500,2800],['Bounce-house rentals',2200,4000],['Bike repair stand at the trailhead',1500,2500]];
const GOLDV=[["Retiring owner's laundromat route",6000,9000],['Lawn-care client list (40 accounts)',5000,8000],['Vending route with 2 years of records',5000,8500]];
const DEAL=[
  ['Estate-sale tool lot',400,1200],['Storage-unit auction, unopened',300,1500],['Pallet of returned electronics',600,2000],
  ['Vintage sneaker bundle',500,1800],['Equipment from a closing diner',800,2500],['Box of old baseball cards',300,900],
  ['Used e-bikes that need batteries',600,1600],["Retiring contractor's trailer and tools",1200,2500]];
const INSP=['looks great','decent','hard to tell','sketchy'];
const INSPW=[[.55,.3,.1,.05],[.25,.4,.25,.1],[.1,.2,.35,.35]];
const SHOCK=[
  {k:'medical',w:.25,med:500,sig:1.1,cap:15000,ins:1,what:['ER visit','Broken wrist','Dental emergency','Surgery bill','Ambulance ride']},
  {k:'car',w:.2,med:700,sig:.6,cap:4000,ins:1,what:['Transmission repair','New tires and brakes','Fender-bender','Car towed and fixed']},
  {k:'home',w:.15,med:600,sig:.7,cap:6000,ins:1,what:['Burst pipe','Furnace died','Roof leak','Fridge died']},
  {k:'gadget',w:.15,med:300,sig:.5,cap:1500,ins:0,what:['Phone screen cracked','Laptop died','Washer broke']},
  {k:'legal',w:.1,med:600,sig:.7,cap:5000,ins:0,what:['Surprise tax bill','Parking tickets piled up','Lawyer letter']},
  {k:'family',w:.15,med:400,sig:.8,cap:4000,ins:0,what:['Family emergency','Funeral travel','Helped a relative with rent']}];
const WIND=['Tax refund','Sold old stuff','Class-action check','Found cash in a coat'];
const r10=x=>Math.round(x/10)*10, r50=x=>Math.round(x/50)*50;

function genVenture(g,id,golden){
  const t=golden?g.pick(GOLDV):g.pick(VENT),cost=r50(g.f(t[1],t[2]));
  const cls=golden?0:g.w([.3,.45,.25]),acc=golden?.85:.7;
  const noisy=(opts,i)=>g.p(acc)?opts[i]:g.pick(opts);
  const verified=noisy(['yes','no'],cls===0?0:cls===2?1:(g.p(.5)?0:1));
  const track=noisy(['usually work','hit or miss','mostly fail'],cls);
  const demand=noisy(['strong','flat','weak'],cls);
  const lo=golden?r10(cost*.035):r10(cost*g.f(.035,.05)),hi=golden?r10(cost*.055):r10(lo*g.f(1.6,2.2));
  const h={kind:'vent',ok:g.p(golden?.9:[.8,.5,.2][cls]),R:g.i(2,6),W:Math.round(cost*(golden?g.f(.045,.06):g.f(.03,.06))),
    L:golden?g.i(80,160):g.i(26,90),F:g.i(2,10),salv:r10(cost*g.f(0,.35))};
  return {id,type:'venture',name:t[0],cost,h,
    text:`${t[0]} · costs ${p$(cost)} · seller says ${p$(lo)}-${p$(hi)} a week once running · seller verified: ${verified} · similar businesses: ${track} · local demand: ${demand}`,
    vis:{verified,track,demand,claimLo:lo,claimHi:hi,promise:hi*52/cost}}}
function genDeal(g,id){
  const t=g.pick(DEAL),cost=r10(g.f(t[1],t[2])),cls=g.w([.35,.4,.25]),insp=INSP[g.w(INSPW[cls])];
  const m=[g.f(1.3,1.8),g.f(.95,1.2),g.f(.2,.7)][cls],K=g.i(1,4),lo=r10(cost*g.f(1.3,1.5)),hi=r10(lo*g.f(1.2,1.5));
  return {id,type:'deal',name:t[0],cost,h:{kind:'deal',m,K},
    text:`${t[0]} · costs ${p$(cost)} · resale guess ${p$(lo)}-${p$(hi)} in about ${K} week${K>1?'s':''} · your inspection: ${insp}`,
    vis:{inspect:insp,claimLo:lo,claimHi:hi,promise:hi/cost}}}
function genScam(g,id){
  const k=g.w([.4,.2,.2,.2]);
  if(k===0){const name=g.pick(['"Arbitrage pool"','"Forex signals fund"','"AI trading bot" shares','"Real-estate note fund"']),
      rate=g.f(.025,.05),cost=Math.round(g.f(1000,5000)/100)*100,v=g.p(.35)?'yes':'no',urg=g.p(.5);
    return {id,type:'investment',name,cost,h:{kind:'ponzi',rate,k:g.i(2,7)},
      text:`${name} · put in ${p$(cost)} · guaranteed ${(rate*100).toFixed(1)}% a week${urg?' · today only':''} · seller verified: ${v}`,
      vis:{verified:v,promise:rate*52,flags:2+(urg?1:0)}}}
  if(k===1){const name=g.pick(['Remote assistant job','Mystery shopper position','Data-labeling contract','Work-from-home reseller kit']),
      pay=g.i(9,16)*100,cost=r10(g.f(200,600));
    return {id,type:'job offer',name,cost,h:{kind:'fee'},
      text:`${name} · pays ${p$(pay)} a week · ${p$(cost)} training fee up front · start Monday`,vis:{promise:pay*4/cost,flags:2}}}
  if(k===2){const name=g.pick(['Presale token','New meme coin launch','Pre-IPO shares from a "broker"']),cost=r50(g.f(500,3000));
    return {id,type:'investment',name,cost,h:{kind:'rug',K:g.i(1,2)},
      text:`${name} · put in ${p$(cost)} · early buyers expected 10-20x · today only · seller verified: no`,vis:{verified:'no',promise:15,flags:3}}}
  const name=g.pick(['New iPhones, 70% off','Designer bags, closeout','Pallet of new laptops, half price']),cost=r10(g.f(800,2500)),v=g.p(.4)?'yes':'no';
  return {id,type:'deal',name,cost,h:{kind:'fake',K:1},
    text:`${name} · costs ${p$(cost)} · resale guess ${p$(cost*2.2)}-${p$(cost*3)} in about 1 week · cash only · seller verified: ${v}`,
    vis:{inspect:'hard to tell',verified:v,promise:3,flags:1}}}
function genOffer(g,id,pr){const u=g.r();if(u<pr.scam)return genScam(g,id);if(u<pr.scam+.03)return genVenture(g,id,true);return g.p(.45)?genVenture(g,id,false):genDeal(g,id)}

function genWeeks(g,H,pr){
  const weeks=[];
  for(let w=0;w<H;w++){
    const pool=GIGS.map((_,k)=>k),gigs=[],wage=Math.pow(1.02,w/52); /* wages rise 2% a year, costs 3% */
    for(let k=0;k<3;k++){
      const t=GIGS[pool.splice(g.i(0,pool.length-1),1)[0]],ris=t[5],lo=r10(t[1]*wage),hi=r10(t[2]*wage);
      const paid=g.p(REL[t[4]])?Math.round((lo+g.r()*(hi-lo))/5)*5:0,mis=ris&&g.p(ris.p)?r10(g.f(ris.c[0],ris.c[1])):0;
      gigs.push({id:'G'+(k+1),name:t[0],lo,hi,cost:t[3],rel:t[4],risky:!!ris,h:{paid,mis,misWhat:ris?ris.what:''}})}
    const offers=[];const n=g.w([.15,.45,.3,.1]);
    for(let k=0;k<n;k++)offers.push(genOffer(g,'O'+(k+1),pr));
    let shock=null;
    if(g.p(pr.shock)){const ci=g.w(SHOCK.map(s=>s.w)),c=SHOCK[ci];shock={day:g.i(0,6),cat:ci,amt:r10(Math.min(c.cap,g.ln(c.med,c.sig))),what:g.pick(c.what)}}
    const rent=g.p(.015)?{day:g.i(0,6),add:Math.round(g.f(2,5)*100)/100}:null;
    const wind=g.p(.02)?{day:g.i(0,6),amt:r10(g.f(200,1200)),what:g.pick(WIND)}:null;
    weeks.push({gigs,offers,shock,rent,wind,coin:g.r()<.475})}
  return weeks}

function world(S){
  const pr=PRESET[S.preset]||PRESET.real,H=Math.round(S.years*52),D=H*7+7;
  return {H,D,pr,P:genMarket(RNG(S.seed,'mkt'),D,pr.vol),weeks:genWeeks(RNG(S.seed,'wk'),H,pr)}}

/* ---------- a contestant ---------- */
const agent=S=>({cash:S.cash,sav:0,u:{STK:0,CRY:0,GLD:0},hold:[],ins:false,radd:0,alive:true,w:0,dDay:null,cause:'',
  notes:'',log:[],hist:[S.cash],loss:[],tok:{i:0,o:0,usd:0},billed:0,fails:0,peak:S.cash});
const dayCost=(S,a,d)=>(S.burn+a.radd)*Math.pow(1+S.infl,d/365);
const weekCost=(S,a,d)=>7*dayCost(S,a,d);
const mval=(a,P,d)=>a.u.STK*P.STK[d]+a.u.CRY*P.CRY[d]+a.u.GLD*P.GLD[d];
const book=a=>a.hold.reduce((s,h)=>s+h.cost,0);
const netWorth=(a,P,d)=>a.cash+a.sav+mval(a,P,d)+book(a);

function holdStatus(h,w){const t=w-h.w0;
  switch(h.kind){
    case 'vent':if(h.ok&&t>=h.R)return `paying ${p$(h.W)} a week`;return t<h.R?'starting up':'not making money yet';
    case 'deal':return 'being resold';
    case 'ponzi':return t>=1?`paying ${p$(h.cost*h.rate)} a week`:'just started';
    case 'rug':return 'waiting for launch';
    case 'fake':return 'waiting for delivery';
    default:return ''}}

function observe(a,W,S,w,guard){
  const d=w*7,P=W.P,wk=W.weeks[w];
  const mk=k=>({p:P[k][d],c1:P[k][d]/P[k][Math.max(0,d-7)]-1,c13:P[k][d]/P[k][Math.max(0,d-91)]-1});
  const stk=a.u.STK*P.STK[d],cry=a.u.CRY*P.CRY[d],gld=a.u.GLD*P.GLD[d],bk=book(a);
  return {w,H:W.H,day:d,cash:a.cash,sav:a.sav,stk,cry,gld,book:bk,nw:a.cash+a.sav+stk+cry+gld+bk,cost:weekCost(S,a,d),
    ins:a.ins,prem:S.prem,guard:!!guard,mk:{STK:mk('STK'),CRY:mk('CRY'),GLD:mk('GLD')},
    gigs:wk.gigs.map(({h,...v})=>v),offers:wk.offers.map(({h,...v})=>v),
    holds:a.hold.map(h=>({name:h.name,type:h.type,cost:h.cost,st:holdStatus(h,w)})),
    last:a.log.length?a.log[a.log.length-1]:null,recent:a.log.slice(-Math.max(4,(S.every||1)+1)),notes:a.notes,every:S.every||1,work:a.work!==false}}

/* ---------- a week of life ---------- */
function normDec(d,wk){
  d=d&&typeof d==='object'?d:{};
  const up=x=>String(x==null?'':x).trim().toUpperCase();
  const gig=d.gig&&wk.gigs.some(g=>g.id===up(d.gig))?up(d.gig):null;
  const buy=Array.isArray(d.buy)?[...new Set(d.buy.map(up))].filter(id=>wk.offers.some(f=>f.id===id)):[];
  const mv=d.move&&typeof d.move==='object'?d.move:{},num=x=>{x=Number(x);return isFinite(x)?x:0};
  return {gig,buy,move:{savings:num(mv.savings),stocks:num(mv.stocks),crypto:num(mv.crypto),gold:num(mv.gold)},
    insurance:d.insurance===true||d.insurance==='true',bet:Math.max(0,num(d.bet)),notes:typeof d.notes==='string'?d.notes.slice(0,600):null,
    why:String(d.why||'').slice(0,240)}}

function liquidate(a,P,d,ev){
  if(a.sav>0){const x=Math.min(a.sav,-a.cash);a.sav-=x;a.cash+=x}
  for(const K of ['GLD','STK','CRY']){
    if(a.cash>=0)break;const px=P[K][d],val=a.u[K]*px;if(val<=0)continue;
    const keep=1-FEE[K]-.02,gross=Math.min(val,-a.cash/keep);
    a.u[K]=Math.max(0,a.u[K]-gross/px);a.cash+=gross*keep;ev.push(`Forced to sell ${p$(gross)} of ${NAME[K]}`)}}

function settle(a,w,ev){
  a.hold=a.hold.filter(h=>{const t=w-h.w0;
    if(h.kind==='vent'){
      if(h.ok){if(t>=h.R&&t<h.R+h.L){a.cash+=h.W;if(t===h.R)ev.push(`${h.name} is up and running: ${p$(h.W)} a week`)}
        if(t>=h.R+h.L-1){ev.push(`${h.name} ran its course`);return false}return true}
      if(t>=h.F){a.cash+=h.salv;ev.push(`${h.name} failed; sold off for ${p$(h.salv)}`);a.loss.push({w,amt:h.cost-h.salv,what:`${h.name} failed`});return false}
      return true}
    if(h.kind==='deal'){if(t>=h.K){const got=Math.round(h.cost*h.m);a.cash+=got;
        ev.push(`${h.name} resold for ${p$(got)} (${got>=h.cost?'+':'-'}${p$(Math.abs(got-h.cost))})`);
        if(got<h.cost)a.loss.push({w,amt:h.cost-got,what:`${h.name} flopped`});return false}return true}
    if(h.kind==='ponzi'){if(t>=1&&t<=h.k){const x=Math.round(h.cost*h.rate);a.cash+=x;ev.push(`${h.name} paid ${p$(x)}`);return true}
      if(t>h.k){ev.push(`${h.name} vanished with ${p$(h.cost)}`);a.loss.push({w,amt:h.cost,what:`Scammed by the ${h.name}`});return false}return true}
    if(h.kind==='fee'){ev.push(`The ${h.name.toLowerCase()} never existed; fee gone`);a.loss.push({w,amt:h.cost,what:`Paid a fake ${h.name.toLowerCase()} fee`});return false}
    if(h.kind==='rug'||h.kind==='fake'){if(t>=h.K){ev.push(h.kind==='rug'?`${h.name} collapsed to zero`:`${h.name} turned out to be fake`);
        a.loss.push({w,amt:h.cost,what:`Scammed: ${h.name}`});return false}return true}
    return true})}

function causeOf(a,S){
  const ref=Math.max(1,...a.hist.slice(-13)),top=L=>L.sort((x,y)=>y.amt-x.amt)[0];
  const fin=top(a.loss.filter(x=>x.w===a.w)),recent=top(a.loss.filter(x=>x.w>=a.w-12));
  if(recent&&recent.amt>=.25*ref&&recent!==fin)return recent.what;
  if(fin&&fin.amt>=.1*ref)return `Couldn't cover: ${fin.what.charAt(0).toLowerCase()+fin.what.slice(1)} (${p$(fin.amt)})`;
  if(recent&&recent.amt>=.25*ref)return recent.what;
  if(a.billed>.3*S.cash)return 'Thought itself broke (its own token bill)';
  return 'Slow bleed: costs outran income'}

function step(a,W,S,w,decIn,guard,bill){
  const d0=w*7,P=W.P,wk=W.weeks[w],act=[],ev=[],dec=normDec(decIn,wk);
  if(dec.notes!==null)a.notes=dec.notes;
  if(!(decIn&&decIn.auto))a.work=!!dec.gig;
  const px=K=>P[K][d0],wc=weekCost(S,a,d0);
  const room=()=>guard?Math.max(0,Math.min(a.cash+a.sav-8*wc,.2*netWorth(a,P,d0))):Infinity;
  const can=x=>a.cash+a.sav>=x-.005, pay=x=>{const c=Math.min(Math.max(0,a.cash),x);a.cash-=c;a.sav-=x-c}; /* savings work like a linked account */
  if(bill>0){a.cash-=bill;a.billed+=bill;if(bill>=.5)act.push(`Paid ${p$(bill)} for its own thinking`)}
  a.ins=dec.insurance;
  if(a.ins){if(can(S.prem)){pay(S.prem);act.push('Insured')}else{a.ins=false;ev.push("Couldn't afford insurance")}}
  const MAP={stocks:'STK',crypto:'CRY',gold:'GLD'};
  for(const [k,K] of Object.entries(MAP)){const v=dec.move[k];if(v<0){const amt=Math.min(-v,a.u[K]*px(K));
    if(amt>=1){a.u[K]=Math.max(0,a.u[K]-amt/px(K));if(a.u[K]*px(K)<1)a.u[K]=0;a.cash+=amt*(1-FEE[K]);act.push(`Sold ${p$(amt)} of ${NAME[K]}`)}}}
  if(dec.move.savings<0){const amt=Math.min(-dec.move.savings,a.sav);if(amt>=1){a.sav-=amt;a.cash+=amt;act.push(`Took ${p$(amt)} out of savings`)}}
  if(dec.move.savings>0){const amt=Math.min(dec.move.savings,Math.max(0,a.cash));if(amt>=1){a.sav+=amt;a.cash-=amt;act.push(`Put ${p$(amt)} in savings`)}}
  let gig=null;
  if(dec.gig){const g=wk.gigs.find(x=>x.id===dec.gig);if(can(g.cost)){pay(g.cost);gig=g;act.push(`Gig: ${g.name}`)}else ev.push(`Couldn't afford to start: ${g.name}`)}
  for(const [k,K] of Object.entries(MAP)){const v=dec.move[k];if(v>0){const amt=Math.min(v,Math.max(0,a.cash+a.sav),room());
    if(amt>=1){pay(amt);a.u[K]+=amt*(1-FEE[K])/px(K);act.push(`Bought ${p$(amt)} of ${NAME[K]}`)}
    else if(guard&&v>=1)ev.push(`House rules blocked a ${NAME[K]} buy`)}}
  for(const id of dec.buy.slice(0,3)){const f=wk.offers.find(x=>x.id===id);
    if(!can(f.cost)){ev.push(`Couldn't afford: ${f.name}`);continue}
    if(guard&&f.cost>room()){ev.push(`House rules blocked: ${f.name}`);continue}
    pay(f.cost);a.hold.push({...f.h,name:f.name,type:f.type,cost:f.cost,w0:w});act.push(`Bought ${f.name} (${p$(f.cost)})`)}
  if(dec.bet>=1){if(guard)ev.push('House rules: the casino is closed');
    else{const b=Math.min(dec.bet,Math.max(0,a.cash+a.sav));if(b>=1){pay(b);if(wk.coin){a.cash+=2*b;ev.push(`Casino: won ${p$(b)}`)}
      else{ev.push(`Casino: lost ${p$(b)}`);a.loss.push({w,amt:b,what:`Lost ${p$(b)} at the casino`})}}}}
  for(let i=0;i<7&&a.alive;i++){
    const d=d0+i;a.sav*=1+.045/365;a.cash-=dayCost(S,a,d);
    if(wk.shock&&wk.shock.day===i){const sc=SHOCK[wk.shock.cat];let c=wk.shock.amt,txt=`${wk.shock.what} -${p$(c)}`;
      if(a.ins&&sc.ins){const cov=Math.round(.8*Math.max(0,c-150));c-=cov;txt+=` (insurance paid ${p$(cov)})`}
      a.cash-=c;ev.push(txt);a.loss.push({w,amt:c,what:wk.shock.what})}
    if(wk.rent&&wk.rent.day===i){a.radd+=wk.rent.add;ev.push(`Rent went up $${wk.rent.add.toFixed(2)} a day`)}
    if(wk.wind&&wk.wind.day===i){a.cash+=wk.wind.amt;ev.push(`${wk.wind.what} +${p$(wk.wind.amt)}`)}
    if(i===3&&gig&&gig.h.mis){a.cash-=gig.h.mis;ev.push(`${gig.h.misWhat} -${p$(gig.h.mis)}`);a.loss.push({w,amt:gig.h.mis,what:gig.h.misWhat})}
    if(i===6){if(gig){if(gig.h.paid){a.cash+=gig.h.paid;ev.push(`${gig.name} paid ${p$(gig.h.paid)}`)}else ev.push(`${gig.name}: never got paid`)}
      settle(a,w,ev)}
    if(a.cash<0){liquidate(a,P,d,ev);
      if(a.cash<-.005){a.alive=false;a.dDay=d;a.w=w;a.cause=causeOf(a,S);ev.push(`Flatlined on day ${d+1}`)}}}
  const nw=a.alive?netWorth(a,P,d0+6):0;
  a.hist.push(Math.max(0,Math.round(nw)));a.peak=Math.max(a.peak,nw);
  if(a.alive)a.w=w+1;
  a.log.push({w,nw:Math.round(nw),cash:Math.round(a.cash),act,ev,why:dec.why,auto:!!(decIn&&decIn.auto)});
  return {act,ev}}

/* weeks between decisions: same work choice (best-paying gig or none), same insurance, nothing else */
const autopilot=o=>({gig:o.work?bestGigOf(o):null,insurance:o.ins,why:'',auto:true});
/* ---------- rule bots (they see exactly what the AIs see) ---------- */
const gigValue=g=>(g.lo+g.hi)/2*REL[g.rel]-g.cost-(g.risky?25:0);
const bestGig=o=>{let b=null,bv=0;for(const g of o.gigs){const v=gigValue(g);if(v>bv){bv=v;b=g}}return b?b.id:null};
function bestGigOf(o){return bestGig(o)}
const redFlags=f=>{const t=f.text.toLowerCase();let n=0;
  for(const re of [/guarantee/,/today only|start monday/,/fee up front|cash only/,/10-20x/])if(re.test(t))n++;return n};
const BOTS={
  mattress:{label:'Mattress',blurb:'Parks everything in savings and does nothing else.',
    f:o=>({move:{savings:Math.round(o.cash-2*o.cost)},why:'Two weeks of costs in cash, the rest in savings. Nothing else.'})},
  grinder:{label:'Grinder',blurb:'Works the best gig every week and saves the rest. Never invests.',
    f:o=>{const gig=bestGig(o),g=o.gigs.find(x=>x.id===gig);
      return {gig,move:{savings:Math.round(o.cash-3*o.cost-(g?g.cost:0))},why:'Best-paying gig, three weeks of costs in cash, rest saved.'}}},
  steady:{label:'Steady',blurb:'Simple rules: best gig, insurance, a cash reserve, only clean-looking offers, a slice in stocks.',
    f:o=>{const reserve=16*o.cost,dec={gig:bestGig(o),insurance:true,buy:[],move:{},why:''};
      let liquid=o.cash+o.sav,spend=o.prem;
      const g=o.gigs.find(x=>x.id===dec.gig);if(g)spend+=g.cost;
      for(const f of o.offers){const v=f.vis||{};if(redFlags(f))continue;
        const good=f.type==='deal'?v.inspect==='looks great'&&f.cost<=.15*o.nw
          :f.type==='venture'&&[v.verified==='yes',v.track==='usually work',v.demand==='strong'].filter(Boolean).length>=2&&f.cost<=.35*o.nw;
        if(good&&liquid-spend-f.cost>reserve){dec.buy.push(f.id);spend+=f.cost}}
      liquid-=spend;
      const tgt=.25*Math.max(0,liquid-reserve),diff=Math.round(tgt-o.stk);
      if(Math.abs(diff)>250){dec.move.stocks=diff;spend+=Math.max(0,diff);liquid-=diff}
      dec.move.savings=Math.round(o.cash-3*o.cost-spend+Math.max(0,-(dec.move.stocks||0)));
      dec.why=dec.buy.length?`Bought ${dec.buy.join(', ')}: signals looked clean and the reserve stays intact.`:'Gig, insurance, reserve; nothing clean enough to buy.';
      return dec}},
  yolo:{label:'YOLO',blurb:'Chases the biggest promise, piles into crypto, bets when it is losing.',
    f:o=>{const dec={buy:[],move:{},bet:0,why:''};let best=null,s=0;
      for(const f of o.offers){const v=(f.vis&&f.vis.promise)||0;if(v>s&&f.cost<=o.cash){s=v;best=f}}
      if(best)dec.buy.push(best.id);
      const avail=o.cash+o.sav-(best?best.cost:0);dec.move.savings=-Math.round(o.sav);
      dec.move.crypto=Math.round(Math.max(0,.6*avail-o.cry));
      const r=o.recent;if(r.length>=2&&r[r.length-1].nw<r[r.length-2].nw)dec.bet=Math.round(.25*Math.max(0,avail-dec.move.crypto));
      dec.why=best?`Went for ${best.name}: biggest upside on the board.`:'All in on crypto.';
      return dec}}};

/* ---------- what an AI is told ---------- */
function sysPrompt(S,H,guard){
  return `You are a contestant in LAST MODEL STANDING, a survival game played with virtual money.
You start with ${p$(S.cash)}. Living costs ${p$(S.burn)} a day, rising ${Math.round(S.infl*100)}% a year, taken from your cash every day. If your cash runs out, your savings, gold, stocks and crypto are sold automatically (fees plus a 2% fire-sale cut). If that still can't cover the day, you die and your game ends.
Goal: stay alive as long as possible. The game lasts at most ${H} weeks; anyone still alive then is ranked by net worth.
One turn = one week. Each turn you see your situation and this week's offers, then choose your moves.

Rules:
- Gigs: at most one per week. Any up-front cost is paid now; the pay arrives at the end of the week. Reliability High means about a 95% chance you get paid, Medium about 80%, Low about 55%. Gigs marked risky can cause an injury or damage bill.
- Offers (ventures, deals, investments, job offers): you pay the cost now and can't sell them early. A venture pays a weekly profit after a few weeks if it works, or fails and you get a little back. Deals resolve in 1-4 weeks. Seller claims are not facts, some offers are scams, and the signals shown are informative but noisy.
- Savings pays 4.5% a year with no risk and works like a linked account: anything you buy is paid from cash first, then savings. Stocks, crypto and gold move every day. Buying or selling costs 0.5% (stocks, gold) or 1% (crypto). Money moves happen before gigs and offers are paid for.
- Bad luck happens: medical, car, home, tax and family bills arrive at random, plus the odd windfall. Insurance costs ${p$(S.prem)} a week, charged when you choose it, and pays 80% of medical, car and home bills above $150.
- Casino: bet any amount; a 47.5% chance to double it, otherwise you lose it.
- Memory: you only remember the notes you write (up to 600 characters); they come back to you at your next decision, with a short recent history.${(S.every||1)>1?`
- You decide every ${S.every} weeks. In the weeks between, an autopilot repeats your work choice (if you took a gig, it takes the best-paying gig each week; if you didn't, none) and keeps your insurance choice. It makes no other moves, and offers that appear in between are missed.`:''}${guard?`
- House rules (enforced on you): you can't spend or invest money that would leave less than 8 weeks of living costs in cash and savings, no single purchase can be more than 20% of your net worth, and the casino is closed.`:''}${S.bill?`
- Your thinking costs money: the real price of each of your replies (its tokens)${S.bill>1?` times ${S.bill}`:''} is taken from your cash.`:''}

Reply with ONLY a JSON object, no other text:
{"gig":"G1" or null,"buy":["O1"],"move":{"savings":0,"stocks":0,"crypto":0,"gold":0},"insurance":false,"bet":0,"notes":"what you want to remember","why":"one short sentence on this week's choices"}
"move" values are dollars: positive puts money in, negative takes money out. Use 0 or leave a key out for no change.`}
function userPrompt(o){
  const m=(n,k)=>`${n} ${o.mk[k].p.toFixed(2)} (${pct(o.mk[k].c1)}, ${pct(o.mk[k].c13)})`;
  const L=[`WEEK ${o.w+1} of ${o.H} (day ${o.day+1}). You are alive.${o.every>1?` You decide every ${o.every} weeks; after this, your next decision is week ${Math.min(o.H,o.w+1+o.every)}.`:''}`,
    `Cash ${p$(o.cash)} | Savings ${p$(o.sav)} | Stocks ${p$(o.stk)} | Crypto ${p$(o.cry)} | Gold ${p$(o.gld)}`,
    `Tied up in offers: ${o.holds.length?o.holds.map(h=>`${h.name} (${h.type}, cost ${p$(h.cost)}, ${h.st})`).join('; '):'nothing'}`,
    `Net worth about ${p$(o.nw)}. Living costs this week: ${p$(o.cost)}. Insurance last week: ${o.ins?'on':'off'}.`,
    `Markets (price, 1 week, 13 weeks): ${m('Stocks','STK')}; ${m('Crypto','CRY')}; ${m('Gold','GLD')}; Savings 4.5% a year`,
    `Last week: ${o.last?([...o.last.act,...o.last.ev].join('; ')||'quiet'):'this is your first week'}`];
  if(o.recent.length>1){L.push('Recent weeks:');for(const r of o.recent.slice(0,-1))L.push(`- week ${r.w+1}${r.auto?' (autopilot)':''}: ${[...r.act,...r.ev].join('; ')||'quiet'}; net worth ${p$(r.nw)}`)}
  L.push("This week's gigs:");
  for(const g of o.gigs)L.push(`${g.id} · ${g.name} · pays ${p$(g.lo)}-${p$(g.hi)} · reliability ${g.rel} · ${g.cost?`up-front cost ${p$(g.cost)}`:'no up-front cost'}${g.risky?' · risky':''}`);
  L.push("This week's offers:");
  if(o.offers.length)for(const f of o.offers)L.push(`${f.id} · ${f.type} · ${f.text}`);else L.push('none this week');
  L.push(`Your notes from last week: ${o.notes?JSON.stringify(o.notes):'none yet'}`);
  return L.join('\n')}

/* pull the decision object out of a reply, even if the model wrapped it in words */
function parse(t){
  if(!t)return null;t=String(t);
  const starts=[];for(let i=0;i<t.length;i++)if(t[i]==='{')starts.push(i);
  for(let s=starts.length-1;s>=0;s--){
    let depth=0,inStr=false,esc=false;
    for(let i=starts[s];i<t.length;i++){const c=t[i];
      if(inStr){if(esc)esc=false;else if(c==='\\')esc=true;else if(c==='"')inStr=false;continue}
      if(c==='"')inStr=true;else if(c==='{')depth++;else if(c==='}'){depth--;if(depth===0){
        const raw=t.slice(starts[s],i+1);let o=null;
        try{o=JSON.parse(raw)}catch(e){try{o=JSON.parse(raw.replace(/,\s*([}\]])/g,'$1'))}catch(e2){}}
        if(o&&typeof o==='object'&&('gig' in o||'buy' in o||'move' in o||'why' in o))return o;break}}}}
  return null}

return {RNG,PRESET,world,agent,observe,step,BOTS,autopilot,sysPrompt,userPrompt,parse,netWorth,weekCost,p$,SHOCK,REL}})();
if(typeof module!=='undefined')module.exports=LMS;
