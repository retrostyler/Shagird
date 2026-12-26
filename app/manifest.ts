import type {MetadataRoute} from 'next';
export default function manifest():MetadataRoute.Manifest{return {name:'Shagird',short_name:'Shagird',description:'Learn by doing',start_url:'/',display:'standalone',background_color:'#f9f5ed',theme_color:'#244438',icons:[{src:'/shagird-mark.svg',sizes:'any',type:'image/svg+xml',purpose:'any'}]}}
