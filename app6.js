(function(){const s=document.createElement("style");s.textContent=`.ex-video{width:100%;max-height:260px;border-radius:12px;background:#000;margin-top:10px;display:block}.add-set{background:var(--blue);color:var(--wine2);margin-top:10px;width:100%}.log-day{border:1px solid var(--line);background:#fff;border-radius:14px;padding:12px;margin-top:10px}.log-day h4{margin:0 0 6px;color:var(--wine2)}.log-ex{margin-top:6px}.log-ex b{color:var(--wine)}.log-ex small{display:block;color:var(--muted)}`;document.head.appendChild(s);})();
const isVid=u=>/\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(u||"")||/\/storage\/v1\/object\//.test(u||"");
function setRow(n,repsT,rirT,prev){
 return `<div class="set-grid" data-set="${n}"><span class="n">${n}</span><input type="number" step="0.5" min="0" inputmode="decimal" class="f-w" placeholder="0"><input type="number" min="0" inputmode="numeric" class="f-r" placeholder="${esc(repsT||"")}"><input type="number" step="0.5" min="0" inputmode="decimal" class="f-i" placeholder="${repsT==null&&rirT==null?"":(rirT??"")}"><div class="set-prev">${repsT?"الهدف: "+esc(repsT)+" تكرار"+(rirT!=null?" · RIR "+rirT:""):""}${prev?(repsT?" · ":"")+"آخر مرة: "+prev.weight+" كجم × "+prev.reps+(prev.rir!=null?" · RIR "+prev.rir:""):""}</div></div>`;
}
async function renderWorkout(){
 const cid=currentClientId;if(!cid)return;const box=$("myWorkoutContent");
 const [wp,ex,st,lg]=await Promise.all([
  db.from("workout_plans").select("id,title,notes").eq("client_id",cid).eq("active",true),
  db.from("exercises").select("id,workout_id,name,video_url,notes,sort_order").eq("client_id",cid).order("sort_order"),
  db.from("exercise_sets").select("exercise_id,set_number,target_reps,target_rir,rest_seconds").eq("client_id",cid).order("set_number"),
  db.from("set_logs").select("exercise_id,set_number,weight,reps,rir,logged_at").eq("client_id",cid).order("logged_at",{ascending:false}).limit(300)
 ]);
 const err=wp.error||ex.error||st.error;
 if(err){box.innerHTML='<div class="empty">تعذر تحميل الخطة: '+esc(err.message)+'</div>';return;}
 const last={};(lg.data||[]).forEach(r=>{const k=r.exercise_id+"_"+r.set_number;if(!last[k])last[k]=r;});
 const plans=wp.data||[],exs=ex.data||[],sets=st.data||[];
 if(!plans.length){box.innerHTML='<div class="empty">لم يتم تعيين خطة تدريب بعد</div>';return;}
 box.innerHTML=plans.map(p=>`<div><div class="plan-head"><b>${esc(p.title)}</b><small>${esc(p.notes||"")}</small></div>${exs.filter(x=>x.workout_id===p.id).map(x=>{
  const s=sets.filter(y=>y.exercise_id===x.id);
  const vid=x.video_url?(isVid(x.video_url)?`<video class="ex-video" controls playsinline preload="metadata" src="${esc(x.video_url)}#t=0.1"></video>`:`<a class="ex-vid" href="${esc(x.video_url)}" target="_blank" rel="noopener">▶ فيديو</a>`):"";
  return `<div class="ex-card" data-ex="${x.id}"><div class="ex-name">${esc(x.name)}</div><div class="ex-meta">${s.length} مجموعات${s[0]?" · راحة "+s[0].rest_seconds+" ث":""}${x.notes?" · "+esc(x.notes):""}</div>${vid}
  <div class="set-grid h"><span></span><span>الوزن (كجم)</span><span>التكرار</span><span>RIR</span></div>
  <div class="sets-wrap">${s.map(y=>setRow(y.set_number,y.target_reps,y.target_rir,last[x.id+"_"+y.set_number])).join("")}</div>
  <button type="button" class="add-set">+ إضافة مجموعة</button>
  <div class="actions"><button type="button" class="save-ex">حفظ التمرين</button></div><div class="message hidden ex-msg"></div></div>`}).join("")||'<div class="empty">لا توجد تمارين في هذه الخطة</div>'}</div>`).join("");
 box.querySelectorAll(".ex-card").forEach(card=>{
  const wrap=card.querySelector(".sets-wrap");
  card.querySelector(".add-set").onclick=()=>{const n=wrap.querySelectorAll(".set-grid").length+1;wrap.insertAdjacentHTML("beforeend",setRow(n,null,null,null));};
  card.querySelector(".save-ex").onclick=async()=>{
   const msg=card.querySelector(".ex-msg"),rows=[];
   card.querySelectorAll(".set-grid[data-set]").forEach(r=>{
    const w=r.querySelector(".f-w").value,rp=r.querySelector(".f-r").value,ri=r.querySelector(".f-i").value;
    if(w!==""&&rp!=="")rows.push({client_id:cid,exercise_id:card.dataset.ex,set_number:+r.dataset.set,weight:+w,reps:+rp,rir:ri===""?null:+ri});
   });
   msg.classList.remove("hidden","error");
   if(!rows.length){msg.textContent="اكتب الوزن والتكرار لمجموعة واحدة على الأقل";msg.classList.add("error");return;}
   const {error}=await db.from("set_logs").insert(rows);
   if(error){msg.textContent="تعذر الحفظ: "+error.message;msg.classList.add("error");return;}
   await renderWorkout();
   const c2=$("myWorkoutContent").querySelector('[data-ex="'+card.dataset.ex+'"] .ex-msg');
   if(c2){c2.textContent="تم حفظ "+rows.length+" مجموعة ✓";c2.classList.remove("hidden");}
  };
 });
}
const _od6=openClientDetail;
openClientDetail=async function(id){
 await _od6(id);
 const box=$("clientDetail");const holder=document.createElement("div");
 holder.innerHTML='<h3 class="section">سجل تمارين العميل</h3><div class="empty">جاري التحميل...</div>';box.appendChild(holder);
 const [lg,ex]=await Promise.all([
  db.from("set_logs").select("exercise_id,set_number,weight,reps,rir,logged_at").eq("client_id",id).order("logged_at",{ascending:false}).limit(200),
  db.from("exercises").select("id,name").eq("client_id",id)
 ]);
 if(lg.error){holder.innerHTML='<h3 class="section">سجل تمارين العميل</h3><div class="empty">تعذر التحميل: '+esc(lg.error.message)+'</div>';return;}
 const names={};(ex.data||[]).forEach(e=>names[e.id]=e.name);
 const days={};(lg.data||[]).forEach(r=>{const d=String(r.logged_at).slice(0,10);((days[d]=days[d]||{})[r.exercise_id]=days[d][r.exercise_id]||[]).push(r);});
 const keys=Object.keys(days);
 holder.innerHTML='<h3 class="section">سجل تمارين العميل</h3>'+(keys.length?keys.map(d=>`<div class="log-day"><h4>${fmtD(d)}</h4>${Object.keys(days[d]).map(eid=>`<div class="log-ex"><b>${esc(names[eid]||"تمرين")}</b>${days[d][eid].sort((a,b)=>a.set_number-b.set_number).map(r=>`<small>مجموعة ${r.set_number}: ${r.weight} كجم × ${r.reps} تكرار${r.rir!=null?" · RIR "+r.rir:""}</small>`).join("")}</div>`).join("")}</div>`).join(""):'<div class="empty">العميل لم يسجل أي تمارين بعد</div>');
};
