export default {
 async fetch(request, env) {
   const path = new URL(request.url).pathname;
   const reply=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
   try {
     if(path==="/health" || path==="/diag/runtime")return reply({runtime:true});
     if(path==="/diag/d1"){const row=await env.DB.prepare("SELECT 1 AS ok").first();return reply({d1:row.ok===1});}
     if(path==="/diag/r2"){await env.IMAGES.head("__lazastore_diagnostic_nonexistent__");return reply({r2:true});}
     if(path==="/diag/secrets")return reply({adminConfigured:typeof env.ADMIN_EMAIL==="string"&&env.ADMIN_EMAIL.includes("@")&&typeof env.ADMIN_PASSWORD==="string"&&env.ADMIN_PASSWORD.length>=24});
     return reply({error:"diagnostic maintenance"},503);
   }catch(e){console.error("Diagnostic failed",path,e.name);return reply({ok:false,stage:path,error:e.name},500);}
 }
};
