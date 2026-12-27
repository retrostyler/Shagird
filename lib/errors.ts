// Stable public codes; never expose provider bodies, keys or learner inputs.
export const errors = {
 CUR_001:'Your ustaad could not prepare a complete plan. Try a more specific practical goal.',
 CUR_002:'A lesson step could not be prepared. Try a more specific goal.',
 CUR_003:'Choose a low-risk practical skill.',
 CUR_004:'Custom paths need a live connection. Try offline practice instead.',
 API_001:'The mentor service is not configured.',
 API_002:'The mentor service is busy. Please wait and try again.',
 API_003:'The mentor connection timed out. Please try again.',
 API_004:'The mentor returned an unreadable response.',
 API_005:'The mentor returned no answer. Please try again.',
 API_006:'The mentor service is temporarily unavailable.',
 API_007:'The mentor service could not authenticate.',
 API_009:'The mentor could not accept this request. Try again or choose a saved practice lesson.',
 API_010:'The mentor service has a billing or credit issue. Use saved practice for now.',
 API_008:'The mentor returned a truncated response.',
 STT_001:'No speech detected. Try again or type.',
 TTS_001:'No audio returned. Read the written instruction or try again.',
 VIS_001:'The photo review was incomplete. Try again.',
 REF_001:'Reflection was incomplete. Try again.',
 LANG_001:'No translation returned.',
 REQ_001:'Enter valid text.',
 REQ_002:'Choose a supported language.',
 REQ_003:'Invalid step or curriculum. Return to the workspace and try again.',
 REQ_004:'Choose a supported file under 3 MB.',
 REQ_005:'File too large.',
 REQ_006:'Not found.',
 SYS_001:'Unable to connect. Check your connection and try again.',
 SYS_002:'Unable to complete that request. Try again or continue with the written instructions.',
} as const;
export type ErrorCode=keyof typeof errors;
export class ShagirdError extends Error{
 constructor(public code:ErrorCode,public status=502,message:string=errors[code]){super(message);this.name='ShagirdError';}
}
export function classify(error:unknown):ShagirdError{
 return error instanceof ShagirdError?error:new ShagirdError('SYS_002',500);
}
