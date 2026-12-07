/* N5 Quest — read-only learning/practice/progress enhancements. */
(() => {
  "use strict";
  const messages = {
    ru: {
      routeLabel:"ТВОЙ МАРШРУТ · 学習の道", nextStep:"Следующий шаг",
      complete:"Все уроки N5 пройдены", lesson:"Урок", courseProgress:"Прогресс обучения",
      focusLabel:"РЕКОМЕНДУЕМ СЕГОДНЯ", focusReview:"Закрепи изученные слова",
      focusReviewDesc:n=>"Карточек к повторению: "+n+". Потренируй память перед следующим уроком.",
      focusLesson:"Продолжи своё путешествие", focusLessonDesc:n=>"Следующий доступный урок: "+n+".",
      focusFinished:"Проверь свои знания", focusFinishedDesc:"Все уроки открыты и пройдены — попробуй мини-тест N5.",
      focusReviewBtn:"Повторить слова", focusLessonBtn:"К уроку", focusFinishedBtn:"Начать мини-тест",
      progressJourney:"ТВОЙ ПУТЬ К N5", courseLabel:"Уроки N5",
      courseHelp:"Уроки, которые ты успешно завершил", todayLabel:"Цель на сегодня",
      todayHelp:"Опыт, заработанный сегодня", progressHeading:n=>"Твой следующий шаг — "+n,
      progressComplete:"Отличная работа! Все уроки N5 пройдены",
      progressHintDue:n=>"Сейчас доступно "+n+" карточек для повторения.",
      progressHintLesson:"Продолжай заниматься в своём темпе, шаг за шагом.",
      progressHintComplete:"Закрепи знания тренировочным экзаменом или мини-тестом.",
      progressReviewBtn:"К повторению", progressLessonBtn:"Продолжить обучение",
      progressCompleteBtn:"Открыть практику", dayXP:"XP за день", skills:"видов практики"
    },
    en: {
      routeLabel:"YOUR LEARNING PATH · 学習の道", nextStep:"Up next",
      complete:"All N5 lessons complete",lesson:"Lesson",courseProgress:"Course progress",
      focusLabel:"RECOMMENDED TODAY",focusReview:"Strengthen your vocabulary",
      focusReviewDesc:n=>n+" cards ready for review. Refresh your memory before your next lesson.",
      focusLesson:"Continue your journey",focusLessonDesc:n=>"Next unlocked lesson: "+n+".",
      focusFinished:"Put your knowledge to work",focusFinishedDesc:"All lessons complete — try an N5 mini quiz.",
      focusReviewBtn:"Review words",focusLessonBtn:"Open lesson",focusFinishedBtn:"Start mini quiz",
      progressJourney:"YOUR ROAD TO N5",courseLabel:"N5 lessons",
      courseHelp:"Lessons successfully completed",todayLabel:"Today's goal",
      todayHelp:"Experience earned today",progressHeading:n=>"Your next step: "+n,
      progressComplete:"Great work! All N5 lessons complete",
      progressHintDue:n=>n+" review cards are available now.",
      progressHintLesson:"Keep learning at your own pace, one step at a time.",
      progressHintComplete:"Practice what you've learned with a mock exam or mini quiz.",
      progressReviewBtn:"Review now",progressLessonBtn:"Continue learning",
      progressCompleteBtn:"Open practice",dayXP:"Today's XP",skills:"practice modes"
    },
    ja: {
      routeLabel:"あなたの学習ルート · 学習の道",nextStep:"次のステップ",
      complete:"N5の全レッスンを完了",lesson:"レッスン",courseProgress:"学習進捗",
      focusLabel:"今日のおすすめ",focusReview:"単語を復習しましょう",
      focusReviewDesc:n=>"復習カードが"+n+"枚あります。次のレッスンの前に定着させましょう。",
      focusLesson:"学習の旅を続けよう",focusLessonDesc:n=>"次に学べるレッスン："+n,
      focusFinished:"実力を試そう",focusFinishedDesc:"レッスン完了！N5のミニテストに挑戦しましょう。",
      focusReviewBtn:"単語を復習",focusLessonBtn:"レッスンへ",focusFinishedBtn:"ミニテストを開始",
      progressJourney:"N5への道",courseLabel:"N5レッスン",
      courseHelp:"完了したレッスン数",todayLabel:"今日の目標",
      todayHelp:"今日獲得したXP",progressHeading:n=>"次のステップ："+n,
      progressComplete:"おめでとう！N5の全レッスンを完了しました",
      progressHintDue:n=>"今、復習できるカードが"+n+"枚あります。",
      progressHintLesson:"自分のペースで一歩ずつ学習しましょう。",
      progressHintComplete:"模擬試験やミニテストで学んだことを確認しましょう。",
      progressReviewBtn:"復習する",progressLessonBtn:"学習を続ける",
      progressCompleteBtn:"練習を開く",dayXP:"今日のXP",skills:"練習モード"
    }
  };
  const get = selector => document.querySelector(selector);
  const setText = (id, value) => { const el=get("#"+id); if(el) el.textContent=String(value); };
  const setMeter = (id, value, max, description) => {
    const el=get("#"+id); if(!el)return;
    el.max=Math.max(1,max); el.value=Math.min(Math.max(0,value),el.max);
    el.setAttribute("aria-label",description);
  };
  function render() {
    if(typeof state==="undefined"||typeof lessons==="undefined"||!Array.isArray(lessons))return;
    const lang=get("#language")?.value||"ru", t=messages[lang]||messages.ru;
    document.querySelectorAll("[data-study-t]").forEach(node=>{
      const key=node.dataset.studyT;
      if(typeof t[key]==="string") node.textContent=t[key];
    });
    const completed=Array.isArray(state.done)?new Set(state.done):new Set();
    const total=lessons.length,done=lessons.filter(x=>completed.has(x.id)).length;
    const next=lessons.find((lesson,index)=>!completed.has(lesson.id)&&isLessonUnlocked(index));
    const nextTitle=next?(typeof localizedLesson==="function"?localizedLesson(next).title:next.title):t.complete;
    setText("studyLearnCount",done+" / "+total);
    setText("studyLearnNext",nextTitle);
    setMeter("studyLearnMeter",done,total,t.courseProgress);
    // Only scheduled, previously seen cards count as due. New SRS words
    // must not divert first-time learners away from their first unlocked lesson.
    const srs=typeof reviewOverviewStats==="function"?reviewOverviewStats():null;
    const due=Math.max(0,Number(srs?.due??(typeof dueReviewWords==="function"?dueReviewWords().length:0))||0);
    const shouldReview=done>0&&due>0;
    const focus=get("#studyFocusAction");
    if(shouldReview){
      setText("studyFocusTitle",t.focusReview);
      setText("studyFocusDetail",t.focusReviewDesc(due));
      if(focus){focus.textContent=t.focusReviewBtn;focus.onclick=()=>go("review");}
    } else if(next){
      setText("studyFocusTitle",t.focusLesson);
      setText("studyFocusDetail",t.focusLessonDesc(nextTitle));
      if(focus){focus.textContent=t.focusLessonBtn;focus.onclick=()=>openLesson(next.id);}
    } else {
      setText("studyFocusTitle",t.focusFinished);
      setText("studyFocusDetail",t.focusFinishedDesc);
      if(focus){focus.textContent=t.focusFinishedBtn;focus.onclick=()=>startQuiz("mixed");}
    }
    const tileCount=document.querySelectorAll("#page-practice .practice-grid:not(.exam-grid) .practice-tile").length;
    setText("studySkillCount",tileCount+" "+t.skills);
    setText("studyProgressCourses",done+" / "+total);
    setMeter("studyProgressCoursesMeter",done,total,t.courseLabel);
    const daily=state.dailyDate===(typeof today==="function"?today():"")?Math.max(0,Number(state.dailyXP)||0):0;
    setText("studyProgressDaily",daily+" / 20 XP");
    setMeter("studyProgressDailyMeter",daily,20,t.todayLabel);
    const action=get("#studyProgressAction");
    if(done>=total&&total>0){
      setText("studyProgressHeadline",t.progressComplete);
      setText("studyProgressHint",shouldReview?t.progressHintDue(due):t.progressHintComplete);
      if(action){action.textContent=shouldReview?t.progressReviewBtn:t.progressCompleteBtn;action.onclick=()=>go(shouldReview?"review":"practice");}
    } else {
      setText("studyProgressHeadline",t.progressHeading(nextTitle));
      setText("studyProgressHint",shouldReview?t.progressHintDue(due):t.progressHintLesson);
      if(action){
        action.textContent=shouldReview?t.progressReviewBtn:t.progressLessonBtn;
        action.onclick=()=>shouldReview?go("review"):next?openLesson(next.id):go("learn");
      }
    }
  }
  // Cloud-load and local save both refresh existing renderStats; preserve wrappers.
  for(const name of ["renderStats","renderLessons"]){
    if(typeof window[name]!=="function")continue;
    const original=window[name];
    window[name]=function(...args){const result=original.apply(this,args);render();return result;};
  }
  get("#language")?.addEventListener("change",render);
  window.addEventListener("pageshow",render);
  window.n5QuestStudyPages={render};
  render();
})();
