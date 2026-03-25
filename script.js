const STORAGE_KEY = "solarDashboardInputsV3";
const THEME_KEY = "solarDashboardTheme";

const fields = {
  systemSize: document.getElementById("systemSize"),
  irradiation: document.getElementById("irradiation"),
  performanceRatio: document.getElementById("performanceRatio"),
  systemLosses: document.getElementById("systemLosses"),
  moduleDegradation: document.getElementById("moduleDegradation"),
  energyTariff: document.getElementById("energyTariff"),
  annualTariffIncrease: document.getElementById("annualTariffIncrease"),
  projectCost: document.getElementById("projectCost"),
  annualMaintenance: document.getElementById("annualMaintenance")
};

const elements = {
  monthlyGeneration: document.getElementById("monthlyGeneration"),
  monthlySavings: document.getElementById("monthlySavings"),
  annualSavings: document.getElementById("annualSavings"),
  paybackPeriod: document.getElementById("paybackPeriod"),
  fiveYearProfit: document.getElementById("fiveYearProfit"),
  realROI: document.getElementById("realROI"),
  summaryBox: document.getElementById("summaryBox"),
  validationMessage: document.getElementById("validationMessage"),
  baseScenarioValue: document.getElementById("baseScenarioValue"),
  optimisticScenarioValue: document.getElementById("optimisticScenarioValue")
};

const buttons = {
  calculate: document.getElementById("calculateBtn"),
  reset: document.getElementById("resetBtn"),
  sample: document.getElementById("sampleBtn"),
  themeToggle: document.getElementById("themeToggleBtn"),
  downloadPdf: document.getElementById("downloadPdfBtn")
};

let savingsChartInstance = null;

function formatCurrency(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2
  }).format(value);
}

function formatNumber(value, digits = 2) {
  return new Intl.NumberFormat("en-US", {
    maximumFractionDigits: digits
  }).format(value);
}

function getValues() {
  return {
    systemSize: Number(fields.systemSize.value),
    irradiation: Number(fields.irradiation.value),
    performanceRatio: Number(fields.performanceRatio.value) / 100,
    systemLosses: Number(fields.systemLosses.value) / 100,
    moduleDegradation: Number(fields.moduleDegradation.value) / 100,
    energyTariff: Number(fields.energyTariff.value),
    annualTariffIncrease: Number(fields.annualTariffIncrease.value) / 100,
    projectCost: Number(fields.projectCost.value),
    annualMaintenance: Number(fields.annualMaintenance.value)
  };
}

function validateValues(values) {
  const errors = [];

  if (values.systemSize <= 0) errors.push("System Size must be greater than zero.");
  if (values.irradiation <= 0) errors.push("Average Irradiation must be greater than zero.");
  if (values.performanceRatio <= 0 || values.performanceRatio > 1) {
    errors.push("Performance Ratio must be between 0 and 100.");
  }
  if (values.systemLosses < 0 || values.systemLosses >= 1) {
    errors.push("System Losses must be between 0 and 99.");
  }
  if (values.moduleDegradation < 0 || values.moduleDegradation >= 1) {
    errors.push("Annual Module Degradation must be between 0 and 99.");
  }
  if (values.energyTariff <= 0) errors.push("Energy Tariff must be greater than zero.");
  if (values.annualTariffIncrease < 0) {
    errors.push("Annual Tariff Increase cannot be negative.");
  }
  if (values.projectCost <= 0) errors.push("Initial Investment must be greater than zero.");
  if (values.annualMaintenance < 0) {
    errors.push("Annual Maintenance Cost cannot be negative.");
  }

  return errors;
}

function showValidationMessage(errors) {
  elements.validationMessage.classList.remove("hidden");
  elements.validationMessage.innerHTML = errors.join("<br>");
}

function hideValidationMessage() {
  elements.validationMessage.classList.add("hidden");
  elements.validationMessage.innerHTML = "";
}

function calculateBaseMonthlyGeneration(values) {
  const usablePerformance = values.performanceRatio * (1 - values.systemLosses);
  return values.systemSize * values.irradiation * usablePerformance * 30;
}

function generateProjection(values, baseMonthlyGeneration, years = 5) {
  const projection = [];
  let cumulativeNetSavings = 0;

  for (let year = 1; year <= years; year++) {
    const degradationFactor = Math.pow(1 - values.moduleDegradation, year - 1);
    const tariffFactor = Math.pow(1 + values.annualTariffIncrease, year - 1);

    const annualGeneration = baseMonthlyGeneration * 12 * degradationFactor;
    const grossAnnualSavings = annualGeneration * values.energyTariff * tariffFactor;
    const netAnnualSavings = grossAnnualSavings - values.annualMaintenance;

    cumulativeNetSavings += netAnnualSavings;

    projection.push({
      year: `Year ${year}`,
      annualGeneration,
      grossAnnualSavings,
      netAnnualSavings,
      cumulativeNetSavings
    });
  }

  return projection;
}

function calculatePayback(projectCost, projection) {
  let accumulated = 0;

  for (let index = 0; index < projection.length; index += 1) {
    const currentYearSavings = projection[index].netAnnualSavings;
    accumulated += currentYearSavings;

    if (accumulated >= projectCost) {
      const previousAccumulated = accumulated - currentYearSavings;
      const remaining = projectCost - previousAccumulated;
      const fraction = remaining / currentYearSavings;
      return index + fraction + 0;
    }
  }

  return null;
}

function buildOptimisticScenario(values) {
  return {
    ...values,
    performanceRatio: Math.min(values.performanceRatio + 0.03, 0.95),
    systemLosses: Math.max(values.systemLosses - 0.02, 0),
    annualTariffIncrease: values.annualTariffIncrease + 0.01
  };
}

function updateMetric(element, value) {
  element.style.opacity = "0.4";

  setTimeout(() => {
    element.textContent = value;
    element.style.opacity = "1";
  }, 120);
}

function updateSummary(results, values) {
  const paybackText =
    results.payback !== null
      ? `${formatNumber(results.payback)} years`
      : "longer than the 5-year analysis window";

  elements.summaryBox.innerHTML = `
    This solar project is expected to generate around
    <strong>${formatNumber(results.monthlyGeneration)} kWh</strong> per month based on the current assumptions.
    During the first year, the estimated net annual savings are
    <strong>${formatCurrency(results.firstYearNetSavings)}</strong> after maintenance costs.

    With an initial investment of <strong>${formatCurrency(values.projectCost)}</strong>,
    the estimated payback period is <strong>${paybackText}</strong>.
    Over five years, the system is projected to produce
    <strong>${formatCurrency(results.fiveYearProfit)}</strong> in net profit,
    which represents a <strong>${formatNumber(results.realROI)}%</strong> real ROI.

    The model includes <strong>${formatNumber(values.systemLosses * 100, 1)}%</strong> system losses,
    <strong>${formatNumber(values.moduleDegradation * 100, 1)}%</strong> annual module degradation,
    and a <strong>${formatNumber(values.annualTariffIncrease * 100, 1)}%</strong> annual increase in energy tariff.
  `;
}

function renderChart(projection, projectCost) {
  const canvas = document.getElementById("savingsChart");

  if (savingsChartInstance) {
    savingsChartInstance.destroy();
  }

  const computedStyle = getComputedStyle(document.body);
  const textColor = computedStyle.getPropertyValue("--text").trim();
  const borderColor = computedStyle.getPropertyValue("--accent").trim();

  savingsChartInstance = new Chart(canvas, {
    type: "line",
    data: {
      labels: projection.map((item) => item.year),
      datasets: [
        {
          label: "Cumulative Net Savings",
          data: projection.map((item) => item.cumulativeNetSavings),
          borderColor,
          backgroundColor: "rgba(245, 166, 35, 0.12)",
          fill: true,
          borderWidth: 3,
          pointRadius: 4,
          tension: 0.35
        },
        {
          label: "Initial Investment",
          data: projection.map(() => projectCost),
          borderColor: "rgba(148, 163, 184, 0.9)",
          borderDash: [8, 6],
          fill: false,
          borderWidth: 2,
          pointRadius: 0,
          tension: 0
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: {
            color: textColor
          }
        },
        tooltip: {
          callbacks: {
            label(context) {
              return `${context.dataset.label}: ${formatCurrency(context.parsed.y)}`;
            }
          }
        }
      },
      scales: {
        x: {
          ticks: {
            color: textColor
          },
          grid: {
            color: "rgba(148, 163, 184, 0.12)"
          }
        },
        y: {
          ticks: {
            color: textColor,
            callback(value) {
              return formatCurrency(value);
            }
          },
          grid: {
            color: "rgba(148, 163, 184, 0.12)"
          }
        }
      }
    }
  });
}

function calculateScenarioResult(values) {
  const monthlyGeneration = calculateBaseMonthlyGeneration(values);
  const monthlySavings = monthlyGeneration * values.energyTariff;
  const projection = generateProjection(values, monthlyGeneration, 5);
  const firstYearNetSavings = projection[0].netAnnualSavings;
  const fiveYearNetSavings = projection[projection.length - 1].cumulativeNetSavings;
  const fiveYearProfit = fiveYearNetSavings - values.projectCost;
  const realROI = (fiveYearProfit / values.projectCost) * 100;
  const payback = calculatePayback(values.projectCost, projection);

  return {
    monthlyGeneration,
    monthlySavings,
    firstYearNetSavings,
    fiveYearProfit,
    realROI,
    payback,
    projection
  };
}

function saveInputs() {
  const rawValues = {};

  Object.entries(fields).forEach(([key, field]) => {
    rawValues[key] = field.value;
  });

  localStorage.setItem(STORAGE_KEY, JSON.stringify(rawValues));
}

function restoreInputs() {
  const saved = localStorage.getItem(STORAGE_KEY);

  if (!saved) return;

  try {
    const parsed = JSON.parse(saved);

    Object.entries(fields).forEach(([key, field]) => {
      if (Object.prototype.hasOwnProperty.call(parsed, key)) {
        field.value = parsed[key];
      }
    });
  } catch (error) {
    console.error("Failed to restore saved inputs.", error);
  }
}

function applySavedTheme() {
  const savedTheme = localStorage.getItem(THEME_KEY);

  if (savedTheme === "light") {
    document.body.classList.add("light-theme");
  }
}

function toggleTheme() {
  document.body.classList.toggle("light-theme");
  const isLight = document.body.classList.contains("light-theme");
  localStorage.setItem(THEME_KEY, isLight ? "light" : "dark");

  if (savingsChartInstance) {
    runAnalysis();
  }
}

function runAnalysis() {
  const values = getValues();
  const errors = validateValues(values);

  if (errors.length > 0) {
    showValidationMessage(errors);
    return;
  }

  hideValidationMessage();
  saveInputs();

  const baseResults = calculateScenarioResult(values);
  const optimisticValues = buildOptimisticScenario(values);
  const optimisticResults = calculateScenarioResult(optimisticValues);

  updateMetric(
    elements.monthlyGeneration,
    `${formatNumber(baseResults.monthlyGeneration)} kWh`
  );
  updateMetric(
    elements.monthlySavings,
    formatCurrency(baseResults.monthlySavings)
  );
  updateMetric(
    elements.annualSavings,
    formatCurrency(baseResults.firstYearNetSavings)
  );
  updateMetric(
    elements.paybackPeriod,
    baseResults.payback !== null
      ? `${formatNumber(baseResults.payback)} years`
      : "Over 5 years"
  );
  updateMetric(
    elements.fiveYearProfit,
    formatCurrency(baseResults.fiveYearProfit)
  );
  updateMetric(
    elements.realROI,
    `${formatNumber(baseResults.realROI)}%`
  );

  updateMetric(
    elements.baseScenarioValue,
    formatCurrency(baseResults.fiveYearProfit)
  );
  updateMetric(
    elements.optimisticScenarioValue,
    formatCurrency(optimisticResults.fiveYearProfit)
  );

  updateSummary(baseResults, values);
  renderChart(baseResults.projection, values.projectCost);
}

function resetDashboard() {
  Object.values(fields).forEach((field) => {
    field.value = "";
  });

  localStorage.removeItem(STORAGE_KEY);
  hideValidationMessage();

  elements.monthlyGeneration.textContent = "0 kWh";
  elements.monthlySavings.textContent = "$0.00";
  elements.annualSavings.textContent = "$0.00";
  elements.paybackPeriod.textContent = "0 years";
  elements.fiveYearProfit.textContent = "$0.00";
  elements.realROI.textContent = "0%";
  elements.baseScenarioValue.textContent = "$0.00";
  elements.optimisticScenarioValue.textContent = "$0.00";

  elements.summaryBox.innerHTML =
    'Enter the project inputs and click <strong>Run Analysis</strong> to generate a full solar feasibility summary.';

  if (savingsChartInstance) {
    savingsChartInstance.destroy();
    savingsChartInstance = null;
  }
}

function loadSampleData() {
  fields.systemSize.value = "75";
  fields.irradiation.value = "5.4";
  fields.performanceRatio.value = "80";
  fields.systemLosses.value = "8";
  fields.moduleDegradation.value = "0.7";
  fields.energyTariff.value = "0.18";
  fields.annualTariffIncrease.value = "6";
  fields.projectCost.value = "42000";
  fields.annualMaintenance.value = "500";

  saveInputs();
}

async function exportPdfReport() {
  const target = document.querySelector(".main-content");
  const { jsPDF } = window.jspdf;

  try {
    const canvas = await html2canvas(target, {
      backgroundColor: null,
      scale: 2,
      useCORS: true
    });

    const imageData = canvas.toDataURL("image/png");
    const pdf = new jsPDF("p", "mm", "a4");

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();

    const imageWidth = pageWidth;
    const imageHeight = (canvas.height * imageWidth) / canvas.width;

    let position = 0;
    let remainingHeight = imageHeight;

    pdf.addImage(imageData, "PNG", 0, position, imageWidth, imageHeight);
    remainingHeight -= pageHeight;

    while (remainingHeight > 0) {
      position = remainingHeight - imageHeight;
      pdf.addPage();
      pdf.addImage(imageData, "PNG", 0, position, imageWidth, imageHeight);
      remainingHeight -= pageHeight;
    }

    pdf.save("solar-dashboard-report.pdf");
  } catch (error) {
    console.error("PDF export failed:", error);
    alert("PDF export failed. Please try again.");
  }
}

Object.values(fields).forEach((field) => {
  field.addEventListener("input", saveInputs);
});

buttons.calculate.addEventListener("click", runAnalysis);
buttons.reset.addEventListener("click", resetDashboard);
buttons.sample.addEventListener("click", loadSampleData);
buttons.themeToggle.addEventListener("click", toggleTheme);
buttons.downloadPdf.addEventListener("click", exportPdfReport);

applySavedTheme();
restoreInputs();