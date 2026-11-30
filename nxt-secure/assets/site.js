/* NXT SECURE · Navigation und Formular
   FORM_ENDPOINT leer = Vorschaumodus: Validierung und Danke-Zustand laufen, es werden keine Daten versendet.
   Für den Livegang hier den Webhook (z. B. Close oder n8n) eintragen. */
(function () {
  var FORM_ENDPOINT = "";

  // Navigation
  var nav = document.getElementById("nav");
  function onScroll() { nav.classList.toggle("scrolled", window.scrollY > 8); }
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();

  var menuBtn = document.querySelector(".menu-btn");
  var menu = document.getElementById("mmenu");
  function setMenu(open) {
    menu.classList.toggle("open", open);
    menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    menuBtn.setAttribute("aria-label", open ? "Menü schließen" : "Menü öffnen");
    document.body.style.overflow = open ? "hidden" : "";
  }
  menuBtn.addEventListener("click", function () { setMenu(!menu.classList.contains("open")); });
  menu.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") setMenu(false); });

  // Formular
  var form = document.getElementById("checkform");
  if (!form) return;
  var card = document.getElementById("formcard");
  var caseBox = document.getElementById("case");

  document.querySelectorAll("[data-case]").forEach(function (a) {
    a.addEventListener("click", function () { caseBox.open = true; setTimeout(function () { form.fallnummer.focus({ preventScroll: true }); }, 400); });
  });
  // Fall-Nummer aus Link übernehmen, z. B. ?fall=NXS-2026-4F7K
  var q = new URLSearchParams(location.search).get("fall");
  if (q) { form.fallnummer.value = q.toUpperCase().slice(0, 13); caseBox.open = true; }

  function cleanDomain(v) {
    v = (v || "").trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "");
    return v.split("/")[0].split("?")[0].split("#")[0];
  }
  var domainRe = /^(?=.{4,253}$)([a-z0-9äöüß]([a-z0-9äöüß-]{0,61}[a-z0-9äöüß])?\.)+[a-z]{2,24}$/;
  var mailRe = /^[^\s@]+@([^\s@]+\.[^\s@]+)$/;
  var caseRe = /^NXS-\d{4}-[A-Z0-9]{4}$/;

  function setInvalid(el, bad) {
    var f = el.closest(".field") || el.closest(".check-box");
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
    function check(el, bad) { setInvalid(el, bad); if (bad) { ok = false; if (!first) first = el; } }
    var dom = cleanDomain(form.domain.value);
    check(form.firma, form.firma.value.trim().length < 2);
    check(form.domain, !domainRe.test(dom));
    check(form.name, form.name.value.trim().length < 3);
    check(form.email, !mailMatchesDomain(form.email.value, dom));
    var fall = form.fallnummer.value.trim().toUpperCase();
    if (fall && !caseRe.test(fall)) caseBox.open = true;
    check(form.fallnummer, fall !== "" && !caseRe.test(fall));
    check(form.berechtigt, !form.berechtigt.checked);
    if (first) first.focus();
    return ok;
  }
  form.email.addEventListener("blur", function () {
    if (form.email.value && form.domain.value) setInvalid(form.email, !mailMatchesDomain(form.email.value, cleanDomain(form.domain.value)));
  });
  form.domain.addEventListener("blur", function () {
    if (form.domain.value) { form.domain.value = cleanDomain(form.domain.value); setInvalid(form.domain, !domainRe.test(form.domain.value)); }
  });
  ["firma", "name", "fallnummer"].forEach(function (n) {
    form[n].addEventListener("input", function () { setInvalid(form[n], false); });
  });
  form.berechtigt.addEventListener("change", function () { setInvalid(form.berechtigt, !form.berechtigt.checked); });

  function ref() {
    var c = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", s = "";
    for (var i = 0; i < 4; i++) s += c[Math.floor(Math.random() * c.length)];
    return "NXS-" + new Date().getFullYear() + "-" + s;
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (!validate()) return;
    var fall = form.fallnummer.value.trim().toUpperCase();
    var data = {
      firma: form.firma.value.trim(), domain: cleanDomain(form.domain.value), name: form.name.value.trim(),
      email: form.email.value.trim().toLowerCase(), telefon: form.telefon.value.trim(),
      fallnummer: fall || ref(), quelle: "nxt-secure-website", zeitpunkt: new Date().toISOString()
    };
    function done() {
      document.getElementById("s-domain").textContent = data.domain;
      document.getElementById("s-mail").textContent = data.email;
      document.getElementById("s-ref").textContent = data.fallnummer;
      card.classList.add("done");
      card.scrollIntoView({ block: "start" });
    }
    if (!FORM_ENDPOINT) { done(); return; }
    var btn = form.querySelector("button[type=submit]");
    btn.disabled = true; btn.textContent = "Wird gesendet …";
    fetch(FORM_ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) })
      .then(function (r) { if (!r.ok) throw new Error(r.status); done(); })
      .catch(function () { btn.disabled = false; btn.textContent = "Erneut senden"; alert("Das hat nicht geklappt. Bitte versuchen Sie es noch einmal oder rufen Sie uns an: +49 176 80649500"); });
  });
})();
