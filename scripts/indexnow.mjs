// Tells IndexNow search engines (Bing, which ChatGPT search draws on, Yandex, Seznam, Naver) which pages exist, so a
// new or changed page is picked up in hours. Run AFTER the site is deployed: node scripts/indexnow.mjs
// The key is public by design: it is served at https://mellox.ai/<key>.txt to prove the site is ours.
const SITE = "https://mellox.ai";
const KEY = "f4246458f70ade65eb99929945588791";

const xml = await (await fetch(`${SITE}/sitemap.xml`)).text();
const urlList = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const proof = await fetch(`${SITE}/${KEY}.txt`);
if (!proof.ok) throw new Error(`The key file is not live yet (${proof.status}). Deploy first.`);
const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({
    host: new URL(SITE).host,
    key: KEY,
    keyLocation: `${SITE}/${KEY}.txt`,
    urlList,
  }),
});
console.log(`Sent ${urlList.length} pages: ${res.status} ${res.statusText}`);
