// Service Worker: يخزن الموقع كله عشان يشتغل أوفلاين.
// ملاحظة: ده مش تنبيه في الخلفية. الإشعارات بتتعامل معاها الصفحة أو طبقة أندرويد الأصلية.
// القيم اللي بين علامات "__ZAAD_" بيحطها سكريبت البناء (scripts/gen-precache.mjs) بعد next build.
const BUILD = "__ZAAD_BUILD__";
const CACHE = "zaad-" + BUILD;
// كل ملفات البناء (الصفحات والكود والخطوط والأذانات والقرآن) بتتخزن أول ما الـ SW يتثبت
const PRECACHE = /*ZAAD_PRECACHE*/[];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll(PRECACHE.map((u) => new Request(u, { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("zaad-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // طلبات APIs الخارجية مش بتتخزن هنا، والتطبيق بيخزن نتائجها بنفسه
  if (url.origin !== self.location.origin) return;

  // ملفات الأذان: بتتخزن كاملة (من غير Range) أول ما تتجاب، وبعدها بتشتغل أوفلاين
  if (url.pathname.includes("audio/adhan/")) {
    event.respondWith(
      caches.open(CACHE).then((c) =>
        c.match(req.url).then((hit) => {
          if (hit) return hit;
          return fetch(req.url).then((res) => {
            if (res.ok) c.put(req.url, res.clone());
            return res;
          });
        })
      )
    );
    return;
  }

  // الصفحة (التنقل) بتتجاب من الشبكة الأول، عشان أي تحديث للموقع يظهر من أول تحميل بعد النشر.
  // ولو مفيش شبكة بتفتح النسخة المخزنة.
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
        .catch(() => caches.match("./").then((hit) => hit || Response.error()))
    );
    return;
  }

  // الباقي بيتقري من الكاش الأول، ولو مش موجود بيتجاب من الشبكة وبيتخزن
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
          .catch(() => Response.error())
    )
  );
});
