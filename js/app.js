import { auth } from "./firebase.js";
import { api } from "./api.js";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail, onAuthStateChanged, signOut, updateProfile } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

const $ = id => document.getElementById(id);
const notice = (message, type="success") => { $("notice").textContent=message; $("notice").className=`notice show ${type}`; };
const busy = (form, state) => { const b=form.querySelector("button[type=submit]"); if(b){b.disabled=state;b.dataset.old ||= b.textContent;b.textContent=state?"Please wait…":b.dataset.old;} };
$("year").textContent = new Date().getFullYear();
document.querySelectorAll(".tab").forEach(tab=>tab.addEventListener("click",()=>{
  document.querySelectorAll(".tab").forEach(x=>x.classList.toggle("active",x===tab));
  $("login-form").classList.toggle("hidden",tab.dataset.tab!=="login");
  $("register-form").classList.toggle("hidden",tab.dataset.tab!=="register");
  $("notice").className="notice";
}));
$("register-form").addEventListener("submit",async e=>{
  e.preventDefault(); const f=e.currentTarget; busy(f,true);
  try{
    const cred=await createUserWithEmailAndPassword(auth,$("reg-email").value.trim(),$("reg-password").value);
    await updateProfile(cred.user,{displayName:$("reg-name").value.trim()});
    await sendEmailVerification(cred.user);
    notice("Account created. Check your inbox and verify your email before accessing your workspace.");
  }catch(err){notice(friendly(err),"error");}finally{busy(f,false);}
});
$("login-form").addEventListener("submit",async e=>{
  e.preventDefault();const f=e.currentTarget;busy(f,true);
  try{await signInWithEmailAndPassword(auth,$("login-email").value.trim(),$("login-password").value);}
  catch(err){notice(friendly(err),"error");}finally{busy(f,false);}
});
$("forgot-password").addEventListener("click",async()=>{
  const email=$("login-email").value.trim();if(!email)return notice("Enter your email address first.","error");
  try{await sendPasswordResetEmail(auth,email);notice("Password reset instructions have been sent if the account exists.");}
  catch(err){notice(friendly(err),"error");}
});
$("signout").addEventListener("click",()=>signOut(auth));
$("new-business").addEventListener("click",()=>$("business-dialog").showModal());
$("business-form").addEventListener("submit",async e=>{
  e.preventDefault();const f=e.currentTarget;const submit=f.querySelector('button[type="submit"]');submit.disabled=true;
  try{
    const data={name:$("business-name").value.trim(),category:$("business-category").value,registrationStatus:$("business-status").value,state:$("business-state").value.trim(),phone:$("business-phone").value.trim()};
    await api("/api/businesses",{method:"POST",body:data});
    $("business-dialog").close();f.reset();await loadBusinesses();notice("Business workspace created successfully.");
  }catch(err){notice(friendly(err),"error");}finally{submit.disabled=false;}
});
function friendly(err){
 const map={"auth/email-already-in-use":"This email already has an account.","auth/invalid-credential":"Email or password is incorrect.","auth/weak-password":"Choose a stronger password (at least 8 characters).","auth/invalid-email":"Enter a valid email address.","auth/too-many-requests":"Too many attempts. Please wait and try again."};
 return map[err.code]||err.message||"Something went wrong. Please try again.";
}
async function loadBusinesses(){
 try{const r=await api("/api/businesses");$("business-list").innerHTML="";
  (r.businesses||[]).forEach(b=>{const el=document.createElement("div");el.className="business-item";el.textContent=b.name;const sm=document.createElement("small");sm.textContent=`${b.category||"Business"} · ${b.state||"Nigeria"} · ${b.status||"Workspace"}`;el.append(sm);$("business-list").append(el);});
 }catch(err){notice(err.message,"error");}
}
onAuthStateChanged(auth,async user=>{
 if(!user){$("auth-card").classList.remove("hidden");$("workspace").classList.add("hidden");return;}
 $("auth-card").classList.add("hidden");$("workspace").classList.remove("hidden");$("welcome").textContent=`Welcome, ${user.displayName||user.email}`;
 if(!user.emailVerified){$("workspace").classList.add("hidden");$("auth-card").classList.remove("hidden");notice("Please verify your email address. Open the verification email sent during registration, then sign in again.","error");return;}
 await loadBusinesses();
});

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("./service-worker.js").catch(()=>{});
