/* Approximate handwriting feedback based on ordered KanjiVG centerlines.
 * Practice aid, not handwriting recognition or official grading. */
(function(){"use strict";
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function length(points){let n=0;for(let i=1;i<points.length;i++)n+=dist(points[i-1],points[i]);return n;}
function sample(points,count=24){
 if(!Array.isArray(points)||points.length<2||points.some(p=>!Number.isFinite(p?.x)||!Number.isFinite(p?.y)))return [];
 const cumulative=[0];for(let i=1;i<points.length;i++)cumulative.push(cumulative[i-1]+dist(points[i-1],points[i]));
 const total=cumulative.at(-1);if(total<=0)return [];
 const out=[];let j=1;
 for(let i=0;i<count;i++){const at=total*i/(count-1);while(j<points.length-1&&cumulative[j]<at)j++;
 const span=cumulative[j]-cumulative[j-1],t=span?(at-cumulative[j-1])/span:0,a=points[j-1],b=points[j];out.push({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});}
 return out;
}
function assess(points,reference){
 const a=sample(points),b=sample(reference);if(!a.length||!b.length)return {ok:false,reason:"shape"};
 const actual=length(points),expected=length(reference),ratio=actual/expected;
 if(ratio<.45||ratio>2.05||actual<2)return {ok:false,reason:"shape"};
 const start=dist(a[0],b[0]),end=dist(a.at(-1),b.at(-1)),mean=a.reduce((sum,p,i)=>sum+dist(p,b[i]),0)/a.length;
 const endpoint=Math.min(17,Math.max(7,expected*.24)),tolerance=Math.min(12,Math.max(5,expected*.17));
 return {ok:start<=endpoint&&end<=endpoint&&mean<=tolerance,reason:start>endpoint||end>endpoint?"direction":"shape",mean,start,end};
}
function paths(char){return window.n5QuestWritingKanjiExtra?.[char]||window.n5QuestWritingStrokeData?.[char]||window.n5QuestStrokeData?.[char]||[];}
function reference(path){
 try{const len=path.getTotalLength();if(!Number.isFinite(len)||len<=0)return [];
 return Array.from({length:41},(_,i)=>{const p=path.getPointAtLength(len*i/40);return {x:p.x,y:p.y};});}catch{return [];}
}
const copy={
 ru:{trace:"С подсказкой",memory:"По памяти",animate:"Порядок черт",hint:"Следующая черта",verified:"Принято черт",manual:"Для этого знака доступна ручная тренировка без проверки траектории.",instruction:"Рисуй черты по очереди. Проверка приблизительная.",wrong:"Попробуй ещё раз: проверь начало, направление и форму черты.",done:"Все черты приняты. Сохрани результат.",incomplete:"Сначала напиши все черты.",empty:"Сначала напиши знак.",saved:"Тренировка сохранена",check:"Сохранить результат",self:"Оценить самостоятельно",unavailable:"Проверка недоступна в этом браузере. Используй ручную тренировку.",next:"К проверенным знакам"},
 en:{trace:"Guided",memory:"From memory",animate:"Stroke order",hint:"Next stroke",verified:"Accepted strokes",manual:"This character supports manual practice only.",instruction:"Draw strokes in order. Feedback is approximate.",wrong:"Try again: check the start, direction and shape.",done:"All strokes accepted. Save your result.",incomplete:"Write all strokes first.",empty:"Draw the character first.",saved:"Practice saved",check:"Save result",self:"Self-assess",unavailable:"Automatic feedback is unavailable. Use manual practice.",next:"Go to checked characters"},
 ja:{trace:"ガイドあり",memory:"見ないで書く",animate:"筆順アニメーション",hint:"次の画",verified:"確認した画数",manual:"この漢字は自己評価のみです。",instruction:"一画ずつ書きましょう。判定は目安です。",wrong:"始点・方向・形を確認してもう一度書きましょう。",done:"全ての画を確認しました。結果を保存できます。",incomplete:"全ての画を書いてください。",empty:"まず漢字を書いてください。",saved:"練習を保存しました",check:"結果を保存",self:"自己評価",unavailable:"自動判定できません。自己評価を使ってください。",next:"判定対応の漢字へ"}
};
window.n5QuestStroke=Object.freeze({paths,reference,assess,sample,length,messages:lang=>copy[lang]||copy.ru});
})();
