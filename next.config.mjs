const config={
 poweredByHeader:false,
 serverExternalPackages:['espeak-ng'],
 outputFileTracingIncludes:{'/api/[action]':['./node_modules/espeak-ng/dist/**/*']},
 async headers(){return [{source:'/:path*',headers:[{key:'X-Content-Type-Options',value:'nosniff'},{key:'Referrer-Policy',value:'no-referrer'},{key:'X-Frame-Options',value:'DENY'}]}]}
};
export default config;
