/* Contact forms: validation, honeypot clearing, "Sending…" state and the ?sent=1/0 result message.
   The forms post to https://forms.gcr-global.com/send.php (handler on node2). */
(function () {
  var forms = document.querySelectorAll('form.gcr-form');
  if (!forms.length) { return; }

  function setLabel(btn, text) {
    if (!btn) { return; }
    if (btn.tagName === 'INPUT') { btn.value = text; return; }
    var span = btn.querySelector('.nl__btn-hover-text-style');
    (span || btn).textContent = text;
  }
  function getLabel(btn) {
    if (!btn) { return ''; }
    if (btn.tagName === 'INPUT') { return btn.value; }
    var span = btn.querySelector('.nl__btn-hover-text-style');
    return (span || btn).textContent;
  }
  function say(form, text, kind) {
    var o = form.querySelector('.gcr-response');
    if (!o) { o = document.createElement('div'); o.className = 'gcr-response'; o.setAttribute('role', 'status'); form.appendChild(o); }
    o.className = 'gcr-response ' + (kind === 'ok' ? 'gcr-ok' : 'gcr-err');
    o.textContent = text;
    o.hidden = false;
  }

  Array.prototype.forEach.call(forms, function (form) {
    var btn = form.querySelector('button[type="submit"], input[type="submit"]');
    var label = getLabel(btn);

    form.addEventListener('submit', function (e) {
      var bad = null, badEmail = false;
      Array.prototype.forEach.call(form.querySelectorAll('input[required], textarea[required]'), function (el) {
        var v = (el.value || '').trim(), ok = v !== '';
        if (ok && el.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) { ok = false; badEmail = true; }
        el.setAttribute('aria-invalid', ok ? 'false' : 'true');
        if (!ok && !bad) { bad = el; }
      });
      if (bad) {
        e.preventDefault();
        say(form, badEmail ? 'Please fill in all required fields and enter a valid email address.' : 'Please fill in all required fields.', 'err');
        bad.focus();
        return;
      }
      var token = form.querySelector('[name="cf-turnstile-response"]');
      if (form.querySelector('.cf-turnstile') && token && !token.value) {
        e.preventDefault();
        say(form, 'Please wait a moment for the security check to finish, then press send again.', 'err');
        return;
      }
      /* A real visitor pressed send: clear the hidden spam-trap in case autofill filled it
         (bots that skip this script still get caught by the server). */
      if (form.elements.website_url) { form.elements.website_url.value = ''; }
      if (btn) { btn.disabled = true; setLabel(btn, 'Sending\u2026'); }
    });

    /* Back/forward cache: re-enable the button when the page is shown again. */
    window.addEventListener('pageshow', function () {
      if (btn) { btn.disabled = false; setLabel(btn, label); }
    });
  });

  /* Result sent back by the handler: ?sent=1 (ok) or ?sent=0 (error). */
  var m = location.search.match(/[?&]sent=(\d)/);
  if (m) {
    var form = forms[0];
    if (m[1] === '1') { say(form, 'Thank you for your message. It has been sent.', 'ok'); }
    else { say(form, 'There was an error trying to send your message. Please try again later.', 'err'); }
    try { form.scrollIntoView({ block: 'center' }); } catch (x) {}
  }
})();
