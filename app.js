const STORAGE_KEY = "khanomThaiSavedIngredients";

const ingredientRows = document.querySelector("#ingredientRows");
const otherCostRows = document.querySelector("#otherCostRows");
const savedIngredientsList = document.querySelector("#savedIngredients");

const moneyFormatter = new Intl.NumberFormat("th-TH", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const defaultIngredients = [
  { name: "กะทิ", unit: "มล.", purchasePrice: 70, purchaseQty: 1000 },
  { name: "น้ำตาล", unit: "กรัม", purchasePrice: 28, purchaseQty: 1000 },
  { name: "แป้งข้าวเจ้า", unit: "กรัม", purchasePrice: 38, purchaseQty: 1000 },
];

const defaultOtherCosts = [
  { name: "กล่องใส่ขนม", amount: 0 },
  { name: "ถุง", amount: 0 },
  { name: "สติ๊กเกอร์", amount: 0 },
];

function numberValue(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

function money(value) {
  return `${moneyFormatter.format(value || 0)} บาท`;
}

function getSavedIngredients() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch {
    return {};
  }
}

function setSavedIngredients(saved) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
  renderSavedIngredientOptions();
}

function normalizeName(name) {
  return name.trim().toLowerCase();
}

function rememberIngredient(row) {
  const name = row.querySelector("[data-field='name']").value.trim();
  const unit = row.querySelector("[data-field='unit']").value.trim();
  const purchasePrice = numberValue(row.querySelector("[data-field='purchasePrice']").value);
  const purchaseQty = numberValue(row.querySelector("[data-field='purchaseQty']").value);

  if (!name || !purchasePrice || !purchaseQty) return;

  const saved = getSavedIngredients();
  saved[normalizeName(name)] = { name, unit, purchasePrice, purchaseQty };
  setSavedIngredients(saved);
}

function renderSavedIngredientOptions() {
  const saved = Object.values(getSavedIngredients());
  savedIngredientsList.innerHTML = saved
    .map((item) => `<option value="${escapeHtml(item.name)}"></option>`)
    .join("");
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function fillSavedIngredient(row) {
  const nameInput = row.querySelector("[data-field='name']");
  const saved = getSavedIngredients()[normalizeName(nameInput.value)];
  if (!saved) return;

  row.querySelector("[data-field='unit']").value = saved.unit || "";
  row.querySelector("[data-field='purchasePrice']").value = saved.purchasePrice || "";
  row.querySelector("[data-field='purchaseQty']").value = saved.purchaseQty || "";
  calculate();
}

function ingredientTemplate(data = {}) {
  const row = document.createElement("tr");
  row.innerHTML = `
    <td>
      <input data-field="name" list="savedIngredients" placeholder="กะทิ" value="${escapeHtml(data.name || "")}" aria-label="ชื่อวัตถุดิบ" />
    </td>
    <td>
      <input data-field="usedQty" type="number" min="0" step="0.01" placeholder="เช่น 250" value="${data.usedQty || ""}" aria-label="ปริมาณที่ใช้" />
    </td>
    <td>
      <input data-field="unit" placeholder="กรัม" value="${escapeHtml(data.unit || "")}" aria-label="หน่วย" />
    </td>
    <td>
      <input data-field="purchasePrice" type="number" min="0" step="0.01" placeholder="เช่น 35" value="${data.purchasePrice || ""}" aria-label="ราคาซื้อ" />
    </td>
    <td>
      <input data-field="purchaseQty" type="number" min="0" step="0.01" placeholder="เช่น 1000" value="${data.purchaseQty || ""}" aria-label="ปริมาณที่ซื้อมา" />
    </td>
    <td><span class="row-total">0.00 บาท</span></td>
    <td><button class="icon-button" type="button" aria-label="ลบวัตถุดิบ">×</button></td>
  `;

  row.addEventListener("input", (event) => {
    if (event.target.dataset.field === "name") fillSavedIngredient(row);
    calculate();
  });
  row.addEventListener("change", () => rememberIngredient(row));
  row.querySelector("button").addEventListener("click", () => {
    row.remove();
    calculate();
  });

  return row;
}

function otherCostTemplate(data = {}) {
  const row = document.createElement("tr");
  row.innerHTML = `
    <td>
      <input data-field="otherName" placeholder="กล่องใส่ขนม" value="${escapeHtml(data.name || "")}" aria-label="ชื่อต้นทุนอื่น" />
    </td>
    <td>
      <input data-field="otherAmount" type="number" min="0" step="0.01" placeholder="เช่น 25" value="${data.amount || ""}" aria-label="จำนวนเงิน" />
    </td>
    <td><button class="icon-button" type="button" aria-label="ลบต้นทุนอื่น">×</button></td>
  `;

  row.addEventListener("input", calculate);
  row.querySelector("button").addEventListener("click", () => {
    row.remove();
    calculate();
  });

  return row;
}

function addIngredient(data) {
  ingredientRows.appendChild(ingredientTemplate(data));
  calculate();
}

function addOtherCost(data) {
  otherCostRows.appendChild(otherCostTemplate(data));
  calculate();
}

function calculate() {
  let ingredientTotal = 0;
  ingredientRows.querySelectorAll("tr").forEach((row) => {
    const usedQty = numberValue(row.querySelector("[data-field='usedQty']").value);
    const purchasePrice = numberValue(row.querySelector("[data-field='purchasePrice']").value);
    const purchaseQty = numberValue(row.querySelector("[data-field='purchaseQty']").value);
    const cost = purchaseQty ? (purchasePrice / purchaseQty) * usedQty : 0;
    row.querySelector(".row-total").textContent = money(cost);
    ingredientTotal += cost;
  });

  let otherTotal = 0;
  otherCostRows.querySelectorAll("[data-field='otherAmount']").forEach((input) => {
    otherTotal += numberValue(input.value);
  });

  const yieldCount = numberValue(document.querySelector("#yieldCount").value);
  const profitPercent = numberValue(document.querySelector("#profitPercent").value);
  const piecesPerBox = numberValue(document.querySelector("#piecesPerBox").value);

  const grandTotal = ingredientTotal + otherTotal;
  const costPerPiece = yieldCount ? grandTotal / yieldCount : 0;
  const salePerPiece = costPerPiece * (1 + profitPercent / 100);
  const costPerBox = costPerPiece * piecesPerBox;
  const salePerBox = salePerPiece * piecesPerBox;

  document.querySelector("#ingredientTotal").textContent = money(ingredientTotal);
  document.querySelector("#otherTotal").textContent = money(otherTotal);
  document.querySelector("#grandTotal").textContent = money(grandTotal);
  document.querySelector("#costPerPiece").textContent = money(costPerPiece);
  document.querySelector("#salePerPiece").textContent = money(salePerPiece);
  document.querySelector("#costPerBox").textContent = money(costPerBox);
  document.querySelector("#salePerBox").textContent = money(salePerBox);
  updateHint(grandTotal, yieldCount, profitPercent, salePerPiece);
}

function updateHint(grandTotal, yieldCount, profitPercent, salePerPiece) {
  const hint = document.querySelector("#pricingHint");
  if (!grandTotal) {
    hint.textContent = "เริ่มจากกรอกราคาวัตถุดิบและต้นทุนอื่น ๆ เพื่อดูต้นทุนรวม";
    return;
  }
  if (!yieldCount) {
    hint.textContent = "ใส่จำนวนชิ้นที่ทำได้จากสูตรนี้ เพื่อคำนวณต้นทุนต่อชิ้น";
    return;
  }
  if (!profitPercent) {
    hint.textContent = "ใส่เปอร์เซ็นต์กำไรที่ต้องการ เช่น 30, 50 หรือ 100";
    return;
  }
  hint.textContent = `ถ้าต้องการกำไร ${profitPercent}% ควรขายประมาณ ${money(salePerPiece)} ต่อชิ้น หรือปัดเป็นราคาที่ลูกค้าจ่ายง่าย`;
}

function clearCurrentCalculation() {
  ingredientRows.innerHTML = "";
  otherCostRows.innerHTML = "";
  document.querySelector("#yieldCount").value = "";
  document.querySelector("#profitPercent").value = "";
  document.querySelector("#piecesPerBox").value = "";
  defaultIngredients.forEach(addIngredient);
  defaultOtherCosts.forEach(addOtherCost);
  calculate();
}

function clearSavedPrices() {
  const confirmed = window.confirm(
    "ต้องการล้างราคาวัตถุดิบที่จำไว้ในเครื่องนี้ทั้งหมดใช่ไหม"
  );
  if (!confirmed) return;
  localStorage.removeItem(STORAGE_KEY);
  renderSavedIngredientOptions();
}

document.querySelector("#addIngredient").addEventListener("click", () => addIngredient());
document.querySelector("#addOtherCost").addEventListener("click", () => addOtherCost());
document.querySelector("#clearCurrent").addEventListener("click", clearCurrentCalculation);
document.querySelector("#clearSavedPrices").addEventListener("click", clearSavedPrices);
document.querySelectorAll("#yieldCount, #profitPercent, #piecesPerBox").forEach((input) => {
  input.addEventListener("input", calculate);
});

renderSavedIngredientOptions();
clearCurrentCalculation();
