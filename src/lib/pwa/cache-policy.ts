export const RUNTIME_BYTES=24*1024*1024,RESOURCE_BYTES=4*1024*1024,RUNTIME_ENTRIES=48;
const SMALL_EXAMPLES=new Set(['wave.brainimate','wave.png','bounce.brainimate','bounce.png','logo.brainimate','logo.png']);
export function canonicalPath(path:string){return path.endsWith('/index.html')?path.slice(0,-10):path.endsWith('.html')?path.slice(0,-5):path;}
export function coreStatic(path:string){return ['/favicon.svg','/manifest.json','/brainimate-logo-readme.svg','/pwa/icon.svg','/pwa/icon-192.png','/pwa/icon-512.png','/pwa/maskable-512.png','/pwa/apple-touch-icon.png','/pwa/checklist.html'].includes(path)||path.startsWith('/fonts/')&&path.endsWith('.woff')||path.startsWith('/licenses/')&&/\.(txt|json|html)$/.test(path)||path.startsWith('/examples/')&&SMALL_EXAMPLES.has(path.slice(10));}
export function corePaths(build:string[],files:string[],pages:string[]){return [...new Set([...build,...pages,...files.filter(coreStatic)].map(canonicalPath))];}
export function runtimeEligible(path:string){return !/\.(mp4|webm|mov|zip)$/i.test(path)&&!path.startsWith('/_app/immutable/')&&!path.startsWith('/pwa/startup-');}
