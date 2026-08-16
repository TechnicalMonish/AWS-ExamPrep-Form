/* ============================================================
   AWS Student Builder Group @ MBU — onboarding form
   Vanilla JS: starfield, validation, Google Sheets submission.
   ============================================================ */
(function () {
  "use strict";

  /* ── Config ──────────────────────────────────────────── */
  var CONFIG = window.SBG_CONFIG || {};
  var WEB_APP_URL = (CONFIG.WEB_APP_URL || "").trim();
  var TIMEOUT_MS = CONFIG.TIMEOUT_MS || 20000;

  /* ── DOM refs ────────────────────────────────────────── */
  var form = document.getElementById("onboarding-form");
  var submitBtn = document.getElementById("submit-btn");
  var btnLabel = submitBtn.querySelector(".btn__label");
  var statusEl = document.getElementById("form-status");
  var successPanel = document.getElementById("success-panel");
  var successSummary = document.getElementById("success-summary");
  var resetBtn = document.getElementById("reset-btn");
  var cardHead = document.querySelector(".card__head");

  var TEXT_FIELDS = ["name", "email", "alias"];
  var RADIO_GROUPS = ["meetup", "whatsapp", "follow"];

  /* ============================================================
     1. Starfield
     ============================================================ */
  function initStarfield() {
    var canvas = document.getElementById("starfield");
    if (!canvas || typeof canvas.getContext !== "function") return;

    // A missing 2D context is survivable — the starfield is pure decoration.
    var ctx = null;
    try {
      ctx = canvas.getContext("2d");
    } catch (e) {
      return;
    }
    if (!ctx) return;

    var reduceMotion =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
        : false;
    var stars = [];
    var w = 0;
    var h = 0;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var raf = null;

    function build() {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      var count = Math.min(220, Math.round((w * h) / 7000));
      stars = [];
      for (var i = 0; i < count; i++) {
        stars.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: Math.random() * 1.25 + 0.25,
          base: Math.random() * 0.55 + 0.2,
          phase: Math.random() * Math.PI * 2,
          speed: Math.random() * 0.0011 + 0.0004,
          drift: Math.random() * 0.016 + 0.004,
          // Faint colour cast lifted from the logo's nebula.
          tint:
            Math.random() < 0.16
              ? "191, 219, 254"
              : Math.random() < 0.28
                ? "216, 180, 254"
                : "255, 255, 255",
        });
      }
    }

    function paint(t) {
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        var alpha = reduceMotion
          ? s.base
          : s.base + Math.sin(t * s.speed + s.phase) * 0.32;
        if (alpha <= 0.02) continue;

        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle =
          "rgba(" + s.tint + ", " + Math.min(alpha, 0.95).toFixed(3) + ")";
        ctx.fill();

        if (!reduceMotion) {
          // Slow upward drift; wrap around the bottom.
          s.y -= s.drift;
          if (s.y < -2) {
            s.y = h + 2;
            s.x = Math.random() * w;
          }
        }
      }
    }

    function loop(t) {
      paint(t);
      raf = window.requestAnimationFrame(loop);
    }

    build();
    if (reduceMotion) {
      paint(0);
    } else {
      raf = window.requestAnimationFrame(loop);
    }

    var resizeTimer = null;
    window.addEventListener("resize", function () {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(function () {
        build();
        if (reduceMotion) paint(0);
      }, 180);
    });

    // Pause when the tab is hidden.
    document.addEventListener("visibilitychange", function () {
      if (reduceMotion) return;
      if (document.hidden) {
        if (raf) window.cancelAnimationFrame(raf);
        raf = null;
      } else if (!raf) {
        raf = window.requestAnimationFrame(loop);
      }
    });
  }

  /* ============================================================
     2. Validation
     ============================================================ */
  // Pragmatic email check: single @, a dot in the domain, no spaces.
  var EMAIL_RE = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;
  // Builder Center handles: letters, digits, dot, dash, underscore.
  var ALIAS_RE = /^[A-Za-z0-9._-]{2,60}$/;

  var RULES = {
    name: function (v) {
      if (!v) return "Please enter your full name.";
      if (v.length < 2) return "That name looks too short.";
      if (!/[A-Za-z]/.test(v)) return "Please enter your name using letters.";
      return "";
    },
    email: function (v) {
      if (!v) return "Please enter your e-mail address.";
      if (!EMAIL_RE.test(v))
        return "That doesn't look like a valid e-mail address.";
      return "";
    },
    alias: function (v) {
      if (!v) return "Please enter your Builder Center username.";
      if (!ALIAS_RE.test(v)) {
        return "Use 2-60 characters: letters, numbers, dots, dashes or underscores.";
      }
      return "";
    },
  };

  function errorEl(key) {
    return document.querySelector('[data-error-for="' + key + '"]');
  }

  function showError(key, message) {
    var el = errorEl(key);
    if (el) {
      el.textContent = message;
      el.classList.add("is-visible");
    }
    var input = document.getElementById(key);
    if (input) input.setAttribute("aria-invalid", "true");
  }

  function clearError(key) {
    var el = errorEl(key);
    if (el) {
      el.textContent = "";
      el.classList.remove("is-visible");
    }
    var input = document.getElementById(key);
    if (input) input.removeAttribute("aria-invalid");
  }

  // Trim, and drop a leading '@' if someone pastes the full handle.
  function readText(key) {
    var input = document.getElementById(key);
    var value = (input.value || "").trim();
    if (key === "alias") value = value.replace(/^@+/, "").trim();
    if (key === "email") value = value.toLowerCase();
    return value;
  }

  function validateField(key) {
    var value = readText(key);
    var message = RULES[key](value);
    if (message) {
      showError(key, message);
      return false;
    }
    clearError(key);
    return true;
  }

  function radioValue(group) {
    var picked = form.querySelector('input[name="' + group + '"]:checked');
    return picked ? picked.value : "";
  }

  function validateRadio(group) {
    if (!radioValue(group)) {
      showError(group, "Please pick Yes or No.");
      return false;
    }
    clearError(group);
    return true;
  }

  function validateAll() {
    var firstBad = null;

    TEXT_FIELDS.forEach(function (key) {
      if (!validateField(key) && !firstBad)
        firstBad = document.getElementById(key);
    });

    RADIO_GROUPS.forEach(function (group) {
      if (!validateRadio(group) && !firstBad) {
        firstBad = form.querySelector('input[name="' + group + '"]');
      }
    });

    return firstBad;
  }

  /* ============================================================
     3. Status messages
     ============================================================ */
  function setStatus(message, kind) {
    statusEl.className = "alert alert--" + (kind || "info");
    statusEl.textContent = message;
    statusEl.hidden = false;
  }

  function hideStatus() {
    statusEl.hidden = true;
    statusEl.textContent = "";
  }

  function setLoading(isLoading) {
    submitBtn.disabled = isLoading;
    submitBtn.classList.toggle("is-loading", isLoading);
    submitBtn.setAttribute("aria-busy", isLoading ? "true" : "false");
    btnLabel.textContent = isLoading ? "Submitting..." : "Submit registration";
  }

  /* ============================================================
     4. Submission
     ============================================================ */
  function buildPayload() {
    return {
      name: readText("name"),
      email: readText("email"),
      alias: readText("alias"),
      meetup: radioValue("meetup"),
      whatsapp: radioValue("whatsapp"),
      follow: radioValue("follow"),
      submittedAt: new Date().toISOString(),
      timezone: (function () {
        try {
          return Intl.DateTimeFormat().resolvedOptions().timeZone || "";
        } catch (e) {
          return "";
        }
      })(),
      userAgent: navigator.userAgent || "",
      source: window.location.hostname || "local",
    };
  }

  function postToSheet(payload) {
    var controller =
      typeof AbortController !== "undefined" ? new AbortController() : null;
    var timer = window.setTimeout(function () {
      if (controller) controller.abort();
    }, TIMEOUT_MS);

    // application/x-www-form-urlencoded keeps this a "simple" CORS request,
    // so the browser skips the preflight that Apps Script cannot answer.
    var body = new URLSearchParams();
    Object.keys(payload).forEach(function (k) {
      body.append(k, payload[k]);
    });

    var options = { method: "POST", body: body, redirect: "follow" };
    if (controller) options.signal = controller.signal;

    return fetch(WEB_APP_URL, options)
      .then(function (res) {
        return res.text().then(function (text) {
          var data = null;
          try {
            data = JSON.parse(text);
          } catch (e) {
            /* Non-JSON response, fall through. */
          }

          if (data && data.ok === false) {
            var err = new Error(
              data.error || "The server rejected the submission.",
            );
            err.handled = true;
            throw err;
          }
          if (!res.ok && !data) {
            // We got a real response, so CORS is fine. Do not retry —
            // that would risk writing the row twice.
            var httpErr = new Error(
              res.status === 401 || res.status === 403
                ? 'Access denied by Apps Script. Re-deploy the Web App with "Who has access: Anyone".'
                : "Request failed (HTTP " + res.status + ").",
            );
            httpErr.handled = true;
            throw httpErr;
          }
          return data || { ok: true };
        });
      })
      .catch(function (err) {
        // A network-layer failure may just be CORS. Retry opaquely so the row
        // still lands in the sheet, then report an optimistic success.
        if (!err.handled && err.name !== "AbortError") {
          var retry = { method: "POST", mode: "no-cors", body: body };
          return fetch(WEB_APP_URL, retry).then(function () {
            return { ok: true, opaque: true };
          });
        }
        throw err;
      })
      .then(function (result) {
        window.clearTimeout(timer);
        return result;
      })
      .catch(function (err) {
        window.clearTimeout(timer);
        throw err;
      });
  }

  /* ============================================================
     5. Success view
     ============================================================ */
  function renderSummary(payload) {
    var rows = [
      ["Name", payload.name],
      ["E-mail", payload.email],
      ["Builder alias", "@" + payload.alias],
      ["Meetup", payload.meetup],
      ["WhatsApp", payload.whatsapp],
      ["Following", payload.follow],
    ];

    successSummary.textContent = "";
    rows.forEach(function (row) {
      var wrap = document.createElement("div");
      wrap.className = "done__row";

      var dt = document.createElement("dt");
      dt.textContent = row[0];

      var dd = document.createElement("dd");
      dd.textContent = row[1];

      wrap.appendChild(dt);
      wrap.appendChild(dd);
      successSummary.appendChild(wrap);
    });
  }

  function showSuccess(payload) {
    renderSummary(payload);
    form.hidden = true;
    // "All fields are required" reads wrong next to a success message.
    if (cardHead) cardHead.hidden = true;
    hideStatus();
    successPanel.hidden = false;
    successPanel.setAttribute("tabindex", "-1");
    successPanel.focus({ preventScroll: true });
    successPanel.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function resetToForm() {
    form.reset();
    TEXT_FIELDS.concat(RADIO_GROUPS).forEach(clearError);
    successPanel.hidden = true;
    form.hidden = false;
    if (cardHead) cardHead.hidden = false;
    hideStatus();
    setLoading(false);
    document.getElementById("name").focus();
  }

  /* ============================================================
     6. Wiring
     ============================================================ */
  function handleSubmit(event) {
    event.preventDefault();
    if (submitBtn.disabled) return;

    // Bots fill hidden inputs; humans do not.
    var honeypot = form.elements.hp_company;
    if (honeypot && honeypot.value) return;

    var firstBad = validateAll();
    if (firstBad) {
      setStatus("Please fix the highlighted fields and try again.", "error");
      firstBad.focus();
      firstBad.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    if (!WEB_APP_URL) {
      setStatus(
        "This form isn't connected yet. Add your Apps Script Web App URL to config.js (WEB_APP_URL).",
        "warn",
      );
      return;
    }

    var payload = buildPayload();
    setLoading(true);
    setStatus("Saving your registration to the sheet...", "info");

    postToSheet(payload)
      .then(function () {
        showSuccess(payload);
      })
      .catch(function (err) {
        setLoading(false);
        var message =
          err.name === "AbortError"
            ? "The request timed out. Check your connection and try again."
            : err.message || "Something went wrong. Please try again.";
        setStatus(message, "error");
        statusEl.scrollIntoView({ behavior: "smooth", block: "center" });
      });
  }

  function wireValidation() {
    TEXT_FIELDS.forEach(function (key) {
      var input = document.getElementById(key);

      // Validate when the user leaves a field they actually typed in.
      input.addEventListener("blur", function () {
        if (input.value.trim()) validateField(key);
      });

      // Clear a visible error as soon as they start correcting it.
      input.addEventListener("input", function () {
        if (input.getAttribute("aria-invalid") === "true") clearError(key);
        if (!statusEl.hidden && statusEl.classList.contains("alert--error"))
          hideStatus();
      });
    });

    RADIO_GROUPS.forEach(function (group) {
      form
        .querySelectorAll('input[name="' + group + '"]')
        .forEach(function (radio) {
          radio.addEventListener("change", function () {
            clearError(group);
            if (!statusEl.hidden && statusEl.classList.contains("alert--error"))
              hideStatus();
          });
        });
    });
  }

  function init() {
    // Wire the form first, and never let decoration break it.
    wireValidation();
    form.addEventListener("submit", handleSubmit);
    resetBtn.addEventListener("click", resetToForm);

    try {
      initStarfield();
    } catch (e) {
      /* Backdrop is cosmetic; the CSS nebula still renders. */
    }

    if (!WEB_APP_URL) {
      console.warn(
        "[SBG] WEB_APP_URL is empty in config.js — submissions will not reach Google Sheets.",
      );
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
