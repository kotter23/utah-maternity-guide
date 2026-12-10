/* ==========================================================================
   The Utah Birth Guide — Privacy-Safe Analytics & Outbound Click Tracking
   1. Paste your free GA4 Measurement ID (e.g. "G-XXXXXXXXXX") below once
      utahbirthguide.com is live to unlock full Google Analytics 4 reports.
   2. Automatically appends ?utm_source=utahbirthguide&utm_medium=directory
      to hospital, birth center, midwife, and provider website links so
      hospitals & clinics see The Utah Birth Guide in their own traffic reports!
   ========================================================================== */
(function () {
  var GA4_MEASUREMENT_ID = ""; // Paste your GA4 ID here, e.g. "G-ABC1234567"

  // Initialize GA4 if configured
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };

  if (GA4_MEASUREMENT_ID) {
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(GA4_MEASUREMENT_ID);
    document.head.appendChild(s);
    window.gtag("js", new Date());
    window.gtag("config", GA4_MEASUREMENT_ID, { anonymize_ip: true });
  }

  // Unified event tracker (fires to GA4 + dispatches custom DOM event for testing)
  window.UBGTrack = function (eventName, params) {
    var payload = Object.assign({ page_path: window.location.pathname }, params || {});
    try {
      if (GA4_MEASUREMENT_ID && typeof window.gtag === "function") {
        window.gtag("event", eventName, payload);
      }
      // Also record lightweight per-session event log for debugging & local QA
      window.__ubgEvents = window.__ubgEvents || [];
      window.__ubgEvents.push({ event: eventName, params: payload, ts: Date.now() });
    } catch (e) {}
  };

  function shouldAppendUtm(href) {
    if (!href || !/^https?:\/\//i.test(href)) return false;
    var skip = [
      "amazon.com",
      "secure.utah.gov",
      "google.com/maps",
      "fonts.googleapis.com",
      "script.google.com"
    ];
    for (var i = 0; i < skip.length; i++) {
      if (href.toLowerCase().indexOf(skip[i]) !== -1) return false;
    }
    return href.indexOf("utm_source=") === -1;
  }

  function addUtm(href, medium) {
    try {
      var u = new URL(href);
      u.searchParams.set("utm_source", "utahbirthguide");
      u.searchParams.set("utm_medium", medium || "directory");
      u.searchParams.set("utm_campaign", "utah_birth_guide");
      return u.toString();
    } catch (e) {
      return href;
    }
  }

  // Delegated click listener for outbound providers, calls, Amazon, DOPL, and Claim Listing
  document.addEventListener("click", function (ev) {
    var link = ev.target && ev.target.closest ? ev.target.closest("a") : null;
    if (!link) return;
    var href = link.getAttribute("href") || "";
    if (!href) return;

    // 1. Phone clicks (Midwives & OB-GYNs)
    if (href.indexOf("tel:") === 0) {
      var card = link.closest(".prov-card, .clinician-card");
      var provName = card ? (card.querySelector(".prov-name, .clinician-name")?.textContent || "").trim() : href;
      window.UBGTrack("provider_call_click", {
        provider_name: provName,
        phone: href.replace("tel:", "")
      });
      return;
    }

    // 2. Email clicks
    if (href.indexOf("mailto:") === 0) {
      var eCard = link.closest(".prov-card");
      var eName = eCard ? (eCard.querySelector(".prov-name")?.textContent || "").trim() : "email";
      window.UBGTrack("provider_email_click", { provider_name: eName });
      return;
    }

    // 3. Amazon affiliate clicks
    if (href.toLowerCase().indexOf("amazon.com") !== -1) {
      var itemCard = link.closest(".item-card, .modal-row");
      var itemName = itemCard ? (itemCard.querySelector(".item-name, .modal-row-name")?.textContent || "").trim() : "Amazon Item";
      window.UBGTrack("amazon_affiliate_click", { item_name: itemName, destination: href });
      return;
    }

    // 4. Utah DOPL verification clicks
    if (href.toLowerCase().indexOf("secure.utah.gov") !== -1) {
      window.UBGTrack("dopl_verify_click", { destination: href });
      return;
    }

    // 5. Claim Listing / Advertise funnel clicks
    if (href.indexOf("advertise.html") !== -1) {
      window.UBGTrack("provider_claim_click", { link_text: (link.textContent || "").trim() });
      return;
    }

    // 6. Outbound Hospital, Birth Center, Midwife & Photographer website clicks (+ UTM attribution!)
    if (/^https?:\/\//i.test(href)) {
      var pCard = link.closest(".prov-card, .venue-card, tr");
      var pName = pCard
        ? (pCard.querySelector(".prov-name, .venue-name, .hospital-name-link")?.textContent || link.textContent || "").trim()
        : (link.textContent || href).trim();
      var medium = window.location.pathname.indexOf("quiz") !== -1
        ? "quiz_match"
        : (window.location.pathname.indexOf("hospitals") !== -1 ? "hospital_guide" : "directory");

      if (shouldAppendUtm(href)) {
        link.setAttribute("href", addUtm(href, medium));
      }

      window.UBGTrack("provider_outbound_click", {
        provider_name: pName.replace(/\s*↗\s*$/, ""),
        placement: medium,
        destination_host: (function () { try { return new URL(href).hostname; } catch (e) { return ""; } })()
      });
    }
  }, true);
})();
