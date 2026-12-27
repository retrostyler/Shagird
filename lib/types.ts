export const languages = {
  'en-IN':'English', 'hi-IN':'हिन्दी · Hindi', 'bn-IN':'বাংলা · Bengali',
  'mr-IN':'मराठी · Marathi', 'te-IN':'తెలుగు · Telugu', 'ta-IN':'தமிழ் · Tamil',
  'gu-IN':'ગુજરાતી · Gujarati', 'kn-IN':'ಕನ್ನಡ · Kannada', 'ml-IN':'മലയാളം · Malayalam',
  'pa-IN':'ਪੰਜਾਬੀ · Punjabi', 'od-IN':'ଓଡ଼ିଆ · Odia'
} as const;
export type Language = keyof typeof languages;
export type SkillId = 'chai'|'paper'|'sphere';
export type Step = { title:string; instruction:string; criterion:string; question:string; exampleReply:string; exampleFeedback:string };
export type Skill = { id:string; title:string; description:string; duration:string; materials:string[]; steps:Step[]; reflection:string; reflectionExample:string; language:Language; provenance:'editorial'|'mayura'|'generated' };
export type Feedback = {status:'aligned'|'retry'|'retake'|'unverified'; observation:string; feedback:string; cached?:boolean; language?:Language};
export type Reflection = {feedback:string; nextPractice:string; cached?:boolean};
export type Coach = {answer:string};
export type ApiResult<T> = {ok:true; data:T; cached:boolean; source:string;cacheHit?:boolean}|{ok:false;error:string;code?:import('./errors').ErrorCode};
export type Attempt = { feedback:Feedback; at:string };
export type Entry = {practiced:boolean; reviews:Attempt[]; questions:{question:string;answer:string;cached:boolean;language?:Language}[]; note:string};
export type Session = {id:string;skill:Skill; index:number;entries:Entry[]; started:string;reflectionText:string;reflection?:Reflection;completed:boolean; deadline?:string; reminderAt?:string; archived?:boolean; dailyMinutes?:number; voiceMode?:'device'|'cloud'; translations?:Partial<Record<Language,Skill>>;};

export type Plan = {kind:"ready";skill:Skill}|{kind:"clarify";question:string;suggestions:string[]};

