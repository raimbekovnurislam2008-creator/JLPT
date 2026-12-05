"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "../www/js/app.js"), "utf8");

function section(begin, end) {
  const start = source.indexOf(begin);
  assert.notEqual(start, -1, "Missing source fragment " + begin);
  const stop = source.indexOf(end, start);
  assert.notEqual(stop, -1, "Missing fragment end " + end);
  return source.slice(start, stop);
}

// Execute the app's real gating, lesson-render and quiz-completion functions
// with lightweight DOM stand-ins. No fake duplicate unlocking implementation.
const sourceUnderTest =
  section("function isLessonUnlocked(", "\nlet currentLessonId") +
  "\n" +
  section("function finishQuiz(", "\nfunction renderStats");

function harness(saved = null) {
  const lessons = Array.from({ length: 20 }, (_, i) => ({
    id: i + 1, title: "Урок " + (i + 1), desc: "Тестовый урок", icon: "日"
  }));
  const elements = Object.fromEntries(
    ["#lessonList", "#nextLesson", "#levelN4", "#levelN3", "#quizContent"]
      .map(id => [id, { innerHTML: "", hidden: false, textContent: "", onclick: null }])
  );
  const state = saved ? JSON.parse(JSON.stringify(saved)) : {
    done: [], xp: 0, examHistory: [], mistakes: []
  };
  let saves = 0;
  const context = {
    lessons, state, quiz: null, examTimer: null,
    $: sel => { assert.ok(elements[sel], "Unexpected DOM selector: " + sel); return elements[sel]; },
    localizedLesson: l => ({ title: l.title, desc: l.desc }),
    questText: key => key === "chapters" ? ["Глава 1", "Глава 2", "Глава 3"] : key,
    stage4Text: key => key,
    currentLang: () => "ru",
    today: () => "2026-12-05",
    clearInterval: () => {},
    addXP: amount => { state.xp += amount; saves++; },
    save: () => { saves++; },
    console
  };
  vm.createContext(context);
  vm.runInContext(sourceUnderTest, context, { filename: "n5quest-lesson-unlock.js" });
  return { context, elements, state, get saves() { return saves; } };
}

function aQuiz(score, lessonId = 1) {
  return {
    qs: Array.from({ length: 5 }, () => ["語", "word", ["word"], 0, "Explanation"]),
    index: 4, score, lessonId, title: "Урок " + lessonId,
    answered: true, wrong: [], finished: false, exam: false
  };
}

test("new player: first lesson available, second and eighth locked", () => {
  const h = harness();
  vm.runInContext("renderLessons()", h.context);
  assert.match(h.elements["#lessonList"].innerHTML, /onclick="openLesson\(1\)"/);
  assert.doesNotMatch(h.elements["#lessonList"].innerHTML, /onclick="openLesson\(2\)"/);
  assert.doesNotMatch(h.elements["#lessonList"].innerHTML, /onclick="openLesson\(8\)"/);
});

test("3/5 correct passes first lesson and refreshes second lesson immediately", () => {
  const h = harness();
  vm.runInContext("renderLessons()", h.context);
  h.context.quiz = aQuiz(3);
  vm.runInContext("finishQuiz()", h.context);
  assert.deepEqual(h.state.done, [1]);
  assert.equal(h.state.xp, 15);
  assert.equal(h.context.quiz.finished, true);
  assert.match(h.elements["#lessonList"].innerHTML, /onclick="openLesson\(2\)"/);
  assert.match(h.elements["#quizContent"].innerHTML, /Следующий урок/);
  assert.match(h.elements["#quizContent"].innerHTML, /openLesson\(2\)/);
});

test("2/5 correct does not unlock next lesson and explains the threshold", () => {
  const h = harness();
  h.context.quiz = aQuiz(2);
  vm.runInContext("finishQuiz()", h.context);
  assert.deepEqual(h.state.done, []);
  assert.equal(h.state.xp, 0);
  assert.match(h.elements["#quizContent"].innerHTML, /60%/);
  assert.match(h.elements["#quizContent"].innerHTML, /startLessonQuiz\(1\)/);
});

test("last lesson in chapter unlocks the first lesson in the next chapter", () => {
  const h = harness({ done: [1,2,3,4,5,6,7], xp: 75, examHistory: [], mistakes: [] });
  vm.runInContext("renderLessons()", h.context);
  assert.match(h.elements["#lessonList"].innerHTML, /onclick="openLesson\(8\)"/);
  assert.doesNotMatch(h.elements["#lessonList"].innerHTML, /onclick="openLesson\(9\)"/);
  assert.equal(vm.runInContext("isLessonUnlocked(7)", h.context), true);
});

test("persisted completed lesson still unlocks next lesson after restart", () => {
  const first = harness();
  first.context.quiz = aQuiz(4);
  vm.runInContext("finishQuiz()", first.context);
  const persisted = JSON.parse(JSON.stringify(first.state));
  const second = harness(persisted);
  vm.runInContext("renderLessons()", second.context);
  assert.match(second.elements["#lessonList"].innerHTML, /onclick="openLesson\(2\)"/);
  assert.equal(second.state.xp, 15);
});

test("repeating a completed lesson does not award completion XP twice", () => {
  const h = harness({ done: [1], xp: 15, examHistory: [], mistakes: [] });
  h.context.quiz = aQuiz(5);
  vm.runInContext("finishQuiz()", h.context);
  assert.deepEqual(h.state.done, [1]);
  assert.equal(h.state.xp, 15);
  assert.match(h.elements["#lessonList"].innerHTML, /onclick="openLesson\(2\)"/);
});
