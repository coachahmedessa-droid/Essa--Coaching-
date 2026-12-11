const SUPABASE_URL = "https://zgvzqchyykmxdvdatwlg.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_cTAwThD9U163-VhUGEJgyA_C_QQ4lhz";
const $ = id => document.getElementById(id);
function showMessage(id,text,error=false){const el=$(id);el.textContent=text;el.classList.remove("hidden","error");if(error)el.classList.add("error");}
function hideMessage(id){$(id).classList.add("hidden");}
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}

if(typeof supabase==="undefined"){showMessage("loginMessage","تعذر تحميل مكتبة Supabase. تأكد من الاتصال بالإنترنت ثم حدّث الصفحة.",true);}
const db = (typeof supabase!=="undefined") ? supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;
let currentUser=null, currentRole=null, coachClients=[], nutritionPlans=[], workoutPlans=[], currentClientId=null;

function showApp(user){currentUser=user;$("loginView").classList.add("hidden");$("appView").classList.remove("hidden");$("logoutBtn").classList.remove("hidden");$("userEmail").textContent=user.email||"";}
function showLogin(msg=""){currentUser=null;$("appView").classList.add("hidden");$("loginView").classList.remove("hidden");$("logoutBtn").classList.add("hidden");$("userEmail").textContent="";if(msg){showMessage("loginMessage",msg,true);}}

async function loadProfile(user){
 const {data:profile,error}=await db.from("profiles").select("role,full_name").eq("id",user.id).single();
 if(error||!profile){showLogin("تعذر قراءة بيانات الحساب"+(error?": "+error.message:"")+" — راجع جدول profiles وصلاحياته.");return;}
 currentRole=profile.role;showApp(user);
 $("welcomeTitle").textContent="أهلاً "+(profile.full_name||user.email);
 if(profile.role==="coach"){ $("coachView").classList.remove("hidden");$("clientView").classList.add("hidden");await loadCoachData();}
 else if(profile.role==="client"){ $("clientView").classList.remove("hidden");$("coachView").classList.add("hidden");await loadClientData(user.id);}
 else showLogin("نوع الحساب غير معروف.");
}

async function loadCoachData(){
 const {data,error}=await db.from("clients").select("id,user_id,full_name,phone,created_at").eq("coach_id",currentUser.id).order("created_at",{ascending:false});
 if(error){$("clientsList").innerHTML='<div class="empty">تعذر تحميل العملاء: '+esc(error.message)+'</div>';return;}
 coachClients=data||[];$("clientCount").textContent=coachClients.length;
 $("clientsList").innerHTML=coachClients.length?coachClients.map(c=>`<div class="item"><div><strong>${esc(c.full_name)}</strong><small>${esc(c.phone||"بدون هاتف")} · ${esc(c.created_at?new Date(c.created_at).toLocaleDateString("ar-EG"):"")}</small></div><button class="secondary" type="button" data-client="${c.id}">فتح الملف</button></div>`).join(""):'<div class="empty">لسه مفيش عملاء مضافين. استخدم زر «إضافة عميل جديد» لبدء إضافة أول عميل.</div>';
 $("clientsList").querySelectorAll("[data-client]").forEach(b=>b.onclick=()=>openClientDetail(b.dataset.client));
 const ids=coachClients.map(c=>c.id);
 const [np,wp]=await Promise.all([
  ids.length?db.from("nutrition_plans").select("id,client_id,title,active").in("client_id",ids):Promise.resolve({data:[],error:null}),
  ids.length?db.from("workout_plans").select("id,client_id,title,active").in("client_id",ids):Promise.resolve({data:[],error:null})
 ]);
 nutritionPlans=np.data||[];workoutPlans=wp.data||[];
 $("nutritionCount").textContent=nutritionPlans.filter(x=>x.active).length;
 $("workoutCount").textContent=workoutPlans.filter(x=>x.active).length;
 fillSelect("nutritionClient",coachClients);fillSelect("mealClient",coachClients);fillSelect("foodClient",coachClients);fillSelect("workoutClient",coachClients);fillSelect("exerciseClient",coachClients);
 refreshPlanSelects();
 await refreshFoodMeals();
}
function fillSelect(id,items){const el=$(id);el.innerHTML=items.length?items.map(x=>`<option value="${x.id}">${esc(x.full_name)}</option>`).join(""):'<option value="">أضف عميلًا أولاً</option>';}
function refreshPlanSelects(){
 const nclient=$("mealClient").value, eclient=$("exerciseClient").value;
 $("mealPlan").innerHTML=nutritionPlans.filter(p=>p.client_id===nclient).map(p=>`<option value="${p.id}">${esc(p.title)}</option>`).join("")||'<option value="">لا توجد خطة لهذا العميل</option>';
 $("exerciseWorkout").innerHTML=workoutPlans.filter(p=>p.client_id===eclient).map(p=>`<option value="${p.id}">${esc(p.title)}</option>`).join("")||'<option value="">لا توجد خطة لهذا العميل</option>';
}
async function refreshFoodMeals(){
 const cid=$("foodClient").value;
 if(!cid){$("foodMeal").innerHTML='<option value="">اختر العميل والوجبة</option>';return;}
 const {data}=await db.from("meals").select("id,title").eq("client_id",cid).order("sort_order");
 $("foodMeal").innerHTML=(data||[]).map(m=>`<option value="${m.id}">${esc(m.title)}</option>`).join("")||'<option value="">لا توجد وجبات</option>';
}
["mealClient","exerciseClient"].forEach(id=>$(id).addEventListener("change",refreshPlanSelects));
$("foodClient").addEventListener("change",refreshFoodMeals);

$("toggleClientForm").onclick=()=>{$("clientForm").classList.toggle("hidden");hideMessage("clientMessage");};
$("cancelClient").onclick=()=>{$("clientForm").classList.add("hidden");$("clientForm").reset();};

$("clientForm").onsubmit=async e=>{
 e.preventDefault();const btn=$("createClientBtn");btn.disabled=true;showMessage("clientMessage","جاري إنشاء حساب العميل...");
 try{
  const {data,error}=await db.functions.invoke("dynamic-task",{body:{full_name:$("clientName").value.trim(),phone:$("clientPhone").value.trim(),email:$("clientEmail").value.trim(),password:$("clientPassword").value}});
  if(error){let detail=error.message;try{if(error.context){const r=await error.context.clone().json();detail=r.error||r.message||detail;}}catch(_){}showMessage("clientMessage","تعذر إنشاء الحساب: "+detail,true);return;}
  if(!data?.success){showMessage("clientMessage",data?.error||"فشل إنشاء الحساب",true);return;}
  showMessage("clientMessage","تم إنشاء حساب العميل بنجاح. احتفظ ببيانات الدخول المؤقتة وأرسلها للعميل بطريقة آمنة.");
  $("clientForm").reset();await loadCoachData();
 }catch(err){showMessage("clientMessage","خطأ غير متوقع: "+(err.message||err),true);}
 finally{btn.disabled=false;}
};

$("nutritionForm").onsubmit=async e=>{
 e.preventDefault();
 const obj={client_id:$("nutritionClient").value,title:$("nutritionTitle").value.trim(),daily_calories:+$("nutritionCalories").value,protein:+$("nutritionProtein").value,carbs:+$("nutritionCarbs").value,fats:+$("nutritionFats").value,active:true,version:1};
 const {error}=await db.from("nutrition_plans").insert(obj);
 if(error)showMessage("nutritionMessage",error.message,true);
 else{showMessage("nutritionMessage","تم حفظ خطة التغذية");$("nutritionForm").reset();await loadCoachData();}
};
$("mealForm").onsubmit=async e=>{
 e.preventDefault();
 const {error}=await db.from("meals").insert({client_id:$("mealClient").value,plan_id:$("mealPlan").value,title:$("mealTitle").value.trim(),notes:$("mealNotes").value.trim(),sort_order:0});
 if(error)showMessage("mealMessage",error.message,true);
 else{showMessage("mealMessage","تمت إضافة الوجبة");$("mealTitle").value="";$("mealNotes").value="";await refreshFoodMeals();}
};
$("foodForm").onsubmit=async e=>{
 e.preventDefault();
 const {error}=await db.from("food_items").insert({client_id:$("foodClient").value,meal_id:$("foodMeal").value,name:$("foodName").value.trim(),quantity:+$("foodQuantity").value,unit:$("foodUnit").value.trim(),calories:+$("foodCalories").value,protein:+$("foodProtein").value,carbs:+$("foodCarbs").value,fats:+$("foodFats").value});
 if(error)showMessage("foodMessage",error.message,true);
 else{showMessage("foodMessage","تمت إضافة الصنف");["foodName","foodQuantity","foodUnit","foodCalories","foodProtein","foodCarbs","foodFats"].forEach(i=>$(i).value="");}
};
$("workoutForm").onsubmit=async e=>{
 e.preventDefault();
 const {error}=await db.from("workout_plans").insert({client_id:$("workoutClient").value,title:$("workoutTitle").value.trim(),notes:$("workoutNotes").value.trim(),active:true});
 if(error)showMessage("workoutMessage",error.message,true);
 else{showMessage("workoutMessage","تم حفظ خطة التدريب");$("workoutForm").reset();await loadCoachData();}
};
$("exerciseForm").onsubmit=async e=>{
 e.preventDefault();
 const {data:ex,error}=await db.from("exercises").insert({client_id:$("exerciseClient").value,workout_id:$("exerciseWorkout").value,name:$("exerciseName").value.trim(),video_url:$("exerciseVideo").value.trim()||null,notes:$("exerciseNotes").value.trim(),sort_order:0}).select("id").single();
 if(error){showMessage("exerciseMessage",error.message,true);return;}
 const rows=[];for(let i=1;i
