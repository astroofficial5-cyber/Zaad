// Service Worker: يخزن ملفات الواجهة عشان تفتح أوفلاين.
// ملاحظة: ده مش تنبيه في الخلفية. الإشعارات بتتعامل معاها الصفحة أو طبقة أندرويد الأصلية.
const CACHE = "zaad-v11";
// ملفات الأساس: الواجهة والخطوط ونص القرآن، عشان تفتح أوفلاين من أول مرة بعد التثبيت
const SHELL = [
  "./",
  "./manifest.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./quran/quran-uthmani.json",
  "./fonts/AmiriQuran-Regular.ttf",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // طلبات APIs الخارجية مش بتتخزن هنا، والتطبيق بيخزن نتائجها بنفسه
  if (url.origin !== self.location.origin) return;

  // ملفات الأذان المدمجة: بتتخزن أول ما تتجاب (كاملة، من غير Range)، وبعدها بتشتغل أوفلاين
  if (url.pathname.includes("audio/adhan/")) {
    event.respondWith(
      caches
        .open(CACHE)
        .then((c) =>
          c.match(req.url).then((hit) => {
            if (hit) return hit;
            return fetch(req.url).then((res) => {
              if (res.ok) c.put(req.url, res.clone());
              return res;
            });
          })
        )
        .catch(() => fetch(req.url))
    );
    return;
  }

  // الصفحة نفسها (التنقل) بتتجاب من الشبكة الأول، عشان أي تحديث للموقع يظهر من أول تحميل بعد النشر.
  // الباقي (الخطوط والبيانات والملفات المجهّزة) بيتقري من الكاش الأول، والشبكة لو مش موجود.
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put("./", copy));
          }
          return res;
        })
        .catch(() => caches.match("./"))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then(
      (hit) =>
        hit ||
        fetch(req)
          .then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(CACHE).then((c) => c.put(req, copy));
            }
            return res;
          })
          .catch(() => caches.match("./"))
    )
  );
});
