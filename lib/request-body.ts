/** Bound actual request bytes, including requests with missing or spoofed Content-Length. */
export class BodyError extends Error {
 constructor(public kind:'invalid'|'too-large'){super(kind);this.name='BodyError'}
}
async function boundedBytes(req:Request,max:number):Promise<ArrayBuffer>{
 const declared=req.headers.get('content-length');
 if(declared!==null&&Number(declared)>max)throw new BodyError('too-large');
 if(!req.body)throw new BodyError('invalid');
 const reader=req.body.getReader(),chunks:Uint8Array[]=[];let total=0;
 try{
  while(true){
   const {done,value}=await reader.read();if(done)break;
   total+=value.byteLength;
   if(total>max){void reader.cancel().catch(()=>{});throw new BodyError('too-large')}
   chunks.push(value);
  }
 }catch(e){if(e instanceof BodyError)throw e;throw new BodyError('invalid')}
 finally{reader.releaseLock()}
 const bytes=new Uint8Array(total);let offset=0;
 for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength}
 return bytes.buffer;
}
export async function readJsonObject(req:Request,max:number):Promise<Record<string,unknown>>{
 const bytes=await boundedBytes(req,max);
 try{
  const parsed:unknown=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
  if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))throw new BodyError('invalid');
  return parsed as Record<string,unknown>;
 }catch{throw new BodyError('invalid')}
}
export async function readMultipart(req:Request,max:number):Promise<FormData>{
 const type=req.headers.get('content-type');
 if(!type||!/^multipart\/form-data\s*;/i.test(type))throw new BodyError('invalid');
 const bytes=await boundedBytes(req,max);
 try{return await new Response(bytes,{headers:{'content-type':type}}).formData()}
 catch{throw new BodyError('invalid')}
}
