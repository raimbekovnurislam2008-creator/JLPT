"use strict";
/* Run against packaged static web assets. No real account, remote requests or production writes. */
const {chromium}=require("playwright"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),http=require("node:http");
const root=path.resolve(__dirname,"../www"),out=path.resolve(process.env.N5_SCREENSHOTS||"artifacts/kitsune-smoke");
const mime={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".svg":"image/svg+xml",".webp":"image/webp",".png":"image/png",".json":"application/json",".woff2":"font/woff2",".mp3":"audio/mpeg",".wav":"audio/wav"};
const server=http.createServer((req,res)=>{try{const u=new URL(req.url,"http://localhost"),f=path.resolve(root,"."+decodeURIComponent(u.pathname==="/"?"/index.html":u.pathname));if(!f.startsWith(root+path.sep)||!fs.statSync(f).isFile())throw Error("missing");res.setHeader("Content-Type",mime[path.extname(f)]||"application/octet-stream");fs.createReadStream(f).pipe(res);}catch{res.writeHead(404).end("Not found");}});
const open=()=>new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
async function main(){
 await open();const base="http://127.0.0.1:"+server.address().port, browser=await chromium.launch({headless:true});fs.mkdirSync(out,{recursive:true});const errors=[];let page;
 try{
 const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true,serviceWorkers:"block",reducedMotion:"reduce"});
 await context.route("**/*",route=>route.request().url().startsWith(base+"/")?route.continue():route.abort());
 page=await context.newPage();page.on("pageerror",e=>{errors.push(e.message);console.error("Browser error:",e.message);});page.on("dialog",d=>d.accept());
 const route=async name=>{await page.evaluate(name=>go(name),name);await page.locator("#page-"+name+".active").waitFor({state:"visible"});};
 const click=async selector=>page.locator(selector).click({timeout:10000});
 const expand=async key=>{const d=page.locator('details[data-compact-panel="'+key+'"]');if(!await d.evaluate(e=>e.open))await d.locator(":scope > summary").click();};
 const screen=async name=>page.screenshot({path:path.join(out,name+".png"),animations:"disabled"});
 await page.goto(base+"/",{waitUntil:"load"});await page.locator("#page-home.active").waitFor();
 assert.equal(await page.locator(".home-study-first").evaluate(e=>!!(e.compareDocumentPosition(document.getElementById("questDashboard"))&Node.DOCUMENT_POSITION_FOLLOWING)),true);assert.equal(await page.locator("#questContinueButton").isVisible(),true);await page.locator("#questContinueButton").click();await page.locator("#page-lesson.active").waitFor();await route("home");
 const illustrated=fs.existsSync(path.join(root,"assets/kitsune/art-v2/manifest.json"));assert.ok(illustrated,"Required illustrated art pack missing");
 if(illustrated){await page.waitForFunction(()=>window.n5QuestKitsuneArt?.ready(),{},{timeout:30000});assert.equal(await page.locator("html").getAttribute("data-kitsune-art"),"v2");assert.equal(await page.locator("html").getAttribute("data-kitsune-chibi"),"v3");assert.equal(await page.locator('[data-avatar="n5KitsuneHomeArt"] .kitsune-chibi-character').getAttribute("data-sprite-key"),"none-plain-none");assert.equal(await page.locator("#n5KitsuneHomeArt").isVisible(),false);}

 assert.equal(await page.evaluate(()=>typeof window.n5QuestSakuraShopUI?.render),"function");
 await page.evaluate(()=>{state.xp=1200;state.done=[1,2,3,4,5];save();});
 await route("profile");console.log("Profile controls loaded");assert.equal(await page.locator("#profileSecurityDisclosure").evaluate(e=>e.open),false);assert.equal(await page.locator(".profile-reset").isVisible(),false);await page.locator("#profileSecurityDisclosure > summary").click();assert.equal(await page.locator(".profile-reset").isVisible(),true);await page.locator("#profileSecurityDisclosure > summary").click();assert.equal(await page.locator('[data-compact-panel="profile"]').evaluate(e=>e.open),false);await expand("profile");await expand("appearance");await expand("learning");
 await page.locator('#n5ProfileStudio [data-studio-kind="frame"][data-studio-item="moon"]').click();
 assert.equal(await page.locator(".profile-avatar").getAttribute("data-profile-frame"),"moon");
 await page.locator("#n5StudioSettings").getByRole("button",{name:"日本語Matcha"}).count().then(async n=>{if(n)await page.locator("#n5StudioSettings").getByRole("button",{name:"日本語Matcha"}).click();else await page.locator("#n5StudioSettings .studio-palettes button").filter({hasText:"Matcha"}).click();});
 assert.equal(await page.locator("html").getAttribute("data-studio-palette"),"matcha");
 await page.locator("#studio-strict").selectOption("hard");
 await page.locator("#study-preset").selectOption("beginner");
 assert.equal(await page.locator("html").getAttribute("data-study-romaji"),"true");
 await page.locator("#n5ProfileStudio .profile-widget-setting").filter({hasText:"Кицунэ"}).locator("input").uncheck();
 await route("home");assert.equal(await page.locator('[data-profile-widget="kitsune"]').isVisible(),false);await screen("mobile-matcha-home");
 await route("profile");
 assert.equal(await page.locator("#n5SakuraShop .sakura-item").count(),0);await expand("shop");const item=page.locator("#n5SakuraShop .sakura-item").filter({hasText:"Хаори индиго"});await item.getByRole("button").click();
 assert.equal(await page.evaluate(()=>window.n5QuestSakuraShop.owns(state,"indigo")),true);
 await item.getByRole("button").click();await page.locator("#page-kitsune.active").waitFor();
 await page.locator('#kitsune-outfit-choices [data-kitsune-item="indigo"]').click();
 await expand("furniture");await expand("accessories");await expand("scene");await page.locator('#kitsune-room-plant-choices [data-kitsune-item="bonsai"]').click();
 await page.locator('#n5KitsuneChoices [data-kitsune-item="bell"]').click();
 await page.locator('#kitsune-room-mat-choices [data-kitsune-item="cloud"]').click();
 const sprite=page.locator('[data-avatar="kitsuneRoomArt"] .kitsune-chibi-character');
 assert.equal(await sprite.getAttribute("data-sprite-key"),"indigo-bell-cloud");
 assert.equal(await sprite.evaluate(e=>e.style.backgroundPosition),"75% 50%");
 assert.equal(await page.locator('#kitsuneRoomArt').isVisible(),false);
 assert.equal(await page.locator('#kitsune-room-mat').isVisible(),false);
 assert.equal(await page.locator('[data-avatar="kitsuneRoomArt"] [data-kitsune-layer="outfit"]').isVisible(),false);
 const seated=page.locator('[data-avatar="kitsuneRoomArt"]');await seated.focus();await seated.press("ArrowRight");assert.equal(await seated.evaluate(e=>e.style.getPropertyValue("--seat-x")),"1%");
 await screen("mobile-chibi-indigo-bell-cloud");

 if(illustrated){assert.match(await page.locator("#kitsuneRoomScene").evaluate(e=>e.style.backgroundImage),/habitat-garden\.webp/);assert.match(await page.locator("#kitsune-room-plant").getAttribute("src"),/room-plant-bonsai\.webp$/);const plant=page.locator("#kitsune-room-plant");await plant.focus();await plant.press("ArrowRight");assert.equal(await plant.evaluate(e=>parseFloat(e.style.left)),18);await screen("mobile-illustrated-room");
 for(const id of ["torii","moon","fuji","garden"]){await page.locator('#kitsuneHabitatChoices [data-kitsune-item="'+id+'"]').click();assert.ok((await page.locator("#kitsuneRoomScene").evaluate(e=>e.style.backgroundImage)).includes("habitat-"+id+".webp"));const thumb=page.locator('#kitsuneHabitatChoices [data-kitsune-item="'+id+'"] img');await thumb.scrollIntoViewIfNeeded();await thumb.evaluate(async e=>{await e.decode();});assert.equal(await thumb.evaluate(e=>e.complete&&e.naturalWidth>0),true);}
 const companion=page.locator('[data-avatar="kitsuneRoomArt"]');/* Scroll while motion is reduced: Playwright requires a stable rectangle to scroll. Then test the real moving companion without waiting for perpetual animation to stop. */
  assert.equal(await companion.evaluate(e=>getComputedStyle(e).animationName),"none");await companion.scrollIntoViewIfNeeded();await page.emulateMedia({reducedMotion:"no-preference"});assert.notEqual(await companion.evaluate(e=>getComputedStyle(e).animationName),"none");const hit=await companion.boundingBox();assert.ok(hit&&hit.width>0&&hit.height>0,"Companion must be visible");await page.mouse.click(hit.x+hit.width/2,hit.y+hit.height/2);await page.waitForFunction(()=>{const el=document.querySelector('[data-avatar="kitsuneRoomArt"]');return el?.dataset.bouncing==="true"&&parseFloat(el.style.getPropertyValue("--kitsune-lift"))<-.5;},{},{timeout:3000});await page.waitForFunction(()=>{const el=document.querySelector('[data-avatar="kitsuneRoomArt"]');return el?.dataset.bouncing===undefined&&!el.style.getPropertyValue("--kitsune-lift");},{},{timeout:3000});await page.emulateMedia({reducedMotion:"reduce"});
 console.log("All four illustrated backgrounds, saved position and spring reaction checked");}
 await click("#kitsuneRoomSave");assert.equal(await page.evaluate(()=>state.companion.outfit),"indigo");assert.equal(await page.evaluate(()=>state.companion.accessory),"bell");assert.equal(await page.evaluate(()=>state.companion.mat),"cloud");assert.equal(await page.evaluate(()=>state.companion.roomPositions.mat.x),.01);
 if(illustrated)assert.equal(await page.evaluate(()=>state.companion.roomPositions.plant.x),.01);assert.equal(await page.evaluate(()=>state.companion.plant),"bonsai");
 await screen("mobile-room");console.log("Shop purchase and room equipment saved");
 await route("practice");assert.equal(await page.locator("#n5PracticeSkills .practice-tile").count(),7);assert.equal(await page.locator("#n5ExamExtras").evaluate(e=>e.open),false);assert.equal(await page.locator("#jlptVariant").isVisible(),true);assert.equal(await page.locator("#n5IntensiveShortcut").isVisible(),false);await page.locator("#n5ExamExtras > summary").click();assert.equal(await page.locator("#n5IntensiveShortcut").isVisible(),true);await page.locator("#n5ExamExtras > summary").click();await page.locator("#practiceSkillStart1").click();await page.locator("#page-quiz.active").waitFor();await route("practice");assert.equal(await page.locator("#n5DictionaryResults").evaluate(e=>e.childElementCount),0);await page.locator("#n5ToolsDisclosure > summary").click();await click("#n5DictionaryOpen");await click("#n5CollectionsSummary");await page.locator("#n5CollectionsHost input").fill("Smoke collection");await page.locator("#n5CollectionsHost").getByRole("button",{name:"Создать",exact:true}).click();
 await page.locator("#n5CollectionsHost select").selectOption("");await page.locator("#n5DictionarySearch").fill("猫");await page.locator("#n5DictionaryResults .n5-dictionary-entry").first().click();
 await page.locator(".n5-word-collections").getByRole("button",{name:"Добавить в коллекцию",exact:true}).click();
 assert.equal(await page.evaluate(()=>window.n5QuestProfileStudio.list(state)[0].words.length),1);
 console.log("Collection saved");await route("writing");await click('[data-writing-script="hiragana"]');assert.equal(await page.locator("#writingCharacterSelect option").count(),46);await click('[data-writing-script="katakana"]');assert.equal(await page.locator("#writingCharacterSelect option").count(),46);
 await click('[data-writing-script="kanji"]');await page.locator("#writingCharacterSelect").selectOption("一");
 await page.locator("#writingCanvas").scrollIntoViewIfNeeded();
 const points=()=>page.evaluate(()=>{const c=document.querySelector("#writingCanvas").getBoundingClientRect(),p=document.querySelector("#writingStrokeGuide path"),n=p.getTotalLength();return Array.from({length:25},(_,i)=>{const v=p.getPointAtLength(n*i/24);return {x:c.x+v.x*c.width/109,y:c.y+v.y*c.height/109};});});
 async function draw(a){await page.mouse.move(a[0].x,a[0].y);await page.mouse.down();for(const p of a.slice(1))await page.mouse.move(p.x,p.y);await page.mouse.up();}
 await draw((await points()).reverse());assert.equal(await page.locator("#writingAssessment").getAttribute("data-status"),"error");await screen("mobile-writing-error");await page.locator("#writingCanvas").scrollIntoViewIfNeeded();await draw(await points());assert.equal(await page.locator("#writingAssessment").getAttribute("data-status"),"complete",await page.locator("#writingAssessmentText").textContent());await click("#writingCheck");assert.ok(await page.evaluate(()=>state.kanjiWriteStats["一"]?.count>0));
 console.log("Writing checked");await route("review");await click("#startReviewBtn");assert.equal(await page.locator(".flash-reading").count(),0);await page.locator('[onclick="revealReviewAnswer()"]').click();assert.equal(await page.locator(".flash-reading").count(),1);await click(".flash-actions .good");
 await route("learn");const disclosure=page.locator("#a1a2Disclosure"),summary=disclosure.locator(":scope > summary");assert.equal(await disclosure.evaluate(e=>e.open),false);assert.equal(await page.locator("#a1a2Topics").isVisible(),false);assert.equal(await page.locator("#a1a2SummaryCount").textContent(),"0/36");assert.equal(await page.locator("#a1a2Topics").evaluate(e=>e.childElementCount),0);await screen("mobile-compact-learn");assert.equal(await page.locator("#lessonList").evaluate(e=>!!(e.compareDocumentPosition(document.getElementById("n5A1A2"))&Node.DOCUMENT_POSITION_FOLLOWING)),true);await page.locator(".course-extra-link").click();assert.equal(await disclosure.evaluate(e=>e.open),true);await page.locator("#a1a2Topics .a1a2-topic").first().waitFor();assert.equal(await page.locator("#a1a2Topics").isVisible(),true);assert.equal(await page.locator("#a1a2Topics .a1a2-topic").count(),12);await page.locator("#a1a2Topics .a1a2-topic").first().click();await summary.click();assert.equal(await page.locator("#a1a2Exercise").isVisible(),false);await summary.click();assert.equal(await page.locator("#a1a2Exercise").isVisible(),true);await page.locator("#a1a2Tabs button").last().click();assert.equal(await page.locator("#a1a2Topics .a1a2-topic").count(),12);
 await route("progress");assert.equal(await page.locator("#n5AnalyticsMetrics").evaluate(e=>e.childElementCount),0);await page.locator('[data-n5-jump="n5AnalyticsPanel"]').click();await page.locator("#n5AnalyticsMetrics > *").first().waitFor();assert.equal(await page.locator("#n5AnalyticsDisclosure").evaluate(e=>e.open),true);
 await route("profile");await page.locator('[data-profile-theme="dark"]').click();assert.equal(await page.locator("html").getAttribute("data-theme"),"dark");await expand("shop");await page.locator("#n5SakuraShop").scrollIntoViewIfNeeded();await screen("mobile-dark-shop");
 await page.reload({waitUntil:"load"});
 assert.equal(await page.evaluate(()=>window.n5QuestSakuraShop.owns(state,"indigo")),true);assert.equal(await page.evaluate(()=>state.companion.outfit),"indigo");assert.equal(await page.evaluate(()=>state.companion.accessory),"bell");assert.equal(await page.evaluate(()=>state.companion.mat),"cloud");assert.equal(await page.evaluate(()=>state.companion.roomPositions.mat.x),.01);assert.equal(await page.evaluate(()=>state.companion.roomPositions.plant.x),.01);assert.equal(await page.evaluate(()=>window.n5QuestProfileStudio.list(state)[0].words.length),1);assert.ok(await page.evaluate(()=>state.kanjiWriteStats["一"]?.count>0));assert.equal(await page.locator("html").getAttribute("data-studio-palette"),"matcha");
 await page.setViewportSize({width:1280,height:900});await route("profile");await screen("desktop-dark-profile");await page.setViewportSize({width:360,height:780});await route("home");assert.equal(await page.locator("html").evaluate(e=>e.scrollWidth<=window.innerWidth+2),true,"mobile horizontal overflow");
 assert.deepEqual(errors,[],"uncaught browser errors");
 console.log("Kitsune browser smoke passed: profile, palette, settings, widgets, purchase, room, collections, handwriting, review, A1–A2, reload and viewport checks");
 await context.close();
 }catch(e){if(page){await page.screenshot({path:path.join(out,"failure.png"),animations:"disabled"}).catch(()=>{});console.error("Browser errors so far:",errors);}throw e;}finally{await browser.close();server.close();}
}
main().catch(e=>{console.error(e);server.close();process.exitCode=1;});
