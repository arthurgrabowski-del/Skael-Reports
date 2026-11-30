/* NXT SECURE · Formular
   FORM_ENDPOINT leer = Entwurfsmodus: Validierung und Danke-Zustand laufen, es werden keine Daten versendet.
   Fuer den Livegang hier den Webhook (z. B. Close/n8n) eintragen. */
(function () {
  var FORM_ENDPOINT = "";

  var form = document.getElementById("checkform");
  if (!form) return;
  var card = document.getElementById("formcard");

  function cleanDomain(v) {
    v = (v || "").trim().toLowerCase();
    v = v.replace(/^https?:\/\//, "").replace(/^www\./, "");
    v = v.split("/")[0].split("?")[0].split("#")[0];
    return v;
  }
  var domainRe = /^(?=.{4,253}$)([a-z0-9äöüß]([a-z0-9äöüß-]{0,61}[a-z0-9äöüß])?\.)+[a-z]{2,24}$/;
  var mailRe = /^[^\s@]+@([^\s@]+\.[^\s@]+)$/;
  var caseRe = /^NXS-\d{4}-[A-Z0-9]{4}$/;

  function setInvalid(el, bad) {
    var f = el.closest(".field") || el.closest(".check");
    if (f) f.classList.toggle("invalid", bad);
    el.setAttribute("aria-invalid", bad ? "true" : "false");
  }

  function mailMatchesDomain(mail, domain) {
    var m = mail.trim().toLowerCase().match(mailRe);
    if (!m || !domain) return false;
    var host = m[1];
    return host === domain || host.slice(-(domain.length + 1)) === "." + domain;
  }

  function validate() {
    var ok = true, first = null;
    function check(el, bad) {
      setInvalid(el, bad);
      if (bad) { ok = false; if (!first) first = el; }
    }
    var d = form.domain, dom = cleanDomain(d.value);
    check(d, !domainRe.test(dom));
    check(form.firma, form.firma.value.trim().length < 2);
    check(form.name, form.name.value.trim().length < 3);
    check(form.email, !mailMatchesDomain(form.email.value, dom));
    check(form.rolle, !form.rolle.value);
    check(form.mitarbeitende, !form.mitarbeitende.value);
    var fall = form.fallnummer.value.trim().toUpperCase();
    check(form.fallnummer, fall !== "" && !caseRe.test(fall));
    check(form.berechtigt, !form.berechtigt.checked);
    check(form.datenschutz, !form.datenschutz.checked);
    if (first) first.focus();
    return ok;
  }

  // Live-Hinweis: E-Mail muss zur Domain passen
  form.email.addEventListener("blur", function () {
    if (!form.email.value) return;
    setInvalid(form.email, !mailMatchesDomain(form.email.value, cleanDomain(form.domain.value)));
  });
  form.domain.addEventListener("blur", function () {
    var dom = cleanDomain(form.domain.value);
    if (form.domain.value) { form.domain.value = dom; setInvalid(form.domain, !domainRe.test(dom)); }
    if (dom) form.email.placeholder = "name@" + dom;
  });
  form.fallnummer.addEventListener("blur", function () {
    form.fallnummer.value = form.fallnummer.value.trim().toUpperCase();
  });
  Array.prototype.forEach.call(form.querySelectorAll("input,select"), function (el) {
    el.addEventListener("input", function () { setInvalid(el, false); });
    el.addEventListener("change", function () { setInvalid(el, false); });
  });

  function makeRef() {
    var chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", out = "";
    var buf = new Uint8Array(4);
    (window.crypto || window.msCrypto).getRandomValues(buf);
    for (var i = 0; i < 4; i++) out += chars[buf[i] % chars.length];
    return "NXS-" + new Date().getFullYear() + "-" + out;
  }

  function showSuccess(data) {
    document.getElementById("s-domain").textContent = data.domain;
    document.getElementById("s-mail").textContent = data.email;
    document.getElementById("s-ref").textContent = data.referenz;
    card.classList.add("done");
    card.scrollIntoView({ block: "start" });
    var h = card.querySelector(".success h3");
    if (h) { h.setAttribute("tabindex", "-1"); h.focus(); }
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!validate()) return;
    var data = {
      domain: cleanDomain(form.domain.value),
      firma: form.firma.value.trim(),
      name: form.name.value.trim(),
      email: form.email.value.trim().toLowerCase(),
      telefon: form.telefon.value.trim(),
      rolle: form.rolle.value,
      mitarbeitende: form.mitarbeitende.value,
      fallnummer: form.fallnummer.value.trim().toUpperCase(),
      referenz: form.fallnummer.value.trim() ? form.fallnummer.value.trim().toUpperCase() : makeRef(),
      quelle: "nxt-secure-lp",
      zeit: new Date().toISOString()
    };
    var btn = form.querySelector("button[type=submit]");
    if (!FORM_ENDPOINT) { showSuccess(data); return; }
    btn.disabled = true; btn.textContent = "Wird gesendet …";
    fetch(FORM_ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) })
      .then(function (r) { if (!r.ok) throw new Error(r.status); showSuccess(data); })
      .catch(function () {
        btn.disabled = false; btn.textContent = "Erneut senden";
        alert("Das hat nicht geklappt. Bitte versuchen Sie es erneut oder rufen Sie uns an: +49 176 80649500");
      });
  });
})();
