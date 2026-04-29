import{r as i,j as e}from"./react-vendor-CDyScOJz.js";import{a2 as f,a3 as x,a4 as h,a5 as m}from"./index-DMf__BP6.js";function v({text:r,className:l="",side:a="top",contentClassName:c="max-w-xs break-words bg-gray-900 text-white px-2 py-1 rounded-md shadow-lg",sideOffset:d=0,translateX:n=0}){const[u,p]=i.useState(!1),t=i.useRef(null);i.useEffect(()=>{const s=()=>{t.current&&p(t.current.scrollWidth>t.current.clientWidth)};return s(),window.addEventListener("resize",s),()=>window.removeEventListener("resize",s)},[r]);const o=e.jsx("span",{ref:t,className:`
    inline-block 
    max-w-full 
    overflow-hidden 
    text-overflow-ellipsis 
    whitespace-nowrap 
    align-bottom
   ${l}`,style:{verticalAlign:"middle"},children:r});return u?e.jsx(f,{delayDuration:300,children:e.jsxs(x,{children:[e.jsx(h,{asChild:!0,children:o}),e.jsx(m,{side:a,sideOffset:d,className:c,style:n!==0?{marginLeft:n}:void 0,children:r})]})}):o}export{v as T};
