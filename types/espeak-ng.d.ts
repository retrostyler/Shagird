declare module 'espeak-ng' {
 export default function create(options:{arguments:string[];print:()=>void;printErr:()=>void}):Promise<{FS:{readFile(path:string):Uint8Array}}>;
}
