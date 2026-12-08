export const revalidate = 1800;
type Item={title:string;link:string;source:string;category:string;date:string};
function decode(s:string){return s.replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/<!\[CDATA\[|\]\]>/g,"").trim();}
function parse(xml:string,source:string,category:string):Item[]{
 const entries=xml.match(/<item[\\s\\S]*?<\\/item>/gi)||[];
 return entries.slice(0,8).map(x=>{const get=(tag:string)=>decode((x.match(new RegExp("<"+tag+"[^>]*>([\\s\\S]*?)<\\/"+tag+">","i"))||[])[1]||"");return {title:get("title"),link:get("link"),source,category,date:get("pubDate")};}).filter(x=>x.title&&x.link);
}
export async function GET(){
 const feeds=[["https://feeds.bbci.co.uk/news/world/rss.xml","BBC","WORLD"],["https://www.animenewsnetwork.com/all/rss.xml","Anime News Network","ANIME"],["https://variety.com/feed/","Variety","MOVIES"]];
 const results=await Promise.all(feeds.map(async ([url,source,category])=>{try{const r=await fetch(url,{next:{revalidate:1800},headers:{"User-Agent":"ZarifWorldFeed/1.0"}});if(!r.ok)return [];return parse(await r.text(),source,category);}catch{return [];}}));
 return Response.json({items:results.flat().sort((a,b)=>Date.parse(b.date||"")-Date.parse(a.date||"")).slice(0,18)});
}