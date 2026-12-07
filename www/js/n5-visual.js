/* N5 visual associations: original short examples, offline Unicode pictograms.
 * Visual cues are not official exam illustrations. No changes to SRS ratings. */
(function(){"use strict";
const rows=[["food","水","みず","💧","вода","water","水を飲みます。","Пью воду.","I drink water."],["food","お茶","おちゃ","🍵","чай","tea","お茶をください。","Дайте чаю, пожалуйста.","Tea, please."],["food","牛乳","ぎゅうにゅう","🥛","молоко","milk","毎朝、牛乳を飲みます。","Каждое утро пью молоко.","I drink milk every morning."],["food","ご飯","ごはん","🍚","рис / еда","rice / meal","家でご飯を食べます。","Ем дома.","I eat at home."],["food","パン","パン","🍞","хлеб","bread","パンを買います。","Покупаю хлеб.","I buy bread."],["food","卵","たまご","🥚","яйцо","egg","卵を二つください。","Два яйца, пожалуйста.","Two eggs, please."],["food","魚","さかな","🐟","рыба","fish","魚が好きです。","Люблю рыбу.","I like fish."],["food","肉","にく","🥩","мясо","meat","肉を食べます。","Ем мясо.","I eat meat."],["food","りんご","りんご","🍎","яблоко","apple","りんごは赤いです。","Яблоко красное.","The apple is red."],["food","バナナ","バナナ","🍌","банан","banana","バナナを一本買います。","Покупаю один банан.","I buy one banana."],["nature","犬","いぬ","🐕","собака","dog","犬がいます。","Есть собака.","There is a dog."],["nature","猫","ねこ","🐈","кошка","cat","猫は小さいです。","Кошка маленькая.","The cat is small."],["nature","鳥","とり","🐦","птица","bird","鳥が飛んでいます。","Птица летит.","A bird is flying."],["nature","花","はな","🌸","цветок","flower","庭に花があります。","В саду есть цветы.","There are flowers in the garden."],["nature","木","き","🌳","дерево","tree","大きな木があります。","Есть большое дерево.","There is a big tree."],["nature","山","やま","⛰️","гора","mountain","山へ行きます。","Иду в горы.","I go to the mountains."],["nature","川","かわ","🏞️","река","river","川の近くに住んでいます。","Живу рядом с рекой.","I live near the river."],["nature","雨","あめ","🌧️","дождь","rain","雨が降っています。","Идёт дождь.","It is raining."],["nature","雪","ゆき","❄️","снег","snow","雪が降りました。","Выпал снег.","It snowed."],["nature","月","つき","🌙","луна","moon","月がきれいです。","Луна красивая.","The moon is beautiful."],["objects","本","ほん","📕","книга","book","本を読みます。","Читаю книгу.","I read a book."],["objects","鉛筆","えんぴつ","✏️","карандаш","pencil","鉛筆で書きます。","Пишу карандашом.","I write with a pencil."],["objects","時計","とけい","🕰️","часы","clock","時計を見ます。","Смотрю на часы.","I look at the clock."],["objects","傘","かさ","☂️","зонт","umbrella","傘を持って行きます。","Беру с собой зонт.","I take an umbrella."],["objects","靴","くつ","👟","обувь","shoes","新しい靴を買いました。","Купил новые туфли.","I bought new shoes."],["objects","鞄","かばん","👜","сумка","bag","鞄の中に本があります。","В сумке есть книга.","There is a book in the bag."],["objects","机","つくえ","desk","письменный стол","desk","机の上に本があります。","На столе лежит книга.","There is a book on the desk."],["objects","椅子","いす","🪑","стул","chair","椅子に座ります。","Сажусь на стул.","I sit on a chair."],["objects","窓","まど","🪟","окно","window","窓を開けます。","Открываю окно.","I open the window."],["objects","電話","でんわ","☎️","телефон","telephone","友達に電話します。","Звоню другу.","I call a friend."],["places","電車","でんしゃ","🚃","поезд","train","電車で学校へ行きます。","Еду в школу на поезде.","I go to school by train."],["places","車","くるま","🚗","машина","car","車で来ました。","Приехал на машине.","I came by car."],["places","自転車","じてんしゃ","🚲","велосипед","bicycle","自転車に乗ります。","Езжу на велосипеде.","I ride a bicycle."],["places","バス","バス","🚌","автобус","bus","バスを待ちます。","Жду автобус.","I wait for the bus."],["places","飛行機","ひこうき","✈️","самолёт","airplane","飛行機で日本へ行きます。","Лечу в Японию на самолёте.","I fly to Japan."],["places","駅","えき","🚉","станция","station","駅で友達に会います。","Встречаю друга на станции.","I meet a friend at the station."],["places","学校","がっこう","🏫","школа","school","学校で勉強します。","Учусь в школе.","I study at school."],["places","家","いえ","🏠","дом","house","家に帰ります。","Возвращаюсь домой.","I go home."],["places","病院","びょういん","🏥","больница","hospital","病院へ行きます。","Иду в больницу.","I go to the hospital."],["places","郵便局","ゆうびんきょく","🏣","почта","post office","郵便局で切手を買います。","Покупаю марки на почте.","I buy stamps at the post office."]];
const bank=rows.map(([topic,jp,kana,icon,ru,en,example,exampleRu,exampleEn])=>Object.freeze({topic,jp,kana,icon,ru,en,example,exampleRu,exampleEn}));
const topics=["food","nature","objects","places"],byWord=new Map(bank.map(w=>[w.jp,w]));
const copy={
ru:{title:"Визуальный словарь",intro:"Связывай слово с образом и примером. 40 карточек · 4 темы.",open:"Изучать с картинками",learn:"Карточки",quiz:"Угадай слово",back:"Назад",next:"Дальше",reveal:"Показать перевод",listen:"Слушать слово",listenExample:"Слушать предложение",correct:"Верно!",wrong:"Правильный ответ",again:"Ещё раз",done:"Тренировка завершена",hint:"Выбери японское слово для картинки",example:"Пример",topics:{food:"Еда и напитки",nature:"Природа",objects:"Предметы",places:"Транспорт и места"}},
en:{title:"Visual vocabulary",intro:"Connect words with images and examples. 40 cards · 4 topics.",open:"Study with pictures",learn:"Flashcards",quiz:"Guess the word",back:"Back",next:"Next",reveal:"Show meaning",listen:"Listen to word",listenExample:"Listen to sentence",correct:"Correct!",wrong:"Correct answer",again:"Try again",done:"Practice complete",hint:"Choose the Japanese word for the picture",example:"Example",topics:{food:"Food and drink",nature:"Nature",objects:"Everyday objects",places:"Transport and places"}},
ja:{title:"イラスト単語",intro:"絵と例文で覚えましょう。40語・4テーマ。",open:"イラストで学ぶ",learn:"カード",quiz:"単語クイズ",back:"戻る",next:"次へ",reveal:"意味を見る",listen:"単語を聞く",listenExample:"例文を聞く",correct:"正解！",wrong:"正解",again:"もう一度",done:"練習完了",hint:"絵に合う日本語を選びましょう",example:"例文",topics:{food:"食べ物・飲み物",nature:"自然",objects:"身の回りの物",places:"交通・場所"}}
};
function get(jp){return byWord.get(jp)||null;}
function cards(topic){return bank.filter(w=>w.topic===topic);}
function shuffle(items,rng=Math.random){const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function questions(topic,rng=Math.random){const deck=cards(topic);return shuffle(deck,rng).map(w=>({word:w,options:shuffle([w.jp,...shuffle(deck.filter(x=>x.jp!==w.jp),rng).slice(0,3).map(x=>x.jp)],rng)}));}
function picture(w){
 // A small original desk pictogram; all other associations use system emoji.
 if(w.icon==="desk")return '<svg viewBox="0 0 100 100" aria-hidden="true" class="n5-visual-desk"><path d="M12 34h76v12H12z M20 46h7v39h-7z M73 46h7v39h-7z M28 48h44v19H28z" fill="currentColor"/><path d="M43 57h14" stroke="white" stroke-width="3" stroke-linecap="round"/></svg>';
 return '<span class="n5-visual-emoji" aria-hidden="true">'+w.icon+'</span>';
}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function exampleHtml(jp,lang){
 const w=get(jp);if(!w)return "";
 const t=copy[lang]||copy.ru,translation=lang==="ja"?"":lang==="en"?w.exampleEn:w.exampleRu;
 return '<div class="n5-visual-example"><div class="n5-visual-mini">'+picture(w)+'</div><div><small>'+esc(t.example)+'</small><p lang="ja">'+esc(w.example)+'</p>'+(translation?'<p class="muted">'+esc(translation)+'</p>':'')+'<button class="secondary" type="button" data-visual-speak="'+esc(w.jp)+'">'+esc(t.listenExample)+'</button></div></div>';
}
let session=null;
function lang(){return document.querySelector("#language")?.value||"ru";}
function el(tag,text,cls){const n=document.createElement(tag);n.textContent=text??"";if(cls)n.className=cls;return n;}
function button(text,fn,cls="secondary"){const b=el("button",text,cls);b.type="button";b.addEventListener("click",fn);return b;}
function render(){
 const host=document.querySelector("#n5VisualBody");if(!host)return;
 const t=copy[lang()]||copy.ru;document.querySelector("#n5VisualTitle").textContent=t.title;document.querySelector("#n5VisualIntro").textContent=t.intro;
 document.querySelector("#n5VisualOpen").textContent=t.open;
 host.replaceChildren();
 if(!session){
  for(const topic of topics){const group=el("div","","n5-visual-topic");group.append(el("strong",t.topics[topic]),button(t.learn,()=>start(topic,"learn")),button(t.quiz,()=>start(topic,"quiz")));host.append(group);}return;
 }
 host.append(button(t.back,()=>{session=null;render();}));
 if(session.index===session.items.length){host.append(el("h4",t.done),el("p",session.mode==="quiz"?session.correct+" / "+session.items.length:session.items.length+" / "+session.items.length),button(t.again,()=>start(session.topic,session.mode),"primary"));return;}
 const q=session.items[session.index],w=q.word;
 host.append(el("p",(session.index+1)+" / "+session.items.length,"muted"));
 const card=el("div","","n5-visual-card");const visual=el("div","","n5-visual-picture");visual.innerHTML=picture(w);card.append(visual);
 if(session.mode==="learn"){
  card.append(el("h3",w.jp),el("p",w.kana),button(t.listen,()=>speak(w.jp)));
  if(!session.revealed)card.append(button(t.reveal,()=>{session.revealed=true;render();},"primary"));
  else{card.append(el("p",lang()==="en"?w.en:lang()==="ja"?w.kana:w.ru),el("p",w.example),...(lang()==="ja"?[]:[el("p",lang()==="en"?w.exampleEn:w.exampleRu,"muted")]),button(t.listenExample,()=>speak(w.example)),button(t.next,next,"primary"));}
 }else{
  card.append(el("p",t.hint));
  for(const option of q.options){const b=button(option,()=>{if(session.answer!==null)return;session.answer=option;if(option===w.jp)session.correct++;render();});b.disabled=session.answer!==null;if(session.answer!==null){if(option===w.jp)b.classList.add("n5-visual-correct");else if(option===session.answer)b.classList.add("n5-visual-wrong");}card.append(b);}
  if(session.answer!==null)card.append(el("p",session.answer===w.jp?t.correct:t.wrong+": "+w.jp),el("p",w.kana+" · "+w.example),...(lang()==="ja"?[]:[el("p",lang()==="en"?w.exampleEn:w.exampleRu,"muted")]),button(t.listenExample,()=>speak(w.example)),button(t.next,next,"primary"));
 }
 host.append(card);
}
function next(){if(!session||(session.mode==="learn"&&!session.revealed)||(session.mode==="quiz"&&session.answer===null))return;session.index++;session.revealed=false;session.answer=null;render();}
function start(topic,mode){const items=questions(topic);if(!items.length)return;session={topic,mode,items,index:0,revealed:false,answer:null,correct:0};render();}
function mountLesson(id){
 const host=document.querySelector("#lessonContent");if(!host)return;
 const l=typeof lessons!=="undefined"?lessons.find(x=>x.id===id):null;if(!l)return;
 const examples=l.words.filter(w=>get(w[0]));if(!examples.length)return;
 const block=el("section","","lesson-section n5-visual-lesson");block.append(el("h3",(copy[lang()]||copy.ru).title));
 for(const w of examples){const wrapper=el("div","");wrapper.innerHTML=exampleHtml(w[0],lang());block.append(wrapper);}
 host.querySelector(".lesson-panel")?.append(block);
}
function init(){
 const open=document.querySelector("#n5VisualOpen");if(!open)return;
 open.addEventListener("click",()=>{const section=document.querySelector("#n5VisualSection");section.hidden=!section.hidden;open.setAttribute("aria-expanded",String(!section.hidden));if(!section.hidden){render();section.scrollIntoView({block:"start"});}});
 document.querySelector("#language")?.addEventListener("change",render);
 document.addEventListener("click",e=>{const b=e.target.closest?.("[data-visual-speak]");if(!b)return;const w=get(b.dataset.visualSpeak);if(w)speak(w.example);});
 render();
}
window.n5QuestVisual=Object.freeze({bank,topics,get,cards,questions,exampleHtml,mountLesson,render});
if(typeof document!=="undefined")init();
})();
