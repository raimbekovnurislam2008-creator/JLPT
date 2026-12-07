/* N5 Quest Stage 7: original kana foundations and animated sentence-building. */
(function stage7Learning(){
  "use strict";
  const kana = [
    ["あ","a"],["い","i"],["う","u"],["え","e"],["お","o"],
    ["か","ka"],["き","ki"],["く","ku"],["け","ke"],["こ","ko"],
    ["さ","sa"],["し","shi"],["す","su"],["せ","se"],["そ","so"],
    ["た","ta"],["ち","chi"],["つ","tsu"],["て","te"],["と","to"],
    ["な","na"],["に","ni"],["ぬ","nu"],["ね","ne"],["の","no"],
    ["は","ha"],["ひ","hi"],["ふ","fu"],["へ","he"],["ほ","ho"],
    ["ま","ma"],["み","mi"],["む","mu"],["め","me"],["も","mo"],
    ["や","ya"],["ゆ","yu"],["よ","yo"],
    ["ら","ra"],["り","ri"],["る","ru"],["れ","re"],["ろ","ro"],
    ["わ","wa"],["を","wo"],["ん","n"]
  ];
  const letters = [
    ...kana.map(([glyph,reading])=>({glyph,reading,script:"hiragana"})),
    ...kana.map(([glyph,reading])=>({glyph:String.fromCodePoint(glyph.codePointAt(0)+0x60),reading,script:"katakana"}))
  ];
  const starterGroups=[];
  for(const script of ["hiragana","katakana"]){
    const collection=letters.filter(item=>item.script===script);
    for(let group=0;group<5;group++){
      const boundaries=[[0,10],[10,20],[20,30],[30,38],[38,46]][group];
      const chunk=collection.slice(...boundaries);
      starterGroups.push({id:script+"-"+(group+1),script,number:group+1,items:chunk});
    }
  }
  // Supplemental voiced and contracted kana (old group IDs remain stable).
  const supplementalKana=[["が","ga"],["ぎ","gi"],["ぐ","gu"],["げ","ge"],["ご","go"],["ざ","za"],["じ","ji"],["ず","zu"],["ぜ","ze"],["ぞ","zo"],["だ","da"],["ぢ","ji"],["づ","zu"],["で","de"],["ど","do"],["ば","ba"],["び","bi"],["ぶ","bu"],["べ","be"],["ぼ","bo"],["ぱ","pa"],["ぴ","pi"],["ぷ","pu"],["ぺ","pe"],["ぽ","po"],["きゃ","kya"],["きゅ","kyu"],["きょ","kyo"],["しゃ","sha"],["しゅ","shu"],["しょ","sho"],["ちゃ","cha"],["ちゅ","chu"],["ちょ","cho"],["にゃ","nya"],["にゅ","nyu"],["にょ","nyo"],["ひゃ","hya"],["ひゅ","hyu"],["ひょ","hyo"],["みゃ","mya"],["みゅ","myu"],["みょ","myo"],["りゃ","rya"],["りゅ","ryu"],["りょ","ryo"],["ぎゃ","gya"],["ぎゅ","gyu"],["ぎょ","gyo"],["じゃ","ja"],["じゅ","ju"],["じょ","jo"],["びゃ","bya"],["びゅ","byu"],["びょ","byo"],["ぴゃ","pya"],["ぴゅ","pyu"],["ぴょ","pyo"]];
  for(const script of ["hiragana","katakana"]){
    const items=supplementalKana.map(([glyph,reading])=>({glyph:script==="hiragana"?glyph:[...glyph].map(c=>String.fromCodePoint(c.codePointAt(0)+0x60)).join(""),reading,script}));
    letters.push(...items);
    for(let i=0;i<items.length;i+=11){
      const number=6+Math.floor(i/11);
      starterGroups.push({id:script+"-"+number,script,number,items:items.slice(i,i+11)});
    }
  }
  // Original, instructional example sentences: two exercises for each of the 20 existing N5 lessons.
  // No lines are copied from the official JLPT exercise book.
  const rawSentences=[
    [[["わたし","は","学生","です。"],"Я студент.","The particle は marks the topic.","Частица は указывает тему предложения."],
     [["田中さん","は","先生","です。"],"Танака — учитель.","The noun before は is the topic.","Тема стоит перед は."]],
    [[["今","は","三時","です。"],"Сейчас три часа.","Time is followed by です.","Число + 時 обозначает время."],
     [["明日","は","月曜日","です。"],"Завтра понедельник.","明日 means tomorrow.","明日 — завтра; частица は обозначает тему предложения."]],
    [[["これ","は","わたし","の","本","です。"],"Это моя книга.","の expresses possession.","Частица の обозначает принадлежность."],
     [["あの人","は","父","です。"],"Тот человек — мой отец.","あの modifies a noun.","あの указывает на удалённый предмет или человека."]],
    [[["わたし","は","日本語","を","勉強します。"],"Я изучаю японский.","を marks the direct object.","を обозначает прямое дополнение."],
     [["学校","で","本","を","読みます。"],"Я читаю книгу в школе.","で marks the place of an action.","で обозначает место действия."]],
    [[["朝ご飯","を","食べます。"],"Я завтракаю.","を marks what is eaten.","を указывает, что именно едят."],
     [["水","を","飲みます。"],"Я пью воду.","を marks what is drunk.","を обозначает объект глагола 飲む."]],
    [[["机","の","上","に","本","が","あります。"],"На столе лежит книга.","あります is for inanimate things.","あります употребляется для неодушевлённых предметов."],
     [["部屋","に","ねこ","が","います。"],"В комнате есть кошка.","います is used for animals and people.","います употребляется для людей и животных."]],
    [[["学校","へ","行きます。"],"Я иду в школу.","へ marks the direction.","へ обозначает направление движения."],
     [["駅","で","友達","に","会います。"],"Я встречаю друга на станции.","で marks the place and に the person met.","で указывает место встречи, に — того, с кем встречаются."]],
    [[["わたし","は","日本語","が","好き","です。"],"Мне нравится японский.","好き commonly takes が.","С 好き обычно используется частица が."],
     [["この","本","は","面白い","です。"],"Эта книга интересная.","い-adjectives retain the final い before です.","い-прилагательное сохраняет い перед です."]],
    [[["この","シャツ","は","安い","です。"],"Эта рубашка дешёвая.","安い means inexpensive.","安い означает «дешёвый»."],
     [["店","で","かばん","を","買います。"],"Я покупаю сумку в магазине.","で marks the location; を the object.","で — место, を — объект покупки."]],
    [[["電車","で","学校","へ","行きます。"],"Я еду в школу на поезде.","で marks the means of transport.","で указывает средство передвижения."],
     [["駅","から","バス","に","乗ります。"],"На станции я сажусь в автобус.","から means from; に with 乗る marks the vehicle.","から — откуда; に отмечает транспорт для 乗る."]],
    [[["毎朝","七時","に","起きます。"],"Каждое утро я встаю в семь.","に marks exact time.","に обозначает точное время."],
     [["夜","十一時","に","寝ます。"],"Я ложусь в одиннадцать вечера.","寝ます means go to sleep.","寝ます — ложиться спать."]],
    [[["来週","の","月曜日","に","テスト","が","あります。"],"В следующий понедельник будет тест.","に is used with specific days.","に используется с конкретными датами и днями."],
     [["今日","は","木曜日","です。"],"Сегодня четверг.","今日は introduces today's topic.","今日は вводит тему «сегодня»."]],
    [[["雨","です","から、","行きません。"],"Идёт дождь, поэтому я не пойду.","から introduces the reason.","から показывает причину."],
     [["午後","は","晴れます。"],"После обеда будет ясно.","晴れます means the weather clears.","晴れます — погода проясняется."]],
    [[["レストラン","で","カレー","を","食べます。"],"Я ем карри в ресторане.","で marks where eating happens.","で — место действия, を — объект."],
     [["お茶","を","ください。"],"Дайте, пожалуйста, чай.","をください is a polite request.","をください — вежливая просьба дать предмет."]],
    [[["頭","が","痛い","です。"],"У меня болит голова.","が identifies what hurts.","が отмечает то, что болит."],
     [["今日","は","家","で","休みます。"],"Сегодня я отдыхаю дома.","で marks the place of resting.","で обозначает место отдыха."]],
    [[["銀行","は","駅","の","となり","です。"],"Банк рядом со станцией.","の connects the station and its location.","の связывает объект и расположение."],
     [["右","に","曲がって","ください。"],"Поверните, пожалуйста, направо.","て-form + ください makes a polite request.","て-форма + ください выражает просьбу."]],
    [[["友達","と","音楽","を","聞きます。"],"Я слушаю музыку с другом.","と means together with.","と — вместе с кем-то."],
     [["先生","に","日本語","を","習います。"],"Я учу японский у учителя.","に marks the teacher, を the subject.","に отмечает учителя, を — изучаемый предмет."]],
    [[["この","本","は","面白い","です。"],"Эта книга интересная.","い-adjective + です.","い-прилагательное используется с です без изменения."],
     [["あの","かばん","は","高い","です。"],"Та сумка дорогая.","高い can mean expensive.","高い в контексте товара означает «дорогой»."]],
    [[["紙","に","名前","を","書きます。"],"Я пишу имя на бумаге.","に marks the surface, を the written name.","に указывает поверхность, を — написанное."],
     [["青い","ペン","で","書きます。"],"Я пишу синей ручкой.","で marks an instrument.","で обозначает инструмент."]],
    [[["毎日","六時","に","起きます。"],"Каждый день я встаю в шесть.","毎日 means every day.","毎日 означает «каждый день»."],
     [["ときどき","朝ご飯","を","食べません。"],"Иногда я не завтракаю.","ません marks polite negative.","ません — вежливая отрицательная форма."]]
  ];
  const sentenceSets=Object.fromEntries(rawSentences.map((rows,i)=>[i+1,rows.map((entry,j)=>({
    id:(i+1)+"-"+(j+1),tokens:entry[0],ru:entry[1],en:entry[2],explain:entry[3]
  }))]));
  const words={
    ru:{heading:"Путь с нуля: хирагана и катакана",subtitle:"Начни с японской азбуки, даже если никогда раньше не учил японский.",hiragana:"Хирагана",katakana:"Катакана",study:"Изучить",done:"Пройдено",practice:"Проверить знания",start:"Начать упражнения",read:"Чтение",score:"Правильно",next:"Следующий",finish:"Закончить",retry:"Повторить",continue:"Продолжить обучение",correct:"Правильно!",incorrect:"Не совсем. Правильный ответ:",groupDone:"Азбука изучена! Повтори её через некоторое время.",groupRepeat:"Повтори символы и попробуй снова.",sentenceTitle:"Собери японское предложение",sentenceHelp:"Нажимай на слова: они перелетят в пустые места. Нажми на слово в ответе, чтобы вернуть его.",check:"Проверить ответ",reset:"Начать заново",wrongOrder:"Порядок слов неверный. Попробуй переставить слова.",sentenceDone:"Отлично! Предложения составлены.",sentenceNext:"Следующее предложение",sentencePrompt:"Составь по переводу",answers:"Место для ответа",tokens:"Выбери слова",level:"Часть",lessonNumber:"Урок",xp:"XP за первое прохождение"},
    en:{heading:"Start from zero: hiragana and katakana",subtitle:"Learn the Japanese scripts even if you have never studied Japanese.",hiragana:"Hiragana",katakana:"Katakana",study:"Study",done:"Completed",practice:"Test yourself",start:"Start practice",read:"Reading",score:"Correct",next:"Next",finish:"Finish",retry:"Try again",continue:"Continue learning",correct:"Correct!",incorrect:"Not quite. Correct answer:",groupDone:"Script mastered! Review it again later.",groupRepeat:"Review the characters and try again.",sentenceTitle:"Build the Japanese sentence",sentenceHelp:"Tap a word to fly it into an empty slot. Tap a word in the answer to return it.",check:"Check answer",reset:"Start over",wrongOrder:"The word order is incorrect. Try rearranging the words.",sentenceDone:"Great work! You built the sentences.",sentenceNext:"Next sentence",sentencePrompt:"Build this phrase",answers:"Answer slots",tokens:"Choose words",level:"Part",lessonNumber:"Lesson",xp:"First completion XP"},
    ja:{heading:"ゼロから始める：ひらがな・カタカナ",subtitle:"はじめての人も五十音から学べます。",hiragana:"ひらがな",katakana:"カタカナ",study:"勉強する",done:"完了",practice:"練習する",start:"練習を始める",read:"読み方",score:"正解",next:"次へ",finish:"終了",retry:"もう一度",continue:"学習を続ける",correct:"正解！",incorrect:"違います。正解：",groupDone:"よくできました！あとで復習しましょう。",groupRepeat:"もう一度練習しましょう。",sentenceTitle:"文を作ろう",sentenceHelp:"単語をタップすると解答欄に移動します。もう一度タップすると戻ります。",check:"答えを確認",reset:"最初から",wrongOrder:"語順が違います。もう一度考えましょう。",sentenceDone:"よくできました！",sentenceNext:"次の文",sentencePrompt:"文を完成させよう",answers:"答え",tokens:"単語",level:"パート",lessonNumber:"レッスン",xp:"初回クリア XP"}
  };
  const lang=()=>{try{return currentLang()}catch{return "ru"}};
  const t=()=>words[lang()]||words.ru;
  function progress(){
    if(!state.stage7||typeof state.stage7!=="object")state.stage7={};
    const data=state.stage7;
    if(!Array.isArray(data.kanaDone))data.kanaDone=[];
    if(!Array.isArray(data.sentenceDone))data.sentenceDone=[];
    if(!Array.isArray(data.awards))data.awards=[];
    return data;
  }
  function award(key,amount,label){
    const info=progress();
    if(info.awards.includes(key))return false;
    info.awards.push(key);
    addXP(amount,label);
    return true;
  }
  function scramble(items){
    const copy=[...items];
    for(let i=copy.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [copy[i],copy[j]]=[copy[j],copy[i]];
    }
    return copy;
  }
  function escapeHTML(value){
    return String(value).replace(/[&<>"']/g,chr=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[chr]));
  }
  function kanaChoices(item){
    const other=scramble([...new Set(letters.map(x=>x.reading).filter(x=>x!==item.reading))]).slice(0,3);
    const options=scramble([item.reading,...other]);
    return {symbol:item.glyph,correct:item.reading,options};
  }
  function makeSentenceSession(lessonId){
    const entries=sentenceSets[lessonId]||[];
    return {lessonId,index:0,answer:[],animating:false,complete:false,feedback:"",order:entries.map(row=>scramble(row.tokens.map((_,i)=>i))),entries};
  }
  function validSentence(sentence,indices){
    return indices.length===sentence.tokens.length && indices.every((item,i)=>Number.isInteger(item)&&item===i);
  }
  let kanaSession=null,wordSession=null;
  const coreLessonIds=()=>typeof lessons!=="undefined"?lessons.map(l=>l.id):Array.from({length:20},(_,i)=>i+1);
  function milestones(snapshot){
  const completed=new Set(snapshot?.stage7?.kanaDone||[]);
  const finishedLessons=new Set(snapshot?.done||[]);
  const goodMocks=(snapshot?.examHistory||[]).filter(exam=>exam?.examType==="jlpt" && Number(exam.total)>=20 && Number(exam.pct)>=80).length;
  const kanaDone=starterGroups.filter(g=>completed.has(g.id)).length;
  const ids=coreLessonIds(),lessonsDone=ids.filter(id=>finishedLessons.has(id)).length,lessonTotal=ids.length;
  return {kanaDone,lessonsDone,goodMocks,next:kanaDone<starterGroups.length?"kana":lessonsDone<lessonTotal?"lesson":goodMocks<2?"mock":"review",
    ready:kanaDone===starterGroups.length&&lessonsDone===lessonTotal&&goodMocks>=2,lessonTotal};
}
  function stage7ReadinessHTML(info){
  const isRu=lang()==="ru",isEn=lang()==="en";
  const title=isRu?"Твой путь к JLPT N5":isEn?"Your JLPT N5 study route":"JLPT N5 の学習ルート";
  const labelKana=isRu?"Азбука":isEn?"Scripts":"かな";
  const labelLesson=isRu?"Основные уроки":isEn?"Core lessons":"基礎レッスン";
  const labelMock=isRu?"Пробники ≥80%":isEn?"Practice tests ≥80%":"練習テスト 80%以上";
  const next={kana:isRu?"Изучать азбуку":isEn?"Study kana":"かなを勉強",lesson:isRu?"Продолжить урок":isEn?"Continue lesson":"レッスンに進む",
    mock:isRu?"Пройти пробный экзамен":isEn?"Take practice test":"模擬試験を始める",
    review:isRu?"Повторить слабые темы":isEn?"Review weak areas":"苦手なところを復習"};
  const note=isRu?"Это учебные ориентиры, а не официальный прогноз балла или гарантия сдачи JLPT.":
    isEn?"Study milestones, not a predicted official JLPT score or a pass guarantee.":
    "学習の目安であり、公式の得点予測や合格保証ではありません。";
  return `<section class="st7-readiness"><div class="st7-readiness-top"><h4>${title}</h4><span class="st7-milestone-summary">${Number(info.kanaDone===starterGroups.length)+Number(info.lessonsDone===info.lessonTotal)+Number(info.goodMocks>=2)}/3</span></div>
   <div class="st7-readiness-metrics"><span>${info.kanaDone===starterGroups.length?"✓":"○"} ${labelKana}: ${info.kanaDone}/${starterGroups.length}</span>
    <span>${info.lessonsDone===info.lessonTotal?"✓":"○"} ${labelLesson}: ${info.lessonsDone}/${info.lessonTotal}</span>
    <span>${info.goodMocks>=2?"✓":"○"} ${labelMock}: ${Math.min(info.goodMocks,2)}/2</span></div>
   <p>${note}</p><button id="st7NextAction" class="primary" type="button">${next[info.next]} →</button></section>`;
}
  function mountHomeBeginner(){
  const hero=document.querySelector("#page-home .hero");
  if(!hero)return;
  let section=document.querySelector("#st7HomeStart");
  if(!section){
    section=document.createElement("section");
    section.id="st7HomeStart";
    section.className="st7-home-start";
    hero.insertAdjacentElement("afterend",section);
  }
  const data=progress();
  const next=starterGroups.findIndex(g=>!data.kanaDone.includes(g.id));
  section.hidden=next<0;
  if(next<0)return;
  const l=lang();
  const title=l==="en"?"New to Japanese? Start here":l==="ja"?"日本語は初めて？ ここから！":"Впервые изучаешь японский?";
  const body=l==="en"?"Learn hiragana and katakana before your first JLPT N5 lesson.":
    l==="ja"?"まずはひらがな・カタカナから始めましょう。":"Начни с хираганы и катаканы, а затем переходи к урокам JLPT N5.";
  const button=l==="en"?"Start from zero":l==="ja"?"最初から学ぶ":"Начать с нуля";
  section.innerHTML=`<div class="st7-home-copy"><span>🌱 STARTER</span><strong>${title}</strong><p>${body}</p></div>
    <button class="primary" type="button" id="st7HomeStartButton">${button} →</button>`;
  section.querySelector("button")?.addEventListener("click",()=>{go("learn");openKana(next)});
}
  function mountCourse(){
    const list=document.querySelector("#lessonList");
    if(!list)return;
    let root=document.querySelector("#st7Beginner");
    if(!root){
      root=document.createElement("section");
      root.id="st7Beginner";
      root.className="st7-path";
      list.parentNode.insertBefore(root,list);
    }
    const data=progress();
    root.innerHTML=`<div class="st7-path-head"><div><span class="st7-eyebrow">STARTER · JLPT N5</span><h3>${t().heading}</h3><p>${t().subtitle}</p></div><span class="st7-count">${data.kanaDone.length} / ${starterGroups.length}</span></div>
      <div class="st7-kana-groups">${starterGroups.map((group,index)=>`<button type="button" class="st7-kana-group ${data.kanaDone.includes(group.id)?"is-complete":""}" data-st7-group="${index}">
      <span class="st7-kana-sample" lang="ja">${group.items.slice(0,3).map(x=>x.glyph).join(" ")}</span>
      <strong>${group.script==="hiragana"?t().hiragana:t().katakana} · ${group.number}</strong>
      <small>${data.kanaDone.includes(group.id)?"✓ "+t().done:t().study}</small></button>`).join("")}</div>`;
    const info=milestones(state);
    root.insertAdjacentHTML("beforeend",stage7ReadinessHTML(info));
    root.querySelector("#st7NextAction")?.addEventListener("click",()=>{
      if(info.next==="kana"){
        const data=progress();
        const next=starterGroups.findIndex(group=>!data.kanaDone.includes(group.id));
        openKana(next<0?0:next);
      }else if(info.next==="lesson"){
        const nextId=coreLessonIds().find(id=>!(state.done||[]).includes(id))||1;
        openLesson(Math.max(1,nextId));
      }else if(info.next==="mock")startMockExam("jlpt");
      else go("review");
    });
    root.querySelectorAll("[data-st7-group]").forEach(button=>button.addEventListener("click",()=>openKana(Number(button.dataset.st7Group))));
    mountHomeBeginner();
  }
  // Speak the standard modern Japanese mora, not the romaji spelling.
  const kanaSoundAliases=Object.freeze({"を":"お","ヲ":"オ","ぢ":"じ","ヂ":"ジ","づ":"ず","ヅ":"ズ"});
  const kanaSoundText=glyph=>kanaSoundAliases[glyph]||glyph;
  const knownKana=new Set(letters.map(item=>item.glyph));
  function playKana(glyph){
    if(!knownKana.has(glyph))return false;
    const fallback=()=>{if(typeof speak==="function")speak(kanaSoundText(glyph));};
    if(window.n5QuestKanaAudio){window.n5QuestListening?.stop();window.n5QuestVoice?.stop();window.n5QuestKanaAudio.play(glyph,fallback);return true;}
    fallback();return true;
  }
  const kanaAudioCopy={
    ru:{tap:"Нажми на любую карточку, чтобы услышать произношение.",listen:"Послушать",replay:"Послушать ещё раз",close:"Закрыть"},
    en:{tap:"Tap any card to hear its pronunciation.",listen:"Listen",replay:"Listen again",close:"Close"},
    ja:{tap:"カードをタップして発音を聞きましょう。",listen:"発音を聞く",replay:"もう一度聞く",close:"閉じる"}
  };
  const audioCopy=()=>kanaAudioCopy[lang()]||kanaAudioCopy.ru;
  function soundIcon(){return '<img class="st7-kana-speaker" src="assets/icons/volume.svg" alt="" width="22" height="22">';}
  function ensureKanaDialog(){
    let dialog=document.querySelector("#st7KanaDialog");
    if(dialog)return dialog;
    dialog=document.createElement("dialog");
    dialog.id="st7KanaDialog";
    dialog.className="st7-dialog";
    dialog.setAttribute("aria-label","Kana practice");
    dialog.innerHTML='<div class="st7-dialog-body"></div>';
    dialog.addEventListener("click",event=>{
      const btn=event.target.closest("button[data-st7-action]");
      if(!btn)return;
      const action=btn.dataset.st7Action;
      if(action==="close"){window.n5QuestKanaAudio?.stop();dialog.close();return}
      if(action==="start"){kanaSession.phase="quiz";renderKana();return}
      if(action==="choose"){answerKana(Number(btn.dataset.st7Choice));return}
      if(action==="next"){nextKana();return}
      if(action==="repeat"){openKana(starterGroups.indexOf(kanaSession.group));return}
      if(action==="sound"){playKana(btn.dataset.st7Sound);return}
    });
    dialog.addEventListener("close",()=>window.n5QuestKanaAudio?.stop());
    document.body.appendChild(dialog);
    return dialog;
  }
  function openKana(index){
    const group=starterGroups[index];
    if(!group)return;
    kanaSession={group,phase:"study",index:0,score:0,answered:false,choice:-1,questions:scramble(group.items).map(kanaChoices)};
    const dlg=ensureKanaDialog();
    renderKana();
    if(!dlg.open)dlg.showModal();
  }
  function renderKana(){
    if(!kanaSession)return;
    const s=kanaSession,dlg=ensureKanaDialog(),group=s.group;
    const close=`<button class="st7-close" type="button" data-st7-action="close" aria-label="${audioCopy().close}">×</button>`;
    const heading=`<header class="st7-dialog-header">${close}<span class="st7-eyebrow">STARTER · ${group.script==="hiragana"?t().hiragana:t().katakana}</span><h2>${t().level} ${group.number}</h2></header>`;
    let body="";
    if(s.phase==="study"){
      body=`<p>${t().subtitle}</p><p class="st7-kana-audio-hint">${audioCopy().tap}</p><div class="st7-kana-study">${group.items.map(item=>`<button type="button" class="st7-kana-study-item st7-kana-audio-card" data-st7-action="sound" data-st7-sound="${item.glyph}" aria-label="${audioCopy().listen} ${item.glyph}">
      <strong lang="ja">${item.glyph}</strong><span>${item.reading}</span>${soundIcon()}
      </button>`).join("")}</div><button type="button" class="primary st7-wide" data-st7-action="start">${t().start}</button><p class="st7-kana-audio-hint"><a href="https://funjapaneselearning.com" target="_blank" rel="noopener noreferrer">FUN Japanese Learning</a> · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a></p>`;
    }else if(s.phase==="quiz"){
      const q=s.questions[s.index];
      body=`<div class="st7-quiz-progress">${s.index+1}/${s.questions.length} · ${t().score}: ${s.score}</div>
      <p class="st7-kana-symbol" lang="ja">${q.symbol}</p><p class="st7-quiz-prompt">${t().read}?</p>
      <div class="st7-kana-options">${q.options.map((value,i)=>`<button type="button" class="st7-option ${s.answered?(value===q.correct?"is-correct":s.choice===i?"is-wrong":""):""}"
        data-st7-action="choose" data-st7-choice="${i}" ${s.answered?"disabled":""}>${value}</button>`).join("")}</div>
      <div role="status" aria-live="polite" class="st7-feedback">${s.answered?(s.choice>=0&&q.options[s.choice]===q.correct?t().correct:t().incorrect+" "+q.correct):""}</div>
      ${s.answered?`<button type="button" class="secondary st7-kana-replay" data-st7-action="sound" data-st7-sound="${q.symbol}">${soundIcon()} ${audioCopy().replay}</button><button class="primary st7-wide" data-st7-action="next">${s.index+1===s.questions.length?t().finish:t().next}</button>`:""}`;
    }else{
      const passed=s.score/s.questions.length>=.7;
      body=`<div class="st7-result-emoji">${passed?"🌸":"📖"}</div><h3>${passed?t().groupDone:t().groupRepeat}</h3>
      <p>${t().score}: ${s.score} / ${s.questions.length}</p>
      <button class="primary st7-wide" data-st7-action="${passed?"close":"repeat"}">${passed?t().continue:t().retry}</button>`;
    }
    dlg.querySelector(".st7-dialog-body").innerHTML=heading+body;
  }
  function answerKana(index){
    const s=kanaSession;
    if(!s||s.phase!=="quiz"||s.answered)return;
    const q=s.questions[s.index];
    if(!Number.isInteger(index)||index<0||index>=q.options.length)return;
    s.choice=index;s.answered=true;
    if(q.options[index]===q.correct)s.score++;
    renderKana();
    playKana(q.symbol);
  }
  function nextKana(){
    const s=kanaSession;
    if(!s||!s.answered)return;
    s.index++;
    s.answered=false;s.choice=-1;
    if(s.index>=s.questions.length){
      s.phase="finished";
      if(s.score/s.questions.length>=.7){
        const data=progress();
        if(!data.kanaDone.includes(s.group.id))data.kanaDone.push(s.group.id);
        award("kana:"+s.group.id,12,"Азбука "+s.group.id);
        save();
        mountCourse();
      }
    }
    renderKana();
  }
  function mountLesson(id){
    const sets=sentenceSets[id];
    const lesson=document.querySelector("#lessonContent");
    if(!sets||!lesson)return;
    let root=lesson.querySelector("#st7Sentence");
    if(!root){
      root=document.createElement("section");
      root.id="st7Sentence";
      root.className="lesson-section st7-sentence";
      const check=lesson.querySelector(".lesson-check")?.closest(".lesson-section");
      if(!check)return;
      check.parentNode.insertBefore(root,check);
    }
    wordSession=makeSentenceSession(id);
    root.addEventListener("click",onSentenceClick);
    renderSentence();
  }
  function onSentenceClick(event){
    const control=event.target.closest("button[data-st7-word],button[data-st7-slot],button[data-st7-sentence-action]");
    if(!control||!wordSession||wordSession.animating)return;
    if(control.dataset.st7Word!==undefined){
      pickWord(Number(control.dataset.st7Word),control);
    }else if(control.dataset.st7Slot!==undefined){
      removeWord(Number(control.dataset.st7Slot),control);
    }else{
      const action=control.dataset.st7SentenceAction;
      if(action==="check")checkSentence();
      if(action==="reset"){wordSession.answer=[];wordSession.feedback="";renderSentence();}
      if(action==="next"){wordSession.index++;wordSession.answer=[];wordSession.feedback="";wordSession.passed=false;renderSentence();}
    }
  }
  function animateChip(from,to,done){
    const reduce=window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if(!from||!to||reduce||typeof from.getBoundingClientRect!=="function"||typeof Element==="undefined"||!Element.prototype.animate){
      done();return;
    }
    const a=from.getBoundingClientRect(),b=to.getBoundingClientRect();
    const clone=from.cloneNode(true);
    clone.removeAttribute("id");
    clone.removeAttribute("data-st7-word");
    clone.removeAttribute("data-st7-slot");
    clone.disabled=true;
    clone.classList.add("st7-flying");
    Object.assign(clone.style,{position:"fixed",left:a.left+"px",top:a.top+"px",
      width:a.width+"px",height:a.height+"px",margin:"0",zIndex:"9999",pointerEvents:"none"});
    document.body.appendChild(clone);
    from.style.visibility="hidden";
    const dx=b.left+b.width/2-a.left-a.width/2,dy=b.top+b.height/2-a.top-a.height/2;
    const animation=clone.animate([
      {transform:"translate(0, 0) scale(1)",opacity:1},
      {transform:`translate(${dx}px,${dy}px) scale(.94)`,opacity:.94}
    ],{duration:290,easing:"cubic-bezier(.21,.87,.27,1)",fill:"forwards"});
    let finished=false;
    const cleanup=()=>{if(finished)return;finished=true;clone.remove();done()};
    animation.finished.then(cleanup,cleanup);
  }
  function pickWord(id,chip){
    const s=wordSession,entry=s.entries[s.index];
    if(!entry||s.complete||s.answer.includes(id)||id<0||id>=entry.tokens.length||s.answer.length>=entry.tokens.length)return;
    const root=document.querySelector("#st7Sentence");
    const slot=root?.querySelector(`[data-st7-slot="${s.answer.length}"]`);
    s.animating=true;
    animateChip(chip,slot,()=>{
      s.answer.push(id);s.feedback="";s.animating=false;renderSentence();
    });
  }
  function removeWord(index,slot){
    const s=wordSession;
    if(s.complete||index<0||index>=s.answer.length)return;
    const id=s.answer[index];
    const destination=document.querySelector("#st7Sentence")?.querySelector(`[data-st7-word="${id}"]`);
    s.animating=true;
    animateChip(slot,destination,()=>{
      s.answer.splice(index,1);s.feedback="";s.animating=false;renderSentence();
    });
  }
  function checkSentence(){
    const s=wordSession,entry=s?.entries[s.index];
    if(!entry||s.complete||s.animating||s.answer.length!==entry.tokens.length)return false;
    if(!validSentence(entry,s.answer)){
      s.feedback=t().wrongOrder;renderSentence();return false;
    }
    s.feedback=t().correct+" "+(lang()==="en"?entry.en:entry.explain);
    if(s.index===s.entries.length-1){
      s.complete=true;
      const info=progress();
      if(!info.sentenceDone.includes(s.lessonId))info.sentenceDone.push(s.lessonId);
      award("sentence:"+s.lessonId,8,"Составление предложений · урок "+s.lessonId);
      save();
    }else{s.passed=true;}
    renderSentence();
    return true;
  }
  function renderSentence(){
    const s=wordSession,root=document.querySelector("#st7Sentence");
    if(!s||!root)return;
    if(s.complete){
      root.innerHTML=`<h3>🧩 ${t().sentenceTitle}</h3><div class="st7-sentence-success">✓ ${t().sentenceDone}</div><p>${t().xp}: 8</p>`;
      return;
    }
    const entry=s.entries[s.index],used=new Set(s.answer);
    const finished=Boolean(s.passed);
    root.innerHTML=`<div class="st7-sentence-head"><span class="st7-eyebrow">JLPT N5 · ${t().lessonNumber} ${s.lessonId}</span><span class="st7-step">${s.index+1}/${s.entries.length}</span></div>
      <h3>🧩 ${t().sentenceTitle}</h3><p class="muted">${t().sentenceHelp}</p>
      <p class="st7-translate">${t().sentencePrompt}: <strong>${lang()==="ru"?escapeHTML(entry.ru):lang()==="en"?escapeHTML(entry.en):"日本語の文を作りましょう"}</strong></p>
      <span class="st7-small-label">${t().answers}</span>
      <div class="st7-answer-slots" role="group" aria-label="${t().answers}">${entry.tokens.map((_,index)=>{
        const word=s.answer[index];
        return `<button type="button" class="st7-slot ${word!==undefined?"has-word":""}" data-st7-slot="${index}" ${word===undefined?"disabled":""} aria-label="${index+1}: ${word===undefined?"empty":escapeHTML(entry.tokens[word])}">${word===undefined?"＋":escapeHTML(entry.tokens[word])}</button>`;
      }).join("")}</div>
      <span class="st7-small-label">${t().tokens}</span>
      <div class="st7-wordbank" role="group" aria-label="${t().tokens}">${s.order[s.index].map(id=>`<button type="button" class="st7-chip" data-st7-word="${id}" ${used.has(id)||finished?"disabled":""} ${used.has(id)?'style="visibility:hidden"':""}>${escapeHTML(entry.tokens[id])}</button>`).join("")}</div>
      <div class="st7-feedback" role="status" aria-live="polite">${escapeHTML(s.feedback)}</div>
      <div class="st7-sentence-controls">${finished?
      `<button type="button" class="primary" data-st7-sentence-action="next">${t().sentenceNext}</button>`:
      `<button type="button" class="primary" data-st7-sentence-action="check" ${s.answer.length!==entry.tokens.length?"disabled":""}>${t().check}</button>
       <button type="button" class="secondary" data-st7-sentence-action="reset">${t().reset}</button>`}</div>`;
  }
  // Do not overwrite or reset existing app progress; add new fields only on first use.
  mountCourse();
  window.n5QuestStage7={
    letters,starterGroups,sentenceSets,kanaChoices,makeSentenceSession,validSentence,
    mountCourse,mountLesson,mountHomeBeginner,openKana,progress,milestones,playKana,kanaSoundText,
    getCurrentSentence:()=>wordSession
  };
})();
