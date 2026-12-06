/**
 * Runs before first paint (inline in the HTML) and decides whether the intro
 * plays: home page ("/" or "/en"), first visit in this browser, motion allowed,
 * not on Save-Data. Sets html[data-intro="play"], the only thing that makes
 * the intro chrome visible.
 */
export const INTRO_SEEN_KEY = "mm_intro_seen";
export const introDecideScript = `(function(){try{var d=document.documentElement;var c=navigator.connection;var p=location.pathname;if(p.length>1&&p.charAt(p.length-1)==="/")p=p.slice(0,-1);if((p!=="/"&&p!=="/en")||localStorage.getItem("${INTRO_SEEN_KEY}")||matchMedia("(prefers-reduced-motion: reduce)").matches||(c&&c.saveData)||location.hash)return;d.setAttribute("data-intro","play")}catch(e){}})();`;
