/* N5 Quest – transparent analysis of unresolved/repeated errors by topic.
 * Only counts actual saved wrong answers. No inferred exam pass probability.
 */
(function(){"use strict";
const TOPICS=["time","shopping","directions","transport","school","food","weather","health","daily","particles","reading","kanji","vocab","other"];
const UI={
 ru:{title:"Повторяющиеся ошибки по темам",subtitle:"По сохранённым ошибкам. Один вопрос считается один раз, повторные промахи учитываются отдельно.",none:"Пока недостаточно ошибок для анализа. Продолжай практику.",questions:"вопросов",repeats:"повторных ошибок",practice:"Повторить тему",
 names:{time:"Время и даты",shopping:"Покупки и цены",directions:"Направления",transport:"Транспорт",school:"Школа",food:"Еда и заказы",weather:"Погода",health:"Здоровье",daily:"Быт",particles:"Частицы и грамматика",reading:"Чтение",kanji:"Кандзи",vocab:"Слова",other:"Прочие"}},
 en:{title:"Repeated mistakes by topic",subtitle:"Based on saved incorrect answers. Each question counts once; repeat failures are shown separately.",none:"Not enough mistakes to analyze yet. Keep practicing.",questions:"questions",repeats:"repeat mistakes",practice:"Retry this topic",
 names:{time:"Time and dates",shopping:"Shopping and prices",directions:"Directions",transport:"Transport",school:"School",food:"Food and orders",weather:"Weather",health:"Health",daily:"Daily routines",particles:"Particles and grammar",reading:"Reading",kanji:"Kanji",vocab:"Vocabulary",other:"Other"}},
 ja:{title:"分野別の間違い",subtitle:"保存された間違いから集計します。同じ問題は1問、繰り返した誤答は別に表示します。",none:"まだ分析する間違いがありません。練習を続けましょう。",questions:"問",repeats:"再び間違えた回数",practice:"この分野を復習",
 names:{time:"時間・日付",shopping:"買い物・値段",directions:"道案内",transport:"交通",school:"学校",food:"食事・注文",weather:"天気",health:"健康",daily:"日常生活",particles:"助詞・文法",reading:"読解",kanji:"漢字",vocab:"単語",other:"その他"}}
};
function classify(entry){
 if(TOPICS.includes(entry?.topic))return entry.topic;
 const section=entry?.section;
 const source=[entry?.question,entry?.audio,entry?.passage].filter(x=>typeof x==="string").join(" ");
 if(section==="grammar")return "particles";
 if(section==="kanji")return "kanji";
 if(section==="reading")return "reading";
 if(section==="vocab")return "vocab";
 if(/病院|頭が痛|おなか|薬/.test(source))return "health";
 if(/天気|晴れ|雨|雪|寒い|暑い/.test(source))return "weather";
 if(/何時|午前|午後|何曜日|いつ|時半|何分|時間/.test(source))return "time";
 if(/いくら|円|店員|買い|売り|サイズ/.test(source))return "shopping";
 if(/どこ|曲が|左|右|道|角/.test(source))return "directions";
 if(/電車|バス|駅員|ホーム|乗り/.test(source))return "transport";
 if(/学校|先生|学生|宿題|テスト/.test(source))return "school";
 if(/食べ|料理|レストラン|飲み|注文/.test(source))return "food";
 return section==="listening"?"daily":"other";
}
function summarize(mistakes){
 const rows=new Map(),seen=new Set();
 for(const entry of Array.isArray(mistakes)?mistakes:[]){
  if(!entry||typeof entry.question!=="string"||!entry.question.trim())continue;
  const id=String(entry.section||"mixed")+"\u0000"+entry.question;
  if(seen.has(id))continue;
  seen.add(id);
  const topic=classify(entry),r=rows.get(topic)||{topic,questions:0,repeats:0};
  r.questions++;
  r.repeats+=Math.max(0,Math.min(99,Math.floor(Number(entry.attempts)||1)-1));
  rows.set(topic,r);
 }
 return [...rows.values()].sort((a,b)=>(b.questions+b.repeats)-(a.questions+a.repeats)||b.repeats-a.repeats||a.topic.localeCompare(b.topic));
}
function render(){
 const host=document.querySelector("#n5TopicInsights");if(!host)return;
 const language=document.querySelector("#language")?.value||"ru",t=UI[language]||UI.ru;
 const title=document.querySelector("#n5TopicTitle");if(title)title.textContent=t.title;
 const subtitle=document.querySelector("#n5TopicIntro");if(subtitle)subtitle.textContent=t.subtitle;
 const list=document.querySelector("#n5TopicList");if(!list)return;
 list.replaceChildren();
 const data=summarize(state?.mistakes);
 if(!data.length){const p=document.createElement("p");p.textContent=t.none;list.append(p);return;}
 for(const item of data.slice(0,5)){
  const card=document.createElement("div");card.className="n5-topic-item";
  const name=document.createElement("b");name.textContent=t.names[item.topic]||t.names.other;
  const metrics=document.createElement("small");metrics.textContent=item.questions+" "+t.questions+" · "+item.repeats+" "+t.repeats;
  const action=document.createElement("button");action.className="secondary";action.type="button";action.textContent=t.practice;
  const available=window.n5QuestMistakeReview?.ready("all",1000).some(entry=>classify(entry)===item.topic);
  action.disabled=!available;
  action.addEventListener("click",()=>window.n5QuestMistakeReview?.chooseTopic(item.topic));
  card.append(name,metrics,action);list.append(card);
 }
}
window.n5QuestTopics=Object.freeze({TOPICS,classify,summarize,render});
document.querySelector("#language")?.addEventListener("change",render);
render();
})();