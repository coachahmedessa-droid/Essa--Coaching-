async function openClientDetail(id){
 currentClientId=id;const c=coachClients.find(x=>x.id===id);const box=$("clientDetail");box.classList.remove("hidden");box.innerHTML='<div class="empty">جاري التحميل...</div>';
 const [n,w,b]=await Promise.all([
  db.from("nutrition_plans").select("title,daily_calories,protein,carbs,fats,active").eq("client_id",id),
  db.from("workout_plans").select("title,active").eq("client_id",id),
  db.from("bodyweight_logs").select("weight,recorded_at").eq("client_id",id).order("recorded_at",{ascending:false}).limit(10)
 ]);
 const li=(a,f)=>(a.data&&a.data.length)?a.data.map(f).join(""):'<div class="empty">لا يوجد</div>';
 box.innerHTML=`<h2>${esc(c.full_name)}</h2><p class="muted">${esc(c.phone||"")}</p><h3>خطط التغذية</h3><div class="list">${li(n,p=>`<div class="item"><div><strong>${esc(p.title)}</strong><small>${p.daily_calories} سعر · بروتين ${p.protein} · كارب ${p.carbs} · دهون ${p.fats}</small></div></div>`)}</div><h3 class="section">خطط التدريب</h3><div class="list">${li(w,p=>`<div class="item"><strong>${esc(p.title)}</strong></div>`)}</div><h3 class="section">آخر الأوزان</h3><div class="list">${li(b,r=>`<div class="item"><strong>${r.weight} كجم</strong><small>${new Date(r.recorded_at).toLocaleDateString("ar-EG")}</small></div>`)}</div>`;
 box.scrollIntoView({behavior:"smooth"});
}

async function loadClientData(uid){
 const {data:cl,error}=await db.from("clients").select("id").eq("user_id",uid).single();
 if(error||!cl){$("myNutritionContent").innerHTML='<div class="empty">لا يوجد ملف عميل مرتبط بحسابك</div>';return;}
 currentClientId=cl.id;const id=cl.id;
 const [np,ml,fi,wp,ex,st,bw]=await Promise.all([
  db.from("nutrition_plans").select("*").eq("client_id",id).eq("active",true),
  db.from("meals").select("*").eq("client_id",id).order("sort_order"),
  db.from("food_items").select("*").eq("client_id",id),
  db.from("workout_plans").select("*").eq("client_id",id).eq("active",true),
  db.from("exercises").select("*").eq("client_id",id).order("sort_order"),
  db.from("exercise_sets").select("*").eq("client_id",id).order("set_number"),
  db.from("bodyweight_logs").select("weight,recorded_at").eq("client_id",id).order("recorded_at",{ascending:false}).limit(15)
 ]);
 const meals=ml.data||[],foods=fi.data||[],exs=ex.data||[],sets=st.data||[];
 $("myNutritionContent").innerHTML=(np.data||[]).map(p=>`<div class="item" style="display:block"><strong>${esc(p.title)}</strong><small>${p.daily_calories} سعر · بروتين ${p.protein} · كارب ${p.carbs} · دهون ${p.fats}</small>${meals.filter(m=>m.plan_id===p.id).map(m=>`<div class="section"><b>${esc(m.title)}</b> <small>${esc(m.notes||"")}</small>${foods.filter(f=>f.meal_id===m.id).map(f=>`<small>• ${esc(f.name)} — ${f.quantity} ${esc(f.unit)} (${f.calories} سعر)</small>`).join("")}</div>`).join("")}</div>`).join("")||'<div class="empty">لم يتم تعيين خطة غذائية بعد</div>';
 $("myWorkoutContent").innerHTML=(wp.data||[]).map(p=>`<div class="item" style="display:block"><strong>${esc(p.title)}</strong><small>${esc(p.notes||"")}</small>${exs.filter(x=>x.workout_id===p.id).map(x=>{const s=sets.filter(y=>y.exercise_id===x.id);return `<div class="section"><b>${esc(x.name)}</b>${x.video_url?` <a href="${esc(x.video_url)}" target="_blank" rel="noopener">فيديو</a>`:""}<small>${s.length} مجموعات × ${esc(s[0]?s[0].target_reps:"")} · RIR ${s[0]?s[0].target_rir:""} · راحة ${s[0]?s[0].rest_seconds:""} ث</small></div>`}).join("")}</div>`).join("")||'<div class="empty">لم يتم تعيين خطة تدريب بعد</div>';
 $("weightHistory").innerHTML=(bw.data||[]).map(r=>`<div class="item"><strong>${r.weight} كجم</strong><small>${new Date(r.recorded_at).toLocaleDateString("ar-EG")}</small></div>`).join("")||'<div class="empty">لا توجد أوزان مسجلة</div>';
}

$("checkinForm").onsubmit=async e=>{
 e.preventDefault();if(!currentClientId)return;
 const {error}=await db.from("daily_checkins").insert({client_id:currentClientId,check_date:new Date().toISOString().slice(0,10),sleep_hours:+$("sleepHours").value,water_ml:Math.round(+$("waterLiters").value*1000),notes:$("checkinNotes").value.trim()});
 if(error){showMessage("checkinMessage",error.message,true);return;}
 if($("bodyWeight").value){const {error:e2}=await db.from("bodyweight_logs").insert({client_id:currentClientId,weight:+$("bodyWeight").value});if(e2){showMessage("checkinMessage",e2.message,true);return;}}
 showMessage("checkinMessage","تم حفظ المتابعة");$("checkinForm").reset();await loadClientData(currentUser.id);
};

$("loginForm").onsubmit=async e=>{
 e.preventDefault();const btn=$("loginBtn");btn.disabled=true;hideMessage("loginMessage");
 try{
  if(!db){showMessage("loginMessage","مكتبة Supabase غير محمّلة. حدّث الصفحة.",true);return;}
  const {data,error}=await db.auth.signInWithPassword({email:$("loginEmail").value.trim(),password:$("loginPassword").value});
  if(error){showMessage("loginMessage","خطأ تسجيل الدخول: "+error.message,true);return;}
  await loadProfile(data.user);
 }catch(err){showMessage("loginMessage","خطأ غير متوقع: "+(err.message||err),true);}
 finally{btn.disabled=false;}
};
$("logoutBtn").onclick=async()=>{await db.auth.signOut();showLogin();};
window.addEventListener("unhandledrejection",ev=>{showMessage("loginMessage","خطأ: "+((ev.reason&&ev.reason.message)||ev.reason),true);});
window.addEventListener("error",ev=>{showMessage("loginMessage","خطأ في الصفحة: "+ev.message,true);});
if(db){db.auth.getSession().then(({data})=>{if(data.session)return loadProfile(data.session.user);}).catch(err=>showMessage("loginMessage","خطأ: "+(err.message||err),true));}
