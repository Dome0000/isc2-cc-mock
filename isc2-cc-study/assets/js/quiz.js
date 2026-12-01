/* ==========================================================================
   CCQuiz — quiz engine used by tools/quiz.html (and reusable elsewhere).
   One question at a time, immediate Thai feedback for every option,
   final summary with per-domain breakdown.
   ========================================================================== */
(function () {
  'use strict';

  var DOMAIN_NAMES = {
    1: 'Domain 1 Security Principles',
    2: 'Domain 2 Security Governance',
    3: 'Domain 3 IAM Concepts',
    4: 'Domain 4 Networking and Cloud Security',
    5: 'Domain 5 Security Operations and Incident Response'
  };

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /**
   * CCQuiz.create({ container, questions })
   * questions: array in CC_QUESTIONS format.
   */
  function create(opts) {
    var container = opts.container;
    var questions = opts.questions || [];
    if (!container || !questions.length) {
      if (container) container.innerHTML = '<p class="lead">ไม่พบข้อคำถามสำหรับเงื่อนไขนี้</p>';
      return null;
    }
    var state = {
      order: shuffle(questions.map(function (_, i) { return i; })),
      idx: 0,
      answers: {},   // qid → chosen option id
      checked: {}    // qid → true after answer checked
    };
    var stats = { correct: 0, wrong: 0 };

    function current() { return questions[state.order[state.idx]]; }

    function renderQuestion() {
      var q = current();
      var total = state.order.length;
      var letters = ['A', 'B', 'C', 'D', 'E'];
      var chosen = state.answers[q.id] || null;
      var isChecked = !!state.checked[q.id];
      var correctId = (q.answer || [])[0];

      var html = '';
      html += '<div class="quiz-meta"><span class="badge">ข้อ ' + (state.idx + 1) + ' / ' + total + '</span>' +
              ' <span class="badge domain-' + q.domain + '">D' + q.domain + '</span>' +
              (q.scenario ? ' <span class="badge">Scenario</span>' : '') +
              ' <span class="badge">' + esc(q.difficulty || '') + '</span></div>';
      html += '<h2 class="quiz-stem">' + esc(q.stem) + '</h2>';
      html += '<div class="quiz-options" role="group" aria-label="ตัวเลือกคำตอบ">';
      q.options.forEach(function (o, i) {
        var cls = 'quiz-option';
        if (isChecked) {
          if (o.id === correctId) cls += ' is-correct';
          else if (o.id === chosen) cls += ' is-wrong';
        } else if (o.id === chosen) {
          cls += ' is-selected';
        }
        html += '<button type="button" class="' + cls + '" data-option="' + esc(o.id) + '"' + (isChecked ? ' disabled' : '') + '>' +
                '<span class="opt-letter">' + letters[i] + '</span><span>' + esc(o.text) + '</span></button>';
      });
      html += '</div>';
      html += '<div class="quiz-actions">';
      if (!isChecked) {
        html += '<button type="button" class="icon-btn quiz-check"' + (chosen ? '' : ' disabled') + '>ตรวจคำตอบ</button>';
      } else {
        html += '<button type="button" class="icon-btn quiz-next">' + (state.idx + 1 === total ? 'ดูสรุปผล' : 'ข้อถัดไป →') + '</button>';
      }
      html += '</div>';

      if (isChecked) {
        var ok = chosen === correctId;
        var ex = q.explain_th || {};
        html += '<div class="callout ' + (ok ? 'ex' : 'warn') + ' quiz-feedback">' +
                '<div class="callout-title">' + (ok ? '✅ ถูกต้อง' : '❌ ยังไม่ถูก') + '</div>' +
                '<p><strong>เฉลย: ' + esc(correctId) + '</strong> — ' + esc(ex.correct_reason || '') + '</p>';
        if (ex.option_explanations) {
          html += '<ul class="option-expl">';
          q.options.forEach(function (o) {
            var t = ex.option_explanations[o.id];
            if (t) html += '<li><strong>' + esc(o.id) + '</strong>: ' + esc(t) + '</li>';
          });
          html += '</ul>';
        }
        if (ex.key_takeaway) html += '<p><strong>จำง่ายๆ:</strong> ' + esc(ex.key_takeaway) + '</p>';
        if (ex.exam_tip) html += '<p><strong>Exam tip:</strong> ' + esc(ex.exam_tip) + '</p>';
        html += '</div>';
      }
      container.innerHTML = html;
      bindQuestion(q, correctId);
    }

    function bindQuestion(q, correctId) {
      container.querySelectorAll('.quiz-option').forEach(function (btn) {
        btn.addEventListener('click', function () {
          if (state.checked[q.id]) return;
          state.answers[q.id] = btn.getAttribute('data-option');
          renderQuestion();
        });
      });
      var check = container.querySelector('.quiz-check');
      if (check) check.addEventListener('click', function () {
        var chosen = state.answers[q.id];
        if (!chosen) return;
        state.checked[q.id] = true;
        if (chosen === correctId) stats.correct++; else stats.wrong++;
        renderQuestion();
      });
      var next = container.querySelector('.quiz-next');
      if (next) next.addEventListener('click', function () {
        state.idx++;
        if (state.idx >= state.order.length) renderSummary(); else renderQuestion();
      });
    }

    function renderSummary() {
      var total = state.order.length;
      var perDomain = {};
      state.order.forEach(function (qi) {
        var q = questions[qi];
        var ok = state.answers[q.id] === (q.answer || [])[0];
        var s = perDomain[q.domain] || (perDomain[q.domain] = { d: q.domain, total: 0, correct: 0 });
        s.total++; if (ok) s.correct++;
      });
      var pct = total ? Math.round((stats.correct / total) * 100) : 0;
      var html = '<h2>สรุปผล Quiz</h2>';
      html += '<p class="lead">ตอบถูก <strong>' + stats.correct + '/' + total + '</strong> ข้อ (' + pct + '%)</p>';
      html += '<div class="progressbar" style="margin:.5rem 0 1rem" role="progressbar" aria-label="เปอร์เซ็นต์ตอบถูก"><span style="width:' + pct + '%"></span></div>';
      html += '<div class="table-wrap"><table><thead><tr><th>โดเมน</th><th>ถูก</th><th>ทั้งหมด</th><th>%</th></tr></thead><tbody>';
      Object.keys(perDomain).sort().forEach(function (d) {
        var s = perDomain[d];
        var p = s.total ? Math.round((s.correct / s.total) * 100) : 0;
        html += '<tr><td>' + esc(DOMAIN_NAMES[s.d] || ('D' + s.d)) + '</td><td>' + s.correct + '</td><td>' + s.total + '</td><td>' + p + '%</td></tr>';
      });
      html += '</tbody></table></div>';
      html += '<div class="quiz-actions"><button type="button" class="icon-btn" id="quiz-restart">ทำอีกครั้ง (สุ่มใหม่)</button></div>';
      container.innerHTML = html;
      var again = container.querySelector('#quiz-restart');
      if (again) again.addEventListener('click', function () {
        state.order = shuffle(questions.map(function (_, i) { return i; }));
        state.idx = 0; state.answers = {}; state.checked = {}; stats = { correct: 0, wrong: 0 };
        renderQuestion();
      });
    }

    renderQuestion();
    return { restart: renderSummary };
  }

  window.CCQuiz = { create: create, DOMAIN_NAMES: DOMAIN_NAMES };
})();
