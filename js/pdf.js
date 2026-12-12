/* ------------------------------------------------------------------
   MM.pdf.disarm for the manager's and the admin's PDF reports (js/mm/report.js).

   12 Dec 2026: Main Marks' report code loads js/pdf.js for any report that holds an Arabic letter (an Arabic report,
   or an English one naming a brokerage written in Arabic), to turn jsPDF's own Arabic passes off: js/arabic.js
   already shapes the text, and jsPDF's parser drops letters (Qomor, 2026-08-14). The file was never brought over
   from Main Marks, so every such report failed ("The file could not be made"). Only disarm is needed here: the
   same function the offer PDF uses (js/offer.js), word for word.
   ------------------------------------------------------------------ */
(function (root) {
  'use strict';
  function disarm(doc, jsPDF) {
    var ev = doc.internal && doc.internal.events;
    if (ev && typeof ev.getTopics === 'function') {
      var topics = ev.getTopics() || {};
      Object.keys(topics.preProcessText || {}).forEach(function (k) { ev.unsubscribe(k); });
    }
    var parser = jsPDF.API && jsPDF.API.__arabicParser__;
    var original = parser && parser.processArabic;
    if (parser) parser.processArabic = function (a) { return typeof a === 'string' ? a : (a && a.text); };
    var text = doc.text.bind(doc);
    doc.text = function (s, x, y, o) { return text(s, x, y, Object.assign({}, o || {}, { isInputVisual: true, isOutputVisual: true })); };
    return function () { if (parser && original) parser.processArabic = original; };
  }
  root.MM = root.MM || {};
  root.MM.pdf = root.MM.pdf || {};
  root.MM.pdf.disarm = disarm;
}(typeof window !== 'undefined' ? window : this));
