/* N5 Quest · Anime Sakura RPG responsive dashboard.
 * Presentation-only layer that reads the EXISTING learning state.
 * No new persistence keys, invented stats, or changes to quiz scoring.
 */
(() => {
  "use strict";
  const locale = {
    ru: {
      hello:"おはよう！ · Привет, путешественник!",
      mastery:"Мой прогресс · JLPT N5",progress:"пройдено",lessons:"Уроки",xp:"Опыт",
      accuracy:"Точность",rank:"Ранг ученика",days:"дней подряд",dailyGoal:"цель сегодня",
      traveler:"Японский путешественник",myProfile:"Мой профиль",
      story:"Мой путь к JLPT N5",chapter1:"Глава 1 · Основы",chapter2:"Глава 2 · Повседневная жизнь",
      chapter3:"Глава 3 · Уверенный N5",continue:"Продолжить обучение",
      continueHint:"Изучи слова, грамматику и пройди тест",skills:"Разделы обучения",
      mock:"Экзамен",achievements:"Достижения",viewAll:"Все →",
      firstSteps:"Первые шаги",learner:"Ученик",streak:"Серия дней",
      learningPath:"Путь обучения",level:"Ученик N5",finish:"Все уроки N5 пройдены!",
      finishedHint:"Повтори материал или проверь себя на экзамене",lesson:"Урок",
      unlocked:"Доступен",complete:"Завершено",study:"Продолжить"
    },
    en: {
      hello:"おはよう！ · Welcome, adventurer!",
      mastery:"My progress · JLPT N5",progress:"completed",lessons:"Lessons",xp:"Experience",
      accuracy:"Accuracy",rank:"Student rank",days:"day streak",dailyGoal:"today's goal",
      traveler:"Japanese traveler",myProfile:"My profile",
      story:"My JLPT N5 journey",chapter1:"Chapter 1 · Fundamentals",chapter2:"Chapter 2 · Daily life",
      chapter3:"Chapter 3 · Confident N5",continue:"Continue learning",
      continueHint:"Study words and grammar, then take a quiz",skills:"Study areas",
      mock:"Mock exam",achievements:"Achievements",viewAll:"See all →",
      firstSteps:"First steps",learner:"Learner",streak:"Streak",
      learningPath:"Learning path",level:"N5 learner",finish:"All N5 lessons completed!",
      finishedHint:"Review what you've learned or take a practice exam",lesson:"Lesson",
      unlocked:"Available",complete:"Completed",study:"Continue"
    },
    ja: {
      hello:"おはよう！ · 日本語の冒険へようこそ！",
      mastery:"学習の進捗 · JLPT N5",progress:"完了",lessons:"レッスン",xp:"経験値",
      accuracy:"正解率",rank:"学習者ランク",days:"日連続",dailyGoal:"今日の目標",
      traveler:"日本語の冒険者",myProfile:"マイプロフィール",
      story:"JLPT N5 への道",chapter1:"第1章 · 基礎",chapter2:"第2章 · 日常生活",
      chapter3:"第3章 · N5 の仕上げ",continue:"学習を続ける",
      continueHint:"単語と文法を学び、テストに挑戦",skills:"学習コース",
      mock:"模擬試験",achievements:"実績",viewAll:"すべて →",
      firstSteps:"最初の一歩",learner:"学習者",streak:"連続学習",
      learningPath:"学習の道",level:"N5 学習者",finish:"N5の全レッスンを完了！",
      finishedHint:"復習や模擬試験に挑戦しましょう",lesson:"レッスン",
      unlocked:"学習できます",complete:"完了",study:"続ける"
    }
  };
  const $ = selector => document.querySelector(selector);
  const data = () => typeof state !== "undefined" ? state : null;
  const curriculum = () => typeof lessons !== "undefined" && Array.isArray(lessons) ? lessons : [];
  const lang = () => locale[$("#language")?.value] ? $("#language").value : "ru";
  const setText = (selector, value) => { const element=$(selector); if(element) element.textContent=String(value); };
  let rendering = false;

  function render() {
    if (rendering) return;
    rendering = true;
    try {
      const copy = locale[lang()];
      document.querySelectorAll("[data-quest-l10n]").forEach(el => {
        const translation = copy[el.dataset.questL10n];
        if (typeof translation === "string") el.textContent = translation;
      });
      const stored = data();
      const items = curriculum();
      if (!stored || !items.length) return;
      const done = Array.isArray(stored.done) ? stored.done : [];
      const completed = items.filter(item=>done.includes(item.id)).length;
      const percent = Math.round(completed/items.length*100);
      const xp = Number(stored.xp)||0;
      const streak = Number(stored.streak)||0;
      const daily = stored.dailyDate === (typeof today === "function" ? today() : new Date().toISOString().slice(0,10))
        ? Number(stored.dailyXP)||0 : 0;
      const correct = Number(stored.correct)||0;
      const attempts = Number(stored.attempts)||0;
      setText("#questProgressPercent", percent+"%");
      setText("#questLessonRatio", completed+" / "+items.length);
      setText("#questXPStat", xp.toLocaleString(lang())+" XP");
      setText("#questAccuracy", attempts ? Math.round(correct/attempts*100)+"%" : "—");
      const learnerRank=window.n5QuestLevel?.get(xp,lang());
      setText("#questLevelLabel",learnerRank?.label||copy.level);
      setText("#questRankCaption",learnerRank?learnerRank.progress+" / "+learnerRank.goal+" XP":"0 / 250 XP");
      setText("#questStreakStat",streak);
      setText("#questDailyDone",daily);
      const ring = $("#questProgressRing");
      if (ring) ring.style.setProperty("--ring", String(percent));
      const rank = $("#questRankFill");
      if (rank) { rank.style.width = (learnerRank?.percent||0)+"%"; rank.setAttribute("role","progressbar"); rank.setAttribute("aria-valuemin","0"); rank.setAttribute("aria-valuemax",String(learnerRank?.goal||250)); rank.setAttribute("aria-valuenow",String(learnerRank?.progress||0)); }
      [0,7,14].forEach((start,i)=>{
        const end = i===2 ? items.length : [7,14][i];
        const count = items.slice(start,end).filter(item => done.includes(item.id)).length;
        setText("#questChapter"+(i+1), count+" / "+(end-start)+" "+copy.complete.toLowerCase());
      });
      const next = items.find((item,index)=>!done.includes(item.id) &&
        (index===0||done.includes(items[index-1].id)));
      const button = $("#questContinueButton");
      if (next) {
        setText("#questContinueEyebrow","JLPT N5 · "+copy.lesson+" "+next.id);
        const title = typeof localizedLesson === "function" ? localizedLesson(next) : next;
        setText("#questContinueTitle",title.title || copy.study);
        setText("#questContinueDescription",copy.continueHint);
        if (button) button.onclick = () => typeof openLesson === "function" ? openLesson(next.id) : go("learn");
      } else {
        setText("#questContinueEyebrow","JLPT N5 · "+percent+"%");
        setText("#questContinueTitle",copy.finish);
        setText("#questContinueDescription",copy.finishedHint);
        if (button) button.onclick=()=>go("practice");
      }
      // Visual achievement state reflects real progress, no made-up badge counts.
      const badgeItems = document.querySelectorAll(".quest-reward-items > span");
      [completed>=1,completed>=5,streak>=7].forEach((unlocked,index)=>{
        if (badgeItems[index]) {
          badgeItems[index].classList.toggle("quest-reward-locked",!unlocked);
          badgeItems[index].setAttribute("aria-label",unlocked?copy.unlocked:copy.study);
        }
      });
      // Restore the learner nickname after translations are refreshed.
      window.n5QuestPersonalization?.render();
    } finally {
      rendering = false;
    }
  }

  // save() is already wrapped by cloud-sync.js. Keep that wrapper and run
  // the presentation refresh AFTER it, so cloud operations continue unchanged.
  if (typeof window.save === "function") {
    const saved = window.save;
    window.save = function(...args) {
      const output = saved.apply(this,args);
      render();
      return output;
    };
  }
  // Cloud-load calls renderStats() rather than save(). Refresh the design there too.
  if (typeof window.renderStats === "function") {
    const originalStats = window.renderStats;
    window.renderStats = function(...args) {
      const output = originalStats.apply(this,args);
      render();
      return output;
    };
  }
  $("#language")?.addEventListener("change", render);
  window.addEventListener("pageshow",render);
  window.n5QuestDesign = {render};
  render();
})();
