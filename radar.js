// Deadline Radar — pure logic, no dependencies. Works in browser and Node.
(function (root) {
  "use strict";
  var TRAPS = [
    { key: "deposit", label: "Deposit required", re: /\b(deposit|fund your account|top ?up)\b/i, weight: 35 },
    { key: "fee", label: "Entry / gas fee", re: /\b(entry fee|gas fee|pay(?:ment)? of \$|fee of \$)/i, weight: 30 },
    { key: "kyc", label: "Identity verification (KYC)", re: /\b(kyc|identity verification|verify your identity|passport)\b/i, weight: 25 },
    { key: "trade", label: "Trading volume required", re: /\b(trading volume|trade at least|minimum trade)\b/i, weight: 30 },
    { key: "purchase", label: "Purchase required", re: /\b(buy at least|purchase required|must purchase)\b/i, weight: 30 },
    { key: "instant", label: "Instant-withdrawal promise (scam marker)", re: /instant(ly)? withdraw/i, weight: 40 },
    { key: "card", label: "Credit card required", re: /\b(credit card|card details|payment method)\b/i, weight: 25 },
    { key: "subscription", label: "Subscription / auto-renewing trial", re: /\b(auto-?renew|paid subscription|subscription required|free trial)\b/i, weight: 20 },
    { key: "referral", label: "Referrals required to enter/win", re: /\b(invite|refer)\s+(at least\s+)?\d+\s+(friends|people|users)\b/i, weight: 15 }
  ];
  var FREE = /\b(free to enter|no entry fee|free entry|free online|is free|no purchase necessary|no deposit)\b/i;
  var MONTHS = { jan:0,feb:1,mar:2,apr:3,may:4,jun:5,jul:6,aug:7,sep:8,oct:9,nov:10,dec:11 };

  // UTC offsets (hours) for timezone abbreviations announcements actually use.
  var TZ = { utc:0, gmt:0, est:-5, edt:-4, cst:-6, cdt:-5, mst:-7, mdt:-6,
    pst:-8, pdt:-7, cet:1, cest:2, bst:1, ist:5.5, wib:7, wita:8, wit:9,
    sgt:8, jst:9, aest:10, nzst:12 };

  function parseDeadline(text) {
    var m = text.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})(?:\s+(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\s*(utc|gmt|est|edt|cst|cdt|mst|mdt|pst|pdt|cet|cest|bst|ist|wib|wita|wit|sgt|jst|aest|nzst)?\b)?/i);
    if (!m) {
      var iso = text.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
      if (!iso) return null;
      return new Date(Date.UTC(+iso[1], +iso[2] - 1, +iso[3], 23, 59));
    }
    var hour = m[4] ? +m[4] : 23, min = m[5] ? +m[5] : 59;
    if (m[6] && /pm/i.test(m[6]) && hour < 12) hour += 12;
    if (m[6] && /am/i.test(m[6]) && hour === 12) hour = 0;
    // With a named zone, convert to UTC; without one, keep the stated wall time.
    var offset = m[7] ? TZ[m[7].toLowerCase()] : 0;
    return new Date(Date.UTC(+m[3], MONTHS[m[1].toLowerCase()], +m[2], hour, min) - offset * 3600000);
  }

  // A trap mention is ignored when negated nearby ("no deposit", "without KYC",
  // "deposit not required") so honest free contests are not flagged.
  function trapHit(t, text) {
    var re = new RegExp(t.re.source, "gi"), m;
    while ((m = re.exec(text)) !== null) {
      var before = text.slice(Math.max(0, m.index - 24), m.index);
      var after = text.slice(m.index + m[0].length, m.index + m[0].length + 16);
      if (/\b(no|not|never|without|zero)\b[^.;:,]*$/i.test(before)) continue;
      if (/^\s*(is\s+)?(not|never)\s+(required|needed)/i.test(after)) continue;
      return true;
    }
    return false;
  }

  function analyze(text, now) {
    now = now || new Date();
    var traps = TRAPS.filter(function (t) { return trapHit(t, text); })
      .map(function (t) { return { key: t.key, label: t.label, weight: t.weight }; });
    var free = FREE.test(text);
    var deadline = parseDeadline(text);
    var score = 100 - traps.reduce(function (s, t) { return s + t.weight; }, 0) + (free ? 0 : -10);
    if (deadline && deadline < now) score -= 50;
    score = Math.max(0, Math.min(100, score));
    var verdict = traps.length ? "SKIP or confirm cost first"
      : (deadline && deadline < now) ? "CLOSED"
      : free ? "FREE — safe to enter" : "CHECK — cost not stated";
    return {
      score: score, verdict: verdict, free: free, traps: traps,
      deadline: deadline ? deadline.toISOString() : null,
      daysLeft: deadline ? Math.ceil((deadline - now) / 86400000) : null,
      checklist: [
        "Verify deadline on the live official page (banner / countdown / submit button)",
        "Confirm entry is free: no deposit, fee, gas, KYC, or purchase",
        "Prepare submission assets before the final day",
        "Submit, then save the confirmation URL"
      ]
    };
  }

  function toICS(title, deadlineISO) {
    var d = new Date(deadlineISO);
    var stamp = d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
    return ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Deadline Radar//EN","BEGIN:VEVENT",
      "UID:" + stamp + "@deadline-radar","DTSTAMP:" + stamp,"DTSTART:" + stamp,
      "SUMMARY:Deadline — " + title,"BEGIN:VALARM","TRIGGER:-P1D","ACTION:DISPLAY",
      "DESCRIPTION:Deadline tomorrow","END:VALARM","END:VEVENT","END:VCALENDAR"].join("\r\n");
  }

  // One-line plain-text summary a user can paste into notes or a task list.
  function summary(title, r) {
    var parts = [title + ": " + r.score + "/100 — " + r.verdict];
    if (r.deadline) parts.push("deadline " + r.deadline.slice(0, 16).replace("T", " ") +
      " UTC (" + r.daysLeft + " days left)");
    if (r.traps.length) parts.push("hidden costs: " +
      r.traps.map(function (t) { return t.label; }).join("; "));
    return parts.join(" | ");
  }

  var api = { analyze: analyze, parseDeadline: parseDeadline, toICS: toICS, summary: summary };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.DeadlineRadar = api;
})(typeof window !== "undefined" ? window : globalThis);
