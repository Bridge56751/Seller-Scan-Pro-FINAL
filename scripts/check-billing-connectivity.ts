import { ReplitConnectors } from "@replit/connectors-sdk";
import { randomUUID } from "node:crypto";
async function main() {
  const connector=new ReplitConnectors();
  const project=process.env.REVENUECAT_PROJECT_ID;
  if(!project) throw new Error("Billing project missing");
  // This unique ID has never been registered; never delete an existing purchaser.
  const root=`/v2/projects/${encodeURIComponent(project)}/customers/probe_${randomUUID()}`;
  for(const method of ["GET","DELETE"]) {
    try {
      const response=await connector.proxy("revenuecat",root,{method,signal:AbortSignal.timeout(12000)});
      const body=await response.json().catch(()=>null);
      console.log(JSON.stringify({method,status:response.status,
        errorType:typeof body?.type==="string"?body.type:undefined,
        missingPermissions:Array.isArray(body?.missing_permissions)?body.missing_permissions:undefined}));
    } catch(error) {
      console.log(JSON.stringify({method,errorType:error instanceof Error?error.name:"unknown"}));
    }
  }
  if(process.env.REVENUECAT_DELETION_API_KEY) {
    try {
      const response=await fetch(`https://api.revenuecat.com${root}`,{
        method:"DELETE",
        headers:{Authorization:`Bearer ${process.env.REVENUECAT_DELETION_API_KEY}`},
        signal:AbortSignal.timeout(12000),
      });
      const body=await response.json().catch(()=>null);
      console.log(JSON.stringify({credential:"server",method:"DELETE",status:response.status,
        errorType:typeof body?.type==="string"?body.type:undefined}));
    } catch { console.log("Server credential probe could not connect."); }
  }
}
void main();
