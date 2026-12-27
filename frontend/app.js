(() => {
  const GAUGE_CIRCUMFERENCE = 2 * Math.PI * 76;
  const HISTORY_KEY = "pulsechurn_history_v1";
  const THEME_KEY = "pulsechurn_theme_v1";
  const MAX_HISTORY = 6;

  const DEPLOYED_API_URL = "https://customer-churn-prediction-4p4l.onrender.com";
  const LOCAL_API_URL = "http://127.0.0.1:8000";
  const REQUEST_TIMEOUT_MS = 45000;

  function resolveApiConfig() {
    const isSameOriginRender = window.location.origin === DEPLOYED_API_URL;
    const isLocalFastApi =
      (window.location.hostname === "localhost" ||
        window.location.hostname === "127.0.0.1") &&
      window.location.port === "8000";

    if (isSameOriginRender) {
      return {
        baseUrl: "",
        targetLabel: "Render",
        displayUrl: DEPLOYED_API_URL,
        isRemote: true,
      };
    }

    if (isLocalFastApi) {
      return {
        baseUrl: "",
        targetLabel: "Local",
        displayUrl: LOCAL_API_URL,
        isRemote: false,
      };
    }

    return {
      baseUrl: DEPLOYED_API_URL,
      targetLabel: "Render",
      displayUrl: DEPLOYED_API_URL,
      isRemote: true,
    };
  }

  const API_CONFIG = resolveApiConfig();
  const API_BASE = API_CONFIG.baseUrl;

  const INTERNET_ADDONS = [
    "OnlineSecurity",
    "OnlineBackup",
    "DeviceProtection",
    "TechSupport",
    "StreamingTV",
    "StreamingMovies",
  ];

  const PRESETS = {
    "high-risk": {
      gender: "Female",
      SeniorCitizen: "1",
      Partner: "No",
      Dependents: "No",
      Contract: "Month-to-month",
      PaymentMethod: "Electronic check",
      PaperlessBilling: "Yes",
      tenure: 2,
      MonthlyCharges: 95.4,
      TotalCharges: 190.8,
      PhoneService: "Yes",
      MultipleLines: "Yes",
      InternetService: "Fiber optic",
      OnlineSecurity: "No",
      OnlineBackup: "No",
      DeviceProtection: "No",
      TechSupport: "No",
      StreamingTV: "Yes",
      StreamingMovies: "Yes",
    },
    balanced: {
      gender: "Male",
      SeniorCitizen: "0",
      Partner: "Yes",
      Dependents: "No",
      Contract: "One year",
      PaymentMethod: "Mailed check",
      PaperlessBilling: "No",
      tenure: 22,
      MonthlyCharges: 58.2,
      TotalCharges: 1280.4,
      PhoneService: "Yes",
      MultipleLines: "No",
      InternetService: "DSL",
      OnlineSecurity: "Yes",
      OnlineBackup: "No",
      DeviceProtection: "No",
      TechSupport: "Yes",
      StreamingTV: "No",
      StreamingMovies: "No",
    },
    loyal: {
      gender: "Male",
      SeniorCitizen: "0",
      Partner: "Yes",
      Dependents: "Yes",
      Contract: "Two year",
      PaymentMethod: "Bank transfer (automatic)",
      PaperlessBilling: "No",
      tenure: 64,
      MonthlyCharges: 76.8,
      TotalCharges: 4915.2,
      PhoneService: "Yes",
      MultipleLines: "Yes",
      InternetService: "DSL",
      OnlineSecurity: "Yes",
      OnlineBackup: "Yes",
      DeviceProtection: "Yes",
      TechSupport: "Yes",
      StreamingTV: "Yes",
      StreamingMovies: "No",
    },
  };

  const elements = {
    form: document.getElementById("churn-form"),
    apiStatus: document.getElementById("api-status"),
    apiStatusText: document.getElementById("api-status-text"),
    globalAlert: document.getElementById("global-alert"),
    globalAlertTitle: document.getElementById("global-alert-title"),
    globalAlertMessage: document.getElementById("global-alert-message"),
    reloadModelBtn: document.getElementById("reload-model-btn"),
    themeToggle: document.getElementById("theme-toggle"),
    resetFormBtn: document.getElementById("reset-form-btn"),
    calcTotalBtn: document.getElementById("calc-total-btn"),
    threshold: document.getElementById("threshold"),
    thresholdValue: document.getElementById("threshold-value"),
    submitBtn: document.getElementById("submit-btn"),
    submitBtnText: document.getElementById("submit-btn-text"),
    resultEmpty: document.getElementById("result-empty"),
    resultContent: document.getElementById("result-content"),
    resultModelMeta: document.getElementById("result-model-meta"),
    riskBadge: document.getElementById("risk-badge"),
    gaugeProgress: document.getElementById("gauge-progress"),
    gaugePercent: document.getElementById("gauge-percent"),
    verdictLabel: document.getElementById("verdict-label"),
    verdictSub: document.getElementById("verdict-sub"),
    metricChurn: document.getElementById("metric-churn"),
    metricRetain: document.getElementById("metric-retain"),
    metricThreshold: document.getElementById("metric-threshold"),
    riskFactorsList: document.getElementById("risk-factors-list"),
    recommendationsList: document.getElementById("recommendations-list"),
    historyList: document.getElementById("history-list"),
    clearHistoryBtn: document.getElementById("clear-history-btn"),
    apiEndpointLabel: document.getElementById("api-endpoint-label"),
    docsLink: document.getElementById("docs-link"),
  };

  let lastResult = null;

  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    const preferred = window.matchMedia("(prefers-color-scheme: light)").matches
      ? "light"
      : "dark";
    document.documentElement.setAttribute("data-theme", saved || preferred);
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute("data-theme") || "dark";
    const next = current === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem(THEME_KEY, next);
  }

  function showAlert(title, message, tone = "warning") {
    elements.globalAlertTitle.textContent = title;
    elements.globalAlertMessage.textContent = message;
    elements.globalAlert.className = `alert alert--${tone}`;
    elements.globalAlert.hidden = false;
  }

  function hideAlert() {
    elements.globalAlert.hidden = true;
  }

  function setApiStatus(state, text) {
    elements.apiStatus.className = `status-pill status-pill--${state}`;
    elements.apiStatusText.textContent = text;
  }

  function syncFooterContext() {
    if (elements.apiEndpointLabel) {
      elements.apiEndpointLabel.textContent = `${API_CONFIG.displayUrl}/api/predict`;
    }
    if (elements.docsLink) {
      elements.docsLink.href = `${API_CONFIG.displayUrl}/docs`;
      elements.docsLink.textContent = `${API_CONFIG.targetLabel} Swagger Docs`;
    }
  }

  async function fetchWithTimeout(url, options = {}, timeoutMs = REQUEST_TIMEOUT_MS) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetch(url, { ...options, signal: controller.signal });
    } finally {
      window.clearTimeout(timer);
    }
  }

  async function checkHealth() {
    setApiStatus(
      "checking",
      API_CONFIG.isRemote ? "Connecting to Render…" : "Checking Local API…"
    );
    try {
      const response = await fetchWithTimeout(`${API_BASE}/health`);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const data = await response.json();
      if (data.model_loaded) {
        setApiStatus("online", `${API_CONFIG.targetLabel} · ${data.model_name}`);
        hideAlert();
      } else {
        setApiStatus("degraded", `${API_CONFIG.targetLabel} · Model missing`);
        showAlert(
          "Model file missing on backend",
          data.message || "Run the notebook to generate churn_model.joblib, then click reload.",
          "warning"
        );
      }
    } catch {
      setApiStatus("offline", `${API_CONFIG.targetLabel} offline`);
      const guidance = API_CONFIG.isRemote
        ? `Could not reach deployed backend at ${API_CONFIG.displayUrl}. Render free instances sleep when idle—wait ~30 seconds and click the reload button.`
        : "Start the local backend with: python -m uvicorn main:app --reload";
      showAlert("FastAPI backend unreachable", guidance, "error");
    }
  }

  async function reloadModel() {
    elements.reloadModelBtn.disabled = true;
    try {
      const response = await fetchWithTimeout(`${API_BASE}/api/model/reload`, {
        method: "POST",
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error?.message || "Reload failed.");
      }
      setApiStatus("online", `${API_CONFIG.targetLabel} · ${data.model_name}`);
      hideAlert();
    } catch (err) {
      setApiStatus("degraded", `${API_CONFIG.targetLabel} · Reload failed`);
      showAlert("Could not reload model", err.message, "warning");
    } finally {
      elements.reloadModelBtn.disabled = false;
    }
  }

  function syncServiceDependencies() {
    const phoneSelect = document.getElementById("PhoneService");
    const linesSelect = document.getElementById("MultipleLines");
    if (phoneSelect.value === "No") {
      linesSelect.value = "No phone service";
      linesSelect.disabled = true;
    } else {
      linesSelect.disabled = false;
      if (linesSelect.value === "No phone service") {
        linesSelect.value = "No";
      }
    }

    const internetSelect = document.getElementById("InternetService");
    const noInternet = internetSelect.value === "No";
    INTERNET_ADDONS.forEach((id) => {
      const select = document.getElementById(id);
      if (noInternet) {
        select.value = "No internet service";
        select.disabled = true;
      } else {
        select.disabled = false;
        if (select.value === "No internet service") {
          select.value = "No";
        }
      }
    });
  }

  function applyPreset(key) {
    const preset = PRESETS[key];
    if (!preset) return;
    Object.entries(preset).forEach(([field, value]) => {
      const input = document.getElementById(field);
      if (input) {
        input.value = String(value);
      }
    });
    clearValidationErrors();
    syncServiceDependencies();
  }

  function clearValidationErrors() {
    ["tenure", "MonthlyCharges", "TotalCharges"].forEach((id) => {
      const input = document.getElementById(id);
      const error = document.getElementById(`${id}-error`);
      if (input) input.classList.remove("is-invalid");
      if (error) error.textContent = "";
    });
  }

  function setFieldError(id, message) {
    const input = document.getElementById(id);
    const error = document.getElementById(`${id}-error`);
    if (input) input.classList.add("is-invalid");
    if (error) error.textContent = message;
  }

  function collectAndValidatePayload() {
    clearValidationErrors();
    let valid = true;

    const tenure = Number(document.getElementById("tenure").value);
    const monthly = Number(document.getElementById("MonthlyCharges").value);
    const total = Number(document.getElementById("TotalCharges").value);

    if (!Number.isInteger(tenure) || tenure < 0 || tenure > 120) {
      setFieldError("tenure", "Enter a whole number between 0 and 120.");
      valid = false;
    }
    if (Number.isNaN(monthly) || monthly < 0 || monthly > 500) {
      setFieldError("MonthlyCharges", "Enter a value between 0 and 500.");
      valid = false;
    }
    if (Number.isNaN(total) || total < 0 || total > 50000) {
      setFieldError("TotalCharges", "Enter a value between 0 and 50,000.");
      valid = false;
    }

    if (!valid) return null;

    return {
      gender: document.getElementById("gender").value,
      SeniorCitizen: Number(document.getElementById("SeniorCitizen").value),
      Partner: document.getElementById("Partner").value,
      Dependents: document.getElementById("Dependents").value,
      tenure,
      PhoneService: document.getElementById("PhoneService").value,
      MultipleLines: document.getElementById("MultipleLines").value,
      InternetService: document.getElementById("InternetService").value,
      OnlineSecurity: document.getElementById("OnlineSecurity").value,
      OnlineBackup: document.getElementById("OnlineBackup").value,
      DeviceProtection: document.getElementById("DeviceProtection").value,
      TechSupport: document.getElementById("TechSupport").value,
      StreamingTV: document.getElementById("StreamingTV").value,
      StreamingMovies: document.getElementById("StreamingMovies").value,
      Contract: document.getElementById("Contract").value,
      PaperlessBilling: document.getElementById("PaperlessBilling").value,
      PaymentMethod: document.getElementById("PaymentMethod").value,
      MonthlyCharges: monthly,
      TotalCharges: total,
      threshold: Number(elements.threshold.value),
    };
  }

  function colorForRisk(riskLevel) {
    if (riskLevel === "High") return "var(--high)";
    if (riskLevel === "Medium") return "var(--medium)";
    return "var(--low)";
  }

  function updateVerdictForThreshold(probability, threshold) {
    const isChurn = probability >= threshold;
    elements.verdictLabel.textContent = isChurn ? "Likely to Churn" : "Likely to Stay";
    elements.verdictLabel.style.color = isChurn ? "var(--high)" : "var(--low)";
    elements.verdictSub.textContent = `${(probability * 100).toFixed(1)}% vs ${threshold.toFixed(2)} threshold`;
    elements.metricThreshold.textContent = threshold.toFixed(2);
  }

  function renderPrediction(result) {
    lastResult = result;
    elements.resultEmpty.hidden = true;
    elements.resultContent.hidden = false;
    elements.resultModelMeta.textContent = `Model: ${result.model_name}`;

    const riskClass = result.risk_level.toLowerCase();
    elements.riskBadge.className = `risk-badge risk-badge--${riskClass}`;
    elements.riskBadge.textContent = `${result.risk_level} Risk`;

    const pct = result.prediction_score_percent;
    const offset = GAUGE_CIRCUMFERENCE * (1 - result.churn_probability);
    elements.gaugeProgress.style.stroke = colorForRisk(result.risk_level);
    elements.gaugeProgress.style.strokeDashoffset = String(offset);
    elements.gaugePercent.textContent = `${pct.toFixed(1)}%`;

    updateVerdictForThreshold(result.churn_probability, Number(elements.threshold.value));

    elements.metricChurn.textContent = `${(result.churn_probability * 100).toFixed(1)}%`;
    elements.metricRetain.textContent = `${(result.retention_probability * 100).toFixed(1)}%`;

    elements.riskFactorsList.replaceChildren();
    result.risk_factors.forEach((factor) => {
      const li = document.createElement("li");
      li.className = "factor-item";

      const dot = document.createElement("span");
      dot.className = `factor-dot factor-dot--${factor.impact}`;

      const body = document.createElement("div");
      const title = document.createElement("strong");
      title.textContent = factor.label;
      const detail = document.createElement("span");
      detail.textContent = factor.detail;

      body.append(title, detail);
      li.append(dot, body);
      elements.riskFactorsList.appendChild(li);
    });

    elements.recommendationsList.replaceChildren();
    result.recommendations.forEach((rec) => {
      const li = document.createElement("li");
      li.className = "rec-item";
      li.textContent = rec;
      elements.recommendationsList.appendChild(li);
    });
  }

  function loadHistory() {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveHistory(items) {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(items.slice(0, MAX_HISTORY)));
    } catch {
      return;
    }
  }

  function renderHistory() {
    const items = loadHistory();
    elements.historyList.replaceChildren();
    if (items.length === 0) {
      const empty = document.createElement("li");
      empty.className = "history-empty";
      empty.textContent = "No predictions recorded yet.";
      elements.historyList.appendChild(empty);
      return;
    }
    items.forEach((entry) => {
      const li = document.createElement("li");
      li.className = "history-item";

      const summary = document.createElement("span");
      summary.className = "history-item__summary";
      summary.textContent = entry.summary;

      const score = document.createElement("span");
      score.className = "history-item__score";
      score.textContent = `${entry.score.toFixed(1)}%`;
      score.style.color = colorForRisk(entry.riskLevel);

      li.append(summary, score);
      elements.historyList.appendChild(li);
    });
  }

  function addHistoryEntry(payload, result) {
    const items = loadHistory();
    items.unshift({
      summary: `${payload.Contract} · ${payload.tenure}mo · $${payload.MonthlyCharges.toFixed(0)}/mo`,
      score: result.prediction_score_percent,
      riskLevel: result.risk_level,
    });
    saveHistory(items);
    renderHistory();
  }

  function setLoading(isLoading) {
    elements.submitBtn.disabled = isLoading;
    elements.submitBtn.classList.toggle("is-loading", isLoading);
    elements.submitBtnText.textContent = isLoading ? "Scoring…" : "Predict Churn Risk";
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const payload = collectAndValidatePayload();
    if (!payload) return;

    hideAlert();
    setLoading(true);
    try {
      const response = await fetchWithTimeout(`${API_BASE}/api/predict`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json();
      if (!response.ok) {
        const message = data?.error?.message || `Request failed (${response.status}).`;
        showAlert("Prediction failed", message, response.status === 503 ? "warning" : "error");
        if (response.status === 503) {
          setApiStatus("degraded", `${API_CONFIG.targetLabel} · Model missing`);
        }
        return;
      }
      renderPrediction(data);
      addHistoryEntry(payload, data);
      setApiStatus("online", `${API_CONFIG.targetLabel} · ${data.model_name}`);
    } catch (err) {
      const isTimeout = err && err.name === "AbortError";
      const message = isTimeout
        ? `Request timed out waiting for ${API_CONFIG.displayUrl}. Render free tier may still be waking up—please retry.`
        : `Could not reach ${API_CONFIG.displayUrl}. Verify the FastAPI server is live and CORS allows this origin.`;
      showAlert("Network error", message, "error");
      setApiStatus("offline", `${API_CONFIG.targetLabel} offline`);
    } finally {
      setLoading(false);
    }
  }

  initTheme();
  syncFooterContext();
  syncServiceDependencies();
  renderHistory();
  checkHealth();

  elements.themeToggle.addEventListener("click", toggleTheme);
  elements.reloadModelBtn.addEventListener("click", reloadModel);
  elements.form.addEventListener("submit", handleSubmit);

  document.getElementById("PhoneService").addEventListener("change", syncServiceDependencies);
  document.getElementById("InternetService").addEventListener("change", syncServiceDependencies);

  document.querySelectorAll("[data-preset]").forEach((btn) => {
    btn.addEventListener("click", () => applyPreset(btn.dataset.preset));
  });

  elements.calcTotalBtn.addEventListener("click", () => {
    const tenure = Number(document.getElementById("tenure").value) || 0;
    const monthly = Number(document.getElementById("MonthlyCharges").value) || 0;
    document.getElementById("TotalCharges").value = (tenure * monthly).toFixed(2);
    clearValidationErrors();
  });

  elements.threshold.addEventListener("input", () => {
    const threshold = Number(elements.threshold.value);
    elements.thresholdValue.textContent = threshold.toFixed(2);
    if (lastResult) {
      updateVerdictForThreshold(lastResult.churn_probability, threshold);
    }
  });

  elements.resetFormBtn.addEventListener("click", () => {
    elements.form.reset();
    elements.thresholdValue.textContent = "0.50";
    clearValidationErrors();
    syncServiceDependencies();
  });

  elements.clearHistoryBtn.addEventListener("click", () => {
    localStorage.removeItem(HISTORY_KEY);
    renderHistory();
  });
})();
