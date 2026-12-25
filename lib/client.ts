import type {ApiResult} from './types';
export async function api<T>(path:string,data:unknown):Promise<Extract<ApiResult<T>,{ok:true}>>{
 const form=data instanceof FormData;const r=await fetch('/api/'+path,{method:'POST',headers:form?{}:{'Content-Type':'application/json'},body:form?data:JSON.stringify(data)});
 const result=await r.json() as ApiResult<T>;if(!result.ok)throw Error(result.error);return result;
}
export async function compressPhoto(file:File):Promise<File>{
 if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>20*1024*1024)throw Error('Choose a JPEG, PNG or WebP photo under 20 MB.');
 const bitmap=await createImageBitmap(file);const scale=Math.min(1,1024/Math.max(bitmap.width,bitmap.height));
 const canvas=document.createElement('canvas');canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);
 const ctx=canvas.getContext('2d');if(!ctx){bitmap.close();throw Error('Image compression is unavailable.');}
 ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
 const blob=await new Promise<Blob|null>(r=>canvas.toBlob(r,'image/jpeg',.8));if(!blob||blob.size>3*1024*1024)throw Error('Try a smaller photo.');return new File([blob],'practice.jpg',{type:'image/jpeg'});
}
