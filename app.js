import{A as Me,B as at,C as ue,D as se,E as oe,F as me,G as he,H as Te,I as ie,a as m,b as r,c as M,d as H,e as I,f as Ge,g as Je,h as De,i as ze,j as Y,k as V,l as z,m as ne,n as U,o as T,p as P,q as ae,r as qe,s as B,t as Qe,u as Ze,v as Ce,w as q,x as et,y as tt,z as nt}from"./chunks/chunk-EXCJXWS5.js";import{b as G}from"./chunks/chunk-3O6MRBUO.js";import"./chunks/chunk-2SNLK4DW.js";var Ne="whereabouts.confirmedEmail",Mt={name:"Demo User",email:"demo.user@example.com"};function Ae(){return typeof Office<"u"&&!!(Office.context&&Office.context.mailbox)}function st(){if(Ae()){let t=Office.context.mailbox.userProfile;return{name:t.displayName,email:t.emailAddress.toLowerCase()}}return Mt}function be(t){try{return localStorage.getItem(Ne)===t.email}catch{return!1}}function ot(t){try{localStorage.setItem(Ne,t.email)}catch{}}function it(){try{localStorage.removeItem(Ne)}catch{}}function Q(t){return t.replace(/\(.*?\)/g,"").trim().split(/\s+/).slice(0,2).map(o=>o[0]?.toUpperCase()??"").join("")}function lt(t){return t.replace(/\(.*?\)/g,"").trim().split(/\s+/)[0]||t}var Oe="whereabouts.demo.entries.v4";function Tt(){let t=T(),o=Math.floor(Ze()/15)*15,a=e=>z(Math.min(Math.max(o+e,0),23*60+45)),s=(e,l,d,f="")=>({start:e,end:l,kind:d,note:f}),n=(e,l,d,f,v,k=!1,p="")=>({id:e,name:l,email:d,date:f,off:k,note:p,blocks:v,sample:!0});return[n("s1","Alex Morgan","alex.morgan@example.com",t,[s(a(-180),a(180),"onsite")]),n("s2","Sam Rivera","sam.rivera@example.com",t,[s(a(-120),a(240),"remote","Home office")]),n("s3","Chris Novak","chris.novak@example.com",t,[s(a(-240),a(-30),"onsite"),s(a(-30),a(60),"away","Appointment"),s(a(60),a(240),"remote")]),n("s4","Tom Becker","tom.becker@example.com",t,[s(a(-180),a(-15),"onsite"),s(a(45),a(300),"onsite")]),n("s5","Jordan Lee","jordan.lee@example.com",t,[s(a(120),a(480),"onsite")]),n("s6","Priya Shah","priya.shah@example.com",t,[s(a(-480),a(-60),"remote","On the train")]),n("s7","Mia Fischer","mia.fischer@example.com",t,[],!0,"Vacation"),...Nt(t,s,n)]}function Nt(t,o,a){let s=[["Alex Morgan","alex.morgan@example.com",(e,l)=>l>=35&&l<=46?"off:Vacation":e===5?[o("08:00","16:00","remote",l===1?"Visiting a customer":"")]:[o("08:00","16:00","onsite")]],["Sam Rivera","sam.rivera@example.com",e=>e===1||e===5?[o("09:00","17:30","remote","Home office")]:[o("09:00","17:30","onsite")]],["Chris Novak","chris.novak@example.com",(e,l)=>e===3?[o("08:00","12:00","onsite"),o("12:00","13:00","away","Lunch"),o("13:00","17:00","remote")]:l===9?[o("08:00","10:00","onsite"),o("10:00","11:30","away","Appointment"),o("11:30","16:30","onsite")]:[o("08:00","16:30","onsite")]],["Tom Becker","tom.becker@example.com",(e,l)=>l>=20&&l<=22?[o("07:00","18:00","remote","Business trip")]:[o("07:00","15:30","onsite")]],["Jordan Lee","jordan.lee@example.com",(e,l)=>l>=50&&l<=53?"off:Day off":[o("12:00","20:00","onsite")]],["Priya Shah","priya.shah@example.com",e=>[o("06:00","14:00",e===2?"onsite":"remote")]],["Mia Fischer","mia.fischer@example.com",(e,l)=>l<=9?"off:Vacation":[o("08:00","17:00","onsite")]]],n=[];for(let e=1;e<=60;e++){let l=P(t,e),d=new Date(`${l}T12:00`).getDay();d===0||d===6||s.forEach(([f,v,k],p)=>{let h=k(d,e);h&&n.push(typeof h=="string"?a(`f${p}-${e}`,f,v,l,[],!0,h.slice(4)):a(`f${p}-${e}`,f,v,l,h))})}return n}var ye=class{constructor(){this.listeners=new Set,this.entries=this.load(),this.onStorage=o=>{o.key===Oe&&(this.entries=this.load(),this.emit())},window.addEventListener("storage",this.onStorage)}dispose(){window.removeEventListener("storage",this.onStorage),this.listeners.clear()}load(){let o=[];try{o=JSON.parse(localStorage.getItem(Oe)||"[]")}catch{}return[...o,...Tt()]}persist(o=this.entries){try{localStorage.setItem(Oe,JSON.stringify(o.filter(a=>!a.sample)))}catch{}}emit(){this.listeners.forEach(o=>o())}onChange(o){return this.listeners.add(o),()=>this.listeners.delete(o)}async listByDate(o){return this.entries.filter(a=>a.date===o).sort(et)}async listMine(o,a){return this.entries.filter(s=>s.email===o&&s.date>=a).sort((s,n)=>s.date.localeCompare(n.date))}async listUsers(){return[...new Set(this.entries.map(o=>o.email))].sort()}async save(o){let a=ze(o);if(De(a),!a.id){let s=this.entries.find(n=>n.email===a.email&&n.date===a.date);s&&(a={...a,id:s.id})}if(a.id){let s=this.entries.findIndex(n=>n.id===a.id);if(s===-1||this.entries[s].email!==a.email)throw new Error("You can only edit your own entries.");this.entries[s]=a}else a={...a,id:crypto.randomUUID()},this.entries.push(a);return this.persist(),this.emit(),a}async remove(o,a){let s=this.entries.find(n=>n.id===o);if(!s||s.email!==a)throw new Error("You can only delete your own entries.");this.entries=this.entries.filter(n=>n.id!==o),this.persist(),this.emit()}};var rt=t=>[0,6].includes(U(t).getDay());function Be(t,o,a){let s=[];for(let n=t;n<=o;n=P(n,1))a&&rt(n)||s.push(n);return s.length?s:[t]}function je(t,o){let a=T(),s=a,n=P(a,ae),e={mode:o.mode,selected:new Set(o.selected||[]),anchor:o.selected?.length===1?o.selected[0]:null,skipWeekends:o.skipWeekends??!0,month:(o.selected?.[0]||a).slice(0,7)},l=()=>[...e.selected].sort(),d=(p,h)=>new Set(Be(p,h,e.skipWeekends));function f(p){e.mode==="single"?e.selected=new Set([p]):e.mode==="pick"?e.selected.has(p)?e.selected.delete(p):e.selected.add(p):!e.anchor||e.selected.size>1||p<e.anchor?(e.anchor=p,e.selected=new Set([p])):(e.selected=d(e.anchor,p),e.anchor=null),H(t,v),o.onChange?.(l())}function v(){let[p,h]=e.month.split("-").map(Number),C=new Date(p,h-1,1),A=new Date(p,h,0).getDate(),L=(C.getDay()+6)%7,S=C.toLocaleDateString(Y,{month:"long",year:"numeric"}),u=Array.from({length:7},(b,x)=>new Date(2024,0,1+x).toLocaleDateString(Y,{weekday:"short"}).slice(0,2)),E=l(),D=E[0],N=E[E.length-1],R="";for(let b=0;b<L;b++)R+='<span class="cal-cell empty"></span>';for(let b=1;b<=A;b++){let x=ne(new Date(p,h-1,b)),W=x<s||x>n,w=["cal-cell","pickable"];e.selected.has(x)?w.push("sel"):e.mode==="range"&&D&&x>D&&x<N&&w.push("in-range"),x===e.anchor&&w.push("anchor"),x===a&&w.push("today"),rt(x)&&w.push("weekend"),o.marked?.has(x)&&w.push("marked"),R+=`<button type="button" class="${w.join(" ")}" data-date="${x}"${W?" disabled":""}
        aria-pressed="${e.selected.has(x)}" aria-label="${m(B(x,{long:!0}))}">
        <span class="cal-num">${b}</span></button>`}let F=s.slice(0,7),K=n.slice(0,7);t.innerHTML=`
      <div class="cal-nav">
        <button type="button" class="strip-arrow cal-prev" aria-label="Previous month"${e.month<=F?" disabled":""}>\u2039</button>
        <span class="cal-month">${m(S)}</span>
        <button type="button" class="strip-arrow cal-next" aria-label="Next month"${e.month>=K?" disabled":""}>\u203A</button>
      </div>
      <div class="cal-grid">
        ${u.map(b=>`<span class="cal-wd">${m(b)}</span>`).join("")}
        ${R}
      </div>`,r(".cal-prev",t).addEventListener("click",()=>k(-1)),r(".cal-next",t).addEventListener("click",()=>k(1)),M(".cal-cell[data-date]",t).forEach(b=>b.addEventListener("click",()=>f(b.dataset.date)))}function k(p){let[h,C]=e.month.split("-").map(Number);e.month=ne(new Date(h,C-1+p,1)).slice(0,7),H(t,v)}return v(),{focus(){(r(".cal-cell.sel",t)||r(".cal-cell[data-date]:not(:disabled)",t))?.focus()},get skipWeekends(){return e.skipWeekends},get dates(){return l()},get waitingForEnd(){return e.mode==="range"&&!!e.anchor},setMode(p){e.mode=p,e.anchor=null;let h=l();p==="single"&&h.length>1&&(e.selected=new Set([h[0]])),p==="range"&&h.length>1&&(e.selected=d(h[0],h[h.length-1])),H(t,v),o.onChange?.(l())},setSkipWeekends(p){if(e.skipWeekends=p,e.mode==="range"&&e.selected.size>1){let h=l();e.selected=d(h[0],h[h.length-1])}H(t,v),o.onChange?.(l())}}}function ve({title:t,mode:o="single",selected:a=[],marked:s,allowSeveral:n=!1,onDone:e}){let l=document.createElement("div");l.className="sheet-overlay",l.innerHTML=`
    <div class="sheet cal-sheet" role="dialog" aria-modal="true" aria-labelledby="cs-title">
      <div class="sheet-handle" aria-hidden="true"></div>
      <div class="sheet-head">
        <h2 id="cs-title">${m(t)}</h2>
        <button type="button" class="icon-btn sheet-close" aria-label="Close">\u2715</button>
      </div>
      ${n?`<div class="seg3" role="radiogroup" aria-label="How to select">
               <button type="button" data-mode="single">One day</button>
               <button type="button" data-mode="range">From \u2013 to</button>
               <button type="button" data-mode="pick">Pick days</button>
             </div>`:""}
      <p class="cal-hint muted small"></p>
      <div class="cal-host"></div>
      <label class="check skip-row"><input type="checkbox" class="cs-skip" checked /> Skip weekends</label>
      <button type="button" class="btn btn-primary btn-block cs-done"></button>
    </div>`,document.body.appendChild(l),requestAnimationFrame(()=>l.classList.add("open"));let d=r(".cal-hint",l),f=r(".cs-done",l),v=r(".skip-row",l),k=o,p=je(r(".cal-host",l),{mode:o,selected:a,marked:s,onChange:h});function h(L=p.dates){let S=L.length;d.textContent={single:"Tap a day.",range:p.waitingForEnd?"Now tap the last day.":"Tap the first day, then the last day.",pick:"Tap each day you want. Tap again to remove it."}[k],v.hidden=k!=="range",f.disabled=S===0,f.textContent=S<=1?"Use this day":`Use these ${S} days`,M(".seg3 button",l).forEach(u=>u.classList.toggle("selected",u.dataset.mode===k))}M(".seg3 button",l).forEach(L=>L.addEventListener("click",()=>{k=L.dataset.mode,p.setMode(k)})),r(".cs-skip",l).addEventListener("change",L=>p.setSkipWeekends(L.target.checked));function C(){l.classList.remove("open"),document.removeEventListener("keydown",A),setTimeout(()=>l.remove(),200)}let A=L=>L.key==="Escape"&&C();document.addEventListener("keydown",A),l.addEventListener("click",L=>L.target===l&&C()),r(".sheet-close",l).addEventListener("click",C),f.addEventListener("click",()=>{let L=p.dates;C(),L.length&&e(L,k,p.skipWeekends)}),h(),p.focus()}function ge(t,{marked:o=new Set}={}){let a=T(),s=qe(ae+1);return`
    <div class="strip-head">
      <span class="strip-month" aria-live="polite">${m(ct(t))}</span>
      <button type="button" class="today-btn"${t===a?" hidden":""}>\u21A9 Back to today</button>
    </div>
    <div class="day-picker">
      <button type="button" class="strip-arrow strip-prev" aria-label="Earlier days">\u2039</button>
      <div class="day-strip" role="tablist" aria-label="Choose a day">
        ${s.map((n,e)=>{let l=Qe(n),d=l.bottom==="1",f=e===0?"Today":e===1?"Tmrw":l.top,v=d&&e>0?U(n).toLocaleDateString(Y,{month:"short"}):"",k=n===t,p=["day-chip"];return k&&p.push("selected"),e===0&&p.push("is-today"),o.has(n)&&p.push("marked"),v&&p.push("month-start"),[0,6].includes(U(n).getDay())&&p.push("weekend"),`<button type="button" class="${p.join(" ")}" role="tab"
              aria-selected="${k}" data-date="${n}"${v?` data-month="${m(v)}"`:""}
              aria-label="${m(B(n,{long:!0}))}">
              <span class="day-top">${m(f)}</span>
              <span class="day-num">${m(l.bottom)}</span>
            </button>`}).join("")}
      </div>
      <button type="button" class="strip-arrow strip-next" aria-label="Later days">\u203A</button>
      <button type="button" class="strip-calendar" title="Open calendar" aria-label="Open calendar">\u{1F4C5}</button>
    </div>`}function ct(t){return U(t).toLocaleDateString(Y,{month:"long",year:"numeric"})}function ke(t,o,{onCalendar:a}={}){let s=r(".day-strip",t),n=r(".strip-prev",t),e=r(".strip-next",t);M(".day-chip",s).forEach(h=>h.addEventListener("click",()=>o(h.dataset.date)));let l=()=>Math.max(s.clientWidth*.8,120);n.addEventListener("click",()=>s.scrollBy({left:-l(),behavior:"smooth"})),e.addEventListener("click",()=>s.scrollBy({left:l(),behavior:"smooth"}));let d=r(".strip-month",t),f=r(".today-btn",t);f.addEventListener("click",()=>o(T()));let v=!1;function k(){n.disabled=s.scrollLeft<=2,e.disabled=s.scrollLeft+s.clientWidth>=s.scrollWidth-2;let h=s.getBoundingClientRect(),C=h.left+h.width/2,A=M(".day-chip",s),L=A.find(u=>{let E=u.getBoundingClientRect();return E.left<=C&&E.right>=C})||A.find(u=>u.getBoundingClientRect().left>=C);L&&v&&(d.textContent=ct(L.dataset.date));let S=r(".day-chip.selected",s);f.hidden=!(s.scrollLeft>60||S&&S.dataset.date!==T())}s.addEventListener("scroll",k,{passive:!0}),r(".strip-calendar",t).addEventListener("click",()=>{if(a)return a();let h=r(".day-chip.selected",s)?.dataset.date||T();ve({title:"Go to a day",selected:[h],onDone:C=>o(C[0])})});let p=r(".day-chip.selected",s);if(p){let h=p.getBoundingClientRect().left-s.getBoundingClientRect().left;s.scrollLeft+=h-(s.clientWidth-p.offsetWidth)/2}k(),setTimeout(()=>v=!0,150)}function dt(t){if(!t)return"";if(t.off)return"off";let o=tt(t);return o.size>1?"hybrid":[...o][0]||"away"}var ut=t=>t.slice(0,7);function At(t){let o=t.filter(s=>s.off&&s.date>=T()).sort((s,n)=>s.date.localeCompare(n.date)),a=[];for(let s of o){let n=a[a.length-1];n&&n.note===s.note&&Ot(n.to,s.date)?(n.to=s.date,n.days+=1):a.push({from:s.date,to:s.date,note:s.note,days:1})}return a}function Ot(t,o){for(let a=P(t,1);a<o;a=P(a,1)){let s=U(a).getDay();if(s!==0&&s!==6)return!1}return!0}async function mt({store:t,person:o,isMe:a,onEdit:s}){let n=T(),e=ut(n),l=ut(P(n,ae)),d=await t.listMine(o.email,`${e}-01`),f=new Map(d.map(u=>[u.date,u])),v={month:e,selected:n},k=document.createElement("div");k.className="sheet-overlay",k.innerHTML='<div class="sheet person-sheet" role="dialog" aria-modal="true" aria-labelledby="pc-title"></div>',document.body.appendChild(k);let p=r(".sheet",k);requestAnimationFrame(()=>k.classList.add("open"));function h(){k.classList.remove("open"),document.removeEventListener("keydown",C),setTimeout(()=>k.remove(),200)}function C(u){u.key==="Escape"&&h()}document.addEventListener("keydown",C),k.addEventListener("click",u=>u.target===k&&h());function A(){let[u,E]=v.month.split("-").map(Number),D=new Date(u,E-1,1),N=new Date(u,E,0).getDate(),R=(D.getDay()+6)%7,F=D.toLocaleDateString(Y,{month:"long",year:"numeric"}),K=Array.from({length:7},(w,_)=>new Date(2024,0,1+_).toLocaleDateString(Y,{weekday:"short"}).slice(0,2)),b="";for(let w=0;w<R;w++)b+='<span class="cal-cell empty"></span>';for(let w=1;w<=N;w++){let _=ne(new Date(u,E-1,w)),fe=f.get(_),te=dt(fe),J=["cal-cell"];te&&J.push(`k-${te}`),_===n&&J.push("today"),_===v.selected&&J.push("selected"),_<n&&J.push("past");let Le=`${B(_,{long:!0})}${fe?`: ${q[te].label}`:""}`;b+=`<button type="button" class="${J.join(" ")}" data-date="${_}" aria-label="${m(Le)}">
        <span class="cal-num">${w}</span><span class="cal-mark" aria-hidden="true"></span></button>`}let x=At(d),W=d.filter(w=>w.date>=n).length;p.innerHTML=`
      <div class="sheet-handle" aria-hidden="true"></div>
      <div class="pc-head">
        <span class="avatar avatar-lg" aria-hidden="true">${m(Q(o.name))}</span>
        <div class="pc-who">
          <h2 id="pc-title">${m(o.name)}${a?' <span class="you">You</span>':""}</h2>
          <a class="pc-email" href="mailto:${m(o.email)}">${m(o.email)}</a>
          <div class="muted small">${W?`${W} upcoming day${W===1?"":"s"} shared`:"No upcoming days shared yet"}</div>
        </div>
        <button type="button" class="icon-btn pc-close" aria-label="Close">\u2715</button>
      </div>

      <div class="cal-nav">
        <button type="button" class="strip-arrow cal-prev" aria-label="Previous month"${v.month<=e?" disabled":""}>\u2039</button>
        <span class="cal-month">${m(F)}</span>
        <button type="button" class="strip-arrow cal-next" aria-label="Next month"${v.month>=l?" disabled":""}>\u203A</button>
      </div>
      <div class="cal-grid" role="grid">
        ${K.map(w=>`<span class="cal-wd">${m(w)}</span>`).join("")}
        ${b}
      </div>
      <div class="cal-legend" aria-hidden="true">
        ${["onsite","remote","hybrid","off"].map(w=>`<span><i class="lg lg-${w}"></i>${q[w].short||q[w].label}</span>`).join("")}
      </div>

      <div class="pc-day">${L(v.selected)}</div>

      ${x.length?`<div class="pc-off">
               <h3>Upcoming time off</h3>
               <ul>${x.map(w=>`<li><span class="dot dot-off" aria-hidden="true"></span>
                     <span>${m(B(w.from,{long:!0}))}${w.to!==w.from?` \u2013 ${m(B(w.to,{long:!0}))}`:""}</span>
                     <span class="muted">${w.days} day${w.days===1?"":"s"}${w.note?` \xB7 ${m(w.note)}`:""}</span></li>`).join("")}</ul>
             </div>`:""}`,r(".pc-close",p).addEventListener("click",h),r(".cal-prev",p).addEventListener("click",()=>S(-1)),r(".cal-next",p).addEventListener("click",()=>S(1)),M(".cal-cell[data-date]",p).forEach(w=>w.addEventListener("click",()=>{v.selected=w.dataset.date,H(p,A)})),r(".pc-edit",p)?.addEventListener("click",()=>{h(),s?.(v.selected)})}function L(u){let E=f.get(u),D=`<div class="pc-day-title"><b>${m(B(u,{long:!0}))}</b>${E?se(E.off?"off":dt(E)):""}</div>`,N=a&&u>=n?`<button type="button" class="text-btn pc-edit">\u270F\uFE0F ${E?"Edit":"Add"} this day</button>`:"";return E?E.off?`${D}<p class="small">Not working${E.note?` \xB7 ${m(E.note)}`:""}</p>${N}`:`${D}${ie(E)}
      <p class="small muted">Working ${me(he(E).work)}</p>${N}`:`${D}<p class="muted small">Nothing shared for this day.</p>${N}`}function S(u){let[E,D]=v.month.split("-").map(Number),N=new Date(E,D-1+u,1);v.month=ne(N).slice(0,7),H(p,A)}A(),r(".pc-close",p).focus()}var Bt=[["all","All"],["onsite","On-site"],["remote","Remote"],["off","Off"]];function pt({store:t,user:o,onAddHours:a,onNotify:s}){let n={date:T(),filter:"all"},e=new Set,l,d=null;function f(){return l?H(l,v):void 0}async function v(){if(!l)return;let u=r(".day-strip",l),E=d===n.date&&u?u.scrollLeft:null;d!==n.date&&e.clear(),d=n.date;let D;try{D=await t.listByDate(n.date)}catch(b){l.innerHTML=`
        <div class="empty">
          <div class="empty-icon" aria-hidden="true">\u26A0\uFE0F</div>
          <p>${m(b.message||"Couldn't load the team.")}</p>
          <button type="button" class="btn btn-secondary retry">Try again</button>
        </div>`,r(".retry",l).addEventListener("click",()=>f()),d=null;return}let N=b=>D.filter(x=>Me(x,b)).length,R=D.find(b=>b.email===o.email),F=D.filter(b=>Me(b,n.filter)).sort((b,x)=>(x.email===o.email)-(b.email===o.email)),K=[[N("onsite"),"on-site"],[N("remote"),"remote"],[N("off"),"off"]].filter(([b])=>b>0).map(([b,x])=>`${b} ${x}`).join(" \xB7 ");if(l.innerHTML=`
      ${ge(n.date)}

      <div class="section-head">
        <h2>${m(B(n.date,{long:!0}))}</h2>
        <p class="muted">${D.length===0?"No one yet":K}</p>
      </div>

      ${R?"":`<div class="nudge">
               <span>You haven't added ${m(n.date===T()?"today":"this day")} yet.</span>
               <button type="button" class="btn btn-primary add-mine">+ Add my hours</button>
             </div>`}

      <div class="segmented" role="radiogroup" aria-label="Filter">
        ${Bt.map(([b,x])=>k(b,x,N(b))).join("")}
      </div>

      ${F.length?`<ul class="people">${F.map(p).join("")}</ul>`:h(D.length>0)}

      ${R?`<button type="button" class="btn btn-notify btn-block notify-mine">\u{1F4E3} Notify team about my availability
               <span class="btn-sub">Add a message or a picture</span></button>`:""}
    `,ke(l,b=>{n.date=b,f()}),E!==null){let b=r(".day-strip",l);b.scrollLeft=E,b.dispatchEvent(new Event("scroll"))}M(".segment",l).forEach(b=>b.addEventListener("click",()=>{n.filter=b.dataset.filter,f()})),M(".person.expandable",l).forEach(b=>["click","keydown"].forEach(x=>b.addEventListener(x,W=>{if(x==="keydown"&&(W.target!==b||W.key!=="Enter"&&W.key!==" "))return;W.preventDefault();let w=b.classList.toggle("expanded");b.setAttribute("aria-expanded",String(w)),w?e.add(b.dataset.email):e.delete(b.dataset.email)}))),r(".add-mine",l)?.addEventListener("click",()=>a(n.date)),M(".avatar-open",l).forEach(b=>b.addEventListener("click",x=>{x.stopPropagation(),mt({store:t,person:{name:b.dataset.name,email:b.dataset.email},isMe:b.dataset.email===o.email,onEdit:a})})),r(".edit-mine",l)?.addEventListener("click",b=>{b.stopPropagation(),a(n.date)}),r(".person.is-me:not(.expandable)",l)?.addEventListener("click",()=>a(n.date)),r(".empty-add",l)?.addEventListener("click",()=>a(n.date)),r(".notify-mine",l)?.addEventListener("click",()=>s(n.date))}function k(u,E,D){let N=n.filter===u;return`<button type="button" class="segment${N?" selected":""} seg-${u}"
      role="radio" aria-checked="${N}" data-filter="${u}">${E}<span class="count">${D}</span></button>`}function p(u){let E=u.email===o.email,D=at(u),N=nt(u),R=!u.off&&u.blocks.length>1,F=u.off?u.note:R?"":u.blocks[0]?.note,K=R&&e.has(u.email);return`
      <li class="person${E?" is-me":""}${R?" expandable":""}${K?" expanded":""}"
        data-email="${m(u.email)}"${R?` tabindex="0" aria-expanded="${K}"`:""}>
        <div class="person-row">
          <button type="button" class="avatar avatar-${ue(u)} avatar-open"
            data-email="${m(u.email)}" data-name="${m(u.name)}"
            aria-label="Open ${m(u.name)}'s calendar" title="See ${m(u.name)}'s calendar">${m(Q(u.name))}</button>
          <div class="person-main">
            <div class="person-name">${m(u.name)}${E?' <span class="you">You</span>':""}</div>
            <div class="person-meta">
              ${N?`<span class="hours">${m(N.start)}\u2013${m(N.end)}</span>`:""}
              ${D?`<span class="status status-${D.key}${D.kind?` status-${D.kind}`:""}">${m(D.label)}</span>`:""}
            </div>
            ${F?`<div class="person-note">\u{1F4AC} ${m(F)}</div>`:""}
          </div>
          ${se(ue(u))}
          ${E?'<button type="button" class="icon-btn edit-mine" aria-label="Edit my day" title="Edit my day">\u270F\uFE0F</button>':""}
        </div>
        ${R?`${oe(u,{compact:!0})}
               <div class="person-details">${ie(u)}</div>
               <div class="expand-hint small muted">Tap for details</div>`:""}
      </li>`}function h(u){return`
      <div class="empty">
        <div class="empty-icon" aria-hidden="true">\u{1F5D3}\uFE0F</div>
        <p>${u?"No one matches this filter.":"Nobody has shared their hours for this day yet."}</p>
      </div>`}let C=t.onChange(f),A=T(),L;function S(){let u=T();u!==A&&((n.date===A||n.date<u)&&(n.date=u),A=u),f(),L=setTimeout(S,6e4-Date.now()%6e4+50)}return L=setTimeout(S,6e4-Date.now()%6e4+50),{dispose(){clearTimeout(L),C(),l=null},mount(u){l=u,f()},unmount(){l=null},showDate(u){n.date=u}}}function jt(t){let o=B(t,{long:!0});return o==="Today"||o==="Tomorrow"?o.toLowerCase():`on ${o}`}function Rt(t){let o=[...t].sort(),a=o.every((e,l)=>{if(l===0)return!0;for(let d=P(o[l-1],1);d<e;d=P(d,1))if(![0,6].includes(U(d).getDay()))return!1;return!0}),s=(e,l)=>{let d=B(e,l);return["Today","Tomorrow","Yesterday"].includes(d)?d.toLowerCase():d};if(a)return`from ${s(o[0],{long:!0})} to ${s(o[o.length-1],{long:!0})}`;let n=o.map(e=>s(e));return`on ${n.slice(0,-1).join(", ")} and ${n[n.length-1]}`}var ft={onsite:"on-site",remote:"remote",away:"away"};function ht(t){let o=t.dates?.length>1?Rt(t.dates):jt(t.date),a=lt(t.name),s=e=>e?` (${e})`:"";if(t.off)return`${a} is not working ${o}${s(t.note)}.`;if(t.blocks.length===1){let e=t.blocks[0];return`${a} is working ${ft[e.kind]} ${o}, ${Ce(e.start,e.end)}${s(e.note)}.`}let n=t.blocks.map(e=>`${Ce(e.start,e.end)} ${ft[e.kind]}${s(e.note)}`);return`${a} is working ${o}: ${n.join(", ")}.`}function It(t){return t.trim().split(/\n{2,}/).map(o=>`<p>${m(o).replace(/\n/g,"<br>")}</p>`).join("")}async function bt(t){let o=t.message||t.subject,a='<p style="color:#8a8f98;font-size:11px;margin-top:16px">Sent with the Whereabouts add-in</p>',s=t.picture?`<p><img src="cid:${m(t.picture.name)}" alt="Picture" style="max-width:520px;border-radius:8px"></p>`:"";if(Ae()){let e=l=>Office.context.mailbox.displayNewMessageForm({toRecipients:t.emails.slice(0,100),ccRecipients:t.emails.slice(100,200),bccRecipients:t.emails.slice(200,300),subject:t.subject,htmlBody:It(o)+(l?s:"")+a,attachments:l?[{type:"file",name:t.picture.name,url:t.picture.url,isInline:!0}]:[]});if(!t.picture)return e(!1),{via:"outlook",picture:t.pictureBlob?await Re(t.pictureBlob):"none"};try{return e(!0),{via:"outlook",picture:"attached"}}catch{return e(!1),{via:"outlook",picture:t.pictureBlob?await Re(t.pictureBlob):"failed"}}}let n=t.pictureBlob?await Re(t.pictureBlob):"none";return window.location.href=`mailto:${t.emails.map(encodeURIComponent).join(",")}?subject=${encodeURIComponent(t.subject)}&body=${encodeURIComponent(o)}`,{via:"mailto",picture:n}}async function Re(t){try{return!navigator.clipboard?.write||typeof ClipboardItem>"u"?"failed":(await navigator.clipboard.write([new ClipboardItem({[t.type||"image/png"]:t})]),"copied")}catch{return"failed"}}var Wt=200,Ht=2e3,Pt=1200,Ft=15*1024*1024;function yt({entry:t,emails:o,store:a}){let s={image:null},n=ht(t).replace(/\.$/,""),e=document.createElement("div");e.className="sheet-overlay",e.innerHTML=`
    <div class="sheet notify-sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title">
      <div class="sheet-handle" aria-hidden="true"></div>
      <div class="sheet-head">
        <h2 id="sheet-title">Notify team</h2>
        <button type="button" class="icon-btn sheet-close" aria-label="Close">\u2715</button>
      </div>

      <details class="to-list">
        <summary><span class="label">To</span> everyone on Whereabouts <span class="muted">(${o.length} ${o.length===1?"person":"people"})</span></summary>
        <div class="to-chips">${o.map(S=>`<span class="to-chip">${m(S)}</span>`).join("")}</div>
      </details>

      <label class="label" for="notify-subject">Subject</label>
      <input id="notify-subject" class="notify-input notify-subject" type="text" maxlength="${Wt}"
        value="${m(n)}" />

      <label class="label" for="notify-message">Your message <span class="muted small">(optional)</span></label>
      <textarea id="notify-message" class="notify-message" rows="3" maxlength="${Ht}"
        placeholder="Say something to the team\u2026 \u{1F642}"></textarea>

      <div class="picture-row">
        <label class="btn btn-secondary picture-btn">
          \u{1F4F7} Add a picture
          <input type="file" accept="image/*" class="picture-input" hidden />
        </label>
        <span class="muted small">or paste one</span>
      </div>
      <div class="picture-preview" hidden>
        <img alt="Picture preview" />
        <button type="button" class="picture-remove" aria-label="Remove picture">\u2715</button>
      </div>

      <p class="muted small sheet-hint">Opens a new email in Outlook. Check it and press Send yourself.</p>
      <div class="form-actions">
        <button type="button" class="btn btn-ghost-neutral sheet-cancel">Cancel</button>
        <button type="button" class="btn btn-primary btn-grow sheet-send">\u2709\uFE0F Open email draft</button>
      </div>
    </div>`,document.body.appendChild(e),requestAnimationFrame(()=>e.classList.add("open"));let l=r(".notify-subject",e),d=r(".notify-message",e),f=r(".picture-input",e),v=r(".picture-preview",e),k=r("img",v);function p(){e.classList.remove("open"),document.removeEventListener("keydown",h),document.removeEventListener("paste",C),setTimeout(()=>e.remove(),200)}function h(S){S.key==="Escape"&&p()}async function C(S){let u=[...S.clipboardData?.files||[]].find(E=>E.type.startsWith("image/"));u&&(S.preventDefault(),await A(u))}async function A(S){if(!S.type.startsWith("image/"))return I("That file isn't a picture.");if(S.size>Ft)return I("That picture is too big (max 15 MB).");try{s.image=await Kt(S),k.src=s.image.dataUrl,v.hidden=!1}catch{I("Couldn't read that picture.")}}f.addEventListener("change",()=>f.files[0]&&A(f.files[0])),r(".picture-remove",e).addEventListener("click",()=>{s.image=null,v.hidden=!0,f.value=""}),e.addEventListener("click",S=>S.target===e&&p()),r(".sheet-close",e).addEventListener("click",p),r(".sheet-cancel",e).addEventListener("click",p),document.addEventListener("keydown",h),document.addEventListener("paste",C);let L=r(".sheet-send",e);L.addEventListener("click",async()=>{if(!l.value.trim())return l.focus(),I("Please add a subject.");if(o.length===0)return I("No other Whereabouts users yet.");L.disabled=!0;let S=L.textContent;try{let u=null;if(s.image&&a?.uploadPicture){L.textContent="Preparing picture\u2026";try{u=await a.uploadPicture(s.image.jpegBlob)}catch{u=null}}let E=await bt({emails:o,subject:l.value.trim(),message:d.value.trim(),picture:u,pictureBlob:u?null:s.image?.pngBlob||null});p();let D={attached:" The picture is attached.",copied:" Picture copied: press Ctrl+V in the draft.",failed:" Couldn't attach the picture: add it in the draft.",none:""}[E.picture];I(`Draft opened. Check it and press Send.${D}`)}catch{L.disabled=!1,L.textContent=S,I("Couldn't open an email draft here. Please try again in Outlook.")}}),l.focus()}async function Kt(t){let o=await createImageBitmap(t),a=Math.min(1,Pt/Math.max(o.width,o.height)),s=document.createElement("canvas");s.width=Math.round(o.width*a),s.height=Math.round(o.height*a);let n=s.getContext("2d");n.fillStyle="#fff",n.fillRect(0,0,s.width,s.height),n.drawImage(o,0,0,s.width,s.height);let e=await new Promise(d=>s.toBlob(d,"image/jpeg",.85)),l=await new Promise(d=>s.toBlob(d,"image/png"));return{jpegBlob:e,pngBlob:l,dataUrl:s.toDataURL("image/jpeg",.85)}}var Z=t=>String(t).padStart(2,"0");function Ie(t,o,a){let[s,n]=o.split(":");return`
    <div class="time-field" data-name="${m(t)}" role="group" aria-label="${m(a)}">
      <input type="text" class="tf-part tf-h" inputmode="numeric" maxlength="2" value="${m(s)}"
        aria-label="${m(a)} hour" autocomplete="off" />
      <span class="tf-colon" aria-hidden="true">:</span>
      <input type="text" class="tf-part tf-m" inputmode="numeric" maxlength="2" value="${m(n)}"
        aria-label="${m(a)} minutes" autocomplete="off" />
    </div>`}function We(t,o){let a=r(".tf-h",t),s=r(".tf-m",t),n=()=>{let d=a.value===""?NaN:Number(a.value),f=s.value===""?0:Number(s.value);return d>=0&&d<=23&&f>=0&&f<=59?`${Z(d)}:${Z(f)}`:null};function e({final:d=!1}={}){let f=n();return t.classList.toggle("invalid",d&&!f),f&&(t.classList.remove("invalid"),o(f)),f}function l(){let d=e({final:!0});return d&&([a.value,s.value]=d.split(":")),!!d}for(let d of[a,s])d.addEventListener("focus",()=>d.select()),d.addEventListener("mouseup",f=>f.preventDefault()),d.addEventListener("blur",()=>{setTimeout(()=>{t.contains(document.activeElement)||l()})});return a.addEventListener("input",()=>{a.value=a.value.replace(/\D/g,""),(a.value.length===2||a.value.length===1&&Number(a.value)>2)&&(a.value.length===1&&(a.value=Z(a.value)),s.focus()),e()}),s.addEventListener("input",()=>{s.value=s.value.replace(/\D/g,""),s.value.length===1&&Number(s.value)>5&&(s.value=Z(s.value)),e()}),a.addEventListener("keydown",d=>{if([":","."," ",","].includes(d.key)||d.key==="ArrowRight"&&a.selectionEnd===a.value.length)d.preventDefault(),a.value.length===1&&(a.value=Z(a.value)),s.focus();else if(d.key==="ArrowUp"||d.key==="ArrowDown"){d.preventDefault();let f=(Number(a.value||0)+(d.key==="ArrowUp"?1:23))%24;a.value=Z(f),a.select(),e()}}),s.addEventListener("keydown",d=>{if(d.key==="Backspace"&&s.value===""||d.key==="ArrowLeft"&&s.selectionStart===0)d.preventDefault(),a.focus();else if(d.key==="ArrowUp"||d.key==="ArrowDown"){d.preventDefault();let f=d.key==="ArrowUp"?5:-5,v=(Math.round(Number(s.value||0)/5)*5+f+60)%60;s.value=Z(v),s.select(),e()}}),{set(d){[a.value,s.value]=d.split(":"),t.classList.remove("invalid")},commit:l}}var _t=92,ee=15,pe=24*60-ee,$e=24*60-1,kt={start:"08:00",end:"17:00"},$t="whereabouts.lastKind",Ut={remote:["On the train","Business trip","Field visit","Home office"],away:["Break","Lunch","Appointment","Sick leave","Errand","School run"],off:["Vacation","Sick leave","Day off","Public holiday","Out of office"]},Yt={remote:"Why remote? (optional)",away:"What's on? (optional)",off:"Reason (optional)"};function wt({store:t,user:o}){let a,s=[],n=f(T()),e=null,l=!1;function d(){try{return localStorage.getItem($t)||"onsite"}catch{return"onsite"}}function f(i,c=kt){return{id:null,date:i,off:!1,note:"",blocks:[{...c,kind:d(),note:""}]}}let v=i=>JSON.parse(JSON.stringify(i));function k(i){let c=s.find(y=>y.date===i);if(c)n=v(c),n.off&&(n.blocks=[]);else{let y=n.blocks[0];n=f(i,y?{start:y.start,end:y.end}:kt)}}async function p(){s=await t.listMine(o.email,T())}function h(){return a?H(a,C):Promise.resolve()}async function C(){if(!a)return;await p(),!e&&n.date<T()&&k(T());let i=!!n.id,c=new Set(s.map(y=>y.date));a.innerHTML=`
      <form class="card schedule-form" novalidate>
        <div class="field">
          <div class="label-row">
            <span class="label">${e?"Days":"Day"}</span>
            ${i?"":`<div class="mini-switch" role="radiogroup" aria-label="One day or several days">
                     <button type="button" class="${e?"":"selected"}" role="radio" aria-checked="${!e}" data-mode="one">One day</button>
                     <button type="button" class="${e?"selected":""}" role="radio" aria-checked="${!!e}" data-mode="many">Several days</button>
                   </div>`}
          </div>
          ${e?D():`${ge(n.date,{marked:c})}
                 <p class="selected-day">${m(B(n.date,{long:!0}))}${i?' <span class="pill">Editing saved day</span>':""}</p>`}
        </div>

        <div class="day-type" role="radiogroup" aria-label="Working or not">
          <button type="button" class="type-btn${n.off?"":" selected"}" role="radio"
            aria-checked="${!n.off}" data-off="false">\u{1F4BC} Working</button>
          <button type="button" class="type-btn type-off${n.off?" selected":""}" role="radio"
            aria-checked="${n.off}" data-off="true">\u{1F334} Not working</button>
        </div>

        ${n.off?R():F()}

        <p class="form-error" role="alert"></p>

        <div class="form-actions">
          ${i?'<button type="button" class="btn btn-ghost delete-current">Delete</button>':""}
          <button type="submit" class="btn btn-primary btn-grow">${L(i)}</button>
        </div>
      </form>

      ${i?`<button type="button" class="btn btn-notify btn-block notify-current">
               \u{1F4E3} Notify team about my availability
               <span class="btn-sub">Add a message or a picture</span>
             </button>`:""}

      <div class="section-head"><h2>My upcoming days</h2></div>
      <div class="my-list"></div>
    `,w(),A()}function A(){let i=r(".my-list",a);i&&(i.innerHTML=s.length?`<ul class="my-entries">${s.map(W).join("")}</ul>`:`<p class="muted empty-small">You haven't shared any days yet.</p>`,xt())}function L(i){if(e){let c=S().length;return c?`Save ${c} day${c===1?"":"s"}`:"Save"}return i?"Update":"Done"}function S(){return e?e.dates.slice(0,_t):[]}function u(){let i=S();if(i.length===0)return'<span class="muted">No days selected yet.</span>';let c=i.filter(O=>s.some(X=>X.date===O)).length,y=m(B(i[0],{long:!0})),g=m(B(i[i.length-1],{long:!0})),$=i.length===1?y:e.mode==="pick"&&i.length<=5?i.map(O=>m(B(O))).join(", "):e.mode==="pick"?`${i.length} separate days between ${y} and ${g}`:`${y} \u2013 ${g}`;return`<b>${i.length} day${i.length===1?"":"s"}</b>: `+$+(c?`<br><span class="warn">\u26A0 ${c} already planned, will be replaced.</span>`:"")}function E(){return e.mode==="pick"?"Tap each day you want. Tap again to remove it.":"Tap the first day, then the last day."}function D(){return`
      <div class="seg3" role="radiogroup" aria-label="How to select days">
        <button type="button" class="${e.mode==="range"?"selected":""}" data-rmode="range">From \u2013 to</button>
        <button type="button" class="${e.mode==="pick"?"selected":""}" data-rmode="pick">Pick days</button>
      </div>
      <p class="cal-hint muted small">${E()}</p>
      <div class="inline-cal"></div>
      ${e.mode==="range"?`<label class="check"><input type="checkbox" class="skip-weekends"${e.skipWeekends?" checked":""} /> Skip weekends</label>`:""}
      <p class="range-summary">${u()}</p>`}function N(){let i=je(r(".inline-cal",a),{mode:e.mode,selected:e.dates,skipWeekends:e.skipWeekends,marked:new Set(s.map(c=>c.date)),onChange:c=>{e.dates=c,r(".range-summary",a).innerHTML=u(),r('.schedule-form button[type="submit"]',a).textContent=L(!1),r(".cal-hint",a).textContent=i.waitingForEnd?"Now tap the last day.":E()}});r(".cal-hint",a).textContent=i.waitingForEnd?"Now tap the last day.":E(),M("[data-rmode]",a).forEach(c=>c.addEventListener("click",()=>{e.mode!==c.dataset.rmode&&(e.mode=c.dataset.rmode,e.mode==="range"&&e.dates.length>1&&(e.dates=Be(e.dates[0],e.dates[e.dates.length-1],e.skipWeekends)),h())})),r(".skip-weekends",a)?.addEventListener("change",c=>{e.skipWeekends=c.target.checked,i.setSkipWeekends(c.target.checked)})}function R(){return`
      <div class="field">
        ${x("off",n.note,"day-note")}
      </div>`}function F(){let i=n.blocks.length?V(n.blocks[n.blocks.length-1].end):0,c=n.blocks.length<8&&i<=$e-ee;return`
      <div class="field">
        <div class="label-row">
          <span class="label">Hours</span>
          <span class="muted small">${n.blocks.length>1?`${n.blocks.length} time blocks`:""}</span>
        </div>
        <div class="form-summary">
          <div class="form-timeline">${oe({...n})}</div>
          <div class="form-totals">${Te(n)}</div>
        </div>
        <div class="blocks">${n.blocks.map(b).join("")}</div>
        ${c?`<button type="button" class="btn btn-dashed btn-block add-block">+ Add time block
                 <span class="btn-sub">e.g. Away for a break or an appointment</span></button>`:""}
      </div>`}let K=i=>me(Math.max(0,V(i.end)-V(i.start)));function b(i,c){let y=n.blocks.length>1,g=i.kind==="remote"||i.kind==="away";return`
      <div class="block-card block-${i.kind}" data-i="${c}">
        <div class="block-head">
          <span class="small muted">${y?`Block ${c+1} \xB7 `:""}<b class="block-len">${K(i)}</b></span>
          ${y?`<button type="button" class="icon-btn block-remove" aria-label="Remove block ${c+1}" title="Remove">\u2715</button>`:""}
        </div>
        <div class="kind-picker" role="radiogroup" aria-label="Where, block ${c+1}">
          ${["onsite","remote","away"].map($=>{let O=i.kind===$;return`<button type="button" class="kind-btn kind-${$}${O?" selected":""}" role="radio"
                aria-checked="${O}" data-kind="${$}"><span aria-hidden="true">${q[$].icon}</span>${q[$].label}</button>`}).join("")}
        </div>
        <div class="time-inputs">
          <div class="time-box"><span>From</span>${Ie("start",i.start,`Block ${c+1} start`)}</div>
          <span class="time-sep" aria-hidden="true">\u2013</span>
          <div class="time-box"><span>To</span>${Ie("end",i.end,`Block ${c+1} end`)}</div>
        </div>
        <div class="range">
          <div class="range-track"><div class="range-fill"></div></div>
          <input type="range" class="range-start" min="0" max="${pe}" step="${ee}" aria-label="Block ${c+1} start slider" />
          <input type="range" class="range-end" min="0" max="${pe}" step="${ee}" aria-label="Block ${c+1} end slider" />
        </div>
        ${g?x(i.kind,i.note,`note-${c}`,{folded:!0}):""}
      </div>`}function x(i,c,y,{folded:g=!1}={}){return g&&!c?`
        <button type="button" class="text-btn add-note" data-kind="${i}" data-id="${y}">\u{1F4AC} Add a note</button>
        <template class="note-template">${x(i,c,y)}</template>`:`
      <div class="note-field">
        <label class="note-label" for="${y}">Note <span class="muted small">(optional, everyone can see it)</span></label>
        <div class="note-chips">
          ${Ut[i].map($=>`<button type="button" class="note-chip" data-note="${m($)}">${m($)}</button>`).join("")}
        </div>
        <input type="text" id="${y}" class="note-input" maxlength="${140}"
          placeholder="${m(Yt[i])}" value="${m(c||"")}" />
      </div>`}function W(i){return`
      <li class="my-entry" data-id="${m(i.id)}">
        <div class="my-entry-top">
          <div class="my-entry-main">
            <div class="my-entry-day">${m(B(i.date,{long:!0}))}</div>
            <div class="muted small">${i.off?m(i.note||"Day off"):`Working ${me(he(i).work)}`}</div>
          </div>
          ${se(ue(i))}
        </div>
        ${i.off?"":`${oe(i,{compact:!0})}${ie(i)}`}
        <div class="my-entry-actions">
          <button type="button" class="text-btn act-edit">\u270F\uFE0F Edit</button>
          <button type="button" class="text-btn act-notify">\u{1F4E3} Notify team</button>
          <button type="button" class="text-btn danger act-delete">\u{1F5D1}\uFE0F Delete</button>
        </div>
      </li>`}function w(){let i=r(".schedule-form",a),c=r(".form-error",a),y=[];e?N():ke(i,g=>{k(g),h()},{onCalendar:()=>ve({title:"Choose days",selected:[n.date],marked:new Set(s.map(g=>g.date)),allowSeveral:!0,onDone:(g,$,O)=>{g.length===1?k(g[0]):te(g,$==="pick"?"pick":"range",O),h()}})}),M(".mini-switch button",a).forEach(g=>g.addEventListener("click",()=>{let $=g.dataset.mode==="many";if($!==!!e){if($)te([n.date],"range");else{let O=e.dates[0]||n.date;e=null,k(O)}h()}})),M(".type-btn",a).forEach(g=>g.addEventListener("click",()=>{let $=g.dataset.off==="true";$!==n.off&&(n.off=$,!$&&n.blocks.length===0&&(n.blocks=f(n.date).blocks),h())})),n.off?xe(r(".note-field",a),g=>n.note=g):(M(".block-card",a).forEach(g=>Le(g,Number(g.dataset.i),c,y)),r(".add-block",a)?.addEventListener("click",Lt)),r(".delete-current",a)?.addEventListener("click",()=>Ke(n.id)),r(".notify-current",a)?.addEventListener("click",()=>{let g=s.find($=>$.id===n.id);g&&re(g)}),i.addEventListener("submit",async g=>{if(g.preventDefault(),!y.map(O=>O.commit()).every(Boolean)){c.textContent="Check the times: hours 00\u201323, minutes 00\u201359.";return}let $=r('button[type="submit"]',i);$.disabled=!0,l=!0;try{e?await J():await fe()}catch(O){c.textContent=O.message,$.disabled=!1}finally{l=!1}})}function _(i){let c=i.blocks.find(y=>y.kind!=="away");if(c)try{localStorage.setItem($t,c.kind)}catch{}}async function fe(){let i=await t.save({...n,name:o.name,email:o.email});_(i),n=v(i),await h(),I("Saved. Your team can see it now.",{label:"\u{1F4E3} Notify team",onClick:()=>re(i)})}function te(i,c,y=!0){e={mode:c,dates:[...i].sort(),skipWeekends:y},n={...v(n),id:null},n.off&&(n.blocks=[])}async function J(){let i=S();if(i.length===0)throw new Error("Pick at least one day.");let c=[];for(let $ of i){let O=s.find(X=>X.date===$);c.push(await t.save({...n,id:O?.id??null,date:$,name:o.name,email:o.email}))}_(c[0]),e=null,n=v(c[0]),await h();let y={...c[0],dates:i},g=i.length===1;I(`Saved ${i.length} day${g?"":"s"}. Your team can see ${g?"it":"them"} now.`,{label:"\u{1F4E3} Notify team",onClick:()=>re(y)})}function Le(i,c,y,g){let $=n.blocks[c],O=r(".range-start",i),X=r(".range-end",i),Ue=r(".range-fill",i);function ce(){let j=V($.start),de=V($.end);O.value=Math.min(j,pe),X.value=Math.min(de,pe),Ue.style.left=`${j/(24*60)*100}%`,Ue.style.right=`${100-de/(24*60)*100}%`,r(".block-len",i).textContent=K($),r(".form-timeline",a).innerHTML=oe({...n}),r(".form-totals",a).innerHTML=Te(n)}let Ye=We(r('.time-field[data-name="start"]',i),j=>{$.start=j,y.textContent="",ce()}),Ve=We(r('.time-field[data-name="end"]',i),j=>{$.end=j,y.textContent="",ce()});g.push(Ye,Ve),O.addEventListener("input",()=>{let j=Math.max(0,Math.min(Number(O.value),V($.end)-ee));O.value=j,$.start=z(j),Ye.set($.start),ce()}),X.addEventListener("input",()=>{let j=Math.min($e,Math.max(Number(X.value),V($.start)+ee));X.value=Math.min(j,pe),$.end=z(j),Ve.set($.end),ce()}),M(".kind-btn",i).forEach(j=>j.addEventListener("click",()=>{$.kind=j.dataset.kind,$.kind==="onsite"&&($.note=""),h()}));let Xe=r(".note-field",i);Xe&&xe(Xe,j=>$.note=j),r(".add-note",i)?.addEventListener("click",j=>{let de=r(".note-template",i),Se=de.content.firstElementChild.cloneNode(!0);j.currentTarget.replaceWith(Se),de.remove(),xe(Se,Ct=>$.note=Ct),r(".note-input",Se).focus()}),r(".block-remove",i)?.addEventListener("click",()=>{n.blocks.splice(c,1),h()}),ce()}function xe(i,c){let y=r(".note-input",i);y.addEventListener("input",()=>c(y.value)),M(".note-chip",i).forEach(g=>g.addEventListener("click",()=>{y.value=g.dataset.note,c(y.value),y.focus()}))}function Lt(){let i=n.blocks[n.blocks.length-1],c=i?V(i.end):8*60;if(c>$e-ee)return;let y=i&&i.kind!=="away"?i.kind:d();n.blocks.push({start:z(c),end:z(Math.min(c+180,$e)),kind:y,note:""}),h().then(()=>{let g=M(".block-card",a);g[g.length-1]?.scrollIntoView({behavior:"smooth",block:"center"})})}function xt(){M(".my-entry",a).forEach(i=>{let c=s.find(y=>y.id===i.dataset.id);r(".act-edit",i).addEventListener("click",async()=>{e=null,n=v(c),n.off&&(n.blocks=[]),await h();let y=r(".schedule-form",a);y.scrollIntoView({behavior:"smooth",block:"start"}),y.classList.add("flash"),setTimeout(()=>y.classList.remove("flash"),1200)}),r(".act-notify",i).addEventListener("click",()=>re(c)),r(".act-delete",i).addEventListener("click",()=>Ke(c.id))})}async function Ke(i){let c=s.find(g=>g.id===i);if(!(!c||!await Je({title:`Delete ${B(c.date,{long:!0})}?`,body:`<p class="muted">Your colleagues won't see this day any more.</p>`,confirmLabel:"Delete",danger:!0}))){try{await t.remove(i,o.email)}catch(g){I(g.message);return}n.id===i&&(n=f(c.date)),await h(),I("Day deleted.",{label:"Undo",onClick:async()=>{await t.save({...c,id:null}),!e&&n.date===c.date&&(await p(),k(c.date),await h()),I("Restored.")}})}}async function re(i){try{let[c]=await Promise.all([t.listUsers(),p()]);yt({entry:i,emails:c.filter(y=>y!==o.email),store:t})}catch(c){I(c.message)}}let _e=T(),St=setInterval(()=>{if(T()===_e)return;_e=T();let i=a&&r(".schedule-form",a);a&&!l&&!(i&&i.contains(document.activeElement))&&h()},6e4),Dt=t.onChange(async()=>{if(!a)return;let i=r(".schedule-form",a);if(!l){if(i&&i.contains(document.activeElement)){await p(),A();return}h()}});return{dispose(){Dt(),clearInterval(St),a=null},mount(i){a=i,h()},unmount(){a=null},async showDate(i){await p(),e=null,k(i)},async notifyFor(i){await p();let c=s.find(y=>y.date===i);c&&re(c)}}}var Fe='<img src="assets/logo.png" alt="" />',He=null;async function le(){if(!He){let[t,o]=await Promise.all([import("./chunks/auth-XKYRWU4U.js"),import("./chunks/supabase-store-6TUSR6SE.js")]);He={...t,SupabaseStore:o.SupabaseStore}}return He}function Vt(){return typeof Office>"u"?Promise.resolve():new Promise(t=>{Office.onReady(()=>t()),setTimeout(t,3e3)})}async function Et(){if(!G){let t=st();return be(t)?Ee(t):Pe(t)}Xt("Checking your sign-in\u2026");try{let{currentUser:t}=await le(),o=await t();return o?be(o)?Ee(o):Pe(o):we()}catch(t){we(t.message)}}function Xt(t){r("#app").innerHTML=`<p class="loading muted">${m(t)}</p>`}function we(t=""){r("#app").innerHTML=`
    <section class="welcome">
      <div class="logo-mark">${Fe}</div>
      <h1>Whereabouts</h1>
      <p class="muted">See who's in the office today.</p>

      <button type="button" class="btn btn-ms btn-block sign-in">
        <span class="ms-logo" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
        Sign in with Microsoft
      </button>
      <p class="small muted">Use the Microsoft account you use for Outlook. No new password, nothing to set up.</p>
      <p class="form-error sign-in-error" role="alert">${m(t)}</p>
    </section>`;let o=r(".sign-in");o.addEventListener("click",async()=>{o.disabled=!0,r(".sign-in-error").textContent="";try{let{signIn:a}=await le(),s=await a();be(s)?Ee(s):Pe(s)}catch(a){o.disabled=!1,r(".sign-in-error").textContent=a.message||"Sign-in didn't work. Please try again."}})}function Pe(t){r("#app").innerHTML=`
    <section class="welcome">
      <div class="logo-mark">${Fe}</div>
      <h1>Whereabouts</h1>
      <p class="muted">See who's in the office today.</p>

      <div class="card identity-card">
        <span class="avatar avatar-lg" aria-hidden="true">${m(Q(t.name))}</span>
        <div>
          <div class="identity-name">${m(t.name)}</div>
          <div class="muted">${m(t.email)}</div>
        </div>
      </div>

      <p class="small muted">This is the ${G?"Microsoft":"Outlook"} account we'll use. Your colleagues will see your name and the hours you share.</p>
      <button type="button" class="btn btn-primary btn-block confirm-yes">Yes, that's me</button>
      ${G?'<button type="button" class="btn btn-ghost-neutral btn-block confirm-no">Not me \u2013 use another account</button>':'<p class="small muted demo-note">Demo mode: data stays in this browser.</p>'}
    </section>`,r(".confirm-yes").addEventListener("click",()=>{ot(t),Ee(t)}),r(".confirm-no")?.addEventListener("click",async()=>{let{signOut:o}=await le();await o(),we()})}async function Ee(t){let o=G?new(await le()).SupabaseStore(t):new ye;r("#app").innerHTML=`
    <header class="topbar">
      <div class="brand">
        <span class="logo-mark small">${Fe}</span>
        <span class="brand-name">Whereabouts</span>
      </div>
      <button type="button" class="avatar avatar-btn" title="${m(t.name)} \xB7 ${m(t.email)}"
        aria-label="Account: ${m(t.name)}">${m(Q(t.name))}</button>
    </header>

    <nav class="tabs" role="tablist">
      <button type="button" class="tab selected" role="tab" aria-selected="true" data-tab="team">\u{1F465} Team</button>
      <button type="button" class="tab" role="tab" aria-selected="false" data-tab="mine">\u{1F5D3}\uFE0F My schedule</button>
    </nav>

    <main id="view" tabindex="-1"></main>
    ${G?"":'<p class="demo-banner">Demo mode \xB7 data stays in this browser</p>'}
  `;let a=wt({store:o,user:t}),s={team:pt({store:o,user:t,onAddHours:f=>e("mine",f),onNotify:f=>a.notifyFor(f)}),mine:a},n;async function e(f,v){n?.unmount(),n=s[f],v&&await n.showDate(v),M(".tab").forEach(k=>{let p=k.dataset.tab===f;k.classList.toggle("selected",p),k.setAttribute("aria-selected",String(p))}),n.mount(r("#view")),r("#view").scrollTop=0}M(".tab").forEach(f=>f.addEventListener("click",()=>e(f.dataset.tab)));let l=()=>{};function d(){l(),s.team.dispose(),s.mine.dispose(),o.dispose?.()}G&&(l=(await le()).onSignedOut(()=>{d(),we("You've been signed out. Please sign in again.")})),r(".avatar-btn").addEventListener("click",async()=>{await Ge({title:t.name,body:`<p class="muted">${m(t.email)}</p>`,actions:[{label:"Close",value:null,kind:"primary"},{label:"Sign out on this device",value:"signout",kind:"plain"}]})==="signout"&&(d(),it(),G&&await(await le()).signOut(),Et())}),e("team")}Vt().then(Et);
