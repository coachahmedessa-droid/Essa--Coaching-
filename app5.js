(function(){const s=document.createElement("style");s.textContent=`.plan-head{padding:14px;border-radius:16px;background:linear-gradient(125deg,var(--wine2),var(--wine));color:#fff}.plan-head b{display:block;font-size:18px}.plan-head small{color:#f3e8eb}.ex-card{background:#fff;border:1px solid var(--line);border-radius:16px;padding:14px;margin-top:12px;box-shadow:var(--shadow)}.ex-top{display:flex;justify-content:space-between;align-items:center;gap:8px}.ex-name{font-weight:800;color:var(--wine2);font-size:16px}.ex-meta{color:var(--muted);font-size:12px;margin-top:2px}.ex-vid{background:var(--blue);color:var(--wine2);border-radius:10px;padding:6px 12px;font-size:12px;font-weight:700;text-decoration:none;white-space:nowrap}.set-grid{display:grid;grid-template-columns:34px 1fr 1fr 1fr;gap:8px;align-items:center;margin-top:8px}.set-grid.h{color:var(--muted);font-size:11px;font-weight:700;text-align:center}.set-grid .n{width:30px;height:30px;border-radius:50%;background:var(--blue2);color:var(--wine);display:grid;place-items:center;font-weight:800}.set-grid input{padding:10px 4px;text-align:center}.set-prev{grid-column:1/-1;font-size:11px;color:var(--muted);margin-top:-4px;padding-right:42px}`;document.head.appendChild(s);})();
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
  return `<div class="ex-card" data-ex="${x.id}"><div class="ex-top"><div><div class="ex-name">${esc(x.name)}</div><div class="ex-meta">${s.length} مجموعات${s[0]?" · راحة "+s[0].rest_seconds+" ث":""}${x.notes?" · "+esc(x.notes):""}</div></div>${x.video_url?`<a class="ex-vid" href="${esc(x.video_url)}" target="_blank" rel="noopener">▶ فيديو</a>`:""}</div>
  <div class="set-grid h"><span></span><span>الوزن (كجم)</span><span>التكرار</span><span>RIR</span></div>
  ${s.map(y=>{const l=last[x.id+"_"+y.set_number];return `<div class="set-grid" data-set="${y.set_number}"><span class="n">${y.set_number}</span><input type="number" step="0.5" min="0" inputmode="decimal" class="f-w" placeholder="0"><input type="number" min="0" inputmode="numeric" class="f-r" placeholder="${esc(y.target_reps)}"><input type="number" step="0.5" min="0" inputmode="decimal" class="f-i" placeholder="${y.target_rir??""}">${l?`<div class="set-prev">آخر مرة: ${l.weight} كجم × ${l.reps}${l.rir!=null?" · RIR "+l.rir:""}</div>`:""}</div>`}).join("")}
  <div class="actions"><button type="button" class="save-ex">حفظ التمرين</button></div><div class="message hidden ex-msg"></div></div>`}).join("")||'<div class="empty">لا توجد تمارين في هذه الخطة</div>'}</div>`).join("");
 box.querySelectorAll(".ex-card").forEach(card=>{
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
const _l5=loadClientData;
loadClientData=async function(uid){await _l5(uid);await renderWorkout();};
