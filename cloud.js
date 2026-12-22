// Záloha Quick Launch na Google Disk uživatele (skrytá složka „appDataFolder“).
// Složku sdílejí všechny appky se stejným ID klienta (třeba Píchačka), proto tady
// pracujeme jen se soubory pojmenovanými quick-launch*.json a ostatních si nevšímáme.
(function(){
  "use strict";
  var cfg = window.QL_GOOGLE;
  var DRIVE = "https://www.googleapis.com/auth/drive.appdata";
  var SCOPE = DRIVE + " openid email";
  var MAIN = "quick-launch.json";
  var EMAIL_KEY = "quicklaunch.gEmail";   // kdo je přihlášený
  var TOKEN_KEY = "quicklaunch.gToken";   // { t, exp } – přístup platí cca 1 hodinu
  var API = "https://www.googleapis.com/drive/v3/files";
  var UP  = "https://www.googleapis.com/upload/drive/v3/files";

  var listeners = [], client = null, pending = null, gisLoading = null;
  var st = { configured: !!(cfg && cfg.clientId), signedIn: false, needsAuth: false, email: "" };

  function state(){ return Object.assign({}, st); }
  function emit(){ listeners.forEach(function(fn){ fn(state()); }); }
  function err(code){ var e = new Error(code); e.code = code; return e; }
  function getToken(){
    try{ var o = JSON.parse(localStorage.getItem(TOKEN_KEY)); if(o && o.exp > Date.now() + 60000) return o.t; }catch(e){}
    return null;
  }

  function ensureGis(){
    if(client) return Promise.resolve();
    if(!gisLoading) gisLoading = new Promise(function(res, rej){
      var s = document.createElement("script");
      s.src = "https://accounts.google.com/gsi/client"; s.async = true;
      s.onload = res; s.onerror = function(){ s.remove(); rej(err("gis-load")); };
      document.head.appendChild(s);
    }).then(initClient).catch(function(){ gisLoading = null; });
    return gisLoading;
  }
  function initClient(){
    client = google.accounts.oauth2.initTokenClient({
      client_id: cfg.clientId, scope: SCOPE, callback: onToken,
      error_callback: function(e){ settle(err((e && e.type) || "popup")); }
    });
  }
  function settle(error){
    var p = pending; pending = null;
    if(p){ if(error) p.rej(error); else p.res(); }
  }
  async function onToken(resp){
    if(!resp || resp.error || !resp.access_token) return settle(err((resp && resp.error) || "auth"));
    // Google dovolí odškrtnout přístup k záloze – bez něj není kam ukládat
    if(!google.accounts.oauth2.hasGrantedAllScopes(resp, DRIVE)) return settle(err("no-drive"));
    var email = "", old = localStorage.getItem(EMAIL_KEY) || "";
    try{
      var r = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", { headers: { Authorization: "Bearer " + resp.access_token } });
      if(r.ok) email = (await r.json()).email || "";
    }catch(e){}
    var changed = !!(email && old && old !== email);
    localStorage.setItem(TOKEN_KEY, JSON.stringify({ t: resp.access_token, exp: Date.now() + (Number(resp.expires_in) || 3600) * 1000 }));
    localStorage.setItem(EMAIL_KEY, email || old || "účet Google");
    st.signedIn = true; st.needsAuth = false; st.email = localStorage.getItem(EMAIL_KEY); st.accountChanged = changed;
    settle(); emit();
    st.accountChanged = false;
  }
  // musí se volat přímo z ťuknutí, jinak prohlížeč okno Googlu zablokuje
  function signIn(){
    return new Promise(function(res, rej){
      if(!client){ ensureGis(); return rej(err("gis-not-ready")); }
      if(pending) return rej(err("pending"));
      pending = { res: res, rej: rej };
      var email = localStorage.getItem(EMAIL_KEY), o = { prompt: email ? "" : "select_account" };
      if(email && email.indexOf("@") > 0) o.login_hint = email;
      client.requestAccessToken(o);
    });
  }

  function needAuth(){
    if(!st.needsAuth){ st.needsAuth = true; emit(); }
    return err("need-auth");
  }
  async function api(url, opts){
    var t = getToken();
    if(!t) throw needAuth();
    opts = opts || {}; opts.headers = Object.assign({ Authorization: "Bearer " + t }, opts.headers || {});
    var r = await fetch(url, opts);
    if(r.status === 401){ localStorage.removeItem(TOKEN_KEY); throw needAuth(); }
    if(!r.ok) throw err("drive-" + r.status);
    return r;
  }
  async function find(name){
    var q = encodeURIComponent("name='" + name + "' and trashed=false");
    var j = await (await api(API + "?spaces=appDataFolder&orderBy=modifiedTime%20desc&fields=files(id,modifiedTime)&q=" + q)).json();
    return (j.files && j.files[0]) || null;
  }
  async function create(name, text){
    var b = "ql" + Math.random().toString(36).slice(2);
    var body = "--" + b + "\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n" +
      JSON.stringify({ name: name, parents: ["appDataFolder"] }) + "\r\n--" + b + "\r\nContent-Type: application/json\r\n\r\n" +
      text + "\r\n--" + b + "--";
    return (await api(UP + "?uploadType=multipart&fields=id,modifiedTime", { method: "POST", headers: { "Content-Type": "multipart/related; boundary=" + b }, body: body })).json();
  }

  window.QLCloud = {
    state: state,
    onChange: function(fn){ listeners.push(fn); fn(state()); },
    signIn: signIn,
    // Jen zapomene přihlášení tady. Oprávnění u Googlu neruší: je společné
    // pro všechny appky se stejným ID a odhlásilo by to i Píchačku.
    signOut: function(){
      localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(EMAIL_KEY);
      st.signedIn = false; st.needsAuth = false; st.email = ""; emit();
    },
    // { id, modifiedTime } hlavní zálohy, nebo null
    find: function(){ return find(MAIN); },
    read: async function(id){ return (await api(API + "/" + id + "?alt=media")).json(); },
    write: async function(id, text){
      if(!id) return create(MAIN, text);
      return (await api(UP + "/" + id + "?uploadType=media&fields=id,modifiedTime", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: text })).json();
    },
    // samostatná kopie jednou za měsíc
    writeMonthly: async function(text){
      var d = new Date(), name = "quick-launch-" + d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + ".json";
      if(!(await find(name))) await create(name, text);
    }
  };

  if(st.configured){
    var email = localStorage.getItem(EMAIL_KEY);
    if(email){ st.signedIn = true; st.email = email; st.needsAuth = !getToken(); }
    ensureGis();
    window.addEventListener("online", ensureGis);
  }
})();
