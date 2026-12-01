// The Appearance setting's storage key and the tiny script that runs in <head> before the
// first paint: it applies the saved theme, and marks the page so the launch animation
// plays only on the first page of a visit. A build-time constant: no user or model text
// ever reaches it.
export const THEME_KEY = "tsl-theme";
const SPLASH_KEY = "tsl-splash";

export const themeScript = `(function(){var h=document.documentElement;try{var t=localStorage.getItem("${THEME_KEY}");var d=t==="dark"||(t==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);h.classList.toggle("theme-dark",d)}catch(e){}try{if(sessionStorage.getItem("${SPLASH_KEY}"))h.classList.add("no-splash");else sessionStorage.setItem("${SPLASH_KEY}","1")}catch(e){}})()`;
