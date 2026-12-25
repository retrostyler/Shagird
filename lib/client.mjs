export async function api(path,data){
 const form=data instanceof FormData;
 const r=await fetch('/api/'+path,{method:'POST',headers:form?{}:{'Content-Type':'application/json'},body:form?data:JSON.stringify(data)});
 const p=await r.json();if(!r.ok||!p.ok)throw Error(p.error||'Request failed.');return p.data;
}
export async function compressPhoto(file){
 if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('Choose a JPEG, PNG or WebP image.');
 if(file.size>20*1024*1024)throw Error('Choose a photo under 20 MB.');
 const bitmap=await createImageBitmap(file);
 const scale=Math.min(1,1024/Math.max(bitmap.width,bitmap.height));
 const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
 const ctx=canvas.getContext('2d');if(!ctx){bitmap.close();throw Error('Image compression unavailable.');}ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
 const blob=await new Promise(r=>canvas.toBlob(r,'image/jpeg',.8));if(!blob||blob.size>3*1024*1024)throw Error('Could not compress photo. Try a smaller one.');return new File([blob],'practice.jpg',{type:'image/jpeg'});
}
export function exportJournal(session){
 const data={project:session.lesson.title,goal:session.profile?.goal,outcome:session.profile?.outcome,language:session.language,started:session.created,steps:session.lesson.steps.map((s,i)=>({title:s.title,practiced:session.entries[i].done,answer:session.entries[i].answer,assessment:session.entries[i].assessment,photoReview:session.entries[i].photo,reflection:session.entries[i].reflection,photoAttempts:session.entries[i].photoAttempts,conceptAttempts:session.entries[i].conceptAttempts,drill:session.entries[i].drill})),disclaimer:'Self-reported practice and AI feedback; not certification.'};
 const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='shagird-journal.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
