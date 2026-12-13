/* صفحات مواقيت المدن — منارة. ES5 ليعمل في المتصفحات القديمة */
(function () {
  var M = window.M; if (!M) return;
  var AR = M.lang == "ar";
  var NM = AR ? ["الفجر", "الشروق", "الظهر", "العصر", "المغرب", "العشاء"] : ["Fajr", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha"];
  var MO = AR ? ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"] : ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var WD = AR ? ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"] : ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var HM = AR ? ["محرم", "صفر", "ربيع الأول", "ربيع الآخر", "جمادى الأولى", "جمادى الآخرة", "رجب", "شعبان", "رمضان", "شوال", "ذو القعدة", "ذو الحجة"] : ["Muharram", "Safar", "Rabi al-Awwal", "Rabi al-Thani", "Jumada al-Ula", "Jumada al-Akhirah", "Rajab", "Shaban", "Ramadan", "Shawwal", "Dhu al-Qadah", "Dhu al-Hijjah"];
  function $(id) { return document.getElementById(id); }
  function p2(n) { return (n < 10 ? "0" : "") + n; }
  function fmt(m) {
    m = ((m % 1440) + 1440) % 1440;
    var h = Math.floor(m / 60), mi = m % 60, pm = h >= 12;
    h = h % 12 || 12;
    return h + ":" + p2(mi) + (AR ? (pm ? " م" : " ص") : (pm ? " PM" : " AM"));
  }
  function fmts(m) { m = ((m % 1440) + 1440) % 1440; return (Math.floor(m / 60) % 12 || 12) + ":" + p2(m % 60); }
  /* اليوم والوقت الحالي في مدينة الصفحة */
  function cityNow() {
    var d = new Date();
    try {
      var f = new Intl.DateTimeFormat("en-US", { timeZone: M.tz, year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hour12: false });
      var o = {}, ps = f.formatToParts(d);
      for (var i = 0; i < ps.length; i++) o[ps[i].type] = +ps[i].value;
      return { y: o.year, m: o.month, d: o.day, s: (o.hour % 24) * 3600 + o.minute * 60 + o.second };
    } catch (e) {
      return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate(), s: d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds() };
    }
  }
  /* جدول دائم: 366 يوماً بالتوقيت القياسي، ويُضاف فرق التوقيت الصيفي لكل تاريخ */
  var FMT = null;
  try { FMT = new Intl.DateTimeFormat("en-US", { timeZone: M.tz, year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", hour12: false }); } catch (e) {}
  function offAt(y, m, d) {
    if (!FMT || !FMT.formatToParts) return M.so;
    try {
      var u = Date.UTC(y, m - 1, d, 12), ps = FMT.formatToParts(new Date(u)), o = {};
      for (var i = 0; i < ps.length; i++) o[ps[i].type] = +ps[i].value;
      return Math.round((Date.UTC(o.year, o.month - 1, o.day, o.hour % 24, o.minute) - u) / 6e4);
    } catch (e) { return M.so; }
  }
  function day(y, m, d) {
    var dt = new Date(Date.UTC(y, m - 1, d)); y = dt.getUTCFullYear(); m = dt.getUTCMonth() + 1; d = dt.getUTCDate();
    var i = Math.round((Date.UTC(2024, m - 1, d) - Date.UTC(2024, 0, 1)) / 864e5), ds = offAt(y, m, d) - M.so, r = [];
    for (var j = 0; j < 6; j++) r.push(parseInt(M.t.substr((i * 6 + j) * 3, 3), 36) + ds);
    return r;
  }
  function hijri(y, m, d) {
    try {
      var f = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura", { day: "numeric", month: "numeric", year: "numeric", timeZone: "UTC" });
      var ps = f.formatToParts(new Date(Date.UTC(y, m - 1, d, 12))), o = {};
      for (var i = 0; i < ps.length; i++) o[ps[i].type] = parseInt(ps[i].value, 10);
      if (!o.month || !o.year) return "";
      return o.day + " " + HM[o.month - 1] + " " + o.year + (AR ? " هـ" : " AH");
    } catch (e) { return ""; }
  }
  var now = cityNow(), T = day(now.y, now.m, now.d);
  var wd = new Date(Date.UTC(now.y, now.m - 1, now.d)).getUTCDay();
  if ($("dt")) $("dt").innerHTML = WD[wd] + " " + now.d + " " + MO[now.m - 1] + " " + now.y + '<span class="hj">' + hijri(now.y, now.m, now.d) + "</span>";
  for (var j = 0; j < 6; j++) {
    var e = $("p" + j); if (e) e.innerHTML = fmt(T[j]);
    var n = $("n" + j); if (n && j == 2) n.innerHTML = wd == 5 ? (AR ? "الجمعة" : "Jumu'ah") : NM[2];
  }
  if ($("fst")) { var fd = ((T[4] - T[0]) % 1440 + 1440) % 1440; $("fst").innerHTML = AR ? Math.floor(fd / 60) + " ساعة و" + (fd % 60) + " دقيقة" : Math.floor(fd / 60) + "h " + p2(fd % 60) + "m"; }
  var q = document.querySelectorAll("[data-t]");
  for (var k = 0; k < q.length; k++) q[k].innerHTML = fmt(T[+q[k].getAttribute("data-t")]);
  /* الصلاة القادمة والعدّ التنازلي */
  function tick() {
    var c = cityNow(), A = day(c.y, c.m, c.d);
    var s = c.s, nx = -1, at = 0;
    for (var j2 = 0; j2 < 6; j2++) { if (j2 == 1) continue; if (A[j2] * 60 > s) { nx = j2; at = A[j2] * 60; break; } }
    if (nx < 0) { var B = day(c.y, c.m, c.d + 1); nx = 0; at = B[0] * 60 + 86400; }
    var r = at - s, h = Math.floor(r / 3600), mi = Math.floor(r % 3600 / 60), se = r % 60;
    var cards = document.querySelectorAll(".pc");
    for (var u = 0; u < cards.length; u++) cards[u].className = "pc" + (u == nx ? " nx" : "");
    if ($("nxn")) $("nxn").innerHTML = (AR ? "المتبقي لأذان " : "Time until ") + (nx == 2 && new Date(Date.UTC(c.y, c.m - 1, c.d)).getUTCDay() == 5 ? (AR ? "الجمعة" : "Jumu'ah") : NM[nx]);
    if ($("nxt")) $("nxt").innerHTML = p2(h) + ":" + p2(mi) + ":" + p2(se);
  }
  tick(); setInterval(tick, 1000);
  /* جدول الشهر */
  var cy = now.y, cm = now.m;
  function month() {
    var dim = new Date(Date.UTC(cy, cm, 0)).getUTCDate(), h = "";
    for (var d = 1; d <= dim; d++) {
      var A = day(cy, cm, d);
      var w = new Date(Date.UTC(cy, cm - 1, d)).getUTCDay(), td = cy == now.y && cm == now.m && d == now.d;
      h += "<tr" + (td ? ' class="td"' : w == 5 ? ' class="fr"' : "") + "><th>" + d + " <small>" + WD[w] + "</small></th>";
      for (var j = 0; j < 6; j++) h += "<td>" + fmts(A[j]) + "</td>";
      h += "</tr>";
    }
    $("mb").innerHTML = h;
    $("mt").innerHTML = MO[cm - 1] + " " + cy;
  }
  if ($("mb")) {
    month();
    $("mp").onclick = function () { cm--; if (cm < 1) { cm = 12; cy--; } month(); };
    $("mn").onclick = function () { cm++; if (cm > 12) { cm = 1; cy++; } month(); };
  }
})();
