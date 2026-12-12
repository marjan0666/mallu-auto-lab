// Anonymous first-party events. Never send checkout details or customer identity.
export function trackStoreFunnel(event:"cart"|"checkout"|"purchase"){
 if(typeof window==="undefined"||!["malluautolab.com","www.malluautolab.com"].includes(window.location.hostname))return;
 try{
  let visitorId=localStorage.getItem("mal_visitor_id");
  if(!visitorId){visitorId=crypto.randomUUID();localStorage.setItem("mal_visitor_id",visitorId);}
  const key="mal_funnel_"+event;
  if(sessionStorage.getItem(key))return;
  sessionStorage.setItem(key,"1");
  fetch("/api/funnel",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({visitorId,event}),keepalive:true}).then(r=>{if(!r.ok)sessionStorage.removeItem(key);}).catch(()=>sessionStorage.removeItem(key));
 }catch{}
}
