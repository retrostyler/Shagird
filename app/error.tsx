'use client';
export default function ErrorPage({reset}:{error:Error&{digest?:string};reset:()=>void}){
 return <main className="release-recovery"><strong className="recovery-wordmark">SHAAGIRD</strong><h1>Let’s get you back to practice.</h1><p>Something interrupted your workspace. Your saved courses are not deleted.</p><button className="primary-action" onClick={reset}>Try again</button><a className="quiet-button" href="/">Return to workspace</a></main>;
}
