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
 const rows=[];for(let i=1;i<=+$("exerciseSets").value;i++)rows.push({client_id:$("exerciseClient").value,exercise_id:ex.id,set_number:i,target_reps:$("exerciseReps").value.trim(),target_rir:+$("exerciseRir").value,rest_seconds:+$("exerciseRest").value});
 const {error:e2}=await db.from("exercise_sets").insert(rows);
 if(e2)showMessage("exerciseMessage",e2.message,true);
 else{showMessage("exerciseMessage","تمت إضافة التمرين والمجموعات");$("exerciseName").value="";$("exerciseVideo").value="";$("exerciseNotes").value="";}
};

document.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>{document.querySelectorAll("[data-tab]").forEach(x=>x.classList.toggle("active",x===b));document.querySelectorAll(".tabPanel").forEach(p=>p.classList.toggle("hidden",p.id!==b.dataset.tab));});
document.querySelectorAll("[data-clienttab]").forEach(b=>b.onclick=()=>{document.querySelectorAll("[data-clienttab]").forEach(x=>x.classList.toggle("active",x===b));document.querySelectorAll(".clientPanel").forEach(p=>p.classList.toggle("hidden",p.id!==b.dataset.clienttab));});
