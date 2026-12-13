const json = (data, status=200, headers={}) => new Response(JSON.stringify(data), {status, headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store",...headers}});
const b64u = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/=/g,"").replace(/\+/g,"-").replace(/\//g,"_");
const enc = s => new TextEncoder().encode(s);
function cors(origin, env) {
  const allowed=(env.ALLOWED_ORIGINS||"").split(",").map(x=>x.trim()).filter(Boolean);
  if(!allowed.includes(origin)) return {};
  return {"Access-Control-Allow-Origin":origin,"Vary":"Origin","Access-Control-Allow-Methods":"GET,POST,OPTIONS","Access-Control-Allow-Headers":"Authorization,Content-Type"};
}
async function googleToken(env) {
  const cacheKey="google_access_token";
  const cache=await caches.default.match("https://token-cache.invalid/");
  if(cache){const x=await cache.json();if(x.exp>Date.now()+60000)return x.token;}
  const sa=JSON.parse(env.GOOGLE_SERVICE_ACCOUNT_JSON);
  const now=Math.floor(Date.now()/1000);
  const head=b64u(enc(JSON.stringify({alg:"RS256",typ:"JWT"})));
  const claim=b64u(enc(JSON.stringify({iss:sa.client_email,scope:"https://www.googleapis.com/auth/datastore",aud:"https://oauth2.googleapis.com/token",iat:now,exp:now+3600})));
  const key=await crypto.subtle.importKey("pkcs8",pemBytes(sa.private_key),{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["sign"]);
  const sig=await crypto.subtle.sign("RSASSA-PKCS1-v1_5",key,enc(`${head}.${claim}`));
  const assertion=`${head}.${claim}.${b64u(sig)}`;
  const r=await fetch("https://oauth2.googleapis.com/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body:new URLSearchParams({grant_type:"urn:ietf:params:oauth:grant-type:jwt-bearer",assertion})});
  const d=await r.json();if(!r.ok)throw new Error("Google service authorization failed.");
  const token=d.access_token;
  const response=new Response(JSON.stringify({token,exp:Date.now()+d.expires_in*1000}),{headers:{"Content-Type":"application/json","Cache-Control":`public, max-age=${Math.max(60,d.expires_in-60)}`}});
  await caches.default.put("https://token-cache.invalid/",response);
  return token;
}
function pemBytes(pem){const raw=pem.replace(/-----[^-]+-----/g,"").replace(/\s/g,"");const bin=atob(raw);return Uint8Array.from(bin,c=>c.charCodeAt(0));}
async function verifyUser(request,env){
 const h=request.headers.get("Authorization")||"";if(!h.startsWith("Bearer "))throw new Error("AUTH_REQUIRED");
 const idToken=h.slice(7);
 const r=await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${env.FIREBASE_API_KEY}`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({idToken})});
 const d=await r.json();const u=d.users?.[0];
 if(!r.ok||!u||u.emailVerified!==true)throw new Error("AUTH_OR_EMAIL_VERIFICATION_REQUIRED");
 if(u.localId===undefined)throw new Error("AUTH_INVALID");
 return {uid:u.localId,email:u.email||"",name:u.displayName||""};
}
async function firestore(env,method,path,body){
 const token=await googleToken(env);
 const url=`https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/${path}`;
 const r=await fetch(url,{method,headers:{Authorization:`Bearer ${token}`,"Content-Type":"application/json"},body:body?JSON.stringify(body):undefined});
 const d=await r.json().catch(()=>({}));
 if(!r.ok && r.status!==404)throw new Error("DATABASE_OPERATION_FAILED");
 return {status:r.status,data:d};
}
const str=v=>typeof v==="string"?v.trim():"";
const fsString=s=>({stringValue:s});
function decodeFields(fields={}){const o={};for(const [k,v] of Object.entries(fields)){o[k]=v.stringValue??v.booleanValue??v.integerValue??v.timestampValue??null;}return o;}
async function handle(request,env){
 const origin=request.headers.get("Origin")||"";
 const ch=cors(origin,env);
 if(request.method==="OPTIONS")return new Response(null,{status:204,headers:ch});
 const url=new URL(request.url);
 try{
  if(url.pathname==="/health")return json({ok:true,service:"invoice-x-pro-business-hub-api",version:"0.1.0-phase1"},200,ch);
  if(!url.pathname.startsWith("/api/"))return json({error:"NOT_FOUND"},404,ch);
  const user=await verifyUser(request,env);
  if(url.pathname==="/api/me"&&request.method==="GET"){
   const r=await firestore(env,"GET",`businessHubUsers/${user.uid}`);
   return json({profile:r.status===404?null:decodeFields(r.data.fields)},200,ch);
  }
  if(url.pathname==="/api/me"&&request.method==="POST"){
   const body=await request.json();const displayName=str(body.displayName).slice(0,100);
   const fields={uid:fsString(user.uid),email:fsString(user.email),displayName:fsString(displayName),updatedAt:{timestampValue:new Date().toISOString()}};
   await firestore(env,"PATCH",`businessHubUsers/${user.uid}`,{fields});
   return json({ok:true},200,ch);
  }
  if(url.pathname==="/api/businesses"&&request.method==="GET"){
   const r=await firestore(env,"GET",`businessHubUsers/${user.uid}/businessMemberships?pageSize=100`);
   const docs=r.data.documents||[];
   const businesses=docs.map(d=>{const f=decodeFields(d.fields);return {...f,id:d.name.split("/").pop()};});
   return json({businesses},200,ch);
  }
  if(url.pathname==="/api/businesses"&&request.method==="POST"){
   const b=await request.json();const name=str(b.name),category=str(b.category),state=str(b.state),phone=str(b.phone),registrationStatus=str(b.registrationStatus);
   if(name.length<2||name.length>100||!category||!state||!phone||!["registered","unregistered"].includes(registrationStatus))return json({error:"INVALID_BUSINESS_DETAILS"},400,ch);
   const id=crypto.randomUUID();const now=new Date().toISOString();
   const fields={name:fsString(name),category:fsString(category),state:fsString(state),phone:fsString(phone),registrationStatus:fsString(registrationStatus),ownerUid:fsString(user.uid),status:fsString("draft"),createdAt:{timestampValue:now},updatedAt:{timestampValue:now}};
   await firestore(env,"PATCH",`businessHubBusinesses/${id}`,{fields});
   await firestore(env,"PATCH",`businessHubUsers/${user.uid}/businessMemberships/${id}`,{fields:{businessId:fsString(id),name:fsString(name),category:fsString(category),state:fsString(state),role:fsString("owner"),status:fsString("draft"),createdAt:{timestampValue:now}}});
   return json({ok:true,businessId:id,status:"draft"},201,ch);
  }
  return json({error:"NOT_FOUND"},404,ch);
 }catch(e){
  const code=e.message||"INTERNAL_ERROR";
  const status=code==="AUTH_REQUIRED"||code.includes("AUTH_")?401:500;
  return json({error:status===401?code:"INTERNAL_ERROR"},status,ch);
 }
}
export default {fetch:handle};