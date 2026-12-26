import {auth,accountsConfigured,fail,AccountError} from '../../../../lib/account';
export const runtime='nodejs';
export const maxDuration=60;
export const dynamic='force-dynamic';
type Params={params:Promise<{path:string[]}>};
export async function GET(req:Request,params:Params){
 try{if(!accountsConfigured())throw new AccountError('AUTH_001','Cloud accounts are not configured.',503);return (await auth()).handler().GET(req,params)}catch(e){return fail(e)}
}
export async function POST(req:Request,params:Params){
 try{if(!accountsConfigured())throw new AccountError('AUTH_001','Cloud accounts are not configured.',503);return (await auth()).handler().POST(req,params)}catch(e){return fail(e)}
}
