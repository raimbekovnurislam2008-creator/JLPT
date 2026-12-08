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
function assess(points,reference,mode="normal"){
 const a=sample(points,32),b=sample(reference,32);if(!a.length||!b.length)return {ok:false,reason:"short"};
 const actual=length(points),expected=length(reference),ratio=actual/expected;
 const start=dist(a[0],b[0]),end=dist(a.at(-1),b.at(-1)),mean=a.reduce((sum,p,i)=>sum+dist(p,b[i]),0)/a.length;
 const reversed=a.reduce((sum,p,i)=>sum+dist(p,b[b.length-1-i]),0)/a.length;
 const scale=mode==="easy"?1.24:mode==="hard"?.82:1;
 const endpoint=Math.min(19,Math.max(7,expected*.25))*scale,tolerance=Math.min(13,Math.max(5,expected*.18))*scale;
 const peak=Math.max(...a.map((p,i)=>dist(p,b[i])));
 const metrics={mean,start,end,ratio,peak};
 if(actual<2||ratio<.45)return {ok:false,reason:"short",...metrics};
 if(ratio>2.05)return {ok:false,reason:"long",...metrics};
 if(reversed+3<mean&&reversed<=tolerance&&dist(a[0],b.at(-1))<=endpoint&&dist(a.at(-1),b[0])<=endpoint)return {ok:false,reason:"direction",...metrics};
 if(start>endpoint)return {ok:false,reason:"start",...metrics};
 if(end>endpoint)return {ok:false,reason:"end",...metrics};
 if(mean>tolerance||peak>Math.max(14,tolerance*2.1))return {ok:false,reason:"shape",...metrics};
 return {ok:true,reason:"accepted",...metrics};
}
function assessNext(points,references,index,mode="normal"){
 const reference=references[index];if(!reference)return {ok:false,reason:"order"};
 const result=assess(points,reference,mode);
 if(!result.ok&&result.reason!=="short"){
  for(let i=0;i<references.length;i++){if(i===index)continue;const other=assess(points,references[i],mode);if(other.ok)return {...result,reason:"order",matched:i};}
 }
 return result;
}
const feedbackCopy={
 ru:{ready:"Автопроверка включена",accepted:n=>"✓ Черта "+n+" написана правильно",complete:"✓ Все черты приняты! Знак написан правильно по образцу.",short:"Черта слишком короткая. Напиши её полностью.",long:"Черта слишком длинная. Сравни её с образцом.",direction:"Неверное направление. Начни с указанной точки.",start:"Неверное начало черты. Начни с выделенной точки.",end:"Неверный конец черты. Доведи её до конца образца.",shape:"Форма черты отличается от образца. Попробуй ещё раз.",order:"Нарушен порядок черт. Напиши текущую черту.",retry:n=>"Повтори черту "+n,errors:n=>"Ошибок в попытке: "+n,manual:"Ручной режим — автоматическая оценка недоступна."},
 en:{ready:"Automatic checking is on",accepted:n=>"✓ Stroke "+n+" accepted",complete:"✓ All strokes accepted! Character matches the guide.",short:"Stroke too short. Draw the whole stroke.",long:"Stroke too long. Compare with the guide.",direction:"Wrong direction. Start at the marked point.",start:"Wrong starting point. Start at the marked point.",end:"Wrong ending point. Follow the guide to its end.",shape:"Stroke shape differs from the guide. Try again.",order:"Wrong stroke order. Draw the current stroke.",retry:n=>"Retry stroke "+n,errors:n=>"Errors this attempt: "+n,manual:"Manual mode — automatic assessment unavailable."},
 ja:{ready:"自動判定オン",accepted:n=>"✓ "+n+"画目は正しく書けました",complete:"✓ 全ての画が見本に合っています。",short:"画が短すぎます。最後まで書きましょう。",long:"画が長すぎます。見本を確認しましょう。",direction:"方向が違います。始点から書きましょう。",start:"始点が違います。印の位置から書きましょう。",end:"終点が違います。見本の終点まで書きましょう。",shape:"形が見本と異なります。もう一度書きましょう。",order:"筆順が違います。次の画を書きましょう。",retry:n=>n+"画目をもう一度",errors:n=>"今回の間違い："+n,manual:"自己評価モード・自動判定なし"}};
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
window.n5QuestStroke=Object.freeze({paths,reference,assess,assessNext,sample,length,feedback:lang=>feedbackCopy[lang]||feedbackCopy.ru,messages:lang=>copy[lang]||copy.ru});
})();
