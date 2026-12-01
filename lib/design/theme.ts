// The Appearance setting's storage key and the tiny script that applies it before the
// first paint. A build-time constant: no user or model text ever reaches it.
export const THEME_KEY = "tsl-theme";

export const themeScript = `(function(){try{var t=localStorage.getItem("${THEME_KEY}");var d=t==="dark"||(t==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("theme-dark",d)}catch(e){}})()`;
