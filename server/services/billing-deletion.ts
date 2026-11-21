export class BillingDeletionError extends Error {
  constructor(public status: number) { super("Billing deletion unavailable"); }
}

export async function removeBillingCustomer(customerId: string, fetcher: typeof fetch = fetch) {
  const project=process.env.REVENUECAT_PROJECT_ID;
  const key=process.env.REVENUECAT_DELETION_API_KEY;
  if (!project || !key) throw new Error("Billing deletion is not configured.");
  const url=`https://api.revenuecat.com/v2/projects/${encodeURIComponent(project)}/customers/${encodeURIComponent(customerId)}`;
  const request=(method:string)=>fetcher(url,{
    method,headers:{Authorization:`Bearer ${key}`},signal:AbortSignal.timeout(12000),
  });
  const response=await request("DELETE");
  if (!response.ok && response.status!==404) throw new BillingDeletionError(response.status);
  // DELETE acknowledges an asynchronous job, not completed erasure.
  // Keep the local job pending until the provider confirms absence.
  const confirmation=await request("GET");
  if (confirmation.status!==404)
    throw new BillingDeletionError(confirmation.ok ? 202 : confirmation.status);
}
