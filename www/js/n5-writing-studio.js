/* Shared writing curriculum and localized labels. No progress mutation. */
(function(){"use strict";
const hira="あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん";
const kata=Array.from(hira,c=>String.fromCodePoint(c.codePointAt(0)+96)).join("");
const copy={ru:{title:"Японская пропись",kanji:"Кандзи",hiragana:"Хирагана",katakana:"Катакана",choose:"Выбери знак",order:"Порядок черт",play:"Прослушать",next:"Следующий знак",previous:"Предыдущий знак",complete:"Готово",practiced:"отработано знаков",hidden:"Вспомни знак по чтению",instruction:"Пиши по одной черте, начиная с выделенной точки."},en:{title:"Japanese handwriting",kanji:"Kanji",hiragana:"Hiragana",katakana:"Katakana",choose:"Choose a character",order:"Stroke order",play:"Listen",next:"Next character",previous:"Previous character",complete:"Done",practiced:"characters practiced",hidden:"Recall the character from its reading",instruction:"Draw one stroke at a time, starting at the highlighted dot."},ja:{title:"日本語の書き取り",kanji:"漢字",hiragana:"ひらがな",katakana:"カタカナ",choose:"文字を選ぶ",order:"筆順",play:"発音を聞く",next:"次の文字",previous:"前の文字",complete:"完了",practiced:"練習済みの文字",hidden:"読み方から文字を思い出そう",instruction:"強調された点から一画ずつ書きましょう。"}};
const readings="a i u e o ka ki ku ke ko sa shi su se so ta chi tsu te to na ni nu ne no ha hi fu he ho ma mi mu me mo ya yu yo ra ri ru re ro wa wo n".split(" ");
function bank(script,kanji){return script==="hiragana"?Array.from(hira,(c,i)=>[c,c,readings[i]]):script==="katakana"?Array.from(kata,(c,i)=>[c,hira[i],readings[i]]):kanji;}
function exampleVisible(mode,animating,saved){return mode!=="memory"||animating||saved;}
window.n5QuestWritingStudio=Object.freeze({bank,exampleVisible,copy:lang=>copy[lang]||copy.ru});
})();