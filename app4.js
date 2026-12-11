const fmtD=d=>d?new Date(d).toLocaleDateString("ar-EG"):"—";
const todayStr=()=>new Date().toISOString().slice(0,10);
const d10=d=>d?String(d).slice(0,10):"";
const addDays=(d,n)=>{const x=new Date(d10(d));x.setDate(x.getDate()+n);return x.toISOString().slice(0,10);};
const diffDays=(a,b)=>Math.round((new Date(d10(b))-new Date(d10(a)))/86400000);
const subLabel={active:"نشط",frozen:"مجمّد",cancelled:"موقوف",expired:"منتهي"};
function subInfo(s){
 if(!s)return '<div class="empty">لا يوجد اشتراك مسجل</div>';
 const left=diffDays(todayStr(),s.end_date);
 const st=(s.status==="active"&&left<0)?"expired":s.status;
 return `<div class="item" style="display:block"><strong>${subLabel[st]||esc(st)}</strong><small>من ${fmtD(s.start_date)} إلى ${fmtD(s.end_date)}${st==="active"?" · متبقي "+left+" يوم":""}</small></div>`;
}
async function openClientDetail(id){
 currentClientId=id;const c=coachClients.find(x=>x.id===id);const box=$("clientDetail");
 box.classList.remove("hidden");box.innerHTML='<div class="empty">جاري التحميل...</div>';
 const [n,w,b,ci,sb]=await Promise.all([
  db.from("nutrition_plans").select("title,daily_calories,protein,carbs,fats").eq("client_id",id),
  db.from("workout_plans").select("title").eq("client_id",id),
  db.from("bodyweight_logs").select("weight,recorded_at").eq("client_id",id).order("recorded_at",{ascending:false}).limit(10),
  db.from("daily_checkins").select("check_date,sleep_hours,water_ml").eq("client_id",id).order("check_date",{ascending:false}).limit(14),
  db.from("subscriptions").select("id,start_date,end_date,status,frozen_at").eq("client_id",id).order("end_date",{ascending:false}).limit(1)
 ]);
 const li=(a,f)=>a.error?'<div class="empty">تعذر التحميل: '+esc(a.error.message)+'</div>':(a.data&&a.data.length)?a.data.map(f).join(""):'<div class="empty">لا يوجد</div>';
 const sub=(sb.data&&sb.data[0])||null;
 box.innerHTML=`<h2>${esc(c.full_name)}</h2><p class="muted">${esc(c.phone||"")}</p>
 <h3>الاشتراك</h3>${sb.error?'<div class="empty">تعذر التحميل: '+esc(sb.error.message)+'</div>':subInfo(sub)}
 <div class="formgrid section"><div class="field"><label>تاريخ البداية</label><input id="subStart" type="date" value="${sub?d10(sub.start_date):todayStr()}"></div><div class="field"><label>عدد الأيام (اختياري)</label><input id="subDays" type="number" min="1" placeholder="اكتب أي عدد أيام"></div><div class="field"><label>تاريخ النهاية</label><input id="subEnd" type="date" value="${sub?d10(sub.end_date):""}"></div></div>
 <div class="actions"><button type="button" data-act="save">حفظ الاشتراك</button><button type="button" class="secondary" data-act="freeze">${sub&&sub.status==="frozen"?"إلغاء التجميد":"تجميد"}</button><button type="button" class="danger" data-act="cancel">إيقاف الاشتراك</button></div>
 <div id="subMsg" class="message hidden"></div>
 <h3 class="section">المتابعة اليومية (نوم ومياه)</h3><div class="list">${li(ci,r=>`<div class="item"><strong>${fmtD(r.check_date)}</strong><small>نوم ${r.sleep_hours??"—"} ساعة · مياه ${r.water_ml!=null?(r.water_ml/1000).toFixed(1):"—"} لتر</small></div>`)}</div>
 <h3 class="section">خطط التغذية</h3><div class="list">${li(n,p=>`<div class="item"><div><strong>${esc(p.title)}</strong><small>${p.daily_calories} سعر · بروتين ${p.protein} · كارب ${p.carbs} · دهون ${p.fats}</small></div></div>`)}</div>
 <h3 class="section">خطط التدريب</h3><div class="list">${li(w,p=>`<div class="item"><strong>${esc(p.title)}</strong></div>`)}</div>
 <h3 class="section">آخر الأوزان</h3><div class="list">${li(b,r=>`<div class="item"><strong>${r.weight} كجم</strong><small>${fmtD(r.recorded_at)}</small></div>`)}</div>`;
 const sS=$("subStart"),sD=$("subDays"),sE=$("subEnd");
 const fromDays=()=>{if(sS.value&&+sD.value>0)sE.value=addDays(sS.value,+sD.value);};
 sD.oninput=fromDays;sS.onchange=()=>{if(+sD.value>0)fromDays();else if(sE.value)sD.value=diffDays(sS.value,sE.value);};
 sE.onchange=()=>{if(sS.value&&sE.value)sD.value=diffDays(sS.value,sE.value);};
 box.querySelectorAll("[data-act]").forEach(btn=>btn.onclick=()=>changeSub(id,sub,btn.dataset.act));
 box.scrollIntoView({behavior:"smooth"});
}
async function changeSub(id,sub,act){
 let upd=null;
 if(act==="save"){
  const s=$("subStart").value,e=$("subEnd").value;
  if(!s||!e){showMessage("subMsg","اختر تاريخ البداية وتاريخ النهاية (أو اكتب عدد الأيام)",true);return;}
  if(e<s){showMessage("subMsg","تاريخ النهاية قبل تاريخ البداية",true);return;}
  upd={start_date:s,end_date:e,status:"active",frozen_at:null};
 }else if(act==="freeze"){
  if(!sub){showMessage("subMsg","لا يوجد اشتراك لتجميده",true);return;}
  if(sub.status==="frozen"){
   const d=Math.max(0,Math.round((Date.now()-new Date(sub.frozen_at).getTime())/86400000));
   upd={status:"active",frozen_at:null,end_date:addDays(sub.end_date,d)};
  }else upd={status:"frozen",frozen_at:new Date().toISOString()};
 }else if(act==="cancel"){
  if(!sub){showMessage("subMsg","لا يوجد اشتراك",true);return;}
  upd={status:"cancelled"};
 }
 let res;
 if(sub)res=await db.from("subscriptions").update(upd).eq("id",sub.id);
 else res=await db.from("subscriptions").insert({client_id:id,...upd});
 if(res.error){showMessage("subMsg","تعذر الحفظ: "+res.error.message,true);return;}
 await openClientDetail(id);showMessage("subMsg","تم تحديث الاشتراك");
}
const _loadClientData=loadClientData;
loadClientData=async function(uid){
 await _loadClientData(uid);
 if(!currentClientId)return;
 let el=$("mySub");
 if(!el){el=document.createElement("section");el.id="mySub";el.className="panel";el.style.marginBottom="12px";$("clientView").prepend(el);}
 const {data,error}=await db.from("subscriptions").select("start_date,end_date,status").eq("client_id",currentClientId).order("end_date",{ascending:false}).limit(1);
 el.innerHTML="<h3>اشتراكي</h3>"+(error?'<div class="empty">تعذر تحميل الاشتراك</div>':subInfo(data&&data[0]));
};
