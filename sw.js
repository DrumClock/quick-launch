/* Quick Launch service worker — network-first (auto-updates online, works offline) */
var CACHE = "quicklaunch-v12";
var ASSETS = [
  "./",
  "./index.html",
  "./cloud-config.js",
  "./cloud.js",
  "./soukromi.html",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
  "./icon-180.png",
  "./icon-maskable-512.png"
];

self.addEventListener("install", function(e){
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function(c){
    return Promise.all(ASSETS.map(function(u){ return c.add(u).catch(function(){}); }));
  }));
});

self.addEventListener("activate", function(e){
  e.waitUntil(
    // cache je společná pro všechny appky na doméně – mažeme jen svoje staré verze
    caches.keys().then(function(keys){
      return Promise.all(keys.map(function(k){ if(k !== CACHE && k.indexOf("quicklaunch-") === 0) return caches.delete(k); }));
    }).then(function(){ return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function(e){
  if(e.request.method !== "GET") return;
  var url = new URL(e.request.url);
  if(url.origin !== self.location.origin) return; // don't touch favicon / external requests
  e.respondWith(
    fetch(e.request).then(function(res){
      var copy = res.clone();
      caches.open(CACHE).then(function(c){ c.put(e.request, copy).catch(function(){}); });
      return res;
    }).catch(function(){
      return caches.open(CACHE).then(function(c){
        return c.match(e.request).then(function(hit){
          if(hit) return hit;
          if(e.request.mode === "navigate") return c.match("./index.html");
          return Response.error();
        });
      });
    })
  );
});
