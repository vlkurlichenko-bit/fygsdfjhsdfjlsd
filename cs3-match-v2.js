'use strict'
// HUD consumes match events only. Both clients use the host's shot result.
const matchHUD=(()=>{
 const svg=(path,box=32)=>'<svg viewBox="0 0 '+box+' '+box+'" fill="currentColor" aria-hidden="true">'+path+'</svg>'
 const iconPath={
  air:'<path d="M31 13C20 14 9 10 1 4c1 6 6 11 13 13l-9-2q3 6 13 7l-7 1q4 4 11 3l-2 3 8-2Z"/>',
  through:'<path fill-rule="evenodd" d="M2 5 15 1v30L2 27ZM9 11a2 4 0 1 0 .1 0M16 14h10v4H16Zm11-1 5 3-5 3Z"/><path d="M20 9l4 4-5-2zm0 14 4-4-5 2z"/>',
  head:'<path fill-rule="evenodd" d="M4 20a11.5 11.5 0 1 1 19-9l-3 1 4 5-2 1 2 4-4 1-1 5-6 2-4-4-4-1ZM6 10c0 3 3 6 6 5 3-1 2-5-1-6Q6 6 6 10Zm10 8-2 4 4-1ZM18 10l10 0V8l4 3-4 3v-2H18Z"/><path d="M16 10h12V8l4 3-4 3v-2H16ZM25 4l-2 5 4-4zm0 11 3 3-4-1Z"/>',
  armor:'<path d="M3 4Q16 0 29 4v11Q29 25 16 31 3 25 3 15Z" stroke="currentColor" stroke-width="2" fill="#121b254f"/><path d="M10 8h4q2 5 4 0h4l-1 5 2 2-1 7H10l-1-7 2-2Z"/>',
  mag:'<path d="M5 4h13l9 23H13Z" stroke="currentColor" stroke-width="2" fill="none"/><path d="m9 4 8 23m-4-23 9 23" stroke="currentColor" stroke-width="1.7"/>',
  ct:'<path d="M16 3 22 13l-2 8-4 7-4-7-2-8ZM9 13Q5 10 5 5q-5 11 6 16l-2-5Q3 14 2 11q1 10 11 13Zm14 0q4-3 4-8 5 11-6 16l2-5q6-2 7-5-1 10-11 13Z"/><path fill="#345879" d="m16 9 3 6-3 7-3-7Z"/>',
  tt:'<path d="m16 2 2 6 6 .3-5 4 1.8 5.8-4.8-3.5-5 3.5 1.8-6-5-3.8 6-.3ZM3 12l18 13 2-2 1 1-1 2 3 2-2 2-3-3-2 1-1-1 2-1L6 18Zm26 0-18 13-2-2-1 1 1 2-3 2 2 2 3-3 2 1 1-1-2-1 14-8Z"/>'
 }
 const icons=Object.fromEntries(Object.entries(iconPath).map(([k,v])=>[k,svg(v)]))
 const borders=['#89d9ff','#ffe675','#f6a253','#ee83b9','#58e2c2','#bfafff']
 const names=['Иней','Сокол','Мираж','Боцман','Филин','Тень','Кедр','Вихрь','Ворон','Бархан','Гроза','Полюс']
 const botName=(g,n)=>names[((n||1)-1+g.map*3)%names.length]||'Бот'
 const playerName=(g,side)=>side===(g.duo?.side??0)?'Вы':g.duo?.duel?'Соперник':'Напарник'
 const home=g=>g.duo?g.duo.hostTeam:g.tactical?series.side:data.side
 const team=(g,i)=>home(g)^(g.duo?.duel?i:0)
 const local=g=>team(g,g.duo?.side??0)
 const faction=id=>id?'tt':'ct'
 const el=(tag,cls,txt)=>{
  const e=document.createElement(tag);e.className=cls
  if(txt!=null)e.textContent=txt
  return e
 }
 function label(e,v){
  const t=String(v)
  if(e.textContent!==t)e.textContent=t
 }
 // The alpha of each existing equipment thumbnail gives an accurate silhouette,
 // including knives. No duplicate art and no WebGL passes for the HUD.
 function silhouette(item){
  const blade=itemCat(item.id)===2
  const i=el('i','gunMask'+(blade?' blade':item.kind===4?' sidearm':''))
  i.style.maskImage='url("'+(thumbs[item.id]||thumbs[0])+'")'
  i.style.webkitMaskImage=i.style.maskImage
  i.setAttribute('role','img');i.setAttribute('aria-label',item.name)
  return i
 }
 function fragRow(g,m){
  const loss=m.victim===0||m.victim===1
  const self=g.duo?.side??0,side=loss?m.victim:m.side
  const mine=side===self
  const slot=[0,1,2].includes(m.slot)?m.slot:m.knife?2:0
  const item=loss?purchaseList[12].item:mine?g.weapons[slot].item:items[g.duo.peerGear[slot]]
  if(!item)return
  const own=team(g,side),row=el('div','frag'+(mine?(loss?' loss':' mine'):''))
  const human=el('span',faction(own),playerName(g,side))
  const target=el('span',faction(1-own))
  if(g.duo?.duel)target.textContent=playerName(g,1-side)
  else target.append(el('small','','[БОТ] '),botName(g,m.bot))
  const badges=[]
  const badge=(kind,text)=>{
   const i=el('i','hitKind '+kind);i.innerHTML=icons[kind]
   i.setAttribute('aria-label',text);i.setAttribute('role','img')
   badges.push(text);row.append(i)
  }
  row.append(loss?target:human)
  if(!loss&&m.air===true)badge('air','В полёте')
  row.append(silhouette(item))
  if(!loss&&slot!==2&&m.through===true)badge('through','Прострел')
  if(!loss&&slot!==2&&m.head===true)badge('head','В голову')
  row.append(loss?human:target)
  if(badges.length===3)row.classList.add('combo')
  row.setAttribute('aria-label',[row.firstChild.textContent,item.name,...badges,row.lastChild.textContent].join(' · '))
  return row
 }
 function preview(list){
  const scene={map:0,weapons:[{item:purchaseList[5].item},{item:purchaseList[9].item}]}
  list.replaceChildren(...[{head:true},{slot:1,air:true},{through:true,head:true},{air:true,through:true,head:true}]
   .map((flags,i)=>fragRow(scene,{side:0,slot:0,bot:i+1,...flags})))
 }
 function frag(g,m){
  const row=fragRow(g,m)
  if(!row)return
  const list=$('#feed')
  list.append(row)
  if(list.childElementCount>(screenGame.hasAttribute('data-info')?4:5))list.firstElementChild.remove()
  row.addEventListener('animationend',()=>row.remove(),{once:true})
  setTimeout(()=>row.remove(),5600)
  if(m.victim===0||m.victim===1)g.botKills=(g.botKills||0)+1
 }
 function newPortrait(id){
  const src=$('#roster .operator'+id)
  const portrait=src.cloneNode(false)
  portrait.removeAttribute('class')
  portrait.alt=''
  return portrait
 }
 function updateTeams(g,h){
  const duo=g.duo,localTeam=local(g)
  const score=[0,0],teams=[[],[]]
  if(duo?.duel){
   score[home(g)]=duo.score[0];score[1-home(g)]=duo.score[1]
  }else{
   score[localTeam]=g.tactical?series.won:g.kills
   score[1-localTeam]=g.tactical?series.lost:g.botKills||0
  }
  const people=duo?duo.people:[g.p]
  for(let i=0;i<people.length;i++){
   const mine=people[i]===g.p
   teams[team(g,i)].push({hp:people[i].hp,id:mine?data.operator:duo.peerOperator,name:playerName(g,i),mine})
  }
  // Keep the seat of a fallen bot until it is occupied by a new spawn.
  if(!duo?.duel){
   const seats=h.seats
   for(const a of seats)a.hp=0
   for(const b of g.bots){
    let a=seats.find(s=>s.uid===b.uid)
    if(!a){
     a=seats.find(s=>!g.bots.some(live=>live.uid===s.uid))
     if(!a){a={};seats.push(a)}
     Object.assign(a,{uid:b.uid,name:'[БОТ] '+botName(g,b.uid),id:localTeam?0:1})
    }
    a.hp=b.hp
   }
   teams[1-localTeam]=seats
  }
  for(const [side,squad] of teams.entries()){
   const {roster,points,live}=h.teams[side]
   label(points,score[side]);label(live,squad.filter(a=>a.hp>0).length)
   while(roster.childElementCount>squad.length)roster.lastChild.remove()
   squad.forEach((a,i)=>{
    let card=roster.children[i]
    if(!card){
     card=el('div','pawn')
     const portrait=el('div','face')
     const id=a.id>=0&&a.id<3?a.id:side?1:0
     portrait.append(newPortrait(id))
     card.append(portrait,el('b','hp'))
     card.style.setProperty('--edge',borders[i%borders.length])
     card.classList.toggle('self',!!a.mine)
     roster.append(card)
    }
    if(card.dataset.actor!==a.name){card.dataset.actor=a.name;card.setAttribute('aria-label',a.name)}
    if(card.hp!==a.hp){
     card.hp=a.hp;card.classList.toggle('fallen',a.hp<=0)
     card.lastChild.style.transform='scaleX('+clamp(a.hp/100,0,1)+')'
    }
   })
  }
 }
 function init(g){
  screenGame.dataset.team=faction(local(g))
  screenGame.classList.toggle('online',!!g.duo)
  const h=g.matchUI={
   teams:['ct','tt'].map((cls,i)=>{
    const score=$('.teamScore.'+cls)
    const roster=$(i?'#tRoster':'#ctRoster')
    roster.replaceChildren()
    return {roster,points:score.firstElementChild,live:score.lastElementChild}
   }),seats:[],hp:$('#health'),ammo:$('#ammo'),rack:$('#weaponRack'),next:0,slots:[]
  }
  $('#teamBadge').innerHTML=icons[faction(local(g))]
  $('#teamBadge').setAttribute('aria-label',sides[local(g)])
  h.hp.firstChild.innerHTML=g.armor?icons.armor:''
  h.ammo.lastChild.innerHTML='<em></em>'+icons.mag
  h.rack.replaceChildren()
  g.weapons.forEach((w,i)=>{
   if(!i&&g.tactical&&series.guns.primary==null)return
   const it=w.item,row=el('div','gunSlot')
   const caption=el('span','finishName',it.name+(it.skin?' | '+it.skin:''))
   row.append(silhouette(it),el('small','',i+1),caption,el('span','gunMode'))
   h.slots[i]=row;h.rack.append(row)
   if(typeof pad!=='undefined'){
    const button=pad[['rifle','pistol','knife'][i]]
    button.replaceChildren(silhouette(it))
   }
  })
  return h
 }
 function update(g,w){
  const h=g.matchUI||init(g)
  const now=performance.now()
  if(now>=h.next||h.kills!==g.kills||h.count!==g.bots.length||h.playerHP!==g.p.hp||h.peerHP!==g.duo?.other.hp||h.stage!==g.duo?.stage){
   updateTeams(g,h)
   h.kills=g.kills;h.count=g.bots.length;h.peerHP=g.duo?.other.hp;h.stage=g.duo?.stage;h.next=now+120
  }
  if(h.playerHP!==g.p.hp){
   h.playerHP=g.p.hp;label(h.hp.lastChild.firstChild,g.p.hp)
   h.hp.lastChild.lastChild.style.transform='scaleX('+clamp(g.p.hp/100,0,1)+')'
   h.hp.classList.toggle('danger',g.p.hp<=30)
  }
  if(h.active!==g.slot){
   h.active=g.slot
   h.slots.forEach((e,i)=>e.classList.toggle('active',i===g.slot))
   h.ammo.hidden=g.slot===2
   label(h.ammo.lastChild.firstChild,w.item.mag||'')
  }
  if(g.slot!==2&&h.bullets!==w.ammo){
   h.bullets=w.ammo;label(h.ammo.firstChild,w.ammo)
   h.ammo.classList.toggle('danger',w.ammo===0)
  }
  label(h.slots[g.slot].lastChild,fireLabel(w)||'')
 }
 // Paint the plan once. Only the transform, live markers and location change.
 function plan(g){
  const c=document.createElement('canvas'),size=c.width=c.height=768
  const q=c.getContext('2d'),unit=size/(2*groundW)
  q.fillStyle='#80919888';q.fillRect(0,0,size,size)
  q.setTransform(unit,0,0,unit,size/2,size/2)
  q.lineWidth=.14;q.strokeStyle='#e7e5d276';q.lineJoin='round'
  for(const a of g.blockers){
   q.fillStyle=a.crate?'#9b907e':'#222831'
   q.fillRect(a.x0,a.z0,a.w,a.d);q.strokeRect(a.x0,a.z0,a.w,a.d)
   if(a.crate){
    q.beginPath();q.moveTo(a.x0,a.z0);q.lineTo(a.x1,a.z1);q.stroke()
   }
  }
  return c
 }
 function locationName(g,p){
  if(g.tactical||g.mission===1){
   const idx=zonePos.findIndex(([x,z])=>Math.hypot(x-p.x,z-p.z)<6)
   if(idx>=0)return (g.tactical?'Точка закладки ':'Точка ')+siteName(idx)
  }
  if(g.duo?.duel){
   if(g.duo.starts?.some(pt=>Math.hypot(pt.x-p.x,pt.z-p.z)<7))return 'База'
  }else if(p.z>groundW-10&&Math.abs(p.x)<10)return local(g)?'База террористов':'База спецназа'
  if(Math.abs(p.x)<groundW*.28&&Math.abs(p.z)<groundW*.28)return 'Центр'
  if(Math.abs(p.x)>groundW*.48)return p.x<0?'Западный фланг':'Восточный фланг'
  return places[g.map]
 }
 function radar(g,q,W,H,size=Math.min(H*.218,W*.191),left=size*.095,top=left){
  const p=g.p,r=size/2,u=size/172,x=left+r,y=top+r
  const warm=local(g),tint=warm?'#ffdc80':'#a9d8ff'
  const dx=p.x*.72,dz=p.z*.72
  const scale=r/(groundW*1.38),cos=Math.cos(p.yaw),sin=Math.sin(p.yaw)
  const h=g.matchUI
  h.plan??=plan(g)
  q.save();q.translate(x,y)
  q.beginPath();q.arc(0,0,r,0,TAU)
  q.fillStyle=warm?'#322619c4':'#0b1722c4';q.fill()
  q.save();q.clip();q.rotate(-p.yaw)
  q.drawImage(h.plan,(-groundW-dx)*scale,(-groundW-dz)*scale,groundW*2*scale,groundW*2*scale)
  q.restore()
  q.strokeStyle=tint;q.lineWidth=Math.max(.8,.7*u);q.stroke()
  q.scale(u,u)
  function point(px,pz){
   const a=(px-dx)*scale/u,b=(pz-dz)*scale/u
   const f=Math.min(1,73/Math.max(1,Math.hypot(a,b)))
   return [(a*cos+b*sin)*f,(b*cos-a*sin)*f]
  }
  q.textAlign='center';q.textBaseline='middle'
  if(g.tactical||g.mission===1)zonePos.forEach(([px,pz],i)=>{
   if(g.planted&&i!==g.site||!g.tactical&&g.point!==i)return
   const [X,Y]=point(px,pz)
   q.font='700 18px oswald, sans-serif';q.strokeStyle='#39260c';q.lineWidth=2
   q.strokeText(siteName(i),X,Y);q.fillStyle=g.planted?'#ff7052':'#ffd350';q.fillText(siteName(i),X,Y)
  })
  const blip=(b,friend=false)=>{
   const [X,Y]=point(b.x,b.z)
   q.fillStyle=friend?'#56f3c7':'#ff5844';q.strokeStyle='#151a24';q.lineWidth=1
   q.beginPath();q.arc(X,Y,friend?4.7:3.7,0,TAU);q.fill();q.stroke()
   if(friend){
    q.save();q.translate(X,Y);q.rotate(b.yaw-p.yaw)
    q.beginPath();q.moveTo(0,-10);q.lineTo(-3,-5);q.lineTo(3,-5);q.fill();q.restore()
   }
  }
  for(const b of g.bots)if(b.visible||b.flashTime>-.26||(g.mission===0||g.mission===5)&&g.bots.length===1)blip(b)
  if(g.duo&&!g.duo.duel&&g.duo.other.hp>0)blip(g.duo.other,true)
  q.translate(...point(p.x,p.z))
  const beam=q.createLinearGradient(0,0,0,-38)
  beam.addColorStop(0,'#ffffff8a');beam.addColorStop(1,'#ffffff00')
  q.fillStyle=beam;q.beginPath();q.moveTo(0,0);q.lineTo(-28,-38);q.lineTo(28,-38);q.fill()
  q.fillStyle='#fff';q.strokeStyle='#051526';q.lineWidth=1.1
  q.beginPath();q.moveTo(0,-9);q.lineTo(-5,5);q.lineTo(0,3);q.lineTo(5,5);q.closePath();q.stroke();q.fill()
  q.restore()
  q.save();q.font='700 '+Math.max(10,u*12.7)+'px golos, sans-serif';q.textAlign='center';q.textBaseline='top'
  q.shadowColor='#080c11';q.shadowBlur=3;q.shadowOffsetY=1
  q.fillStyle=tint;q.fillText(locationName(g,p),x,y+r+Math.max(3,8*u),size*1.08)
  q.restore()
 }
 return {frag,update,radar,preview}
})()

;/* PeerJS 1.5.5
Copyright (c) 2015 Michelle Bu and Eric Zhang, http://peerjs.com

(The MIT License)

Permission is hereby granted, free of charge, to any person obtaining
a copy of this software and associated documentation files (the
"Software"), to deal in the Software without restriction, including
without limitation the rights to use, copy, modify, merge, publish,
distribute, sublicense, and/or sell copies of the Software, and to
permit persons to whom the Software is furnished to do so, subject to
the following conditions:

The above copyright notice and this permission notice shall be
included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE
LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION
OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION
WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
*/
(()=>{function e(e,t,n,r){Object.defineProperty(e,t,{get:n,set:r,enumerable:!0,configurable:!0})}function t(e){return e&&e.__esModule?e.default:e}class n{constructor(){this.chunkedMTU=16300,this._dataCount=1,this.chunk=e=>{let t=[],n=e.byteLength,r=Math.ceil(n/this.chunkedMTU),i=0,s=0;for(;s<n;){let o=Math.min(n,s+this.chunkedMTU),a=e.slice(s,o),c={__peerData:this._dataCount,n:i,data:a,total:r};t.push(c),s=o,i++}return this._dataCount++,t}}}class r{append_buffer(e){this.flush(),this._parts.push(e)}append(e){this._pieces.push(e)}flush(){if(this._pieces.length>0){let e=new Uint8Array(this._pieces);this._parts.push(e),this._pieces=[]}}toArrayBuffer(){let e=[];for(let t of this._parts)e.push(t);return function(e){let t=0;for(let n of e)t+=n.byteLength;let n=new Uint8Array(t),r=0;for(let t of e){let e=new Uint8Array(t.buffer,t.byteOffset,t.byteLength);n.set(e,r),r+=t.byteLength}return n}(e).buffer}constructor(){this.encoder=new TextEncoder,this._pieces=[],this._parts=[]}}function i(e){return new o(e).unpack()}function s(e){let t=new a,n=t.pack(e);return n instanceof Promise?n.then(()=>t.getBuffer()):t.getBuffer()}class o{unpack(){let e,t=this.unpack_uint8();if(t<128)return t;if((224^t)<32)return(224^t)-32;if((e=160^t)<=15)return this.unpack_raw(e);if((e=176^t)<=15)return this.unpack_string(e);if((e=144^t)<=15)return this.unpack_array(e);if((e=128^t)<=15)return this.unpack_map(e);switch(t){case 192:return null;case 193:case 212:case 213:case 214:case 215:return;case 194:return!1;case 195:return!0;case 202:return this.unpack_float();case 203:return this.unpack_double();case 204:return this.unpack_uint8();case 205:return this.unpack_uint16();case 206:return this.unpack_uint32();case 207:return this.unpack_uint64();case 208:return this.unpack_int8();case 209:return this.unpack_int16();case 210:return this.unpack_int32();case 211:return this.unpack_int64();case 216:return e=this.unpack_uint16(),this.unpack_string(e);case 217:return e=this.unpack_uint32(),this.unpack_string(e);case 218:return e=this.unpack_uint16(),this.unpack_raw(e);case 219:return e=this.unpack_uint32(),this.unpack_raw(e);case 220:return e=this.unpack_uint16(),this.unpack_array(e);case 221:return e=this.unpack_uint32(),this.unpack_array(e);case 222:return e=this.unpack_uint16(),this.unpack_map(e);case 223:return e=this.unpack_uint32(),this.unpack_map(e)}}unpack_uint8(){let e=255&this.dataView[this.index];return this.index++,e}unpack_uint16(){let e=this.read(2),t=(255&e[0])*256+(255&e[1]);return this.index+=2,t}unpack_uint32(){let e=this.read(4),t=((256*e[0]+e[1])*256+e[2])*256+e[3];return this.index+=4,t}unpack_uint64(){let e=this.read(8),t=((((((256*e[0]+e[1])*256+e[2])*256+e[3])*256+e[4])*256+e[5])*256+e[6])*256+e[7];return this.index+=8,t}unpack_int8(){let e=this.unpack_uint8();return e<128?e:e-256}unpack_int16(){let e=this.unpack_uint16();return e<32768?e:e-65536}unpack_int32(){let e=this.unpack_uint32();return e<0x80000000?e:e-0x100000000}unpack_int64(){let e=this.unpack_uint64();return e<0x8000000000000000?e:e-0xffffffffffffffff}unpack_raw(e){if(this.length<this.index+e)throw Error(`BinaryPackFailure: index is out of range ${this.index} ${e} ${this.length}`);let t=this.dataBuffer.slice(this.index,this.index+e);return this.index+=e,t}unpack_string(e){let t,n,r=this.read(e),i=0,s="";for(;i<e;)(t=r[i])<160?(n=t,i++):(192^t)<32?(n=(31&t)<<6|63&r[i+1],i+=2):(224^t)<16?(n=(15&t)<<12|(63&r[i+1])<<6|63&r[i+2],i+=3):(n=(7&t)<<18|(63&r[i+1])<<12|(63&r[i+2])<<6|63&r[i+3],i+=4),s+=String.fromCodePoint(n);return this.index+=e,s}unpack_array(e){let t=Array(e);for(let n=0;n<e;n++)t[n]=this.unpack();return t}unpack_map(e){let t={};for(let n=0;n<e;n++)t[this.unpack()]=this.unpack();return t}unpack_float(){let e=this.unpack_uint32();return(0==e>>31?1:-1)*(8388607&e|8388608)*2**((e>>23&255)-127-23)}unpack_double(){let e=this.unpack_uint32(),t=this.unpack_uint32(),n=(e>>20&2047)-1023;return(0==e>>31?1:-1)*((1048575&e|1048576)*2**(n-20)+t*2**(n-52))}read(e){let t=this.index;if(t+e<=this.length)return this.dataView.subarray(t,t+e);throw Error("BinaryPackFailure: read index out of range")}constructor(e){this.index=0,this.dataBuffer=e,this.dataView=new Uint8Array(this.dataBuffer),this.length=this.dataBuffer.byteLength}}class a{getBuffer(){return this._bufferBuilder.toArrayBuffer()}pack(e){if("string"==typeof e)this.pack_string(e);else if("number"==typeof e)Math.floor(e)===e?this.pack_integer(e):this.pack_double(e);else if("boolean"==typeof e)!0===e?this._bufferBuilder.append(195):!1===e&&this._bufferBuilder.append(194);else if(void 0===e)this._bufferBuilder.append(192);else if("object"==typeof e)if(null===e)this._bufferBuilder.append(192);else{let t=e.constructor;if(e instanceof Array){let t=this.pack_array(e);if(t instanceof Promise)return t.then(()=>this._bufferBuilder.flush())}else if(e instanceof ArrayBuffer)this.pack_bin(new Uint8Array(e));else if("BYTES_PER_ELEMENT"in e)this.pack_bin(new Uint8Array(e.buffer,e.byteOffset,e.byteLength));else if(e instanceof Date)this.pack_string(e.toString());else if(e instanceof Blob)return e.arrayBuffer().then(e=>{this.pack_bin(new Uint8Array(e)),this._bufferBuilder.flush()});else if(t==Object||t.toString().startsWith("class")){let t=this.pack_object(e);if(t instanceof Promise)return t.then(()=>this._bufferBuilder.flush())}else throw Error(`Type "${t.toString()}" not yet supported`)}else throw Error(`Type "${typeof e}" not yet supported`);this._bufferBuilder.flush()}pack_bin(e){let t=e.length;if(t<=15)this.pack_uint8(160+t);else if(t<=65535)this._bufferBuilder.append(218),this.pack_uint16(t);else if(t<=0xffffffff)this._bufferBuilder.append(219),this.pack_uint32(t);else throw Error("Invalid length");this._bufferBuilder.append_buffer(e)}pack_string(e){let t=this._textEncoder.encode(e),n=t.length;if(n<=15)this.pack_uint8(176+n);else if(n<=65535)this._bufferBuilder.append(216),this.pack_uint16(n);else if(n<=0xffffffff)this._bufferBuilder.append(217),this.pack_uint32(n);else throw Error("Invalid length");this._bufferBuilder.append_buffer(t)}pack_array(e){let t=e.length;if(t<=15)this.pack_uint8(144+t);else if(t<=65535)this._bufferBuilder.append(220),this.pack_uint16(t);else if(t<=0xffffffff)this._bufferBuilder.append(221),this.pack_uint32(t);else throw Error("Invalid length");let n=r=>{if(r<t){let t=this.pack(e[r]);return t instanceof Promise?t.then(()=>n(r+1)):n(r+1)}};return n(0)}pack_integer(e){if(e>=-32&&e<=127)this._bufferBuilder.append(255&e);else if(e>=0&&e<=255)this._bufferBuilder.append(204),this.pack_uint8(e);else if(e>=-128&&e<=127)this._bufferBuilder.append(208),this.pack_int8(e);else if(e>=0&&e<=65535)this._bufferBuilder.append(205),this.pack_uint16(e);else if(e>=-32768&&e<=32767)this._bufferBuilder.append(209),this.pack_int16(e);else if(e>=0&&e<=0xffffffff)this._bufferBuilder.append(206),this.pack_uint32(e);else if(e>=-0x80000000&&e<=0x7fffffff)this._bufferBuilder.append(210),this.pack_int32(e);else if(e>=-0x8000000000000000&&e<=0x8000000000000000)this._bufferBuilder.append(211),this.pack_int64(e);else if(e>=0&&e<=0xffffffffffffffff)this._bufferBuilder.append(207),this.pack_uint64(e);else throw Error("Invalid integer")}pack_double(e){let t=0;e<0&&(t=1,e=-e);let n=Math.floor(Math.log(e)/Math.LN2),r=Math.floor((e/2**n-1)*0x10000000000000),i=t<<31|n+1023<<20|r/0x100000000&1048575;this._bufferBuilder.append(203),this.pack_int32(i),this.pack_int32(r%0x100000000)}pack_object(e){let t=Object.keys(e),n=t.length;if(n<=15)this.pack_uint8(128+n);else if(n<=65535)this._bufferBuilder.append(222),this.pack_uint16(n);else if(n<=0xffffffff)this._bufferBuilder.append(223),this.pack_uint32(n);else throw Error("Invalid length");let r=n=>{if(n<t.length){let i=t[n];if(e.hasOwnProperty(i)){this.pack(i);let t=this.pack(e[i]);if(t instanceof Promise)return t.then(()=>r(n+1))}return r(n+1)}};return r(0)}pack_uint8(e){this._bufferBuilder.append(e)}pack_uint16(e){this._bufferBuilder.append(e>>8),this._bufferBuilder.append(255&e)}pack_uint32(e){let t=0|e;this._bufferBuilder.append((0xff000000&t)>>>24),this._bufferBuilder.append((0xff0000&t)>>>16),this._bufferBuilder.append((65280&t)>>>8),this._bufferBuilder.append(255&t)}pack_uint64(e){let t=e/0x100000000,n=e%0x100000000;this._bufferBuilder.append((0xff000000&t)>>>24),this._bufferBuilder.append((0xff0000&t)>>>16),this._bufferBuilder.append((65280&t)>>>8),this._bufferBuilder.append(255&t),this._bufferBuilder.append((0xff000000&n)>>>24),this._bufferBuilder.append((0xff0000&n)>>>16),this._bufferBuilder.append((65280&n)>>>8),this._bufferBuilder.append(255&n)}pack_int8(e){this._bufferBuilder.append(255&e)}pack_int16(e){this._bufferBuilder.append((65280&e)>>8),this._bufferBuilder.append(255&e)}pack_int32(e){this._bufferBuilder.append(e>>>24&255),this._bufferBuilder.append((0xff0000&e)>>>16),this._bufferBuilder.append((65280&e)>>>8),this._bufferBuilder.append(255&e)}pack_int64(e){let t=Math.floor(e/0x100000000),n=e%0x100000000;this._bufferBuilder.append((0xff000000&t)>>>24),this._bufferBuilder.append((0xff0000&t)>>>16),this._bufferBuilder.append((65280&t)>>>8),this._bufferBuilder.append(255&t),this._bufferBuilder.append((0xff000000&n)>>>24),this._bufferBuilder.append((0xff0000&n)>>>16),this._bufferBuilder.append((65280&n)>>>8),this._bufferBuilder.append(255&n)}constructor(){this._bufferBuilder=new r,this._textEncoder=new TextEncoder}}"use strict";let c=!0,p=!0;function d(e,t,n){let r=e.match(t);return r&&r.length>=n&&parseInt(r[n],10)}function l(e,t,n){if(!e.RTCPeerConnection)return;let r=e.RTCPeerConnection.prototype,i=r.addEventListener;r.addEventListener=function(e,r){if(e!==t)return i.apply(this,arguments);let s=e=>{let t=n(e);t&&(r.handleEvent?r.handleEvent(t):r(t))};return this._eventMap=this._eventMap||{},this._eventMap[t]||(this._eventMap[t]=new Map),this._eventMap[t].set(r,s),i.apply(this,[e,s])};let s=r.removeEventListener;r.removeEventListener=function(e,n){if(e!==t||!this._eventMap||!this._eventMap[t]||!this._eventMap[t].has(n))return s.apply(this,arguments);let r=this._eventMap[t].get(n);return this._eventMap[t].delete(n),0===this._eventMap[t].size&&delete this._eventMap[t],0===Object.keys(this._eventMap).length&&delete this._eventMap,s.apply(this,[e,r])},Object.defineProperty(r,"on"+t,{get(){return this["_on"+t]},set(e){this["_on"+t]&&(this.removeEventListener(t,this["_on"+t]),delete this["_on"+t]),e&&this.addEventListener(t,this["_on"+t]=e)},enumerable:!0,configurable:!0})}function h(e){return"boolean"!=typeof e?Error("Argument type: "+typeof e+". Please use a boolean."):(c=e,e?"adapter.js logging disabled":"adapter.js logging enabled")}function u(e){return"boolean"!=typeof e?Error("Argument type: "+typeof e+". Please use a boolean."):(p=!e,"adapter.js deprecation warnings "+(e?"disabled":"enabled"))}function f(){"object"==typeof window&&(c||"undefined"!=typeof console&&"function"==typeof console.log&&console.log.apply(console,arguments))}function m(e,t){p&&console.warn(e+" is deprecated, please use "+t+" instead.")}function _(e){return"[object Object]"===Object.prototype.toString.call(e)}function g(e,t,n){let r=n?"outbound-rtp":"inbound-rtp",i=new Map;if(null===t)return i;let s=[];return e.forEach(e=>{"track"===e.type&&e.trackIdentifier===t.id&&s.push(e)}),s.forEach(t=>{e.forEach(n=>{n.type===r&&n.trackId===t.id&&function e(t,n,r){!n||r.has(n.id)||(r.set(n.id,n),Object.keys(n).forEach(i=>{i.endsWith("Id")?e(t,t.get(n[i]),r):i.endsWith("Ids")&&n[i].forEach(n=>{e(t,t.get(n),r)})}))}(e,n,i)})}),i}"use strict";var y={};function C(e,t){let n=e&&e.navigator;if(!n.mediaDevices)return;let r=function(e){if("object"!=typeof e||e.mandatory||e.optional)return e;let t={};return Object.keys(e).forEach(n=>{if("require"===n||"advanced"===n||"mediaSource"===n)return;let r="object"==typeof e[n]?e[n]:{ideal:e[n]};void 0!==r.exact&&"number"==typeof r.exact&&(r.min=r.max=r.exact);let i=function(e,t){return e?e+t.charAt(0).toUpperCase()+t.slice(1):"deviceId"===t?"sourceId":t};if(void 0!==r.ideal){t.optional=t.optional||[];let e={};"number"==typeof r.ideal?(e[i("min",n)]=r.ideal,t.optional.push(e),(e={})[i("max",n)]=r.ideal):e[i("",n)]=r.ideal,t.optional.push(e)}void 0!==r.exact&&"number"!=typeof r.exact?(t.mandatory=t.mandatory||{},t.mandatory[i("",n)]=r.exact):["min","max"].forEach(e=>{void 0!==r[e]&&(t.mandatory=t.mandatory||{},t.mandatory[i(e,n)]=r[e])})}),e.advanced&&(t.optional=(t.optional||[]).concat(e.advanced)),t},i=function(e,i){if(t.version>=61)return i(e);if((e=JSON.parse(JSON.stringify(e)))&&"object"==typeof e.audio){let t=function(e,t,n){t in e&&!(n in e)&&(e[n]=e[t],delete e[t])};t((e=JSON.parse(JSON.stringify(e))).audio,"autoGainControl","googAutoGainControl"),t(e.audio,"noiseSuppression","googNoiseSuppression"),e.audio=r(e.audio)}if(e&&"object"==typeof e.video){let s=e.video.facingMode;s=s&&("object"==typeof s?s:{ideal:s});let o=t.version<66;if(s&&("user"===s.exact||"environment"===s.exact||"user"===s.ideal||"environment"===s.ideal)&&!(n.mediaDevices.getSupportedConstraints&&n.mediaDevices.getSupportedConstraints().facingMode&&!o)){let t;if(delete e.video.facingMode,"environment"===s.exact||"environment"===s.ideal?t=["back","rear"]:("user"===s.exact||"user"===s.ideal)&&(t=["front"]),t)return n.mediaDevices.enumerateDevices().then(n=>{let o=(n=n.filter(e=>"videoinput"===e.kind)).find(e=>t.some(t=>e.label.toLowerCase().includes(t)));return!o&&n.length&&t.includes("back")&&(o=n[n.length-1]),o&&(e.video.deviceId=s.exact?{exact:o.deviceId}:{ideal:o.deviceId}),e.video=r(e.video),f("chrome: "+JSON.stringify(e)),i(e)})}e.video=r(e.video)}return f("chrome: "+JSON.stringify(e)),i(e)},s=function(e){return t.version>=64?e:{name:({PermissionDeniedError:"NotAllowedError",PermissionDismissedError:"NotAllowedError",InvalidStateError:"NotAllowedError",DevicesNotFoundError:"NotFoundError",ConstraintNotSatisfiedError:"OverconstrainedError",TrackStartError:"NotReadableError",MediaDeviceFailedDueToShutdown:"NotAllowedError",MediaDeviceKillSwitchOn:"NotAllowedError",TabCaptureError:"AbortError",ScreenCaptureError:"AbortError",DeviceCaptureError:"AbortError"})[e.name]||e.name,message:e.message,constraint:e.constraint||e.constraintName,toString(){return this.name+(this.message&&": ")+this.message}}};if(n.getUserMedia=(function(e,t,r){i(e,e=>{n.webkitGetUserMedia(e,t,e=>{r&&r(s(e))})})}).bind(n),n.mediaDevices.getUserMedia){let e=n.mediaDevices.getUserMedia.bind(n.mediaDevices);n.mediaDevices.getUserMedia=function(t){return i(t,t=>e(t).then(e=>{if(t.audio&&!e.getAudioTracks().length||t.video&&!e.getVideoTracks().length)throw e.getTracks().forEach(e=>{e.stop()}),new DOMException("","NotFoundError");return e},e=>Promise.reject(s(e))))}}}"use strict";function v(e){e.MediaStream=e.MediaStream||e.webkitMediaStream}function b(e){if("object"!=typeof e||!e.RTCPeerConnection||"ontrack"in e.RTCPeerConnection.prototype)l(e,"track",e=>(e.transceiver||Object.defineProperty(e,"transceiver",{value:{receiver:e.receiver}}),e));else{Object.defineProperty(e.RTCPeerConnection.prototype,"ontrack",{get(){return this._ontrack},set(e){this._ontrack&&this.removeEventListener("track",this._ontrack),this.addEventListener("track",this._ontrack=e)},enumerable:!0,configurable:!0});let t=e.RTCPeerConnection.prototype.setRemoteDescription;e.RTCPeerConnection.prototype.setRemoteDescription=function(){return this._ontrackpoly||(this._ontrackpoly=t=>{t.stream.addEventListener("addtrack",n=>{let r;r=e.RTCPeerConnection.prototype.getReceivers?this.getReceivers().find(e=>e.track&&e.track.id===n.track.id):{track:n.track};let i=new Event("track");i.track=n.track,i.receiver=r,i.transceiver={receiver:r},i.streams=[t.stream],this.dispatchEvent(i)}),t.stream.getTracks().forEach(n=>{let r;r=e.RTCPeerConnection.prototype.getReceivers?this.getReceivers().find(e=>e.track&&e.track.id===n.id):{track:n};let i=new Event("track");i.track=n,i.receiver=r,i.transceiver={receiver:r},i.streams=[t.stream],this.dispatchEvent(i)})},this.addEventListener("addstream",this._ontrackpoly)),t.apply(this,arguments)}}}function T(e){if("object"==typeof e&&e.RTCPeerConnection&&!("getSenders"in e.RTCPeerConnection.prototype)&&"createDTMFSender"in e.RTCPeerConnection.prototype){let t=function(e,t){return{track:t,get dtmf(){return void 0===this._dtmf&&("audio"===t.kind?this._dtmf=e.createDTMFSender(t):this._dtmf=null),this._dtmf},_pc:e}};if(!e.RTCPeerConnection.prototype.getSenders){e.RTCPeerConnection.prototype.getSenders=function(){return this._senders=this._senders||[],this._senders.slice()};let n=e.RTCPeerConnection.prototype.addTrack;e.RTCPeerConnection.prototype.addTrack=function(e,r){let i=n.apply(this,arguments);return i||(i=t(this,e),this._senders.push(i)),i};let r=e.RTCPeerConnection.prototype.removeTrack;e.RTCPeerConnection.prototype.removeTrack=function(e){r.apply(this,arguments);let t=this._senders.indexOf(e);-1!==t&&this._senders.splice(t,1)}}let n=e.RTCPeerConnection.prototype.addStream;e.RTCPeerConnection.prototype.addStream=function(e){this._senders=this._senders||[],n.apply(this,[e]),e.getTracks().forEach(e=>{this._senders.push(t(this,e))})};let r=e.RTCPeerConnection.prototype.removeStream;e.RTCPeerConnection.prototype.removeStream=function(e){this._senders=this._senders||[],r.apply(this,[e]),e.getTracks().forEach(e=>{let t=this._senders.find(t=>t.track===e);t&&this._senders.splice(this._senders.indexOf(t),1)})}}else if("object"==typeof e&&e.RTCPeerConnection&&"getSenders"in e.RTCPeerConnection.prototype&&"createDTMFSender"in e.RTCPeerConnection.prototype&&e.RTCRtpSender&&!("dtmf"in e.RTCRtpSender.prototype)){let t=e.RTCPeerConnection.prototype.getSenders;e.RTCPeerConnection.prototype.getSenders=function(){let e=t.apply(this,[]);return e.forEach(e=>e._pc=this),e},Object.defineProperty(e.RTCRtpSender.prototype,"dtmf",{get(){return void 0===this._dtmf&&("audio"===this.track.kind?this._dtmf=this._pc.createDTMFSender(this.track):this._dtmf=null),this._dtmf}})}}function S(e){if(!("object"==typeof e&&e.RTCPeerConnection&&e.RTCRtpSender&&e.RTCRtpReceiver))return;if(!("getStats"in e.RTCRtpSender.prototype)){let t=e.RTCPeerConnection.prototype.getSenders;t&&(e.RTCPeerConnection.prototype.getSenders=function(){let e=t.apply(this,[]);return e.forEach(e=>e._pc=this),e});let n=e.RTCPeerConnection.prototype.addTrack;n&&(e.RTCPeerConnection.prototype.addTrack=function(){let e=n.apply(this,arguments);return e._pc=this,e}),e.RTCRtpSender.prototype.getStats=function(){let e=this;return this._pc.getStats().then(t=>g(t,e.track,!0))}}if(!("getStats"in e.RTCRtpReceiver.prototype)){let t=e.RTCPeerConnection.prototype.getReceivers;t&&(e.RTCPeerConnection.prototype.getReceivers=function(){let e=t.apply(this,[]);return e.forEach(e=>e._pc=this),e}),l(e,"track",e=>(e.receiver._pc=e.srcElement,e)),e.RTCRtpReceiver.prototype.getStats=function(){let e=this;return this._pc.getStats().then(t=>g(t,e.track,!1))}}if(!("getStats"in e.RTCRtpSender.prototype&&"getStats"in e.RTCRtpReceiver.prototype))return;let t=e.RTCPeerConnection.prototype.getStats;e.RTCPeerConnection.prototype.getStats=function(){if(arguments.length>0&&arguments[0]instanceof e.MediaStreamTrack){let e,t,n,r=arguments[0];return(this.getSenders().forEach(t=>{t.track===r&&(e?n=!0:e=t)}),this.getReceivers().forEach(e=>(e.track===r&&(t?n=!0:t=e),e.track===r)),n||e&&t)?Promise.reject(new DOMException("There are more than one sender or receiver for the track.","InvalidAccessError")):e?e.getStats():t?t.getStats():Promise.reject(new DOMException("There is no sender or receiver for the track.","InvalidAccessError"))}return t.apply(this,arguments)}}function k(e){e.RTCPeerConnection.prototype.getLocalStreams=function(){return this._shimmedLocalStreams=this._shimmedLocalStreams||{},Object.keys(this._shimmedLocalStreams).map(e=>this._shimmedLocalStreams[e][0])};let t=e.RTCPeerConnection.prototype.addTrack;e.RTCPeerConnection.prototype.addTrack=function(e,n){if(!n)return t.apply(this,arguments);this._shimmedLocalStreams=this._shimmedLocalStreams||{};let r=t.apply(this,arguments);return this._shimmedLocalStreams[n.id]?-1===this._shimmedLocalStreams[n.id].indexOf(r)&&this._shimmedLocalStreams[n.id].push(r):this._shimmedLocalStreams[n.id]=[n,r],r};let n=e.RTCPeerConnection.prototype.addStream;e.RTCPeerConnection.prototype.addStream=function(e){this._shimmedLocalStreams=this._shimmedLocalStreams||{},e.getTracks().forEach(e=>{if(this.getSenders().find(t=>t.track===e))throw new DOMException("Track already exists.","InvalidAccessError")});let t=this.getSenders();n.apply(this,arguments);let r=this.getSenders().filter(e=>-1===t.indexOf(e));this._shimmedLocalStreams[e.id]=[e].concat(r)};let r=e.RTCPeerConnection.prototype.removeStream;e.RTCPeerConnection.prototype.removeStream=function(e){return this._shimmedLocalStreams=this._shimmedLocalStreams||{},delete this._shimmedLocalStreams[e.id],r.apply(this,arguments)};let i=e.RTCPeerConnection.prototype.removeTrack;e.RTCPeerConnection.prototype.removeTrack=function(e){return this._shimmedLocalStreams=this._shimmedLocalStreams||{},e&&Object.keys(this._shimmedLocalStreams).forEach(t=>{let n=this._shimmedLocalStreams[t].indexOf(e);-1!==n&&this._shimmedLocalStreams[t].splice(n,1),1===this._shimmedLocalStreams[t].length&&delete this._shimmedLocalStreams[t]}),i.apply(this,arguments)}}function R(e,t){if(!e.RTCPeerConnection)return;if(e.RTCPeerConnection.prototype.addTrack&&t.version>=65)return k(e);let n=e.RTCPeerConnection.prototype.getLocalStreams;e.RTCPeerConnection.prototype.getLocalStreams=function(){let e=n.apply(this);return this._reverseStreams=this._reverseStreams||{},e.map(e=>this._reverseStreams[e.id])};let r=e.RTCPeerConnection.prototype.addStream;e.RTCPeerConnection.prototype.addStream=function(t){if(this._streams=this._streams||{},this._reverseStreams=this._reverseStreams||{},t.getTracks().forEach(e=>{if(this.getSenders().find(t=>t.track===e))throw new DOMException("Track already exists.","InvalidAccessError")}),!this._reverseStreams[t.id]){let n=new e.MediaStream(t.getTracks());this._streams[t.id]=n,this._reverseStreams[n.id]=t,t=n}r.apply(this,[t])};let i=e.RTCPeerConnection.prototype.removeStream;function s(e,t){let n=t.sdp;return Object.keys(e._reverseStreams||[]).forEach(t=>{let r=e._reverseStreams[t],i=e._streams[r.id];n=n.replace(RegExp(i.id,"g"),r.id)}),new RTCSessionDescription({type:t.type,sdp:n})}e.RTCPeerConnection.prototype.removeStream=function(e){this._streams=this._streams||{},this._reverseStreams=this._reverseStreams||{},i.apply(this,[this._streams[e.id]||e]),delete this._reverseStreams[this._streams[e.id]?this._streams[e.id].id:e.id],delete this._streams[e.id]},e.RTCPeerConnection.prototype.addTrack=function(t,n){if("closed"===this.signalingState)throw new DOMException("The RTCPeerConnection's signalingState is 'closed'.","InvalidStateError");let r=[].slice.call(arguments,1);if(1!==r.length||!r[0].getTracks().find(e=>e===t))throw new DOMException("The adapter.js addTrack polyfill only supports a single  stream which is associated with the specified track.","NotSupportedError");if(this.getSenders().find(e=>e.track===t))throw new DOMException("Track already exists.","InvalidAccessError");this._streams=this._streams||{},this._reverseStreams=this._reverseStreams||{};let i=this._streams[n.id];if(i)i.addTrack(t),Promise.resolve().then(()=>{this.dispatchEvent(new Event("negotiationneeded"))});else{let r=new e.MediaStream([t]);this._streams[n.id]=r,this._reverseStreams[r.id]=n,this.addStream(r)}return this.getSenders().find(e=>e.track===t)},["createOffer","createAnswer"].forEach(function(t){let n=e.RTCPeerConnection.prototype[t];e.RTCPeerConnection.prototype[t]=({[t](){let e=arguments,t=arguments.length&&"function"==typeof arguments[0];return t?n.apply(this,[t=>{let n=s(this,t);e[0].apply(null,[n])},t=>{e[1]&&e[1].apply(null,t)},arguments[2]]):n.apply(this,arguments).then(e=>s(this,e))}})[t]});let o=e.RTCPeerConnection.prototype.setLocalDescription;e.RTCPeerConnection.prototype.setLocalDescription=function(){var e,t;let n;return arguments.length&&arguments[0].type?(arguments[0]=(e=this,t=arguments[0],n=t.sdp,Object.keys(e._reverseStreams||[]).forEach(t=>{let r=e._reverseStreams[t],i=e._streams[r.id];n=n.replace(RegExp(r.id,"g"),i.id)}),new RTCSessionDescription({type:t.type,sdp:n})),o.apply(this,arguments)):o.apply(this,arguments)};let a=Object.getOwnPropertyDescriptor(e.RTCPeerConnection.prototype,"localDescription");Object.defineProperty(e.RTCPeerConnection.prototype,"localDescription",{get(){let e=a.get.apply(this);return""===e.type?e:s(this,e)}}),e.RTCPeerConnection.prototype.removeTrack=function(e){let t;if("closed"===this.signalingState)throw new DOMException("The RTCPeerConnection's signalingState is 'closed'.","InvalidStateError");if(!e._pc)throw new DOMException("Argument 1 of RTCPeerConnection.removeTrack does not implement interface RTCRtpSender.","TypeError");if(e._pc!==this)throw new DOMException("Sender was not created by this connection.","InvalidAccessError");this._streams=this._streams||{},Object.keys(this._streams).forEach(n=>{this._streams[n].getTracks().find(t=>e.track===t)&&(t=this._streams[n])}),t&&(1===t.getTracks().length?this.removeStream(this._reverseStreams[t.id]):t.removeTrack(e.track),this.dispatchEvent(new Event("negotiationneeded")))}}function P(e,t){!e.RTCPeerConnection&&e.webkitRTCPeerConnection&&(e.RTCPeerConnection=e.webkitRTCPeerConnection),e.RTCPeerConnection&&t.version<53&&["setLocalDescription","setRemoteDescription","addIceCandidate"].forEach(function(t){let n=e.RTCPeerConnection.prototype[t];e.RTCPeerConnection.prototype[t]=({[t](){return arguments[0]=new("addIceCandidate"===t?e.RTCIceCandidate:e.RTCSessionDescription)(arguments[0]),n.apply(this,arguments)}})[t]})}function w(e,t){l(e,"negotiationneeded",e=>{let n=e.target;if(!(t.version<72)&&(!n.getConfiguration||"plan-b"!==n.getConfiguration().sdpSemantics)||"stable"===n.signalingState)return e})}"use strict";e(y,"shimMediaStream",()=>v),e(y,"shimOnTrack",()=>b),e(y,"shimGetSendersWithDtmf",()=>T),e(y,"shimSenderReceiverGetStats",()=>S),e(y,"shimAddTrackRemoveTrackWithNative",()=>k),e(y,"shimAddTrackRemoveTrack",()=>R),e(y,"shimPeerConnection",()=>P),e(y,"fixNegotiationNeeded",()=>w),e(y,"shimGetUserMedia",()=>C);var E={};function x(e,t){let n=e&&e.navigator,r=e&&e.MediaStreamTrack;if(n.getUserMedia=function(e,t,r){m("navigator.getUserMedia","navigator.mediaDevices.getUserMedia"),n.mediaDevices.getUserMedia(e).then(t,r)},!(t.version>55&&"autoGainControl"in n.mediaDevices.getSupportedConstraints())){let e=function(e,t,n){t in e&&!(n in e)&&(e[n]=e[t],delete e[t])},t=n.mediaDevices.getUserMedia.bind(n.mediaDevices);if(n.mediaDevices.getUserMedia=function(n){return"object"==typeof n&&"object"==typeof n.audio&&(e((n=JSON.parse(JSON.stringify(n))).audio,"autoGainControl","mozAutoGainControl"),e(n.audio,"noiseSuppression","mozNoiseSuppression")),t(n)},r&&r.prototype.getSettings){let t=r.prototype.getSettings;r.prototype.getSettings=function(){let n=t.apply(this,arguments);return e(n,"mozAutoGainControl","autoGainControl"),e(n,"mozNoiseSuppression","noiseSuppression"),n}}if(r&&r.prototype.applyConstraints){let t=r.prototype.applyConstraints;r.prototype.applyConstraints=function(n){return"audio"===this.kind&&"object"==typeof n&&(e(n=JSON.parse(JSON.stringify(n)),"autoGainControl","mozAutoGainControl"),e(n,"noiseSuppression","mozNoiseSuppression")),t.apply(this,[n])}}}}"use strict";function D(e,t){e.navigator.mediaDevices&&"getDisplayMedia"in e.navigator.mediaDevices||e.navigator.mediaDevices&&(e.navigator.mediaDevices.getDisplayMedia=function(n){if(!(n&&n.video)){let e=new DOMException("getDisplayMedia without video constraints is undefined");return e.name="NotFoundError",e.code=8,Promise.reject(e)}return!0===n.video?n.video={mediaSource:t}:n.video.mediaSource=t,e.navigator.mediaDevices.getUserMedia(n)})}"use strict";function I(e){"object"==typeof e&&e.RTCTrackEvent&&"receiver"in e.RTCTrackEvent.prototype&&!("transceiver"in e.RTCTrackEvent.prototype)&&Object.defineProperty(e.RTCTrackEvent.prototype,"transceiver",{get(){return{receiver:this.receiver}}})}function M(e,t){if("object"!=typeof e||!(e.RTCPeerConnection||e.mozRTCPeerConnection))return;!e.RTCPeerConnection&&e.mozRTCPeerConnection&&(e.RTCPeerConnection=e.mozRTCPeerConnection),t.version<53&&["setLocalDescription","setRemoteDescription","addIceCandidate"].forEach(function(t){let n=e.RTCPeerConnection.prototype[t];e.RTCPeerConnection.prototype[t]=({[t](){return arguments[0]=new("addIceCandidate"===t?e.RTCIceCandidate:e.RTCSessionDescription)(arguments[0]),n.apply(this,arguments)}})[t]});let n={inboundrtp:"inbound-rtp",outboundrtp:"outbound-rtp",candidatepair:"candidate-pair",localcandidate:"local-candidate",remotecandidate:"remote-candidate"},r=e.RTCPeerConnection.prototype.getStats;e.RTCPeerConnection.prototype.getStats=function(){let[e,i,s]=arguments;return r.apply(this,[e||null]).then(e=>{if(t.version<53&&!i)try{e.forEach(e=>{e.type=n[e.type]||e.type})}catch(t){if("TypeError"!==t.name)throw t;e.forEach((t,r)=>{e.set(r,Object.assign({},t,{type:n[t.type]||t.type}))})}return e}).then(i,s)}}function O(e){if(!("object"==typeof e&&e.RTCPeerConnection&&e.RTCRtpSender)||e.RTCRtpSender&&"getStats"in e.RTCRtpSender.prototype)return;let t=e.RTCPeerConnection.prototype.getSenders;t&&(e.RTCPeerConnection.prototype.getSenders=function(){let e=t.apply(this,[]);return e.forEach(e=>e._pc=this),e});let n=e.RTCPeerConnection.prototype.addTrack;n&&(e.RTCPeerConnection.prototype.addTrack=function(){let e=n.apply(this,arguments);return e._pc=this,e}),e.RTCRtpSender.prototype.getStats=function(){return this.track?this._pc.getStats(this.track):Promise.resolve(new Map)}}function L(e){if(!("object"==typeof e&&e.RTCPeerConnection&&e.RTCRtpSender)||e.RTCRtpSender&&"getStats"in e.RTCRtpReceiver.prototype)return;let t=e.RTCPeerConnection.prototype.getReceivers;t&&(e.RTCPeerConnection.prototype.getReceivers=function(){let e=t.apply(this,[]);return e.forEach(e=>e._pc=this),e}),l(e,"track",e=>(e.receiver._pc=e.srcElement,e)),e.RTCRtpReceiver.prototype.getStats=function(){return this._pc.getStats(this.track)}}function A(e){!e.RTCPeerConnection||"removeStream"in e.RTCPeerConnection.prototype||(e.RTCPeerConnection.prototype.removeStream=function(e){m("removeStream","removeTrack"),this.getSenders().forEach(t=>{t.track&&e.getTracks().includes(t.track)&&this.removeTrack(t)})})}function j(e){e.DataChannel&&!e.RTCDataChannel&&(e.RTCDataChannel=e.DataChannel)}function B(e){if(!("object"==typeof e&&e.RTCPeerConnection))return;let t=e.RTCPeerConnection.prototype.addTransceiver;t&&(e.RTCPeerConnection.prototype.addTransceiver=function(){this.setParametersPromises=[];let e=arguments[1]&&arguments[1].sendEncodings;void 0===e&&(e=[]);let n=(e=[...e]).length>0;n&&e.forEach(e=>{if("rid"in e&&!/^[a-z0-9]{0,16}$/i.test(e.rid))throw TypeError("Invalid RID value provided.");if("scaleResolutionDownBy"in e&&!(parseFloat(e.scaleResolutionDownBy)>=1))throw RangeError("scale_resolution_down_by must be >= 1.0");if("maxFramerate"in e&&!(parseFloat(e.maxFramerate)>=0))throw RangeError("max_framerate must be >= 0.0")});let r=t.apply(this,arguments);if(n){let{sender:t}=r,n=t.getParameters();"encodings"in n&&(1!==n.encodings.length||0!==Object.keys(n.encodings[0]).length)||(n.encodings=e,t.sendEncodings=e,this.setParametersPromises.push(t.setParameters(n).then(()=>{delete t.sendEncodings}).catch(()=>{delete t.sendEncodings})))}return r})}function U(e){if(!("object"==typeof e&&e.RTCRtpSender))return;let t=e.RTCRtpSender.prototype.getParameters;t&&(e.RTCRtpSender.prototype.getParameters=function(){let e=t.apply(this,arguments);return"encodings"in e||(e.encodings=[].concat(this.sendEncodings||[{}])),e})}function F(e){if(!("object"==typeof e&&e.RTCPeerConnection))return;let t=e.RTCPeerConnection.prototype.createOffer;e.RTCPeerConnection.prototype.createOffer=function(){return this.setParametersPromises&&this.setParametersPromises.length?Promise.all(this.setParametersPromises).then(()=>t.apply(this,arguments)).finally(()=>{this.setParametersPromises=[]}):t.apply(this,arguments)}}function N(e){if(!("object"==typeof e&&e.RTCPeerConnection))return;let t=e.RTCPeerConnection.prototype.createAnswer;e.RTCPeerConnection.prototype.createAnswer=function(){return this.setParametersPromises&&this.setParametersPromises.length?Promise.all(this.setParametersPromises).then(()=>t.apply(this,arguments)).finally(()=>{this.setParametersPromises=[]}):t.apply(this,arguments)}}"use strict";e(E,"shimOnTrack",()=>I),e(E,"shimPeerConnection",()=>M),e(E,"shimSenderGetStats",()=>O),e(E,"shimReceiverGetStats",()=>L),e(E,"shimRemoveStream",()=>A),e(E,"shimRTCDataChannel",()=>j),e(E,"shimAddTransceiver",()=>B),e(E,"shimGetParameters",()=>U),e(E,"shimCreateOffer",()=>F),e(E,"shimCreateAnswer",()=>N),e(E,"shimGetUserMedia",()=>x),e(E,"shimGetDisplayMedia",()=>D);var z={};function $(e){if("object"==typeof e&&e.RTCPeerConnection){if("getLocalStreams"in e.RTCPeerConnection.prototype||(e.RTCPeerConnection.prototype.getLocalStreams=function(){return this._localStreams||(this._localStreams=[]),this._localStreams}),!("addStream"in e.RTCPeerConnection.prototype)){let t=e.RTCPeerConnection.prototype.addTrack;e.RTCPeerConnection.prototype.addStream=function(e){this._localStreams||(this._localStreams=[]),this._localStreams.includes(e)||this._localStreams.push(e),e.getAudioTracks().forEach(n=>t.call(this,n,e)),e.getVideoTracks().forEach(n=>t.call(this,n,e))},e.RTCPeerConnection.prototype.addTrack=function(e,...n){return n&&n.forEach(e=>{this._localStreams?this._localStreams.includes(e)||this._localStreams.push(e):this._localStreams=[e]}),t.apply(this,arguments)}}"removeStream"in e.RTCPeerConnection.prototype||(e.RTCPeerConnection.prototype.removeStream=function(e){this._localStreams||(this._localStreams=[]);let t=this._localStreams.indexOf(e);if(-1===t)return;this._localStreams.splice(t,1);let n=e.getTracks();this.getSenders().forEach(e=>{n.includes(e.track)&&this.removeTrack(e)})})}}function V(e){if("object"==typeof e&&e.RTCPeerConnection&&("getRemoteStreams"in e.RTCPeerConnection.prototype||(e.RTCPeerConnection.prototype.getRemoteStreams=function(){return this._remoteStreams?this._remoteStreams:[]}),!("onaddstream"in e.RTCPeerConnection.prototype))){Object.defineProperty(e.RTCPeerConnection.prototype,"onaddstream",{get(){return this._onaddstream},set(e){this._onaddstream&&(this.removeEventListener("addstream",this._onaddstream),this.removeEventListener("track",this._onaddstreampoly)),this.addEventListener("addstream",this._onaddstream=e),this.addEventListener("track",this._onaddstreampoly=e=>{e.streams.forEach(e=>{if(this._remoteStreams||(this._remoteStreams=[]),this._remoteStreams.includes(e))return;this._remoteStreams.push(e);let t=new Event("addstream");t.stream=e,this.dispatchEvent(t)})})}});let t=e.RTCPeerConnection.prototype.setRemoteDescription;e.RTCPeerConnection.prototype.setRemoteDescription=function(){let e=this;return this._onaddstreampoly||this.addEventListener("track",this._onaddstreampoly=function(t){t.streams.forEach(t=>{if(e._remoteStreams||(e._remoteStreams=[]),e._remoteStreams.indexOf(t)>=0)return;e._remoteStreams.push(t);let n=new Event("addstream");n.stream=t,e.dispatchEvent(n)})}),t.apply(e,arguments)}}}function G(e){if("object"!=typeof e||!e.RTCPeerConnection)return;let t=e.RTCPeerConnection.prototype,n=t.createOffer,r=t.createAnswer,i=t.setLocalDescription,s=t.setRemoteDescription,o=t.addIceCandidate;t.createOffer=function(e,t){let r=arguments.length>=2?arguments[2]:arguments[0],i=n.apply(this,[r]);return t?(i.then(e,t),Promise.resolve()):i},t.createAnswer=function(e,t){let n=arguments.length>=2?arguments[2]:arguments[0],i=r.apply(this,[n]);return t?(i.then(e,t),Promise.resolve()):i};let a=function(e,t,n){let r=i.apply(this,[e]);return n?(r.then(t,n),Promise.resolve()):r};t.setLocalDescription=a,t.setRemoteDescription=a=function(e,t,n){let r=s.apply(this,[e]);return n?(r.then(t,n),Promise.resolve()):r},t.addIceCandidate=function(e,t,n){let r=o.apply(this,[e]);return n?(r.then(t,n),Promise.resolve()):r}}function J(e){let t=e&&e.navigator;if(t.mediaDevices&&t.mediaDevices.getUserMedia){let e=t.mediaDevices,n=e.getUserMedia.bind(e);t.mediaDevices.getUserMedia=e=>n(W(e))}!t.getUserMedia&&t.mediaDevices&&t.mediaDevices.getUserMedia&&(t.getUserMedia=(function(e,n,r){t.mediaDevices.getUserMedia(e).then(n,r)}).bind(t))}function W(e){return e&&void 0!==e.video?Object.assign({},e,{video:function e(t){return _(t)?Object.keys(t).reduce(function(n,r){let i=_(t[r]),s=i?e(t[r]):t[r],o=i&&!Object.keys(s).length;return void 0===s||o?n:Object.assign(n,{[r]:s})},{}):t}(e.video)}):e}function Y(e){if(!e.RTCPeerConnection)return;let t=e.RTCPeerConnection;e.RTCPeerConnection=function(e,n){if(e&&e.iceServers){let t=[];for(let n=0;n<e.iceServers.length;n++){let r=e.iceServers[n];void 0===r.urls&&r.url?(m("RTCIceServer.url","RTCIceServer.urls"),(r=JSON.parse(JSON.stringify(r))).urls=r.url,delete r.url,t.push(r)):t.push(e.iceServers[n])}e.iceServers=t}return new t(e,n)},e.RTCPeerConnection.prototype=t.prototype,"generateCertificate"in t&&Object.defineProperty(e.RTCPeerConnection,"generateCertificate",{get:()=>t.generateCertificate})}function H(e){"object"==typeof e&&e.RTCTrackEvent&&"receiver"in e.RTCTrackEvent.prototype&&!("transceiver"in e.RTCTrackEvent.prototype)&&Object.defineProperty(e.RTCTrackEvent.prototype,"transceiver",{get(){return{receiver:this.receiver}}})}function K(e){let t=e.RTCPeerConnection.prototype.createOffer;e.RTCPeerConnection.prototype.createOffer=function(e){if(e){void 0!==e.offerToReceiveAudio&&(e.offerToReceiveAudio=!!e.offerToReceiveAudio);let t=this.getTransceivers().find(e=>"audio"===e.receiver.track.kind);!1===e.offerToReceiveAudio&&t?"sendrecv"===t.direction?t.setDirection?t.setDirection("sendonly"):t.direction="sendonly":"recvonly"===t.direction&&(t.setDirection?t.setDirection("inactive"):t.direction="inactive"):!0!==e.offerToReceiveAudio||t||this.addTransceiver("audio",{direction:"recvonly"}),void 0!==e.offerToReceiveVideo&&(e.offerToReceiveVideo=!!e.offerToReceiveVideo);let n=this.getTransceivers().find(e=>"video"===e.receiver.track.kind);!1===e.offerToReceiveVideo&&n?"sendrecv"===n.direction?n.setDirection?n.setDirection("sendonly"):n.direction="sendonly":"recvonly"===n.direction&&(n.setDirection?n.setDirection("inactive"):n.direction="inactive"):!0!==e.offerToReceiveVideo||n||this.addTransceiver("video",{direction:"recvonly"})}return t.apply(this,arguments)}}function X(e){"object"!=typeof e||e.AudioContext||(e.AudioContext=e.webkitAudioContext)}e(z,"shimLocalStreamsAPI",()=>$),e(z,"shimRemoteStreamsAPI",()=>V),e(z,"shimCallbacksAPI",()=>G),e(z,"shimGetUserMedia",()=>J),e(z,"shimConstraints",()=>W),e(z,"shimRTCIceServerUrls",()=>Y),e(z,"shimTrackEventTransceiver",()=>H),e(z,"shimCreateOfferLegacy",()=>K),e(z,"shimAudioContext",()=>X);var Q={};"use strict";e(Q,"shimRTCIceCandidate",()=>ee),e(Q,"shimRTCIceCandidateRelayProtocol",()=>et),e(Q,"shimMaxMessageSize",()=>en),e(Q,"shimSendThrowTypeError",()=>er),e(Q,"shimConnectionState",()=>ei),e(Q,"removeExtmapAllowMixed",()=>es),e(Q,"shimAddIceCandidateNullOrEmpty",()=>eo),e(Q,"shimParameterlessSetLocalDescription",()=>ea);var q={};"use strict";let Z={};function ee(e){if(!e.RTCIceCandidate||e.RTCIceCandidate&&"foundation"in e.RTCIceCandidate.prototype)return;let n=e.RTCIceCandidate;e.RTCIceCandidate=function(e){if("object"==typeof e&&e.candidate&&0===e.candidate.indexOf("a=")&&((e=JSON.parse(JSON.stringify(e))).candidate=e.candidate.substring(2)),e.candidate&&e.candidate.length){let r=new n(e),i=t(q).parseCandidate(e.candidate);for(let e in i)e in r||Object.defineProperty(r,e,{value:i[e]});return r.toJSON=function(){return{candidate:r.candidate,sdpMid:r.sdpMid,sdpMLineIndex:r.sdpMLineIndex,usernameFragment:r.usernameFragment}},r}return new n(e)},e.RTCIceCandidate.prototype=n.prototype,l(e,"icecandidate",t=>(t.candidate&&Object.defineProperty(t,"candidate",{value:new e.RTCIceCandidate(t.candidate),writable:"false"}),t))}function et(e){!e.RTCIceCandidate||e.RTCIceCandidate&&"relayProtocol"in e.RTCIceCandidate.prototype||l(e,"icecandidate",e=>{if(e.candidate){let n=t(q).parseCandidate(e.candidate.candidate);"relay"===n.type&&(e.candidate.relayProtocol=({0:"tls",1:"tcp",2:"udp"})[n.priority>>24])}return e})}function en(e,n){if(!e.RTCPeerConnection)return;"sctp"in e.RTCPeerConnection.prototype||Object.defineProperty(e.RTCPeerConnection.prototype,"sctp",{get(){return void 0===this._sctp?null:this._sctp}});let r=function(e){if(!e||!e.sdp)return!1;let n=t(q).splitSections(e.sdp);return n.shift(),n.some(e=>{let n=t(q).parseMLine(e);return n&&"application"===n.kind&&-1!==n.protocol.indexOf("SCTP")})},i=function(e){let t=e.sdp.match(/mozilla...THIS_IS_SDPARTA-(\d+)/);if(null===t||t.length<2)return -1;let n=parseInt(t[1],10);return n!=n?-1:n},s=function(e){let t=65536;return"firefox"===n.browser&&(t=n.version<57?-1===e?16384:0x7ffffff5:n.version<60?57===n.version?65535:65536:0x7ffffff5),t},o=function(e,r){let i=65536;"firefox"===n.browser&&57===n.version&&(i=65535);let s=t(q).matchPrefix(e.sdp,"a=max-message-size:");return s.length>0?i=parseInt(s[0].substring(19),10):"firefox"===n.browser&&-1!==r&&(i=0x7ffffff5),i},a=e.RTCPeerConnection.prototype.setRemoteDescription;e.RTCPeerConnection.prototype.setRemoteDescription=function(){if(this._sctp=null,"chrome"===n.browser&&n.version>=76){let{sdpSemantics:e}=this.getConfiguration();"plan-b"===e&&Object.defineProperty(this,"sctp",{get(){return void 0===this._sctp?null:this._sctp},enumerable:!0,configurable:!0})}if(r(arguments[0])){let e,t=i(arguments[0]),n=s(t),r=o(arguments[0],t);e=0===n&&0===r?Number.POSITIVE_INFINITY:0===n||0===r?Math.max(n,r):Math.min(n,r);let a={};Object.defineProperty(a,"maxMessageSize",{get:()=>e}),this._sctp=a}return a.apply(this,arguments)}}function er(e){if(!(e.RTCPeerConnection&&"createDataChannel"in e.RTCPeerConnection.prototype))return;function t(e,t){let n=e.send;e.send=function(){let r=arguments[0],i=r.length||r.size||r.byteLength;if("open"===e.readyState&&t.sctp&&i>t.sctp.maxMessageSize)throw TypeError("Message too large (can send a maximum of "+t.sctp.maxMessageSize+" bytes)");return n.apply(e,arguments)}}let n=e.RTCPeerConnection.prototype.createDataChannel;e.RTCPeerConnection.prototype.createDataChannel=function(){let e=n.apply(this,arguments);return t(e,this),e},l(e,"datachannel",e=>(t(e.channel,e.target),e))}function ei(e){if(!e.RTCPeerConnection||"connectionState"in e.RTCPeerConnection.prototype)return;let t=e.RTCPeerConnection.prototype;Object.defineProperty(t,"connectionState",{get(){return({completed:"connected",checking:"connecting"})[this.iceConnectionState]||this.iceConnectionState},enumerable:!0,configurable:!0}),Object.defineProperty(t,"onconnectionstatechange",{get(){return this._onconnectionstatechange||null},set(e){this._onconnectionstatechange&&(this.removeEventListener("connectionstatechange",this._onconnectionstatechange),delete this._onconnectionstatechange),e&&this.addEventListener("connectionstatechange",this._onconnectionstatechange=e)},enumerable:!0,configurable:!0}),["setLocalDescription","setRemoteDescription"].forEach(e=>{let n=t[e];t[e]=function(){return this._connectionstatechangepoly||(this._connectionstatechangepoly=e=>{let t=e.target;if(t._lastConnectionState!==t.connectionState){t._lastConnectionState=t.connectionState;let n=new Event("connectionstatechange",e);t.dispatchEvent(n)}return e},this.addEventListener("iceconnectionstatechange",this._connectionstatechangepoly)),n.apply(this,arguments)}})}function es(e,t){if(!e.RTCPeerConnection||"chrome"===t.browser&&t.version>=71||"safari"===t.browser&&t.version>=605)return;let n=e.RTCPeerConnection.prototype.setRemoteDescription;e.RTCPeerConnection.prototype.setRemoteDescription=function(t){if(t&&t.sdp&&-1!==t.sdp.indexOf("\na=extmap-allow-mixed")){let n=t.sdp.split("\n").filter(e=>"a=extmap-allow-mixed"!==e.trim()).join("\n");e.RTCSessionDescription&&t instanceof e.RTCSessionDescription?arguments[0]=new e.RTCSessionDescription({type:t.type,sdp:n}):t.sdp=n}return n.apply(this,arguments)}}function eo(e,t){if(!(e.RTCPeerConnection&&e.RTCPeerConnection.prototype))return;let n=e.RTCPeerConnection.prototype.addIceCandidate;n&&0!==n.length&&(e.RTCPeerConnection.prototype.addIceCandidate=function(){return arguments[0]?("chrome"===t.browser&&t.version<78||"firefox"===t.browser&&t.version<68||"safari"===t.browser)&&arguments[0]&&""===arguments[0].candidate?Promise.resolve():n.apply(this,arguments):(arguments[1]&&arguments[1].apply(null),Promise.resolve())})}function ea(e,t){if(!(e.RTCPeerConnection&&e.RTCPeerConnection.prototype))return;let n=e.RTCPeerConnection.prototype.setLocalDescription;n&&0!==n.length&&(e.RTCPeerConnection.prototype.setLocalDescription=function(){let e=arguments[0]||{};if("object"!=typeof e||e.type&&e.sdp)return n.apply(this,arguments);if(!(e={type:e.type,sdp:e.sdp}).type)switch(this.signalingState){case"stable":case"have-local-offer":case"have-remote-pranswer":e.type="offer";break;default:e.type="answer"}return e.sdp||"offer"!==e.type&&"answer"!==e.type?n.apply(this,[e]):("offer"===e.type?this.createOffer:this.createAnswer).apply(this).then(e=>n.apply(this,[e]))})}"use strict";Z.generateIdentifier=function(){return Math.random().toString(36).substring(2,12)},Z.localCName=Z.generateIdentifier(),Z.splitLines=function(e){return e.trim().split("\n").map(e=>e.trim())},Z.splitSections=function(e){return e.split("\nm=").map((e,t)=>(t>0?"m="+e:e).trim()+"\r\n")},Z.getDescription=function(e){let t=Z.splitSections(e);return t&&t[0]},Z.getMediaSections=function(e){let t=Z.splitSections(e);return t.shift(),t},Z.matchPrefix=function(e,t){return Z.splitLines(e).filter(e=>0===e.indexOf(t))},Z.parseCandidate=function(e){let t,n={foundation:(t=0===e.indexOf("a=candidate:")?e.substring(12).split(" "):e.substring(10).split(" "))[0],component:{1:"rtp",2:"rtcp"}[t[1]]||t[1],protocol:t[2].toLowerCase(),priority:parseInt(t[3],10),ip:t[4],address:t[4],port:parseInt(t[5],10),type:t[7]};for(let e=8;e<t.length;e+=2)switch(t[e]){case"raddr":n.relatedAddress=t[e+1];break;case"rport":n.relatedPort=parseInt(t[e+1],10);break;case"tcptype":n.tcpType=t[e+1];break;case"ufrag":n.ufrag=t[e+1],n.usernameFragment=t[e+1];break;default:void 0===n[t[e]]&&(n[t[e]]=t[e+1])}return n},Z.writeCandidate=function(e){let t=[];t.push(e.foundation);let n=e.component;"rtp"===n?t.push(1):"rtcp"===n?t.push(2):t.push(n),t.push(e.protocol.toUpperCase()),t.push(e.priority),t.push(e.address||e.ip),t.push(e.port);let r=e.type;return t.push("typ"),t.push(r),"host"!==r&&e.relatedAddress&&e.relatedPort&&(t.push("raddr"),t.push(e.relatedAddress),t.push("rport"),t.push(e.relatedPort)),e.tcpType&&"tcp"===e.protocol.toLowerCase()&&(t.push("tcptype"),t.push(e.tcpType)),(e.usernameFragment||e.ufrag)&&(t.push("ufrag"),t.push(e.usernameFragment||e.ufrag)),"candidate:"+t.join(" ")},Z.parseIceOptions=function(e){return e.substring(14).split(" ")},Z.parseRtpMap=function(e){let t=e.substring(9).split(" "),n={payloadType:parseInt(t.shift(),10)};return n.name=(t=t[0].split("/"))[0],n.clockRate=parseInt(t[1],10),n.channels=3===t.length?parseInt(t[2],10):1,n.numChannels=n.channels,n},Z.writeRtpMap=function(e){let t=e.payloadType;void 0!==e.preferredPayloadType&&(t=e.preferredPayloadType);let n=e.channels||e.numChannels||1;return"a=rtpmap:"+t+" "+e.name+"/"+e.clockRate+(1!==n?"/"+n:"")+"\r\n"},Z.parseExtmap=function(e){let t=e.substring(9).split(" ");return{id:parseInt(t[0],10),direction:t[0].indexOf("/")>0?t[0].split("/")[1]:"sendrecv",uri:t[1],attributes:t.slice(2).join(" ")}},Z.writeExtmap=function(e){return"a=extmap:"+(e.id||e.preferredId)+(e.direction&&"sendrecv"!==e.direction?"/"+e.direction:"")+" "+e.uri+(e.attributes?" "+e.attributes:"")+"\r\n"},Z.parseFmtp=function(e){let t,n={},r=e.substring(e.indexOf(" ")+1).split(";");for(let e=0;e<r.length;e++)n[(t=r[e].trim().split("="))[0].trim()]=t[1];return n},Z.writeFmtp=function(e){let t="",n=e.payloadType;if(void 0!==e.preferredPayloadType&&(n=e.preferredPayloadType),e.parameters&&Object.keys(e.parameters).length){let r=[];Object.keys(e.parameters).forEach(t=>{void 0!==e.parameters[t]?r.push(t+"="+e.parameters[t]):r.push(t)}),t+="a=fmtp:"+n+" "+r.join(";")+"\r\n"}return t},Z.parseRtcpFb=function(e){let t=e.substring(e.indexOf(" ")+1).split(" ");return{type:t.shift(),parameter:t.join(" ")}},Z.writeRtcpFb=function(e){let t="",n=e.payloadType;return void 0!==e.preferredPayloadType&&(n=e.preferredPayloadType),e.rtcpFeedback&&e.rtcpFeedback.length&&e.rtcpFeedback.forEach(e=>{t+="a=rtcp-fb:"+n+" "+e.type+(e.parameter&&e.parameter.length?" "+e.parameter:"")+"\r\n"}),t},Z.parseSsrcMedia=function(e){let t=e.indexOf(" "),n={ssrc:parseInt(e.substring(7,t),10)},r=e.indexOf(":",t);return r>-1?(n.attribute=e.substring(t+1,r),n.value=e.substring(r+1)):n.attribute=e.substring(t+1),n},Z.parseSsrcGroup=function(e){let t=e.substring(13).split(" ");return{semantics:t.shift(),ssrcs:t.map(e=>parseInt(e,10))}},Z.getMid=function(e){let t=Z.matchPrefix(e,"a=mid:")[0];if(t)return t.substring(6)},Z.parseFingerprint=function(e){let t=e.substring(14).split(" ");return{algorithm:t[0].toLowerCase(),value:t[1].toUpperCase()}},Z.getDtlsParameters=function(e,t){return{role:"auto",fingerprints:Z.matchPrefix(e+t,"a=fingerprint:").map(Z.parseFingerprint)}},Z.writeDtlsParameters=function(e,t){let n="a=setup:"+t+"\r\n";return e.fingerprints.forEach(e=>{n+="a=fingerprint:"+e.algorithm+" "+e.value+"\r\n"}),n},Z.parseCryptoLine=function(e){let t=e.substring(9).split(" ");return{tag:parseInt(t[0],10),cryptoSuite:t[1],keyParams:t[2],sessionParams:t.slice(3)}},Z.writeCryptoLine=function(e){return"a=crypto:"+e.tag+" "+e.cryptoSuite+" "+("object"==typeof e.keyParams?Z.writeCryptoKeyParams(e.keyParams):e.keyParams)+(e.sessionParams?" "+e.sessionParams.join(" "):"")+"\r\n"},Z.parseCryptoKeyParams=function(e){if(0!==e.indexOf("inline:"))return null;let t=e.substring(7).split("|");return{keyMethod:"inline",keySalt:t[0],lifeTime:t[1],mkiValue:t[2]?t[2].split(":")[0]:void 0,mkiLength:t[2]?t[2].split(":")[1]:void 0}},Z.writeCryptoKeyParams=function(e){return e.keyMethod+":"+e.keySalt+(e.lifeTime?"|"+e.lifeTime:"")+(e.mkiValue&&e.mkiLength?"|"+e.mkiValue+":"+e.mkiLength:"")},Z.getCryptoParameters=function(e,t){return Z.matchPrefix(e+t,"a=crypto:").map(Z.parseCryptoLine)},Z.getIceParameters=function(e,t){let n=Z.matchPrefix(e+t,"a=ice-ufrag:")[0],r=Z.matchPrefix(e+t,"a=ice-pwd:")[0];return n&&r?{usernameFragment:n.substring(12),password:r.substring(10)}:null},Z.writeIceParameters=function(e){let t="a=ice-ufrag:"+e.usernameFragment+"\r\na=ice-pwd:"+e.password+"\r\n";return e.iceLite&&(t+="a=ice-lite\r\n"),t},Z.parseRtpParameters=function(e){let t={codecs:[],headerExtensions:[],fecMechanisms:[],rtcp:[]},n=Z.splitLines(e)[0].split(" ");t.profile=n[2];for(let r=3;r<n.length;r++){let i=n[r],s=Z.matchPrefix(e,"a=rtpmap:"+i+" ")[0];if(s){let n=Z.parseRtpMap(s),r=Z.matchPrefix(e,"a=fmtp:"+i+" ");switch(n.parameters=r.length?Z.parseFmtp(r[0]):{},n.rtcpFeedback=Z.matchPrefix(e,"a=rtcp-fb:"+i+" ").map(Z.parseRtcpFb),t.codecs.push(n),n.name.toUpperCase()){case"RED":case"ULPFEC":t.fecMechanisms.push(n.name.toUpperCase())}}}Z.matchPrefix(e,"a=extmap:").forEach(e=>{t.headerExtensions.push(Z.parseExtmap(e))});let r=Z.matchPrefix(e,"a=rtcp-fb:* ").map(Z.parseRtcpFb);return t.codecs.forEach(e=>{r.forEach(t=>{e.rtcpFeedback.find(e=>e.type===t.type&&e.parameter===t.parameter)||e.rtcpFeedback.push(t)})}),t},Z.writeRtpDescription=function(e,t){let n="";n+="m="+e+" ",n+=t.codecs.length>0?"9":"0",n+=" "+(t.profile||"UDP/TLS/RTP/SAVPF")+" ",n+=t.codecs.map(e=>void 0!==e.preferredPayloadType?e.preferredPayloadType:e.payloadType).join(" ")+"\r\n",n+="c=IN IP4 0.0.0.0\r\n",n+="a=rtcp:9 IN IP4 0.0.0.0\r\n",t.codecs.forEach(e=>{n+=Z.writeRtpMap(e),n+=Z.writeFmtp(e),n+=Z.writeRtcpFb(e)});let r=0;return t.codecs.forEach(e=>{e.maxptime>r&&(r=e.maxptime)}),r>0&&(n+="a=maxptime:"+r+"\r\n"),t.headerExtensions&&t.headerExtensions.forEach(e=>{n+=Z.writeExtmap(e)}),n},Z.parseRtpEncodingParameters=function(e){let t,n=[],r=Z.parseRtpParameters(e),i=-1!==r.fecMechanisms.indexOf("RED"),s=-1!==r.fecMechanisms.indexOf("ULPFEC"),o=Z.matchPrefix(e,"a=ssrc:").map(e=>Z.parseSsrcMedia(e)).filter(e=>"cname"===e.attribute),a=o.length>0&&o[0].ssrc,c=Z.matchPrefix(e,"a=ssrc-group:FID").map(e=>e.substring(17).split(" ").map(e=>parseInt(e,10)));c.length>0&&c[0].length>1&&c[0][0]===a&&(t=c[0][1]),r.codecs.forEach(e=>{if("RTX"===e.name.toUpperCase()&&e.parameters.apt){let r={ssrc:a,codecPayloadType:parseInt(e.parameters.apt,10)};a&&t&&(r.rtx={ssrc:t}),n.push(r),i&&((r=JSON.parse(JSON.stringify(r))).fec={ssrc:a,mechanism:s?"red+ulpfec":"red"},n.push(r))}}),0===n.length&&a&&n.push({ssrc:a});let p=Z.matchPrefix(e,"b=");return p.length&&(p=0===p[0].indexOf("b=TIAS:")?parseInt(p[0].substring(7),10):0===p[0].indexOf("b=AS:")?950*parseInt(p[0].substring(5),10)-16e3:void 0,n.forEach(e=>{e.maxBitrate=p})),n},Z.parseRtcpParameters=function(e){let t={},n=Z.matchPrefix(e,"a=ssrc:").map(e=>Z.parseSsrcMedia(e)).filter(e=>"cname"===e.attribute)[0];n&&(t.cname=n.value,t.ssrc=n.ssrc);let r=Z.matchPrefix(e,"a=rtcp-rsize");return t.reducedSize=r.length>0,t.compound=0===r.length,t.mux=Z.matchPrefix(e,"a=rtcp-mux").length>0,t},Z.writeRtcpParameters=function(e){let t="";return e.reducedSize&&(t+="a=rtcp-rsize\r\n"),e.mux&&(t+="a=rtcp-mux\r\n"),void 0!==e.ssrc&&e.cname&&(t+="a=ssrc:"+e.ssrc+" cname:"+e.cname+"\r\n"),t},Z.parseMsid=function(e){let t,n=Z.matchPrefix(e,"a=msid:");if(1===n.length)return{stream:(t=n[0].substring(7).split(" "))[0],track:t[1]};let r=Z.matchPrefix(e,"a=ssrc:").map(e=>Z.parseSsrcMedia(e)).filter(e=>"msid"===e.attribute);if(r.length>0)return{stream:(t=r[0].value.split(" "))[0],track:t[1]}},Z.parseSctpDescription=function(e){let t,n=Z.parseMLine(e),r=Z.matchPrefix(e,"a=max-message-size:");r.length>0&&(t=parseInt(r[0].substring(19),10)),isNaN(t)&&(t=65536);let i=Z.matchPrefix(e,"a=sctp-port:");if(i.length>0)return{port:parseInt(i[0].substring(12),10),protocol:n.fmt,maxMessageSize:t};let s=Z.matchPrefix(e,"a=sctpmap:");if(s.length>0){let e=s[0].substring(10).split(" ");return{port:parseInt(e[0],10),protocol:e[1],maxMessageSize:t}}},Z.writeSctpDescription=function(e,t){let n=[];return n="DTLS/SCTP"!==e.protocol?["m="+e.kind+" 9 "+e.protocol+" "+t.protocol+"\r\n","c=IN IP4 0.0.0.0\r\n","a=sctp-port:"+t.port+"\r\n"]:["m="+e.kind+" 9 "+e.protocol+" "+t.port+"\r\n","c=IN IP4 0.0.0.0\r\n","a=sctpmap:"+t.port+" "+t.protocol+" 65535\r\n"],void 0!==t.maxMessageSize&&n.push("a=max-message-size:"+t.maxMessageSize+"\r\n"),n.join("")},Z.generateSessionId=function(){return Math.random().toString().substr(2,22)},Z.writeSessionBoilerplate=function(e,t,n){return"v=0\r\no="+(n||"thisisadapterortc")+" "+(e||Z.generateSessionId())+" "+(void 0!==t?t:2)+" IN IP4 127.0.0.1\r\ns=-\r\nt=0 0\r\n"},Z.getDirection=function(e,t){let n=Z.splitLines(e);for(let e=0;e<n.length;e++)switch(n[e]){case"a=sendrecv":case"a=sendonly":case"a=recvonly":case"a=inactive":return n[e].substring(2)}return t?Z.getDirection(t):"sendrecv"},Z.getKind=function(e){return Z.splitLines(e)[0].split(" ")[0].substring(2)},Z.isRejected=function(e){return"0"===e.split(" ",2)[1]},Z.parseMLine=function(e){let t=Z.splitLines(e)[0].substring(2).split(" ");return{kind:t[0],port:parseInt(t[1],10),protocol:t[2],fmt:t.slice(3).join(" ")}},Z.parseOLine=function(e){let t=Z.matchPrefix(e,"o=")[0].substring(2).split(" ");return{username:t[0],sessionId:t[1],sessionVersion:parseInt(t[2],10),netType:t[3],addressType:t[4],address:t[5]}},Z.isValidSDP=function(e){if("string"!=typeof e||0===e.length)return!1;let t=Z.splitLines(e);for(let e=0;e<t.length;e++)if(t[e].length<2||"="!==t[e].charAt(1))return!1;return!0},q=Z;let ec=function({window:e}={},t={shimChrome:!0,shimFirefox:!0,shimSafari:!0}){let n=function(e){let t={browser:null,version:null};if(void 0===e||!e.navigator||!e.navigator.userAgent)return t.browser="Not a browser.",t;let{navigator:n}=e;if(n.userAgentData&&n.userAgentData.brands){let e=n.userAgentData.brands.find(e=>"Chromium"===e.brand);if(e)return{browser:"chrome",version:parseInt(e.version,10)}}return n.mozGetUserMedia?(t.browser="firefox",t.version=d(n.userAgent,/Firefox\/(\d+)\./,1)):n.webkitGetUserMedia||!1===e.isSecureContext&&e.webkitRTCPeerConnection?(t.browser="chrome",t.version=d(n.userAgent,/Chrom(e|ium)\/(\d+)\./,2)):e.RTCPeerConnection&&n.userAgent.match(/AppleWebKit\/(\d+)\./)?(t.browser="safari",t.version=d(n.userAgent,/AppleWebKit\/(\d+)\./,1),t.supportsUnifiedPlan=e.RTCRtpTransceiver&&"currentDirection"in e.RTCRtpTransceiver.prototype):t.browser="Not a supported browser.",t}(e),r={browserDetails:n,commonShim:Q,extractVersion:d,disableLog:h,disableWarnings:u,sdp:q};switch(n.browser){case"chrome":if(!y||!y.shimPeerConnection||!t.shimChrome){f("Chrome shim is not included in this adapter release.");break}if(null===n.version){f("Chrome shim can not determine version, not shimming.");break}f("adapter.js shimming chrome."),r.browserShim=y,eo(e,n),ea(e,n),y.shimGetUserMedia(e,n),y.shimMediaStream(e,n),y.shimPeerConnection(e,n),y.shimOnTrack(e,n),y.shimAddTrackRemoveTrack(e,n),y.shimGetSendersWithDtmf(e,n),y.shimSenderReceiverGetStats(e,n),y.fixNegotiationNeeded(e,n),ee(e,n),et(e,n),ei(e,n),en(e,n),er(e,n),es(e,n);break;case"firefox":if(!E||!E.shimPeerConnection||!t.shimFirefox){f("Firefox shim is not included in this adapter release.");break}f("adapter.js shimming firefox."),r.browserShim=E,eo(e,n),ea(e,n),E.shimGetUserMedia(e,n),E.shimPeerConnection(e,n),E.shimOnTrack(e,n),E.shimRemoveStream(e,n),E.shimSenderGetStats(e,n),E.shimReceiverGetStats(e,n),E.shimRTCDataChannel(e,n),E.shimAddTransceiver(e,n),E.shimGetParameters(e,n),E.shimCreateOffer(e,n),E.shimCreateAnswer(e,n),ee(e,n),ei(e,n),en(e,n),er(e,n);break;case"safari":if(!z||!t.shimSafari){f("Safari shim is not included in this adapter release.");break}f("adapter.js shimming safari."),r.browserShim=z,eo(e,n),ea(e,n),z.shimRTCIceServerUrls(e,n),z.shimCreateOfferLegacy(e,n),z.shimCallbacksAPI(e,n),z.shimLocalStreamsAPI(e,n),z.shimRemoteStreamsAPI(e,n),z.shimTrackEventTransceiver(e,n),z.shimGetUserMedia(e,n),z.shimAudioContext(e,n),ee(e,n),et(e,n),en(e,n),er(e,n),es(e,n);break;default:f("Unsupported browser!")}return r}({window:"undefined"==typeof window?void 0:window}),ep=ec.default||ec,ed=new class{isWebRTCSupported(){return"undefined"!=typeof RTCPeerConnection}isBrowserSupported(){let e=this.getBrowser(),t=this.getVersion();return!!this.supportedBrowsers.includes(e)&&("chrome"===e?t>=this.minChromeVersion:"firefox"===e?t>=this.minFirefoxVersion:"safari"===e&&!this.isIOS&&t>=this.minSafariVersion)}getBrowser(){return ep.browserDetails.browser}getVersion(){return ep.browserDetails.version||0}isUnifiedPlanSupported(){let e,t=this.getBrowser(),n=ep.browserDetails.version||0;if("chrome"===t&&n<this.minChromeVersion)return!1;if("firefox"===t&&n>=this.minFirefoxVersion)return!0;if(!window.RTCRtpTransceiver||!("currentDirection"in RTCRtpTransceiver.prototype))return!1;let r=!1;try{(e=new RTCPeerConnection).addTransceiver("audio"),r=!0}catch(e){}finally{e&&e.close()}return r}toString(){return`Supports:
    browser:${this.getBrowser()}
    version:${this.getVersion()}
    isIOS:${this.isIOS}
    isWebRTCSupported:${this.isWebRTCSupported()}
    isBrowserSupported:${this.isBrowserSupported()}
    isUnifiedPlanSupported:${this.isUnifiedPlanSupported()}`}constructor(){this.isIOS="undefined"!=typeof navigator&&["iPad","iPhone","iPod"].includes(navigator.platform),this.supportedBrowsers=["firefox","chrome","safari"],this.minFirefoxVersion=59,this.minChromeVersion=72,this.minSafariVersion=605}},el=e=>!e||/^[A-Za-z0-9]+(?:[ _-][A-Za-z0-9]+)*$/.test(e),eh=()=>Math.random().toString(36).slice(2),eu={iceServers:[{urls:"stun:stun.l.google.com:19302"},{urls:["turn:eu-0.turn.peerjs.com:3478","turn:us-0.turn.peerjs.com:3478"],username:"peerjs",credential:"peerjsp"}],sdpSemantics:"unified-plan"},ef=new class extends n{noop(){}blobToArrayBuffer(e,t){let n=new FileReader;return n.onload=function(e){e.target&&t(e.target.result)},n.readAsArrayBuffer(e),n}binaryStringToArrayBuffer(e){let t=new Uint8Array(e.length);for(let n=0;n<e.length;n++)t[n]=255&e.charCodeAt(n);return t.buffer}isSecure(){return"https:"===location.protocol}constructor(...e){super(...e),this.CLOUD_HOST="0.peerjs.com",this.CLOUD_PORT=443,this.chunkedBrowsers={Chrome:1,chrome:1},this.defaultConfig=eu,this.browser=ed.getBrowser(),this.browserVersion=ed.getVersion(),this.pack=s,this.unpack=i,this.supports=function(){let e,t={browser:ed.isBrowserSupported(),webRTC:ed.isWebRTCSupported(),audioVideo:!1,data:!1,binaryBlob:!1,reliable:!1};if(!t.webRTC)return t;try{let n;e=new RTCPeerConnection(eu),t.audioVideo=!0;try{n=e.createDataChannel("_PEERJSTEST",{ordered:!0}),t.data=!0,t.reliable=!!n.ordered;try{n.binaryType="blob",t.binaryBlob=!ed.isIOS}catch(e){}}catch(e){}finally{n&&n.close()}}catch(e){}finally{e&&e.close()}return t}(),this.validateId=el,this.randomToken=eh}};"use strict";var em=new class{get logLevel(){return this._logLevel}set logLevel(e){this._logLevel=e}log(...e){this._logLevel>=3&&this._print(3,...e)}warn(...e){this._logLevel>=2&&this._print(2,...e)}error(...e){this._logLevel>=1&&this._print(1,...e)}setLogFunction(e){this._print=e}_print(e,...t){let n=["PeerJS: ",...t];for(let e in n)n[e]instanceof Error&&(n[e]="("+n[e].name+") "+n[e].message);e>=3?console.log(...n):e>=2?console.warn("WARNING",...n):e>=1&&console.error("ERROR",...n)}constructor(){this._logLevel=0}},e_={},eg=Object.prototype.hasOwnProperty,ey="~";function eC(){}function ev(e,t,n){this.fn=e,this.context=t,this.once=n||!1}function eb(e,t,n,r,i){if("function"!=typeof n)throw TypeError("The listener must be a function");var s=new ev(n,r||e,i),o=ey?ey+t:t;return e._events[o]?e._events[o].fn?e._events[o]=[e._events[o],s]:e._events[o].push(s):(e._events[o]=s,e._eventsCount++),e}function eT(e,t){0==--e._eventsCount?e._events=new eC:delete e._events[t]}function eS(){this._events=new eC,this._eventsCount=0}Object.create&&(eC.prototype=Object.create(null),new eC().__proto__||(ey=!1)),eS.prototype.eventNames=function(){var e,t,n=[];if(0===this._eventsCount)return n;for(t in e=this._events)eg.call(e,t)&&n.push(ey?t.slice(1):t);return Object.getOwnPropertySymbols?n.concat(Object.getOwnPropertySymbols(e)):n},eS.prototype.listeners=function(e){var t=ey?ey+e:e,n=this._events[t];if(!n)return[];if(n.fn)return[n.fn];for(var r=0,i=n.length,s=Array(i);r<i;r++)s[r]=n[r].fn;return s},eS.prototype.listenerCount=function(e){var t=ey?ey+e:e,n=this._events[t];return n?n.fn?1:n.length:0},eS.prototype.emit=function(e,t,n,r,i,s){var o=ey?ey+e:e;if(!this._events[o])return!1;var a,c,p=this._events[o],d=arguments.length;if(p.fn){switch(p.once&&this.removeListener(e,p.fn,void 0,!0),d){case 1:return p.fn.call(p.context),!0;case 2:return p.fn.call(p.context,t),!0;case 3:return p.fn.call(p.context,t,n),!0;case 4:return p.fn.call(p.context,t,n,r),!0;case 5:return p.fn.call(p.context,t,n,r,i),!0;case 6:return p.fn.call(p.context,t,n,r,i,s),!0}for(c=1,a=Array(d-1);c<d;c++)a[c-1]=arguments[c];p.fn.apply(p.context,a)}else{var l,h=p.length;for(c=0;c<h;c++)switch(p[c].once&&this.removeListener(e,p[c].fn,void 0,!0),d){case 1:p[c].fn.call(p[c].context);break;case 2:p[c].fn.call(p[c].context,t);break;case 3:p[c].fn.call(p[c].context,t,n);break;case 4:p[c].fn.call(p[c].context,t,n,r);break;default:if(!a)for(l=1,a=Array(d-1);l<d;l++)a[l-1]=arguments[l];p[c].fn.apply(p[c].context,a)}}return!0},eS.prototype.on=function(e,t,n){return eb(this,e,t,n,!1)},eS.prototype.once=function(e,t,n){return eb(this,e,t,n,!0)},eS.prototype.removeListener=function(e,t,n,r){var i=ey?ey+e:e;if(!this._events[i])return this;if(!t)return eT(this,i),this;var s=this._events[i];if(s.fn)s.fn!==t||r&&!s.once||n&&s.context!==n||eT(this,i);else{for(var o=0,a=[],c=s.length;o<c;o++)(s[o].fn!==t||r&&!s[o].once||n&&s[o].context!==n)&&a.push(s[o]);a.length?this._events[i]=1===a.length?a[0]:a:eT(this,i)}return this},eS.prototype.removeAllListeners=function(e){var t;return e?(t=ey?ey+e:e,this._events[t]&&eT(this,t)):(this._events=new eC,this._eventsCount=0),this},eS.prototype.off=eS.prototype.removeListener,eS.prototype.addListener=eS.prototype.on,eS.prefixed=ey,eS.EventEmitter=eS,e_=eS;var ek=function(e){return e.Data="data",e.Media="media",e}({}),eR=function(e){return e.BrowserIncompatible="browser-incompatible",e.Disconnected="disconnected",e.InvalidID="invalid-id",e.InvalidKey="invalid-key",e.Network="network",e.PeerUnavailable="peer-unavailable",e.SslUnavailable="ssl-unavailable",e.ServerError="server-error",e.SocketError="socket-error",e.SocketClosed="socket-closed",e.UnavailableID="unavailable-id",e.WebRTC="webrtc",e}({}),eP=function(e){return e.NegotiationFailed="negotiation-failed",e.ConnectionClosed="connection-closed",e}({}),ew=function(e){return e.NotOpenYet="not-open-yet",e.MessageToBig="message-too-big",e}({}),eE=function(e){return e.Binary="binary",e.BinaryUTF8="binary-utf8",e.JSON="json",e.None="raw",e}({}),ex=function(e){return e.Message="message",e.Disconnected="disconnected",e.Error="error",e.Close="close",e}({}),eD=function(e){return e.Heartbeat="HEARTBEAT",e.Candidate="CANDIDATE",e.Offer="OFFER",e.Answer="ANSWER",e.Open="OPEN",e.Error="ERROR",e.IdTaken="ID-TAKEN",e.InvalidKey="INVALID-KEY",e.Leave="LEAVE",e.Expire="EXPIRE",e}({});let eI="1.5.5";class eM extends e_.EventEmitter{start(e,t){this._id=e;let n=`${this._baseUrl}&id=${e}&token=${t}`;!this._socket&&this._disconnected&&(this._socket=new WebSocket(n+"&version="+eI),this._disconnected=!1,this._socket.onmessage=e=>{let t;try{t=JSON.parse(e.data),em.log("Server message received:",t)}catch(t){em.log("Invalid server message",e.data);return}this.emit(ex.Message,t)},this._socket.onclose=e=>{this._disconnected||(em.log("Socket closed.",e),this._cleanup(),this._disconnected=!0,this.emit(ex.Disconnected))},this._socket.onopen=()=>{this._disconnected||(this._sendQueuedMessages(),em.log("Socket open"),this._scheduleHeartbeat())})}_scheduleHeartbeat(){this._wsPingTimer=setTimeout(()=>{this._sendHeartbeat()},this.pingInterval)}_sendHeartbeat(){if(!this._wsOpen())return void em.log("Cannot send heartbeat, because socket closed");let e=JSON.stringify({type:eD.Heartbeat});this._socket.send(e),this._scheduleHeartbeat()}_wsOpen(){return!!this._socket&&1===this._socket.readyState}_sendQueuedMessages(){let e=[...this._messagesQueue];for(let t of(this._messagesQueue=[],e))this.send(t)}send(e){if(this._disconnected)return;if(!this._id)return void this._messagesQueue.push(e);if(!e.type)return void this.emit(ex.Error,"Invalid message");if(!this._wsOpen())return;let t=JSON.stringify(e);this._socket.send(t)}close(){this._disconnected||(this._cleanup(),this._disconnected=!0)}_cleanup(){this._socket&&(this._socket.onopen=this._socket.onmessage=this._socket.onclose=null,this._socket.close(),this._socket=void 0),clearTimeout(this._wsPingTimer)}constructor(e,t,n,r,i,s=5e3){super(),this.pingInterval=s,this._disconnected=!0,this._messagesQueue=[],this._baseUrl=(e?"wss://":"ws://")+t+":"+n+r+"peerjs?key="+i}}class eO{startConnection(e){let t=this._startPeerConnection();if(this.connection.peerConnection=t,this.connection.type===ek.Media&&e._stream&&this._addTracksToConnection(e._stream,t),e.originator){let n=this.connection,r={ordered:!!e.reliable},i=t.createDataChannel(n.label,r);n._initializeDataChannel(i),this._makeOffer()}else this.handleSDP("OFFER",e.sdp)}_startPeerConnection(){em.log("Creating RTCPeerConnection.");let e=new RTCPeerConnection(this.connection.provider.options.config);return this._setupListeners(e),e}_setupListeners(e){let t=this.connection.peer,n=this.connection.connectionId,r=this.connection.type,i=this.connection.provider;em.log("Listening for ICE candidates."),e.onicecandidate=e=>{e.candidate&&e.candidate.candidate&&(em.log(`Received ICE candidates for ${t}:`,e.candidate),i.socket.send({type:eD.Candidate,payload:{candidate:e.candidate,type:r,connectionId:n},dst:t}))},e.oniceconnectionstatechange=()=>{switch(e.iceConnectionState){case"failed":em.log("iceConnectionState is failed, closing connections to "+t),this.connection.emitError(eP.NegotiationFailed,"Negotiation of connection to "+t+" failed."),this.connection.close();break;case"closed":em.log("iceConnectionState is closed, closing connections to "+t),this.connection.emitError(eP.ConnectionClosed,"Connection to "+t+" closed."),this.connection.close();break;case"disconnected":em.log("iceConnectionState changed to disconnected on the connection with "+t);break;case"completed":e.onicecandidate=()=>{}}this.connection.emit("iceStateChanged",e.iceConnectionState)},em.log("Listening for data channel"),e.ondatachannel=e=>{em.log("Received data channel");let r=e.channel;i.getConnection(t,n)._initializeDataChannel(r)},em.log("Listening for remote stream"),e.ontrack=e=>{em.log("Received remote stream");let r=e.streams[0],s=i.getConnection(t,n);s.type===ek.Media&&this._addStreamToMediaConnection(r,s)}}cleanup(){em.log("Cleaning up PeerConnection to "+this.connection.peer);let e=this.connection.peerConnection;if(!e)return;this.connection.peerConnection=null,e.onicecandidate=e.oniceconnectionstatechange=e.ondatachannel=e.ontrack=()=>{};let t="closed"!==e.signalingState,n=!1,r=this.connection.dataChannel;r&&(n=!!r.readyState&&"closed"!==r.readyState),(t||n)&&e.close()}async _makeOffer(){let e=this.connection.peerConnection,t=this.connection.provider;try{let n=await e.createOffer(this.connection.options.constraints);em.log("Created offer."),this.connection.options.sdpTransform&&"function"==typeof this.connection.options.sdpTransform&&(n.sdp=this.connection.options.sdpTransform(n.sdp)||n.sdp);try{await e.setLocalDescription(n),em.log("Set localDescription:",n,`for:${this.connection.peer}`);let r={sdp:n,type:this.connection.type,connectionId:this.connection.connectionId,metadata:this.connection.metadata};if(this.connection.type===ek.Data){let e=this.connection;r={...r,label:e.label,reliable:e.reliable,serialization:e.serialization}}t.socket.send({type:eD.Offer,payload:r,dst:this.connection.peer})}catch(e){"OperationError: Failed to set local offer sdp: Called in wrong state: kHaveRemoteOffer"!=e&&(t.emitError(eR.WebRTC,e),em.log("Failed to setLocalDescription, ",e))}}catch(e){t.emitError(eR.WebRTC,e),em.log("Failed to createOffer, ",e)}}async _makeAnswer(){let e=this.connection.peerConnection,t=this.connection.provider;try{let n=await e.createAnswer();em.log("Created answer."),this.connection.options.sdpTransform&&"function"==typeof this.connection.options.sdpTransform&&(n.sdp=this.connection.options.sdpTransform(n.sdp)||n.sdp);try{await e.setLocalDescription(n),em.log("Set localDescription:",n,`for:${this.connection.peer}`),t.socket.send({type:eD.Answer,payload:{sdp:n,type:this.connection.type,connectionId:this.connection.connectionId},dst:this.connection.peer})}catch(e){t.emitError(eR.WebRTC,e),em.log("Failed to setLocalDescription, ",e)}}catch(e){t.emitError(eR.WebRTC,e),em.log("Failed to create answer, ",e)}}async handleSDP(e,t){t=new RTCSessionDescription(t);let n=this.connection.peerConnection,r=this.connection.provider;em.log("Setting remote description",t);try{await n.setRemoteDescription(t),em.log(`Set remoteDescription:${e} for:${this.connection.peer}`),"OFFER"===e&&await this._makeAnswer()}catch(e){r.emitError(eR.WebRTC,e),em.log("Failed to setRemoteDescription, ",e)}}async handleCandidate(e){em.log("handleCandidate:",e);try{await this.connection.peerConnection.addIceCandidate(e),em.log(`Added ICE candidate for:${this.connection.peer}`)}catch(e){this.connection.provider.emitError(eR.WebRTC,e),em.log("Failed to handleCandidate, ",e)}}_addTracksToConnection(e,t){if(em.log(`add tracks from stream ${e.id} to peer connection`),!t.addTrack)return em.error("Your browser does't support RTCPeerConnection#addTrack. Ignored.");e.getTracks().forEach(n=>{t.addTrack(n,e)})}_addStreamToMediaConnection(e,t){em.log(`add stream ${e.id} to media connection ${t.connectionId}`),t.addStream(e)}constructor(e){this.connection=e}}class eL extends e_.EventEmitter{emitError(e,t){em.error("Error:",t),this.emit("error",new eA(`${e}`,t))}}class eA extends Error{constructor(e,t){"string"==typeof t?super(t):(super(),Object.assign(this,t)),this.type=e}}class ej extends eL{get open(){return this._open}constructor(e,t,n){super(),this.peer=e,this.provider=t,this.options=n,this._open=!1,this.metadata=n.metadata}}class eB extends ej{get type(){return ek.Media}get localStream(){return this._localStream}get remoteStream(){return this._remoteStream}_initializeDataChannel(e){this.dataChannel=e,this.dataChannel.onopen=()=>{em.log(`DC#${this.connectionId} dc connection success`),this.emit("willCloseOnRemote")},this.dataChannel.onclose=()=>{em.log(`DC#${this.connectionId} dc closed for:`,this.peer),this.close()}}addStream(e){em.log("Receiving stream",e),this._remoteStream=e,super.emit("stream",e)}handleMessage(e){let t=e.type,n=e.payload;switch(e.type){case eD.Answer:this._negotiator.handleSDP(t,n.sdp),this._open=!0;break;case eD.Candidate:this._negotiator.handleCandidate(n.candidate);break;default:em.warn(`Unrecognized message type:${t} from peer:${this.peer}`)}}answer(e,t={}){if(this._localStream)return void em.warn("Local stream already exists on this MediaConnection. Are you answering a call twice?");for(let n of(this._localStream=e,t&&t.sdpTransform&&(this.options.sdpTransform=t.sdpTransform),this._negotiator.startConnection({...this.options._payload,_stream:e}),this.provider._getMessages(this.connectionId)))this.handleMessage(n);this._open=!0}close(){this._negotiator&&(this._negotiator.cleanup(),this._negotiator=null),this._localStream=null,this._remoteStream=null,this.provider&&(this.provider._removeConnection(this),this.provider=null),this.options&&this.options._stream&&(this.options._stream=null),this.open&&(this._open=!1,super.emit("close"))}constructor(e,t,n){super(e,t,n),this._localStream=this.options._stream,this.connectionId=this.options.connectionId||eB.ID_PREFIX+ef.randomToken(),this._negotiator=new eO(this),this._localStream&&this._negotiator.startConnection({_stream:this._localStream,originator:!0})}}eB.ID_PREFIX="mc_";class eU{_buildRequest(e){let t=this._options.secure?"https":"http",{host:n,port:r,path:i,key:s}=this._options,o=new URL(`${t}://${n}:${r}${i}${s}/${e}`);return o.searchParams.set("ts",`${Date.now()}${Math.random()}`),o.searchParams.set("version",eI),fetch(o.href,{referrerPolicy:this._options.referrerPolicy})}async retrieveId(){try{let e=await this._buildRequest("id");if(200!==e.status)throw Error(`Error. Status:${e.status}`);return e.text()}catch(t){em.error("Error retrieving ID",t);let e="";throw"/"===this._options.path&&this._options.host!==ef.CLOUD_HOST&&(e=" If you passed in a `path` to your self-hosted PeerServer, you'll also need to pass in that same path when creating a new Peer."),Error("Could not get an ID from the server."+e)}}async listAllPeers(){try{let e=await this._buildRequest("peers");if(200!==e.status){if(401===e.status){let e="";throw e=this._options.host===ef.CLOUD_HOST?"It looks like you're using the cloud server. You can email team@peerjs.com to enable peer listing for your API key.":"You need to enable `allow_discovery` on your self-hosted PeerServer to use this feature.",Error("It doesn't look like you have permission to list peers IDs. "+e)}throw Error(`Error. Status:${e.status}`)}return e.json()}catch(e){throw em.error("Error retrieving list peers",e),Error("Could not get list peers from the server."+e)}}constructor(e){this._options=e}}class eF extends ej{get type(){return ek.Data}_initializeDataChannel(e){this.dataChannel=e,this.dataChannel.onopen=()=>{em.log(`DC#${this.connectionId} dc connection success`),this._open=!0,this.emit("open")},this.dataChannel.onmessage=e=>{em.log(`DC#${this.connectionId} dc onmessage:`,e.data)},this.dataChannel.onclose=()=>{em.log(`DC#${this.connectionId} dc closed for:`,this.peer),this.close()}}close(e){if(e?.flush)return void this.send({__peerData:{type:"close"}});this._negotiator&&(this._negotiator.cleanup(),this._negotiator=null),this.provider&&(this.provider._removeConnection(this),this.provider=null),this.dataChannel&&(this.dataChannel.onopen=null,this.dataChannel.onmessage=null,this.dataChannel.onclose=null,this.dataChannel=null),this.open&&(this._open=!1,super.emit("close"))}send(e,t=!1){return this.open?this._send(e,t):void this.emitError(ew.NotOpenYet,"Connection is not open. You should listen for the `open` event before sending messages.")}async handleMessage(e){let t=e.payload;switch(e.type){case eD.Answer:await this._negotiator.handleSDP(e.type,t.sdp);break;case eD.Candidate:await this._negotiator.handleCandidate(t.candidate);break;default:em.warn("Unrecognized message type:",e.type,"from peer:",this.peer)}}constructor(e,t,n){super(e,t,n),this.connectionId=this.options.connectionId||eF.ID_PREFIX+eh(),this.label=this.options.label||this.connectionId,this.reliable=!!this.options.reliable,this._negotiator=new eO(this),this._negotiator.startConnection(this.options._payload||{originator:!0,reliable:this.reliable})}}eF.ID_PREFIX="dc_",eF.MAX_BUFFERED_AMOUNT=8388608;class eN extends eF{get bufferSize(){return this._bufferSize}_initializeDataChannel(e){super._initializeDataChannel(e),this.dataChannel.binaryType="arraybuffer",this.dataChannel.addEventListener("message",e=>this._handleDataMessage(e))}_bufferedSend(e){(this._buffering||!this._trySend(e))&&(this._buffer.push(e),this._bufferSize=this._buffer.length)}_trySend(e){if(!this.open)return!1;if(this.dataChannel.bufferedAmount>eF.MAX_BUFFERED_AMOUNT)return this._buffering=!0,setTimeout(()=>{this._buffering=!1,this._tryBuffer()},50),!1;try{this.dataChannel.send(e)}catch(e){return em.error(`DC#:${this.connectionId} Error when sending:`,e),this._buffering=!0,this.close(),!1}return!0}_tryBuffer(){if(!this.open||0===this._buffer.length)return;let e=this._buffer[0];this._trySend(e)&&(this._buffer.shift(),this._bufferSize=this._buffer.length,this._tryBuffer())}close(e){if(e?.flush)return void this.send({__peerData:{type:"close"}});this._buffer=[],this._bufferSize=0,super.close()}constructor(...e){super(...e),this._buffer=[],this._bufferSize=0,this._buffering=!1}}class ez extends eN{close(e){super.close(e),this._chunkedData={}}_handleDataMessage({data:e}){let t=i(e),n=t.__peerData;if(n)return"close"===n.type?void this.close():void this._handleChunk(t);this.emit("data",t)}_handleChunk(e){let t=e.__peerData,n=this._chunkedData[t]||{data:[],count:0,total:e.total};if(n.data[e.n]=new Uint8Array(e.data),n.count++,this._chunkedData[t]=n,n.total===n.count){delete this._chunkedData[t];let e=function(e){let t=0;for(let n of e)t+=n.byteLength;let n=new Uint8Array(t),r=0;for(let t of e)n.set(t,r),r+=t.byteLength;return n}(n.data);this._handleDataMessage({data:e})}}_send(e,t){let n=s(e);return n instanceof Promise?this._send_blob(n):!t&&n.byteLength>this.chunker.chunkedMTU?void this._sendChunks(n):void this._bufferedSend(n)}async _send_blob(e){let t=await e;if(t.byteLength>this.chunker.chunkedMTU)return void this._sendChunks(t);this._bufferedSend(t)}_sendChunks(e){let t=this.chunker.chunk(e);for(let e of(em.log(`DC#${this.connectionId} Try to send ${t.length} chunks...`),t))this.send(e,!0)}constructor(e,t,r){super(e,t,r),this.chunker=new n,this.serialization=eE.Binary,this._chunkedData={}}}class e$ extends eN{_handleDataMessage({data:e}){super.emit("data",e)}_send(e,t){this._bufferedSend(e)}constructor(...e){super(...e),this.serialization=eE.None}}class eV extends eN{_handleDataMessage({data:e}){let t=this.parse(this.decoder.decode(e)),n=t.__peerData;if(n&&"close"===n.type)return void this.close();this.emit("data",t)}_send(e,t){let n=this.encoder.encode(this.stringify(e));if(n.byteLength>=ef.chunkedMTU)return void this.emitError(ew.MessageToBig,"Message too big for JSON channel");this._bufferedSend(n)}constructor(...e){super(...e),this.serialization=eE.JSON,this.encoder=new TextEncoder,this.decoder=new TextDecoder,this.stringify=JSON.stringify,this.parse=JSON.parse}}class eG extends eL{get id(){return this._id}get options(){return this._options}get open(){return this._open}get socket(){return this._socket}get connections(){let e=Object.create(null);for(let[t,n]of this._connections)e[t]=n;return e}get destroyed(){return this._destroyed}get disconnected(){return this._disconnected}_createServerConnection(){let e=new eM(this._options.secure,this._options.host,this._options.port,this._options.path,this._options.key,this._options.pingInterval);return e.on(ex.Message,e=>{this._handleMessage(e)}),e.on(ex.Error,e=>{this._abort(eR.SocketError,e)}),e.on(ex.Disconnected,()=>{this.disconnected||(this.emitError(eR.Network,"Lost connection to server."),this.disconnect())}),e.on(ex.Close,()=>{this.disconnected||this._abort(eR.SocketClosed,"Underlying socket is already closed.")}),e}_initialize(e){this._id=e,this.socket.start(e,this._options.token)}_handleMessage(e){let t=e.type,n=e.payload,r=e.src;switch(t){case eD.Open:this._lastServerId=this.id,this._open=!0,this.emit("open",this.id);break;case eD.Error:this._abort(eR.ServerError,n.msg);break;case eD.IdTaken:this._abort(eR.UnavailableID,`ID "${this.id}" is taken`);break;case eD.InvalidKey:this._abort(eR.InvalidKey,`API KEY "${this._options.key}" is invalid`);break;case eD.Leave:em.log(`Received leave message from ${r}`),this._cleanupPeer(r),this._connections.delete(r);break;case eD.Expire:this.emitError(eR.PeerUnavailable,`Could not connect to peer ${r}`);break;case eD.Offer:{let e=n.connectionId,t=this.getConnection(r,e);if(t&&(t.close(),em.warn(`Offer received for existing Connection ID:${e}`)),n.type===ek.Media){let i=new eB(r,this,{connectionId:e,_payload:n,metadata:n.metadata});t=i,this._addConnection(r,t),this.emit("call",i)}else{if(n.type!==ek.Data)return void em.warn(`Received malformed connection type:${n.type}`);let i=new this._serializers[n.serialization](r,this,{connectionId:e,_payload:n,metadata:n.metadata,label:n.label,serialization:n.serialization,reliable:n.reliable});t=i,this._addConnection(r,t),this.emit("connection",i)}for(let n of this._getMessages(e))t.handleMessage(n);break}default:{if(!n)return void em.warn(`You received a malformed message from ${r} of type ${t}`);let i=n.connectionId,s=this.getConnection(r,i);s&&s.peerConnection?s.handleMessage(e):i?this._storeMessage(i,e):em.warn("You received an unrecognized message:",e)}}}_storeMessage(e,t){this._lostMessages.has(e)||this._lostMessages.set(e,[]),this._lostMessages.get(e).push(t)}_getMessages(e){let t=this._lostMessages.get(e);return t?(this._lostMessages.delete(e),t):[]}connect(e,t={}){if(t={serialization:"default",...t},this.disconnected){em.warn("You cannot connect to a new Peer because you called .disconnect() on this Peer and ended your connection with the server. You can create a new Peer to reconnect, or call reconnect on this peer if you believe its ID to still be available."),this.emitError(eR.Disconnected,"Cannot connect to new Peer after disconnecting from server.");return}let n=new this._serializers[t.serialization](e,this,t);return this._addConnection(e,n),n}call(e,t,n={}){if(this.disconnected){em.warn("You cannot connect to a new Peer because you called .disconnect() on this Peer and ended your connection with the server. You can create a new Peer to reconnect."),this.emitError(eR.Disconnected,"Cannot connect to new Peer after disconnecting from server.");return}if(!t)return void em.error("To call a peer, you must provide a stream from your browser's `getUserMedia`.");let r=new eB(e,this,{...n,_stream:t});return this._addConnection(e,r),r}_addConnection(e,t){em.log(`add connection ${t.type}:${t.connectionId} to peerId:${e}`),this._connections.has(e)||this._connections.set(e,[]),this._connections.get(e).push(t)}_removeConnection(e){let t=this._connections.get(e.peer);if(t){let n=t.indexOf(e);-1!==n&&t.splice(n,1)}this._lostMessages.delete(e.connectionId)}getConnection(e,t){let n=this._connections.get(e);if(!n)return null;for(let e of n)if(e.connectionId===t)return e;return null}_delayedAbort(e,t){setTimeout(()=>{this._abort(e,t)},0)}_abort(e,t){em.error("Aborting!"),this.emitError(e,t),this._lastServerId?this.disconnect():this.destroy()}destroy(){this.destroyed||(em.log(`Destroy peer with ID:${this.id}`),this.disconnect(),this._cleanup(),this._destroyed=!0,this.emit("close"))}_cleanup(){for(let e of this._connections.keys())this._cleanupPeer(e),this._connections.delete(e);this.socket.removeAllListeners()}_cleanupPeer(e){let t=this._connections.get(e);if(t)for(let e of t)e.close()}disconnect(){if(this.disconnected)return;let e=this.id;em.log(`Disconnect peer with ID:${e}`),this._disconnected=!0,this._open=!1,this.socket.close(),this._lastServerId=e,this._id=null,this.emit("disconnected",e)}reconnect(){if(this.disconnected&&!this.destroyed)em.log(`Attempting reconnection to server with ID ${this._lastServerId}`),this._disconnected=!1,this._initialize(this._lastServerId);else if(this.destroyed)throw Error("This peer cannot reconnect to the server. It has already been destroyed.");else if(this.disconnected||this.open)throw Error(`Peer ${this.id} cannot reconnect because it is not disconnected from the server!`);else em.error("In a hurry? We're still trying to make the initial connection!")}listAllPeers(e=e=>{}){this._api.listAllPeers().then(t=>e(t)).catch(e=>this._abort(eR.ServerError,e))}constructor(e,t){let n;if(super(),this._serializers={raw:e$,json:eV,binary:ez,"binary-utf8":ez,default:ez},this._id=null,this._lastServerId=null,this._destroyed=!1,this._disconnected=!1,this._open=!1,this._connections=new Map,this._lostMessages=new Map,e&&e.constructor==Object?t=e:e&&(n=e.toString()),t={debug:0,host:ef.CLOUD_HOST,port:ef.CLOUD_PORT,path:"/",key:eG.DEFAULT_KEY,token:ef.randomToken(),config:ef.defaultConfig,referrerPolicy:"strict-origin-when-cross-origin",serializers:{},...t},this._options=t,this._serializers={...this._serializers,...this.options.serializers},"/"===this._options.host&&(this._options.host=window.location.hostname),this._options.path&&("/"!==this._options.path[0]&&(this._options.path="/"+this._options.path),"/"!==this._options.path[this._options.path.length-1]&&(this._options.path+="/")),void 0===this._options.secure&&this._options.host!==ef.CLOUD_HOST?this._options.secure=ef.isSecure():this._options.host==ef.CLOUD_HOST&&(this._options.secure=!0),this._options.logFunction&&em.setLogFunction(this._options.logFunction),em.logLevel=this._options.debug||0,this._api=new eU(t),this._socket=this._createServerConnection(),!ef.supports.audioVideo&&!ef.supports.data)return void this._delayedAbort(eR.BrowserIncompatible,"The current browser does not support WebRTC");if(n&&!ef.validateId(n))return void this._delayedAbort(eR.InvalidID,`ID "${n}" is invalid`);n?this._initialize(n):this._api.retrieveId().then(e=>this._initialize(e)).catch(e=>this._abort(eR.ServerError,e))}}eG.DEFAULT_KEY="peerjs",window.peerjs={Peer:eG,util:ef},window.Peer=eG})();


;(()=>{
"use strict";
const style=document.createElement("style");style.textContent="/* Shared two-player lobby, scaled independently of the in-game HUD. */\n.netEnter{height:3.94rem;min-height:34px;padding:0 1.4rem;border:1px solid #a6c5e08f;background:linear-gradient(112deg,#25384cfa,#102035f2);color:#eff7ff;white-space:nowrap;font:700 max(12px,1.14rem) oswald;text-transform:uppercase;letter-spacing:.045em}\n#home .netEnter{position:absolute;bottom:calc(3.3vh + 5.1rem);right:calc(var(--rail) + var(--edge));width:15.7rem;height:3.65rem;justify-content:center;box-shadow:0 .6rem 1.8rem #03080f40}\n.netEnter .icon{color:var(--gold)}\n.netEnter:hover,.duoAlt:hover{border-color:var(--gold);color:var(--gold)}\n#party{position:fixed;inset:0;display:grid;place-items:center;overflow:auto;z-index:51;background:linear-gradient(112deg,#060e1af5,#09111fc9),var(--place) center/cover;padding:max(2vh,env(safe-area-inset-top)) max(3vw,env(safe-area-inset-right)) max(2vh,env(safe-area-inset-bottom)) max(3vw,env(safe-area-inset-left));font:500 clamp(12px,min(1.35vw,2.4vh),23px)/1.4 golos,Arial,sans-serif}\n.duoBox{width:min(61em,100%);background:linear-gradient(115deg,#18293cef,#0f1b2bed);border:1px solid #96b5d452;box-shadow:0 1.4em 5em #0007;position:relative}\n.duoTitle{display:flex;align-items:center;gap:1.55em;border-bottom:1px solid #ffffff24;padding:1.05em 1.7em}\n.duoTitle .overline{font-size:.77em}\n.duoTitle h2,.duoBox h3{font-size:2em}\n.duoTitle .ico{margin-left:auto;font-size:1.25em;min-width:32px;min-height:32px}\n.duoTitle em{font:600 .55em golos;color:#91acbf;margin-left:.45em;vertical-align:middle}\n.duoRoom .duoTitle{gap:.65em}\n.duoRoom .duoTitle h2{white-space:nowrap}\n.duoRoom .duoTitle .ico{margin-left:0;color:#aabed2}\n.duoNav{display:flex;align-items:stretch;gap:.45em;margin-left:auto}\n.duoNav button{padding:.44em .78em;min-height:32px;gap:.45em;font-size:.92em;color:#e3edf6;background:#a5c9ec0e;border:1px solid #a7bfd53b}\n.duoNav .icon{color:var(--gold);width:1.28em;height:1.28em}\n.duoNav button:hover,.duoNav button:focus-visible{color:var(--gold);border-color:#ffbf35aa;background:#ffbf3512}\n#lobby>header nav .duoReturn{color:var(--gold);font-size:1.2rem;background:linear-gradient(0deg,#ffb92924,transparent);box-shadow:inset 0 -3px currentColor}\n#lobby>header nav .duoReturn.partnerReady{color:#7decc7;background:linear-gradient(0deg,#64ffc524,transparent)}\n#duoPauseStats{color:var(--gold);font-variant-numeric:tabular-nums}\n@media(max-width:720px){\n .duoNav button{padding:.4em .6em}\n .duoNav button:not(:last-child) .icon{display:none}\n .duoRoom .duoTitle{padding-inline:.75em}\n}\n@media(max-width:510px){\n .duoRoom .duoTitle{flex-wrap:wrap}\n .duoRoom .duoTitle .ico{margin-left:auto}\n .duoNav{order:1;width:100%}\n .duoNav button{flex:auto;font-size:10px;padding:.35em}\n}\n.duoSplit{display:grid;grid-template-columns:42% 58%;min-width:0}\n.duoSplit>div,.duoSplit>form,.duoNote{padding:1.65em;display:flex;flex-direction:column;gap:1em;min-width:0}\n.duoBox .label{font-size:.77em;color:#d4deeb}\n.duoBox p{color:#c6d2e0;line-height:1.42;font-size:.98em}\n.duoBox .primary,.duoAlt{min-height:max(36px,3.35em);height:auto;padding:.45em 1.55em;min-width:0;white-space:nowrap;font-weight:750;font-size:.98em;letter-spacing:.03em}\n.duoAlt{border:1px solid #6f899e;background:#162637;color:#e5f0ff}\n.duoText{color:#ffcf6d;font-size:.94em;min-height:30px}\n.duoText:hover{text-decoration:underline}\n.duoBox input,.duoBox select,.duoBox textarea{width:100%;user-select:text;-webkit-user-select:text;-webkit-touch-callout:default;min-width:0;outline:none;border:1px solid #839db961;background:#0b1524;color:white;font:650 max(16px,1em) golos;border-radius:0;padding:.85em}\n.duoBox input:focus,.duoBox select:focus,.duoBox textarea:focus{border-color:var(--gold)}\n.duoBox input{text-transform:uppercase;letter-spacing:.12em}\n.duoBox textarea{height:5em;resize:none;font-size:16px;word-break:break-all}\n.intro .duoSplit{grid-template-columns:1.1fr 1fr}\n.hostIntro{background:linear-gradient(10deg,#0b1726 2%,#10203899 78%),var(--place) center/cover}\n.hostIntro .label{color:var(--gold)}\n.hostIntro h3{font-size:2.55em}\n.hostIntro p{color:#f5f7fb;text-shadow:0 1px 5px #000}\n.hostIntro .primary{margin-top:auto}\n#duoJoin{justify-content:center}\n#duoJoin label{font-size:1.45em;font-weight:700}\n#partyInfo{color:#bacbdd;overflow-wrap:anywhere;font-size:.92em;line-height:1.45}\n.intro #partyInfo,.duoFoot{padding:1em 1.8em;border-top:1px solid #ffffff21}\n.teamList{background:#07101e55}\n.lobbyKey,.duoSlot,.duoLinks,.duoFoot,.duoMap{display:flex;align-items:center;gap:.8em;justify-content:space-between}\n.bigKey{font:700 1.8em oswald,sans-serif;letter-spacing:.09em;user-select:all;-webkit-user-select:all}\n.lobbyKey .duoAlt{padding:.5em .9em;font-size:.86em}\n.duoSlot{border:1px solid #cfe7ff21;padding:.85em;background:#b8d7fc09}\n.duoSlot>b{color:#a6bdd0;font:700 1.45em oswald}\n.duoSlot strong,.duoSlot small{display:block}\n.duoSlot small{color:#b4c6d7;font-size:.9em}\n.duoSlot em{font-style:normal;text-transform:uppercase;font-size:.72em;letter-spacing:.06em;color:var(--gold)}\n.duoSlot .icon{margin-left:auto;color:#9badbe}\n.duoSlot.set .icon,.duoSlot.set small,.netBadge{color:#6ee6be}\n.duoLinks{margin-top:auto;flex-wrap:wrap;font-size:.94em}\n.duoMap{min-height:6.7em;background:linear-gradient(98deg,#0e1929cf,#17293b42),var(--place) center 46%/cover;padding:1em}\n.duoMap select{width:auto;min-width:53%;padding:.55em .9em;background:#07111ce8;cursor:pointer}\n.duoMap select:disabled{opacity:1;cursor:default}\n.duoModes,.duoDiff{display:grid;grid-template-columns:repeat(2,1fr);gap:.5em}\n.duoDiff{grid-template-columns:1fr 1fr 1.32fr;margin-top:auto}\n.duoModes button,.duoDiff button,.duoRule{min-height:max(32px,3em);font-size:.98em;font-weight:650;border:1px solid #b0c9df33;background:#17283b;color:#c2d0df}\n.duoBox button[aria-pressed=true]{color:#ffce5f;border-color:#ffc047;background:#ffbc2915}\n.duoBox button[aria-pressed]:disabled{opacity:.93;filter:none}\n.duoBox button[aria-pressed]:hover:enabled{color:#fff;border-color:#f1ce7c}\n.duoRule{display:flex;align-items:center;gap:.8em;font-size:.9em;padding:.6em 1em;margin-top:auto}\n.duoRule .icon{color:var(--gold)}\n.duoFoot .primary{min-width:15em}\n.duoRoom .matchSetup p{font-size:.95em}\n.duoNote .duoLinks{justify-content:flex-end}\n.pauseBox{max-width:35em}\n.manualBox{max-width:49em}\n@media(max-height:600px),(max-width:850px){\n #party{padding-block:max(1vh,env(safe-area-inset-top));font-size:clamp(11px,min(1.57vw,3.1vh),17px)}\n .duoSplit>div,.duoSplit>form,.duoNote{padding:1em;gap:.65em}\n .duoTitle{padding:.38em 1em}\n .duoTitle h2{font-size:1.65em}\n .duoBox .primary,.duoAlt{min-height:34px;padding:.4em 1em}\n .duoMap{min-height:4.7em;padding:.65em 1em}\n .duoMap select{font-size:14px;padding:.36em}\n .intro #partyInfo,.duoFoot{padding:.55em 1em}\n .duoSlot{padding:.59em .85em}\n .hostIntro h3{font-size:2.06em}\n #play .netEnter{height:max(38px,4.1rem);padding:0 1.25rem}\n #play .start{gap:1rem}\n #play #prize{display:none}\n}\n@media(max-height:350px){\n #party{padding-block:0}\n .duoTitle{padding:.1em 1em}\n .duoMap{min-height:0;padding:.35em .6em}\n .duoSplit>div,.duoSplit>form,.duoNote{padding:.64em .8em;gap:.43em}\n .duoModes button,.duoDiff button,.duoRule{min-height:28px}\n .duoSlot{padding:.36em .65em}\n .duoFoot{padding:.36em 1em}\n .duoLinks{gap:.4em}\n .duoBox p{font-size:11px}\n #play .netEnter{height:35px}\n}\n@media(max-width:550px){\n .duoSplit,.intro .duoSplit{grid-template-columns:1fr}\n .duoTitle .overline{display:none}\n .duoFoot .primary{min-width:0}\n}\n@media(max-width:680px){\n #play .netEnter{padding:0 1rem}\n #play .netEnter .icon{display:none}\n}\n\n/* Match interface. One scale for desktop, a smaller footprint above the touch pads. */\n#battle{--u:clamp(11px,min(1.02vw,1.76vh),28px);--ct:#a3d6ff;--tt:#ffe18a;--team:var(--ct);--shadow:0 1px 3px #0f1721d6;--face:2.86em;--mid:4.7em;--foot:2.2vh;--span:min(31vw,60vh)}\n#battle[data-team=tt]{--team:var(--tt)}\n#battle :is(.hudtop,#moneyHUD,#notice,#reload,#feed,#weaponRack,#vitals){position:absolute;pointer-events:none;text-shadow:var(--shadow);font-size:var(--u);font-variant-numeric:tabular-nums}\n#battle .ct{color:var(--ct)}\n#battle .tt{color:var(--tt)}\n#battle .hudtop{top:calc(var(--st,0px) + .38em);left:50%;transform:translateX(-50%);display:grid;grid-template-columns:1fr var(--mid) 1fr;width:68vw;justify-items:center;align-items:start;gap:.18em}\n#roundBoard{width:100%;display:grid;grid-template-columns:1fr 1fr;text-align:center;background:linear-gradient(to bottom,#0b1420c7 0%,#0b142085 48%,transparent 100%);padding-bottom:1em}\n#clock{grid-column:span 2;font:700 1.44em/1.26 oswald,Arial,sans-serif;background:repeating-linear-gradient(90deg,#ffffff06 0 2px,transparent 2px 4px),#091525ab;box-shadow:inset 0 -1px #fff5}\n.teamScore{display:grid;line-height:1;text-align:center;gap:.36em;padding-top:.12em;font-family:oswald,sans-serif}\n.teamScore.tt{border-left:1px solid #fff4}\n.teamScore strong{font-size:1.3em}\n.teamScore span{font-size:.77em;font-weight:700}\n.teamScore span:before{content:'';display:inline-block;width:.58em;height:.85em;margin-right:.17em;background:radial-gradient(circle at center 23%,currentColor 0 24%,transparent 26%),linear-gradient(to bottom,transparent 47%,currentColor 48%);border-radius:50% 50% 12% 12%}\n.squad{display:flex;gap:.17em;justify-self:start}\n#ctRoster{justify-self:end}\n.pawn{position:relative;width:var(--face);height:var(--face)}\n.pawn .face{position:absolute;inset:0;overflow:hidden;border:.14em solid var(--edge);background:linear-gradient(130deg,#dec286c9,#533e19ed);box-shadow:inset 0 0 .45em #0005,0 .07em .23em #10192766}\n#ctRoster .face{background:linear-gradient(135deg,#42829edb,#0d2638ea)}\n.face img{position:absolute;top:0;width:235%;left:50%;transform:translateX(-45%);height:auto}\n#tRoster .face img{transform:translateX(-55%) scaleX(-1)}\n.pawn.self .face{border-color:white}\n.pawn.self:after{content:'';position:absolute;top:calc(100% + .33em);left:39%;border:.34em solid transparent;border-top-color:white;filter:drop-shadow(0 1px 1px #000b)}\n.pawn .hp{position:absolute;top:calc(100% + .09em);left:3%;width:94%;height:.18em;min-height:1px;background:white;box-shadow:0 1px 2px #17202f99;transform-origin:left}\n.pawn.fallen{opacity:.22;filter:grayscale(.85)}\n#battle[data-team=tt] #ctRoster .hp,#battle[data-team=ct] #tRoster .hp{display:none}\n#objective{position:absolute;top:calc(100% - .36em);padding:.32em 1.25em;left:50%;transform:translateX(-50%);color:white;background:linear-gradient(90deg,transparent,#1119238c 22% 78%,transparent);font-size:.92em;white-space:nowrap;font-weight:600;letter-spacing:.015em}\n#objective:empty,#reload:empty,.gunMode:empty{display:none}\n#battle #notice,#battle #reload{left:50%;text-align:center;transform:translate(-50%,-50%);color:white;max-width:52vw}\n#battle #notice{top:71%;background:linear-gradient(90deg,#19202a52,#191f26ad,#19202a52);border-inline:.18em solid var(--team);padding:.55em 1.6em;min-width:16vw;font-weight:600}\n#battle #reload{top:59%;font-weight:700}\n#battle #moneyHUD{left:3vw;bottom:var(--foot);color:var(--team);font:700 calc(var(--u)*1.87)/1.35 oswald,sans-serif}\n#battle.online #moneyHUD{bottom:auto;left:1.4vw;top:min(28vh,24vw);font:700 var(--u) golos,sans-serif;padding:.4em .8em;border-left:2px solid currentColor;background:#0f1727a1}\n/* The lower edge stays transparent in the middle of the view. */\n#battle #vitals{inset:auto 0 0;color:var(--team);display:flex;justify-content:center;align-items:center;padding:6vh 0 var(--foot);background:linear-gradient(transparent,#0b101742);z-index:0}\n#vitals:before{content:'';position:absolute;height:1px;width:var(--span);background:linear-gradient(90deg,transparent,currentColor 30%,currentColor 70%,transparent);opacity:.69}\n#teamBadge{width:3.27em;height:3.27em;position:relative;border:.105em solid;border-radius:50%;padding:.28em;color:var(--team);background:#253246ab;box-shadow:0 0 1.2em #111b2638,inset 0 0 .8em #fff2}\n#teamBadge svg{display:block;width:100%;filter:drop-shadow(0 1px 2px #0006)}\n#health,#ammo{position:absolute;display:flex;gap:.48em;align-items:center;font:700 2.04em/1 oswald,sans-serif}\n#health{right:calc(50% + var(--span)/2 - .88em)}\n#health div,#ammo strong{position:relative;display:block;text-align:center;min-width:1.67em;padding-bottom:.17em}\n#health div:after,#health b,#ammo strong:after{content:'';position:absolute;bottom:0;left:0;right:0;height:.11em;background:currentColor}\n#health b{height:.15em;transform-origin:left}\n#health div:after{opacity:.26}\n#health i svg{display:block;width:1em}\n#health i:empty{display:none}\n#ammo{left:calc(50% + var(--span)/2 - .88em)}\n#ammo span{font-size:.69em;display:flex;gap:.22em;align-items:center}\n#ammo span svg{width:.83em}\n#ammo em{font-style:normal}\n#ammo.danger strong,#health.danger{color:#ff735c}\n#battle #weaponRack{right:1.55vw;bottom:9.1vh;display:flex;flex-direction:column;align-items:flex-end;gap:.6em}\n.gunSlot{position:relative;color:#fff;opacity:.72;display:flex;flex-direction:column;align-items:flex-end;padding-right:1em;filter:drop-shadow(0 1px 2px #101217ac)}\n.gunSlot small{position:absolute;right:0;top:.2em;font:700 .88em oswald,sans-serif}\n.gunMask{display:inline-block;flex:none;width:7.8em;height:3.3em;mask: center / contain no-repeat;-webkit-mask:center / contain no-repeat;background-color:currentColor;transform:rotate(-5deg)}\n.gunMask.sidearm{width:6.2em;height:2.7em;margin-right:-.37em}\n.gunMask.blade{transform:rotate(-22deg);width:6.2em;height:2.45em;margin-right:-.25em}\n.gunSlot.active{color:var(--team);opacity:1}\n.gunSlot:not(.active) span{display:none}\n.gunSlot span{font-size:.94em;color:#fff;font-weight:600;max-width:30vw;text-align:right}\n.gunSlot .gunMode{color:var(--team);font-size:.81em}\n#battle #feed{right:.68vw;top:calc(4.15em + var(--st,0px));display:flex;flex-direction:column;align-items:flex-end;gap:.21em}\n.killFeed .frag{display:flex;align-items:center;gap:.35em;justify-content:flex-end;white-space:nowrap;background:#131e2cd1;color:#fff;padding:.08em .7em;border:.13em solid transparent;border-radius:.22em;font-weight:750;line-height:1.23;animation:fragFade 5.4s both;box-shadow:0 1px 2px #0001}\n.killFeed .mine{border-color:#ff4238;background:#101b27ed}\n.killFeed .loss{background:#491d23e8}\n.killFeed .ct{color:#84bafe}\n.killFeed .tt{color:#ffcc58}\n.killFeed small{font:400 1em oswald,sans-serif}\n.killFeed .frag span{max-width:14vw;overflow:hidden;text-overflow:ellipsis}\n.killFeed .gunMask{width:4.55em;height:1.91em;transform:scaleX(-1) rotate(-5deg);margin:0 -.19em}\n.killFeed .gunMask.sidearm{width:3.2em}\n.killFeed .gunMask.blade{width:3.6em;transform:scaleX(-1) rotate(-22deg)}\n.hitKind{width:1.52em;height:1.52em;display:flex;flex:none;margin-inline:-.12em}\n.hitKind.air{margin-right:-.42em}\n.hitKind svg{width:100%}\n@keyframes fragFade{0%{opacity:.92;transform:translateY(-.17em)}3%,76%{opacity:1;transform:none}100%{opacity:0}}\n@media(max-aspect-ratio:3/2){\n #battle{--face:2.43em;--span:34vw}\n #battle #feed{top:calc(var(--st,0px) + 7.6em)}\n}\n#battle[data-info]{--u:clamp(9.5px,min(1.32vw,2.52dvh),19px);--face:min(2.5em,4.52vw);--foot:calc(var(--sb) + 1.35dvh);--span:23vw}\n#battle[data-info] .hudtop{width:32vw;top:calc(var(--st) + .46em);grid-template-columns:minmax(0,1fr) var(--mid) minmax(0,1fr)}\n#battle[data-info] .squad{max-width:100%}\n#battle[data-info] .pawn{height:auto;aspect-ratio:1;min-width:0}\n#battle[data-info] #objective{font-size:1.04em}\n#battle[data-info] #feed,#phoneControls.edit [data-pad=feed]{display:flex;flex-direction:column;justify-content:flex-start;align-items:flex-start;gap:.18em;transform:translate(-50%,-50%);right:auto;z-index:6;opacity:var(--vis);pointer-events:none}\n#battle[data-info] .killFeed .frag,#phoneControls.edit .killFeed .frag{padding:0 .34em;line-height:1.13;gap:.21em;max-width:100%;height:2.06em;min-height:0;flex-shrink:0}\n#battle[data-info] .killFeed .frag span,#phoneControls.edit .killFeed .frag span{max-width:none;min-width:0}\n#battle[data-info] .killFeed .combo span,#phoneControls.edit .killFeed .combo span{font-size:.92em}\n#battle[data-info] .killFeed .mine span:first-child,#phoneControls.edit .killFeed .mine span:first-child{flex-shrink:0}\n#battle[data-info] .killFeed .gunMask,#phoneControls.edit .killFeed .gunMask{width:3.98em;height:1.76em;margin:0 -.15em}\n#battle[data-info] .killFeed .sidearm,#phoneControls.edit .killFeed .sidearm{width:2.9em}\n#battle[data-info] .killFeed .hitKind,#phoneControls.edit .killFeed .hitKind{width:1.4em;height:1.4em}\n#battle[data-info] #notice{font-size:calc(var(--u)*1.09);top:76%;max-width:33vw;padding:.38em .6em}\n#battle[data-info] #moneyHUD{left:calc(var(--sl) + 3vw);bottom:var(--foot);font-size:calc(var(--u)*1.55)}\n#battle[data-info].online #moneyHUD{left:calc(var(--sl) + 2.4vw);top:auto;bottom:var(--foot);font-size:var(--u);padding:.32em .45em}\n#battle[data-info] #weaponRack{right:50%;transform:translateX(50%);bottom:calc(var(--sb) + 11.6dvh);max-width:36vw}\n#battle[data-info] .gunSlot{display:none}\n#battle[data-info] .gunSlot.active{display:flex;flex-direction:row;padding:0;gap:.45em;align-items:baseline}\n#battle[data-info] .gunSlot :is(.gunMask,small){display:none}\n#battle[data-info] .gunSlot span{font-size:1em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n#battle[data-info] .gunSlot .gunMode{font-size:.9em}\n#phoneControls [data-pad] .gunMask{height:94%;width:100%;pointer-events:none;margin:0}\n#battle #phoneControls [data-pad].equipped{color:var(--team);box-shadow:inset 0 -3px var(--team)}\n#battle #phoneControls [data-pad=aim].equipped{box-shadow:inset 0 0 0 2px var(--team)}\n#battle[data-info]:not([data-info=\"0\"]) :is(.hudtop,#moneyHUD,#notice,#vitals,#weaponRack),#battle[data-info=\"2\"] #feed{display:none}\n@media(max-height:360px){\n #battle[data-info] #teamBadge{width:2.8em;height:2.8em}\n #battle[data-info] #weaponRack{bottom:calc(var(--sb) + 12.5dvh)}\n}\n";document.head.append(style)
// No account or game progress is transmitted. Only rendezvous uses PeerServer.
// BroadcastChannel also supports two windows on the same origin, including offline.
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
function roomKey(n=8){
 return Array.from(crypto.getRandomValues(new Uint8Array(n)),x=>alphabet[x&31]).join('')
}
function cleanKey(text){return text.toUpperCase().replace(/[\s-]/g,'')}
function validKey(s){return /^[A-HJ-NP-Z2-9]{8}$/.test(s)}
class DuoLink {
 constructor(host,code,receive,status,lost){
  this.host=host;this.code=code;this.receive=receive;this.status=status;this.lost=lost
  this.uid=roomKey(16);this.id='cs3-duo-1-'+code
  this.away=document.hidden;this.remoteAway=false
  this.last=Date.now()
  this.timer=setInterval(()=>this.pulse(),2000)
 }
 start(){
  if(window.BroadcastChannel){
   this.channel=new BroadcastChannel(this.id)
   this.channel.onmessage=({data:m})=>{
    if(!m||m.from===this.uid||m.to&&m.to!==this.uid||this.closed)return
    if(this.host&&m.ask){
     this.local({offer:true,busy:!!this.sendRaw},m.from)
    }else if(!this.host&&m.offer&&!this.sendRaw){
     if(m.busy)return this.fail('В лобби уже два игрока.')
     this.local({accept:true},m.from)
    }else if(this.host&&m.accept&&!this.sendRaw){
     this.local({ok:true},m.from);this.here(m.from)
    }else if(!this.host&&m.ok&&!this.sendRaw)this.here(m.from)
    else if(this.localId&&m.from===this.localId)this.input(m.msg)
   }
   if(!this.host)this.local({ask:true})
  }
  this.delay=setTimeout(()=>this.online(),this.host?0:340)
 }
 local(obj,to){this.channel?.postMessage({...obj,from:this.uid,to})}
 here(id){
  this.localId=id
  this.bind(m=>this.local({msg:m},id),'В этом браузере')
  this.peer?.destroy()
 }
 online(){
  if(this.closed||this.sendRaw)return
  if(!window.RTCPeerConnection||!window.Peer)return this.offline()
  try{
   const peer=this.peer=new Peer(this.host?this.id:'cs3-guest-'+this.uid,{secure:true,debug:0})
   peer.on('open',()=>{
    if(this.closed||this.sendRaw)return
    this.status(this.host?'Ожидаем второго игрока':'Связываемся с ведущим…')
    if(!this.host)this.dial()
   })
   peer.on('connection',conn=>{
    if(!this.host||this.closed||conn.label!=='cs3-1'||this.sendRaw){conn.close();return}
    this.wire(conn)
   })
   peer.on('call',call=>call.close())
   peer.on('error',e=>{
    if(this.closed||this.sendRaw)return
    if(e.type==='peer-unavailable'&&!this.host){
     if(++this.attempt<5){this.delay=setTimeout(()=>this.dial(),1600);return}
     this.fail('Лобби не найдено. Проверьте код и попросите ведущего оставить лобби открытым.')
    }else if(e.type==='unavailable-id')this.fail('Этот код занят. Создайте новое лобби.')
    else this.offline()
   })
   peer.on('disconnected',()=>{
    if(!this.closed&&!this.sendRaw&&!peer.destroyed)this.offline()
   })
  }catch{this.offline()}
 }
 offline(){
  if(this.closed||this.sendRaw)return
  this.status('Сервер связи недоступен. Можно открыть две вкладки в одном браузере или соединиться вручную.')
 }
 dial(){
  if(this.closed||this.sendRaw||!this.peer?.open)return
  this.attempt??=0
  this.wire(this.peer.connect(this.id,{label:'cs3-1',reliable:true,serialization:'json'}))
 }
 wire(conn){
  const down=()=>{if(this.socket===conn)this.fail('Соединение прервано. Создайте лобби ещё раз.')}
  conn.on('error',down);conn.on('close',down)
  conn.on('data',msg=>{if(this.socket===conn)this.input(msg)})
  conn.on('open',()=>{
   if(this.closed||this.sendRaw){conn.close();return}
   this.socket=conn
   this.bind(m=>conn.send(m),'Интернет')
   // The data channel survives disconnection from the signaling service.
   this.peer.disconnect()
  })
 }
 bind(send,route){
  this.sendRaw=send;this.last=Date.now();this.route=route
  if(!this.host)this.send({t:'hello',v:1,confirm:true})
  if(this.away)this.send({t:'presence',away:true})
 }
 setAway(away){
  if(this.closed||this.away===away)return
  this.away=away
  // Give queued messages a chance to arrive before the first post-sleep ping.
  this.last=Date.now()
  this.send({t:'presence',away})
 }
 input(m){
  if(this.closed||!m||typeof m.t!=='string')return
  this.last=Date.now()
  if(m.t==='ping'){this.send({t:'pong',at:m.at});return}
  if(m.t==='pong'){this.ping=clamp(Date.now()-m.at,0,9999)|0;return}
  if(m.t==='bye')return this.fail('Второй игрок вышел из лобби.')
  if(m.t==='presence'&&typeof m.away==='boolean')this.remoteAway=m.away
  this.receive(m)
 }
 pulse(){
  const elapsed=Date.now()-this.last
  if(this.sendRaw){
   // Background tabs can suspend timers. A real leave/closed channel is
   // handled by bye, onclose or onerror, independently of this watchdog.
   if(elapsed>35000&&!this.away&&!this.remoteAway&&!document.hidden)return this.fail('Игрок не отвечает. Проверьте связь и создайте лобби заново.')
   this.send({t:'ping',at:Date.now()})
  }else if(!this.host&&elapsed>26000&&!this.pc)this.fail('Не удалось подключиться. Проверьте код или попробуйте ручное соединение.')
  else if(this.host&&elapsed>12000&&!this.peer?.open&&!this.pc)this.offline()
 }
 send(m){
  if(!this.sendRaw||this.closed)return
  if(m.t==='frame'||m.t==='move'){
   if((this.socket?.dataChannel||this.dc)?.bufferedAmount>32000)return
   if(this.remoteAway&&Date.now()-this.last>4500){
    if(Date.now()<(this.nextIdlePacket||0))return
    this.nextIdlePacket=Date.now()+1000
   }
  }
  try{this.sendRaw(m)}catch{this.fail('Потеряно соединение с игроком.')}
 }
 fail(message){
  if(this.closed)return
  this.close(false);this.lost(message)
 }
 close(tell=true){
  if(this.closed)return
  if(tell&&this.sendRaw)try{this.sendRaw({t:'bye'})}catch{}
  this.closed=true
  clearInterval(this.timer);clearTimeout(this.delay)
  this.channel?.close()
  this.peer?.destroy();this.pc?.close()
 }
 // For networks that block the broker. ICE candidates need to be exchanged only once.
 async manual(signal=''){
  if(this.sendRaw||this.closed||!window.RTCPeerConnection)throw Error('rtc')
  const parse=kind=>{
   if(signal.length>60000||!signal.startsWith('CS3.'))throw Error('invalid')
   const s=JSON.parse(atob(signal.slice(4)))
   if(s.type!==kind||typeof s.sdp!=='string'||!s.sdp.includes('m=application ')||/m=(audio|video) /.test(s.sdp))throw Error('invalid')
   return {type:kind,sdp:s.sdp}
  }
  if(this.host&&signal){await this.pc.setRemoteDescription(parse('answer'));return ''}
  const offer=this.host?null:parse('offer')
  this.pc?.close()
  const pc=this.pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]})
  const hook=dc=>{
   dc.onmessage=({data})=>{
    if(this.dc!==dc||typeof data!=='string'||data.length>16000)return
    let m
    try{m=JSON.parse(data)}catch{return}
    this.input(m)
   }
   dc.onopen=()=>{
    if(this.closed||this.sendRaw){dc.close();return}
    this.dc=dc
    this.bind(m=>dc.send(JSON.stringify(m)),'Напрямую')
    this.peer?.destroy()
   }
   dc.onclose=()=>{if(this.dc===dc)this.fail('Прямое соединение закрыто.')}
  }
  if(this.host)hook(pc.createDataChannel('duo'))
  else{
   pc.ondatachannel=e=>hook(e.channel)
   await pc.setRemoteDescription(offer)
  }
  await pc.setLocalDescription(this.host?await pc.createOffer():await pc.createAnswer())
  if(pc.iceGatheringState!=='complete')await new Promise(resolve=>{
   const done=()=>{clearTimeout(timer);pc.onicegatheringstatechange=null;resolve()}
   const timer=setTimeout(done,5200)
   pc.onicegatheringstatechange=()=>{if(pc.iceGatheringState==='complete')done()}
  })
  if(pc!==this.pc||this.closed)return ''
  return 'CS3.'+btoa(JSON.stringify(pc.localDescription))
 }
}

// Distinct, reachable starts on each diagonal of the existing map.
function diagonalStarts(g,diagonal){
 const nav=g.street,edge=groundW-1.6
 const candidates=sign=>{
  const zSign=diagonal?sign:-sign,all=[]
  for(let i=0;i<nav.open.length;i++)if(nav.open[i]){
   const x=nav.X(i),z=nav.Z(i)
   if(x*sign<edge*.5||z*zSign<edge*.5||collide(x,z,.64))continue
   const score=(x-sign*edge)**2+(z-zSign*edge)**2
   all.push({x,z,score})
  }
  all.sort((a,b)=>a.score-b.score)
  return all.slice(0,120)
 }
 const a=candidates(-1),b=candidates(1)
 let best=Infinity,pair
 for(const x of a)for(const y of b){
  if(x.score+y.score>=best)break
  // Prefer a wall between the players, even if it costs a few metres.
  const penalty=sight(x.x,x.z,1.63,{...y,y:1.63})?10000:0
  if(x.score+y.score+penalty>=best)continue
  best=x.score+y.score+penalty;pair=[x,y]
 }
 if(!pair)throw Error('Missing diagonal start')
 return pair.map((p,i)=>{
  const goal=pair[1-i],heading=compass(p,goal)
  let yaw=heading,score=-Infinity
  for(let j=-8;j<=8;j++){
   const h=heading+j*.15
   const distance=firstWall({...p,y:1.55},v3(Math.sin(h),0,-Math.cos(h)))
   const grade=Math.min(distance,9)-Math.abs(j)*.73
   if(grade>score){score=grade;yaw=h}
  }
  return {x:p.x,z:p.z,yaw}
 })
}
function rigForPeer(g,ally=false){
 const model=g.spare.pop()||createBot()
 const b={...model,rig:model,x:0,z:0,y:1.58,height:0,crouch:0,yaw:0,pitch:0,hp:100,life:0,stamp:0,step:0,showHp:0,flashTime:0,visible:false}
 b.root.rotation.set(0,0,0);b.root.visible=false;b.flash.visible=false;b.sh.visible=true
 if(ally){
  const badge=group(b.body,0,1.34,-.24)
  for(const s of [-1,1])beam(badge,0x55ffe0,[0,0,0],[.13*s,.09,0],.024,litMat)
 }
 g.scene.add(b.root)
 return b
}
function animatePeer(g,b,dt,isPlayer){
 if(b.hp<=0){b.root.visible=false;return}
 const first=!b.root.visible
 const x=b.x,z=b.z,root=b.root,ease=first?1:1-Math.exp(-dt*29)
 if(first){root.position.set(x,0,z);root.visible=true}
 b.x=mix(root.position.x,x,ease);b.z=mix(root.position.z,z,ease)
 const pace=Math.hypot(b.x-root.position.x,b.z-root.position.z),angle=(isPlayer?Math.PI-b.yaw:b.yaw)-root.rotation.y
 root.rotation.y+=Math.atan2(Math.sin(angle),Math.cos(angle))*ease
 const prev=b.step
 b.step+=pace*PI/1.26
 if(pace>.1*dt&&Math.floor(prev/PI+.5)!==Math.floor(b.step/PI+.5))botFoot(g,b)
 b.flashTime-=dt;b.flash.visible=b.flashTime>0;b.showHp-=dt
 poseOperator(g,b,pace,dt)
 if(isPlayer){
  root.position.y=b.height
  root.scale.y=1-b.crouch*.31
  b.body.rotation.x-=b.pitch*.42;b.head.rotation.x-=b.pitch*.28
  b.sh.visible=b.height<.3
 }
 b.x=x;b.z=z
}
const round3=n=>Math.round(n*1000)/1000
const posePacket=p=>[p.x,p.z,p.height,p.crouch,p.yaw,p.pitch,p.life].map(round3)
const isVector=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(Number.isFinite)
function validPose(p){
 return isVector(p,7)&&Math.max(Math.abs(p[0]),Math.abs(p[1]))<=groundW&&p[2]>=0&&p[2]<=6&&p[3]>=0&&p[3]<=1&&Math.abs(p[4])<1e6&&Math.abs(p[5])<1.6
}
function applyPose(p,a){
 ;[p.x,p.z,p.height,p.crouch,p.yaw,p.pitch,p.life]=a
 p.y=1.58+p.height-.56*p.crouch
}
class DuoMatch{
 constructor(room,settings,id){
  this.room=room;this.id=id;this.host=room.host;this.side=this.host?0:1
  this.duel=settings.kind===3;this.mission=this.duel?0:settings.kind
  this.map=settings.map;this.diff=settings.diff
  this.stage='loading';this.round=0;this.score=[0,0];this.frags=[0,0]
  this.localPaused=false;this.remotePaused=false;this.nextPacket=0
  this.peerGear=room.peerGear
  this.hostTeam=this.host?data.side:Number(room.hostTeam===1)
  this.peerOperator=[0,1,2].includes(room.peerOperator)?room.peerOperator:0
  this.config=settings
 }
 send(t,msg={}){
  this.room.link.send({...msg,t,id:this.id,r:this.round})
 }
 leave(){closeRoom()}
 bind(g){
  this.g=g
  g.street=buildStreetGrid(g)
  this.other=rigForPeer(g,!this.duel)
  this.people=this.host?[g.p,this.other]:[this.other,g.p]
  if(this.duel)this.corners=[diagonalStarts(g,false),diagonalStarts(g,true)]
  else{
   const a=clearSpawn(-1.6,groundW-5.5),b=clearSpawn(1.6,groundW-5.5,[a])
   this.coopStarts=[{...a,yaw:0},{...b,yaw:0}]
   g.total=[10,16,24][this.diff]
  }
  g.p.life=0
  this.ready=true
  notifyGame('Загрузка второго игрока…',60)
  this.send('loaded')
  this.tryStart()
 }
 tryStart(){
  if(this.host&&this.ready&&this.peerLoaded&&this.stage==='loading')this.startRound(1)
 }
 startRound(round){
  const g=this.g
  this.round=round;this.stage='count';this.wait=3;this.nextPacket=0;this.remoteShot=0
  this.lastMotion=performance.now();this.allowance=1.5
  const corners=this.duel?this.corners[((round-1)>>1)%2]:this.coopStarts
  this.starts=this.duel&&round%2===0?[corners[1],corners[0]]:corners
  this.people.forEach((p,i)=>this.place(p,this.starts[i],round))
  this.other.root.visible=false
  $('#feed').replaceChildren()
  g.airborne=false;g.time=0;g.slot=0;g.previous=1;g.hits=0;g.shots=0;g.kills=0;g.headKills=0
  g.weapons.forEach(w=>{w.ammo=w.item.mag;w.readyAt=w.cycleUntil=0;w.mesh.visible=w===g.weapons[0]})
  for(const fx of [...g.fx,...g.marks])fx.visible=false
  if(this.host){
   if(!this.duel)for(let i=0;i<2+this.diff;i++)spawnBot(true)
   this.send('round',{score:this.score,starts:this.starts.map(p=>[p.x,p.z,p.yaw])})
  }
  this.banner()
 }
 place(p,pos,life){
  Object.assign(p,{...pos,y:1.58,height:0,crouch:0,pitch:0,hp:100,life,revive:0,vx:0,vz:0,vy:0,queue:0,impact:0})
  if(p!==this.g.p){p.root.visible=false;this.lastMotion=performance.now();return}
  const g=this.g
  Object.assign(g,{cool:0,swap:.18,loading:0,inspect:0,inspectNext:false,knifeDraw:0,lowerGun:null,knifeBlend:null,lookBlend:null,twist:0,scopeLevel:0,ads:0,hit:0,damage:0,recoil:0,kick:0,rise:0,drift:0,flashTime:0,pending:0,slash:0,bob:0,speed:0,lastShot:-2})
  g.cam.position.set(p.x,p.y,p.z);g.cam.rotation.set(0,-p.yaw,0,'YXZ')
  g.cam.fov=71;g.cam.updateProjectionMatrix();g.cam.updateMatrixWorld()
  g.hands.visible=true
  resetKeys()
 }
 remaining(){return Math.max(0,(this.duel?120:ops[this.mission].time)-this.g.time)}
 banner(){
  const g=this.g
  const status=this.duel?'Дуэль   ·   Раунд '+this.round+'/8':
    this.mission===0?'Зачистка   ·   '+g.kills+' / '+g.total:this.mission===1?'Захват   ·   '+(g.point?'B':'A')+'   ·   '+Math.floor(g.cap*100/(3+g.diff))+'%':'Оборона   ·   Волна '+g.wave+' / 3'
  if($('#objective').textContent!==status)$('#objective').textContent=status
  if(this.stage==='count')notifyGame('Старт через '+Math.max(1,Math.ceil(this.wait)),.2)
  if(this.stage==='break')notifyGame((this.winner===-1?'Ничья':this.winner===this.side?'Раунд выигран':'Раунд проигран')+'   ·   '+this.score[this.side]+' ∶ '+this.score[1-this.side],.5)
  if(this.stage==='live'&&g.p.hp<=0)notifyGame('Возвращение через '+Math.max(1,Math.ceil(g.p.revive))+' с',.3)
 }
 hud(q,cx,cy,s,caption){
  if(!this.g||this.stage==='loading')return
  const other=this.other,g=this.g
  if(!this.duel&&other.hp>0&&g.p.hp>0&&sight(g.p.x,g.p.z,g.p.y,other)){
   const v=v3(other.x,other.y+.63,other.z).project(g.cam)
   if(v.z<1&&v.z>0&&Math.abs(v.x)<1&&Math.abs(v.y)<1){
    const x=(1+v.x)*cx,y=(1-v.y)*cy
    q.fillStyle='#061d24d6';q.fillRect(x-53*s,y-11*s,106*s,22*s)
    caption('Союзник '+other.hp,x,y,13,'#6cffe1')
   }
  }
  const badge=$('#moneyHUD')
  badge.hidden=this.duel&&!this.remotePaused
  if(!badge.hidden){
   const txt=this.remotePaused?(this.duel?'Соперник':'Напарник')+'  ·  Пауза':
    other.hp>0?'Напарник  '+other.hp+' HP':'Напарник  '+Math.ceil(other.revive)+' с'
   if(badge.textContent!==txt)badge.textContent=txt
  }
 }
 spawn(b){
  const g=this.g
  if(this.people.every(p=>Math.hypot(p.x-b.x,p.z-b.z)>7))return
  for(let i=0;i<90;i++){
   const candidate=g.street.point(g.street.nearest(rnd(-groundW,groundW),rnd(-groundW,groundW)))
   if(this.people.some(p=>Math.hypot(p.x-candidate.x,p.z-candidate.z)<10))continue
   Object.assign(b,candidate);b.root.position.set(b.x,0,b.z);break
  }
 }
 atPoint(x,z){return this.people.some(p=>p.hp>0&&Math.hypot(p.x-x,p.z-z)<=2.84)}
 heal(){for(const p of this.people)if(p.hp>0)p.hp=Math.min(100,p.hp+35)}
 target(b){
  let best=Infinity,chosen=this.g.p
  for(const p of this.people)if(p.hp>0){
   const cost=Math.hypot(b.x-p.x,b.z-p.z)+(sight(b.x,b.z,1.5,p)?0:20)-(b.prey===p?1.75:0)
   if(cost<best){best=cost;chosen=p}
  }
  return chosen
 }
 hurt(victim,amount,source){
  if(!this.host||this.stage!=='live'||victim.hp<=0)return
  victim.hp=Math.max(0,victim.hp-Math.max(1,Math.round(amount)))
  const bearing=Math.atan2(source.x-victim.x,victim.z-source.z)
  if(victim===this.g.p)this.damage(bearing)
  else this.send('damage',{bearing,hp:victim.hp})
  if(victim.hp)return
  if(this.duel){this.roundOver(victim===this.g.p?1:0);return}
  const loss={victim:this.people.indexOf(victim),bot:source.uid}
  matchHUD.frag(this.g,loss);this.send('botFrag',loss)
  victim.revive=8
  if(this.people.every(p=>p.hp===0))this.finish(false,'Оба игрока выбыли.')
 }
 damage(angle){this.g.damage=.57;this.g.damageAngle=angle;sfx('hurt')}
 revive(dt){
  for(const [i,p] of this.people.entries())if(!p.hp&&(p.revive-=dt)<=0){
   const buddy=this.people[1-i],nav=this.g.street
   let spot=this.starts[i]
   for(let j=0;j<20;j++){
    const a=buddy.yaw+j*2.4,x=buddy.x-Math.sin(a)*2.8,z=buddy.z+Math.cos(a)*2.8
    if(!nav.open[nav.index(x,z)]||collide(x,z,.62)||this.g.bots.some(b=>Math.hypot(b.x-x,b.z-z)<3.5))continue
    spot={x,z,yaw:buddy.yaw};break
   }
   this.place(p,spot,p.life+1)
   if(i)this.send('revive',{pose:posePacket(p)})
  }
 }
 // The host computes intersections, health, time, objectives and results for both players.
 shot(dir){
  if(this.localPaused||this.stage!=='live'||this.g.p.hp<=0)return
  const g=this.g
  if(this.host)this.trace(0,g.slot,dir)
  else this.send('shot',{slot:g.slot,dir:dir.toArray(),p:posePacket(g.p)})
 }
 trace(side,slot,dir){
  const g=this.g,p=this.people[side],knife=slot===2
  if(p.hp<=0||this.stage!=='live')return
  const item=side===0?g.weapons[slot].item:items[this.peerGear[slot]]
  const o=v3(p.x,p.y,p.z)
  const actors=this.duel?[this.people[1-side]]:g.bots
  const {distance,target,head,through}=traceShot(o,dir,knife,actors,130)
  const hit=o.clone().addScaledVector(dir,Math.max(0,distance-.014))
  const damage=knife?85:item.dmg*(head?(item.gun==='m4'?3.45:4):1)*Math.pow(handling[gunIndex(item.id)].falloff,Math.max(0,distance-5)/10)*(through?.55:1)
  const frag=!!target&&target.hp<=Math.round(damage)
  const packet={side,end:hit.toArray(),hit:!!target,frag,head,knife,slot}
  if(frag){
   // A stationary player on a climbable box isn't airborne.
   packet.air=side===0?g.airborne:p.height>.001&&!g.blockers.some(a=>a.climb&&Math.abs(p.height-a.h)<.001&&p.x>a.x0-.34&&p.x<a.x1+.34&&p.z>a.z0-.34&&p.z<a.z1+.34)
   packet.through=through
   if(!this.duel)packet.bot=target.uid
  }
  this.impact(packet);this.send('impact',packet)
  if(!target)return
  if(this.duel){this.hurt(target,damage,p);return}
  target.showHp=1.35;target.hp-=Math.round(damage)
  if(target.hp>0)return
  g.kills++;this.frags[side]++;g.bots.splice(g.bots.indexOf(target),1)
  g.fallen.push({b:target,t:.39});target.flash.visible=target.cast.visible=target.sh.visible=false
  p.hp=Math.min(100,p.hp+[13,7,3][g.diff])
  g.spawnDelay=g.mission===1?[3.5,2.6,1.9][g.diff]:1.21
 }
 impact(m){
  const g=this.g,p=this.people[m.side],hit=v3(...m.end)
  if(m.side!==this.side){
   p.flashTime=m.knife?0:.09
   sfx(m.knife?'hit':'bot',clamp(7/Math.max(1,Math.hypot(p.x-g.p.x,p.z-g.p.z)),.12,.8))
  }else if(m.hit){
   g.hit=.19;g.head=m.head;g.frag=m.frag;g.hits++;sfx(m.frag?'frag':'hit')
  }
  if(m.frag)matchHUD.frag(g,m)
  if(!m.knife){
   const from=v3(p.x,p.y-.15,p.z)
   beamFx(from.lerp(hit,Math.min(.5,.8/Math.max(1,from.distanceTo(hit)))),hit,0xffd782)
  }
  burst(hit.x,hit.y,hit.z,m.hit?0x70b6cc:0xf5b64a,4)
 }
 roundOver(winner){
  if(this.stage!=='live'||!this.host)return
  if(winner>=0)this.score[winner]++
  this.stage='break';this.wait=3;this.winner=winner
  this.send('break',{winner,score:this.score})
  resetKeys();this.banner()
 }
 finish(win,reason){
  if(!this.host||this.stage==='done')return
  const winner=this.duel?(this.score[0]===this.score[1]?-1:this.score[0]>this.score[1]?0:1):(win?2:-2)
  const report={winner,reason,points:this.duel?this.score:this.frags}
  this.send('finish',report);this.done(report)
 }
 done(report){
  this.dispose();this.room.match=null
  this.room.link.setAway(document.hidden)
  const [a,b]=report.points,title=report.winner===-1?'Ничья':report.winner===this.side||report.winner===2?'Победа':'Поражение'
  this.room.result=title+'  ·  '+(this.duel?'Счёт '+(this.host?a:b)+' ∶ '+(this.host?b:a):'Устранено '+(a+b)+'  ·  Ваших '+(this.host?a:b))
  this.room.ready=false
  showRoomAfterGame()
 }
 dispose(){
  this.stage='done'
  clearInterval(this.idleTimer)
  clearTimeout(this.loadTimer)
 }
 pause(on,remote=false){
  if(this.stage==='done')return
  const now=performance.now()
  if(remote){
   if(this.remotePaused===on)return
   this.remotePaused=on
   this.lastMotion=this.idleAt=now
   this.allowance=1.5
   if(this.localPaused)this.pauseInfo()
   return
  }
  if(!this.ready||this.localPaused===on||(!on&&document.hidden))return
  this.localPaused=on
  const g=this.g,p=g.p
  if(on){
   tickProfile(g,true)
   mode='duoPause';release()
   p.queue=p.vx=p.vz=p.vy=g.speed=0
   // Settle a jump on the ground or the crate under the player.
   p.height=g.blockers.reduce((h,b)=>b.climb&&b.h<=p.height+.01&&p.x>b.x0-.34&&p.x<b.x1+.34&&p.z>b.z0-.34&&p.z<b.z1+.34?Math.max(h,b.h):h,0)
   p.y=1.58+p.height-.56*p.crouch
   if(this.stage==='live'&&p.hp>0)this.packet()
   if(this.stage==='done')return
   showDuoPause(this);this.pauseInfo()
   this.idleAt=now
   if(this.host)this.idleTimer=setInterval(()=>this.idleTick(),40)
  }else{
   clearInterval(this.idleTimer)
   hideParty();mode='game';resetKeys();capture()
   g.activeSince=lastTime=now;this.nextPacket=0
   frame=requestAnimationFrame(runFrame)
  }
  this.room.link.setAway(on)
  this.send('pause',{on})
 }
 pauseInfo(){
  const el=$('#duoPauseInfo')
  if(!el)return
  const status=this.remotePaused?'Оба на паузе. Таймер остановлен.':'Матч продолжается. Ваш персонаж стоит на месте и может получать урон.'
  if(el.textContent!==status)el.textContent=status
  const stats=$('#duoPauseStats')
  const text=places[this.map]+'   ·   '+(this.duel?'Раунд '+this.round+'/8':labels[this.mission])+'   ·   '+tm(Math.ceil(this.remaining()))+'   ·   '+this.g.p.hp+' HP'
  if(stats.textContent!==text)stats.textContent=text
 }
 // The host still owns time, bots and scoring. No RAF or rendering is needed
 // while the menu is up. Peer input also drives this clock in throttled tabs.
 idleTick(){
  if(!this.localPaused||!this.host||this.remotePaused||this.stage==='done'||this.g!==game)return
  const now=performance.now(),dt=(now-this.idleAt)/1000
  if(dt<.024)return
  this.idleAt=now
  this.update(Math.min(dt,1.25),now)
 }
 remoteMove(p){
  if(!validPose(p)||!this.other.hp||p[6]!==this.other.life||this.stage!=='live')return false
  const now=performance.now(),b=this.other,elapsed=clamp((now-this.lastMotion)/1000,0,.7)
  const dist=Math.hypot(p[0]-b.x,p[1]-b.z)
  const allowed=Math.min(6,(this.allowance??1.4)+elapsed*9)
  const block=this.g.blockers.some(a=>!(a.climb&&p[2]>=a.h-.03)&&p[0]>a.x0-.34&&p[0]<a.x1+.34&&p[1]>a.z0-.34&&p[1]<a.z1+.34)
  if(block||dist>allowed){
   this.send('correct',{p:posePacket(b)})
   return false
  }
  this.lastMotion=now;this.allowance=allowed-dist
  applyPose(b,p);return true
 }
 packet(){
  const g=this.g,p=posePacket(g.p)
  if(!this.host){this.send('move',{p});return}
  this.send('frame',{p,time:round3(g.time),wait:round3(this.wait),hp:this.people.map(p=>p.hp),rev:this.people.map(p=>round3(p.revive)),kills:g.kills,point:g.point,cap:round3(g.cap),wave:g.wave,
   bots:g.bots.map(b=>[b.uid,round3(b.x),round3(b.z),round3(b.root.rotation.y),b.hp,Number(b.flash.visible),round3(b.showHp)])})
 }
 sync(m){
  if(!validPose(m.p)||!isVector(m.hp,2)||!isVector(m.rev,2)||!Array.isArray(m.bots)||m.bots.length>8||
     ![m.time,m.wait,m.kills,m.point,m.cap,m.wave].every(Number.isFinite))return
  const g=this.g
  g.time=clamp(m.time,0,500);this.wait=clamp(m.wait,-1,5)
  g.point=clamp(m.point|0,0,1);g.wave=clamp(m.wave|0,1,3);g.cap=clamp(m.cap,0,6);g.kills=m.kills|0
  applyPose(this.other,m.p)
  for(const [i,p] of this.people.entries()){
   p.hp=clamp(m.hp[i]|0,0,100);p.revive=clamp(m.rev[i],0,9)
  }
  const visible=[]
  for(const row of m.bots){
   if(!isVector(row,7))continue
   const [uid,x,z,yaw,hp,flash,showHp]=row
   if(Math.max(Math.abs(x),Math.abs(z))>groundW||hp<1||hp>100)continue
   const b=g.bots.find(b=>b.uid===uid)||rigForPeer(g)
   if(flash&&!b.flashing)sfx('bot',.32)
   Object.assign(b,{uid,x,z,yaw,hp,flashing:flash,showHp,flashTime:flash?.09:b.uid===uid?b.flashTime:-1})
   b.visible=sight(x,z,1.5,g.p)
   visible.push(b)
  }
  for(const b of g.bots)if(!visible.includes(b)){b.root.visible=false;g.spare.push(b.rig)}
  g.bots=visible
 }
 receive(m){
  if(m.id!==this.id||this.stage==='done')return
  if(m.t==='loaded'&&this.host){this.peerLoaded=true;this.tryStart();return}
  if(m.t==='pause'&&typeof m.on==='boolean'){this.pause(m.on,true);return}
  if(!this.ready)return
  if(this.host&&this.localPaused)this.idleTick()
  if(this.stage==='done')return
  if(!this.host&&m.t==='round'&&m.r===this.round+1&&m.r<=8&&isVector(m.score,2)){
   this.score=m.score;this.startRound(m.r);return
  }
  if(m.r!==this.round)return
  if(this.host){
   if(this.stage!=='live'||this.remotePaused)return
   if(m.t==='move')this.remoteMove(m.p)
   if(m.t!=='shot'||!Number.isInteger(m.slot)||m.slot<0||m.slot>2||!isVector(m.dir,3)||!this.remoteMove(m.p))return
   const dir=v3(...m.dir),p=this.other
   if(Math.abs(dir.length()-1)>.01||dir.dot(v3(Math.sin(p.yaw)*Math.cos(p.pitch),Math.sin(p.pitch),-Math.cos(p.yaw)*Math.cos(p.pitch)))<.9)return
   const now=performance.now(),item=items[this.peerGear[m.slot]]
   if(now+36<this.remoteShot)return
   this.remoteShot=Math.max(now-35,this.remoteShot)+(m.slot===2?430:item.burst?54:56000/item.rate)
   this.trace(1,m.slot,dir)
   return
  }
  const g=this.g
  switch(m.t){
   case 'frame':this.sync(m);if(this.localPaused)this.pauseInfo();break
   case 'live':
    if(this.stage==='count'){this.stage='live';resetKeys();notifyGame('В бой!',.65)}
    break
   case 'correct':if(validPose(m.p)&&m.p[6]===g.p.life)applyPose(g.p,m.p);break
   case 'damage':if(Number.isFinite(m.bearing)&&Number.isFinite(m.hp)){this.damage(m.bearing);g.p.hp=clamp(m.hp|0,0,100)}break
   case 'revive':
    if(validPose(m.pose))this.place(g.p,{x:m.pose[0],z:m.pose[1],yaw:m.pose[4]},m.pose[6])
    break
   case 'botFrag':
    if(!this.duel&&[0,1].includes(m.victim)&&Number.isSafeInteger(m.bot)&&m.bot>0)matchHUD.frag(g,{victim:m.victim,bot:m.bot})
    break
   case 'impact':
    if(isVector(m.end,3)&&[0,1].includes(m.side))this.impact(m)
    break
   case 'break':
    if(!isVector(m.score,2)||![-1,0,1].includes(m.winner))return
    this.stage='break';this.wait=3;this.winner=m.winner;this.score=m.score;resetKeys();this.banner()
    break
   case 'finish':
    if(isVector(m.points,2)&&[-2,-1,0,1,2].includes(m.winner))this.done(m)
    break
  }
 }
 update(dt,now){
  const g=this.g
  if(this.stage==='loading'||this.stage==='done'||(this.localPaused&&this.remotePaused))return
  if(this.stage==='count'||this.stage==='break'){
   this.wait-=dt
   if(this.host&&this.wait<=0){
    if(this.stage==='count'){
     this.stage='live';resetKeys();this.send('live');notifyGame('В бой!',.65)
    }else if(this.round===8){this.finish(false,'Дуэль завершена');return}
    else this.startRound(this.round+1)
   }
  }else if(this.stage==='live'){
   const n=Math.ceil(dt/.025),step=dt/n
   for(let j=0;j<n;j++){
    if(this.localPaused)g.time+=step
    else if(g.p.hp>0)playerTick(step)
    else{
     g.time+=step;g.hands.visible=false
     g.cam.position.set(this.other.x,this.other.y,this.other.z)
     g.cam.rotation.set(this.other.pitch,-this.other.yaw,0,'YXZ')
     g.cam.updateMatrixWorld()
    }
    if(this.stage!=='live'||game!==g)break
    if(this.host){
     if(this.duel){
      if(this.remaining()<=0){this.roundOver(-1);break}
     }else{
      this.revive(step);objective(step)
      if(game!==g)return
      botTick(step)
      if(game!==g)return
     }
    }
   }
  }
  if(game!==g)return
  if(this.localPaused)this.pauseInfo()
  else{
   animatePeer(g,this.other,dt,true)
   this.other.root.visible=this.other.hp>0&&(g.p.hp>0||this.duel)
   if(!this.host)for(const b of g.bots)animatePeer(g,b,dt,false)
  }
  if(now>=this.nextPacket){
   this.nextPacket=now+1000/26
   if(this.host||this.stage==='live'&&g.p.hp>0)this.packet()
  }
  this.banner()
 }
}

let room=null
const page=document.createElement('section')
page.id='party';page.hidden=true;page.setAttribute('role','dialog');page.setAttribute('aria-modal','true')
page.setAttribute('aria-label','Играть вдвоём')
document.body.append(page)
const labels=['Зачистка','Захват','Оборона','Дуэль 1 на 1']
const gear=()=>[data.equip,data.pistol,data.knife]
const validGear=a=>Array.isArray(a)&&a.length===3&&a.every((id,i)=>Number.isInteger(id)&&id>=0&&items[id]&&itemCat(id)===[0,3,2][i]&&(i===2||gunIndex(id)>=0))
const validSettings=s=>s&&[s.kind,s.map,s.diff,s.rev].every(Number.isInteger)&&s.kind>=0&&s.kind<=3&&s.map>=0&&s.map<places.length&&s.diff>=0&&s.diff<3&&s.rev>0
const info=txt=>{const el=$('#partyInfo');if(el)el.textContent=txt}
const roomTab=$('#lobby nav [data-tab="play"]')
function updateRoomTab(){
 const r=room?.browsing?room:null
 roomTab.classList.toggle('duoReturn',!!r)
 roomTab.classList.toggle('partnerReady',!!r?.ready)
 roomTab.textContent=r?'Лобби '+(r.joined?'2':'1')+'/2':'Играть'
 if(r)roomTab.title=r.ready?'Игрок готов · Вернуться в лобби':'Вернуться в лобби'
 else roomTab.removeAttribute('title')
}
function browse(name){
 const r=room
 if(!r||r.match||r.pending||r.manual||(!r.host&&!r.joined))return
 r.browsing=true
 if(!r.host&&r.ready){
  r.ready=false
  r.link.send({t:'ready',rev:r.settings.rev,ready:false,gear:gear()})
 }
 if(r.joined)r.link.send({t:'menu',on:true})
 if(room!==r)return
 hideParty();mode='lobby';updateRoomTab();switchTab(name)
}
function returnToRoom(){
 const r=room
 if(!r?.browsing)return false
 r.browsing=false
 stopView();closePanel();switchTab('home');updateRoomTab()
 mode='duoLobby'
 if(r.joined)r.link.send({t:'menu',on:false})
 drawRoom()
 return true
}
function hideParty(){
 page.hidden=true;page.replaceChildren();$('#lobby').inert=false
}
function sheet(title,content,cl='',map=data.map){
 page.style.setProperty('--place','var(--loc'+map+')')
 page.hidden=false;$('#lobby').inert=true
 const pause=mode==='duoPause',inRoom=cl==='duoRoom'
 const links=inRoom?`<div class="duoNav" role="group" aria-label="Открыть без выхода из лобби">
  <button data-party="browse" data-value="armory">${icon('box')} Инвентарь</button>
  <button data-party="browse" data-value="loadout">${icon('gun')} Снаряжение</button>
  <button data-party="browse" data-value="shop">${icon('shop')} Магазин</button>
  <button data-party="browse" data-value="home" aria-label="Свернуть лобби" title="Свернуть лобби">${icon('less')}</button>
 </div>`:''
 const exit=pause?'Закрыть паузу':'Выйти из лобби'
 page.innerHTML=`<div class="duoBox ${cl}"><div class="duoTitle">${inRoom?'':tag('CS3  /  Сетевая игра')}<h2>${title}</h2>${links}<button class="ico" data-party="${pause?'closePause':'leave'}" aria-label="${exit}" title="${exit}">${icon('x')}</button></div>${content}</div>`
}
function menu(message='',code=''){
 mode='duoLobby'
 sheet('Играть вдвоём',`<div class="duoSplit">
  <div class="hostIntro"><span class="label">2 игрока</span><h3>Союзники<br>или соперники</h3>
   <p>Пройдите миссию вдвоём против ботов или сыграйте дуэль на одной из восьми карт.</p>
   <button class="primary" data-party="create">Создать лобби ${icon('go')}</button>
  </div>
  <form id="duoJoin"><label for="partyCode">Код лобби</label>
   <p>Введи 8 символов из приглашения друга.</p>
   <input id="partyCode" autocomplete="off" placeholder="XXXX XXXX" maxlength="24" autocorrect="off" spellcheck="false" autocapitalize="characters" enterkeyhint="go">
   <button class="duoAlt" type="submit">Войти по коду ${icon('arrow')}</button>
   <button type="button" class="duoText" data-party="directJoin">Соединиться вручную</button>
  </form></div>
  <div id="partyInfo" role="status"></div>`,'intro')
 $('#partyCode').value=code
 $('#duoJoin').onsubmit=e=>{
  e.preventDefault()
  const key=cleanKey($('#partyCode').value)
  if(!validKey(key)){info('Нужны 8 латинских букв или цифр из кода лобби.');return}
  connect(false,key)
 }
 info(message||'Играйте с теми, кому доверяете. При прямом соединении участникам может быть виден IP-адрес.')
}
function closeRoom(message=''){
 const r=room;room=null
 r?.match?.dispose();updateRoomTab()
 r?.link.close()
 if(r?.browsing){
  if(tab==='home')drawHome()
  const shortcut=$('.kitFooter [data-tab="play"]')
  if(shortcut)shortcut.innerHTML='К миссиям '+icon('go')
  if(message)toast(message)
  return
 }
 if(game?.duo||mode==='duoPause'){release();cleanup();screenGame.hidden=true;$('#lobby').hidden=false}
 mode='lobby';hideParty();closePanel();series=null
 if(tab!=='home'&&tab!=='play')switchTab('home')
 if(message)menu(message)
}
function showRoomAfterGame(){
 mode='duoLobby';release();cleanup();screenGame.hidden=true;$('#lobby').hidden=false
 drawRoom()
}
function showDuoPause(match){
 sheet('Пауза',`<div class="duoNote">
  <strong id="duoPauseStats"></strong>
  <p id="duoPauseInfo"></p>
  <button class="primary" data-party="resume">Продолжить ${icon('go')}</button>
  <button class="duoAlt" data-party="leave">Выйти из матча</button>
 </div>`,'pauseBox',match.map)
}
function connect(host,code,manual=false){
 if(room)return
 const settings={kind:data.mission<3?data.mission:0,map:data.map,diff:data.diff,rev:1}
 const r=room={host,code,settings,ready:false,joined:false,match:null,peerGear:null,message:'Подключение…'}
 r.link=new DuoLink(host,code,m=>{if(r===room)receive(r,m)},txt=>{
  if(room!==r||r.joined)return
  r.message=txt
  if(!r.manual)info(txt)
 },reason=>{if(r===room)closeRoom(reason)})
 if(manual){direct();return}
 drawRoom();r.link.start()
}
function welcome(){
 room.link.send({t:'welcome',v:1,s:room.settings,gear:gear()})
}
function receive(r,m){
 if(r.match){r.match.receive(m);return}
 if(r.host&&m.t==='hello'&&m.v===1&&!r.joined){
  r.joined=true;r.manual=false;r.ready=false;r.confirm=!!m.confirm
  welcome()
  if(r.browsing){r.link.send({t:'menu',on:true});toast('Игрок подключился к лобби')}
  drawRoom();return
 }
 if(!r.host&&m.t==='welcome'&&m.v===1&&validSettings(m.s)&&validGear(m.gear)){
  if(r.browsing)toast('Ведущий изменил настройки матча')
  r.joined=true;r.manual=false;r.settings=m.s;r.peerGear=m.gear;r.ready=false;r.result=''
  drawRoom();return
 }
 if(!r.joined)return
 if(m.t==='menu'&&typeof m.on==='boolean'){r.remoteMenu=m.on;drawRoom();return}
 if(m.t==='presence'){drawRoom();return}
 if(r.host&&m.t==='ready'&&r.settings.rev===m.rev&&validGear(m.gear)){
  if(r.browsing&&m.ready)toast('Игрок готов. Вернитесь в лобби, чтобы начать матч.')
  if(!m.ready)r.pending=null
  r.ready=m.ready===true;r.peerGear=m.gear;drawRoom();return
 }
 if(r.host&&m.t==='acceptStart'&&r.pending&&m.id===r.pending&&validGear(m.gear)){
  r.peerGear=m.gear;r.peerOperator=m.operator;r.pending=null
  launchMatch(m.id)
  return
 }
 if(!r.host&&m.t==='start'&&m.rev===r.settings.rev&&typeof m.id==='string'&&validKey(m.id)){
  // A ready guest may have just opened the inventory while start was in flight.
  if(!r.ready||r.browsing||r.link.away){
   r.ready=false;r.link.send({t:'ready',rev:r.settings.rev,ready:false,gear:gear()});drawRoom();return
  }
  if(validGear(m.gear))r.peerGear=m.gear
  r.peerOperator=m.operator;r.hostTeam=m.team
  if(m.confirm)r.link.send({t:'acceptStart',id:m.id,gear:gear(),operator:data.operator})
  if(room===r)launchMatch(m.id)
 }
}
function drawRoom(){
 const r=room
 if(!r||r.match)return
 if(r.browsing){updateRoomTab();return}
 if(!r.host&&!r.joined){
  sheet('Вход в лобби',`<div class="duoNote"><strong class="bigKey">${r.code}</strong><p id="partyInfo" role="status"></p><button class="duoAlt" data-party="cancel">Отмена</button></div>`,'pauseBox')
  info(r.message);return
 }
 const s=r.settings,duel=s.kind===3,disabled=r.host&&!r.pending?'':'disabled'
 const peerStatus=r.link.remoteAway?'Свернул игру':r.remoteMenu?'В меню':''
 const description=[
  'Устраните '+[10,16,24][s.diff]+' противников за 3 минуты.',
  'Удерживайте точки A и B по '+(3+s.diff)+' с.',
  'Вместе отразите три волны атак.',
  '8 раундов по 2 минуты. Старт в противоположных углах по диагонали.'
 ][s.kind]
 const slot=(i,role,status,ok)=>`<div class="duoSlot ${ok?'set':''}"><b>0${i+1}</b><div><strong>${role} ${r.host===(i===0)?'<em>Вы</em>':''}</strong><small>${status}</small></div>${ok?icon('check'):icon('time')}</div>`
 const button=(key,i,label,on)=>`<button data-party="${key}" data-value="${i}" aria-pressed="${on}" ${disabled}>${label}</button>`
 const start=r.host?'Начать матч':r.ready?'Отменить готовность':'Я готов'
 sheet('Лобби  <em>'+ (r.joined?'2':'1')+' / 2</em>',`<div class="duoSplit">
  <div class="teamList">
   <div class="lobbyKey"><div><span class="label">Код лобби</span><strong class="bigKey">${r.code||'Напрямую'}</strong></div>
    ${r.code?'<button class="duoAlt" data-party="copy" aria-label="Скопировать код">Копировать</button>':''}</div>
   ${slot(0,'Ведущий',!r.host&&peerStatus||'В лобби',r.host||!peerStatus)}
   ${slot(1,'Игрок 2',!r.joined?'Ждём подключения':r.host&&peerStatus||(r.ready?'Готов':'В лобби'),r.ready&&(!r.host||!peerStatus))}
   <div class="duoLinks">${!r.joined&&r.host?((WEB_GAME?'<button class="duoText" data-party="invite">Копировать ссылку</button>':'')+'<button class="duoText" data-party="manual">Вручную</button>'):'<span class="netBadge">● '+r.link.route+'</span>'+ (duel?'1 против 1':'2 против ботов')}</div>
  </div>
  <div class="matchSetup">
   <div class="duoMap"><span class="label">Карта</span>
    <select aria-label="Карта матча" id="duoMap" ${disabled}>${places.map((name,i)=>'<option value="'+i+'" '+(s.map===i?'selected':'')+'>'+name+'</option>').join('')}</select>
   </div>
   <div class="duoModes">${labels.map((v,i)=>button('kind',i,v,i===s.kind)).join('')}</div>
   <p>${description}</p>
   ${duel?'<div class="duoRule">'+icon('target')+' Побеждает игрок с большим числом выигранных раундов.</div>':
    '<div class="duoDiff" role="group" aria-label="Сложность ботов">'+levels.map((name,i)=>button('diff',i,name,s.diff===i)).join('')+'</div>'}
  </div>
 </div><div class="duoFoot">
  <div role="status" id="partyInfo"></div>
  <button class="primary" data-party="ready" ${r.host&&(!r.ready||peerStatus||r.pending)?'disabled':''}>${start} ${icon('go')}</button>
 </div>`,'duoRoom',s.map)
 $('#duoMap').onchange=e=>changeSetup('map',+e.target.value)
 if(r.pending)for(const b of page.querySelectorAll('.duoNav button'))b.disabled=true
 info(r.pending?'Ждём подтверждения старта…':r.result||(!r.joined?r.message:r.host?(peerStatus?'Ждём возвращения второго игрока':r.ready?'Оба игрока готовы':'Ждём готовности второго игрока'):r.ready?'Ждём старта матча':'Настройки матча выбирает ведущий'))
}
function changeSetup(key,value){
 const r=room
 if(!r?.host||r.match||r.settings[key]===value)return
 const next={...r.settings,[key]:value,rev:r.settings.rev+1}
 if(!validSettings(next))return
 r.settings=next;r.ready=false;r.result=''
 if(r.joined)welcome()
 drawRoom()
}
function launchMatch(id){
 const r=room
 if(r.match)return
 const match=r.match=new DuoMatch(r,r.settings,id)
 r.result='';hideParty()
 mode='duoLoading'
 try{startGame(true)}catch{closeRoom('Не удалось загрузить карту. Попробуйте ещё раз.');return}
 if(mode==='lobby'&&!game){closeRoom('Не удалось включить WebGL. Проверьте аппаратное ускорение.');return}
 const checkLoad=()=>{
  if(room!==r||r.match!==match||match.stage!=='loading')return
  if(r.link.remoteAway||r.link.away){match.loadTimer=setTimeout(checkLoad,32000);return}
  closeRoom('Второй игрок не загрузил карту. Создайте лобби заново.')
 }
 match.loadTimer=setTimeout(checkLoad,32000)
 if(document.hidden&&match.ready)match.pause(true)
}
function toggleReady(){
 const r=room
 if(!r?.joined||r.match||r.browsing||r.pending)return
 if(!r.host){
  r.ready=!r.ready;r.result=''
  r.link.send({t:'ready',rev:r.settings.rev,ready:r.ready,gear:gear()});drawRoom()
 }else if(r.ready&&r.peerGear&&!r.remoteMenu&&!r.link.remoteAway){
  const id=roomKey()
  if(r.confirm)r.pending=id
  r.link.send({t:'start',rev:r.settings.rev,id,gear:gear(),operator:data.operator,team:data.side,confirm:r.confirm})
  if(room!==r)return
  if(r.confirm)drawRoom()
  else launchMatch(id)
 }
}
async function copyText(str,success){
 try{await navigator.clipboard.writeText(str);info(success)}
 catch{
  const area=document.createElement('textarea')
  area.value=str;page.append(area);area.select()
  const ok=document.execCommand('copy')
  area.remove()
  if(ok)info(success)
  else window.prompt('Скопируйте текст',str)
 }
}
function direct(){
 room.manual=true
 const host=room.host
 sheet('Прямое соединение',`<div class="duoNote">
 <p>${host?'Скопируй приглашение, передай его другу и вставь сюда его ответ.':'Вставь приглашение ведущего. Скопируй полученный ответ и передай его обратно.'}</p>
 <textarea id="duoSignal" spellcheck="false" maxlength="60000" aria-label="Данные соединения" placeholder="${host?'Ответ друга':'Приглашение'}"></textarea>
 <div class="duoLinks">
 <button class="duoAlt" data-party="cancel">Отмена</button>
 <button class="duoAlt" data-party="copySignal" hidden>${host?'Скопировать приглашение':'Скопировать ответ'}</button>
 <button class="primary" data-party="accept">${host?'Подключить':'Создать ответ'}</button>
 </div>
 <div id="partyInfo" role="status">Передавай данные только другу. В них могут содержаться сетевые адреса.</div>
 </div>`,'manualBox')
 if(host)makeSignal('')
}
async function makeSignal(value){
 const r=room,button=$('[data-party="accept"]')
 button.disabled=true;info('Настраиваем соединение…')
 try{
  const out=await r.link.manual(value)
  if(!button.isConnected)return
  if(out){
   r.out=out;$('[data-party="copySignal"]').hidden=false
   if(!r.host){button.hidden=true;$('#duoSignal').hidden=true}
   info(r.host?'Приглашение готово. Отправь его другу.':'Ответ готов. Отправь его ведущему и дождись подключения.')
  }else info('Ждём второго игрока…')
 }catch{info('Не удалось соединиться. Проверь, что текст скопирован полностью.')}
 finally{button.disabled=false}
}
function action(d,b){
 switch(d.party){
  case 'open':if(mode==='lobby'&&!returnToRoom()){stopView();menu()}break
  case 'browse':browse(d.value);break
  case 'create':connect(true,roomKey());break
  case 'leave':closeRoom();break
  case 'cancel':closeRoom();menu();break
  case 'copy':copyText(room.code,'Код скопирован');break
  case 'invite':{
   const url=new URL(location.href)
   url.hash='room='+room.code
   copyText(url.href,'Ссылка на лобби скопирована')
   break
  }
  case 'diff':case 'kind':changeSetup(d.party,+d.value);break
  case 'ready':toggleReady();break
  case 'closePause':case 'resume':room?.match?.pause(false);break
  case 'directJoin':connect(false,'',true);break
  case 'manual':direct();break
  case 'accept':{
   const s=$('#duoSignal').value.trim()
   if(s)makeSignal(s);else info('Вставьте данные от второго игрока.')
   break
  }
  case 'copySignal':copyText(room.out,'Скопировано');break
 }
}
window.cs3Duo={
 action,returnToRoom,
 get browsing(){return !!room?.browsing},
 get starting(){return room?.match?.stage==='loading'?room.match:null},
 back(){
  if(mode==='duoPause'){room.match.pause(false);return true}
  if(mode!=='duoLobby')return false
  if(room&&!room.manual&&(room.host||room.joined)){browse('home');return true}
  closeRoom();return true
 }
}
// Hiding a tab (including the back-forward cache) is not an explicit exit.
function background(hidden){
 const r=room
 if(!r)return
 if(hidden&&mode==='game')pauseGame()
 r.link.setAway(hidden||!!r.match?.localPaused)
}
window.addEventListener('pagehide',()=>background(true))
window.addEventListener('pageshow',()=>background(document.hidden))
document.addEventListener('visibilitychange',()=>background(document.hidden))
document.addEventListener('freeze',()=>background(true))
document.addEventListener('resume',()=>background(document.hidden))
const invite=location.hash.match(/^#room=([A-HJ-NP-Z2-9]{8})$/)
if(invite){
 const phone=matchMedia('(pointer:coarse)').matches
 const target=phone?(FREE?'mobile-infinite':'mobile'):(FREE?'infinite':'career')
 if(WEB_GAME&&location.pathname.split('/').pop()!==target+'.html'){
  location.replace('./'+target+'.html'+location.search+location.hash)
 }else menu('Приглашение в лобби. Вход устанавливает прямое соединение с ведущим.',invite[1])
}else if(location.hash==='#duo')menu()

})();
