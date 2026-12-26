const ISSUER = "ops";

const issuerInput = document.getElementById("issuer");
const holderIdInput = document.getElementById("holder-id");
const labelInput = document.getElementById("label");
const allocationInput = document.getElementById("allocation");
const statusInput = document.getElementById("status");
const poolLine = document.getElementById("pool");
const issueAmountInput = document.getElementById("issue-amount");
const redeemAmountInput = document.getElementById("redeem-amount");
const lookupIdInput = document.getElementById("lookup-id");
const lookupResult = document.getElementById("lookup-result");
const message = document.getElementById("message");
const rowsEl = document.getElementById("rows");

let statusFilter = "all";
let rows = [];

async function api(action, payload) {
  const response = await fetch("/api", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(Object.assign({ action: action }, payload || {})),
  });
  if (!response.ok) {
    throw new Error("Request failed (" + response.status + ")");
  }
  return response.json();
}

function showMessage(text, isError = false) {
  message.textContent = text;
  message.className = isError ? "error" : "";
}

async function refresh() {
  const [pool, holderRows] = await Promise.all([api("pool"), api("list")]);
  poolLine.textContent = String(pool);
  rows = holderRows;
  render();
}

function render() {
  const visible = statusFilter === "all"
    ? rows
    : rows.filter((holder) => holder.status === statusFilter);

  rowsEl.replaceChildren();
  visible.forEach((holder) => {
    const item = document.createElement("li");
    const label = document.createElement("b");
    label.textContent = holder.label;
    item.append(label, document.createTextNode(" " + holder.id + " remaining=" + holder.remaining));
    item.addEventListener("click", function () {
      onRedeem(holder.id);
    });
    rowsEl.appendChild(item);
  });

  document.querySelectorAll(".filters button").forEach((button) => {
    button.className = button.getAttribute("data-filter") === statusFilter ? "on" : "";
  });
}

async function addHolder() {
  try {
    const result = await api("add", {
      caller: ISSUER,
      holder: holderIdInput.value,
      allocation: allocationInput.value === "" ? 100 : Number(allocationInput.value),
      label: labelInput.value,
      status: statusInput.value,
    });
    if (result !== true && !result.ok) {
      showMessage(result.error, true);
      return;
    }
    showMessage("Holder added.");
    await refresh();
  } catch (error) {
    showMessage(error.message, true);
  }
}

async function issue() {
  try {
    const result = await api("issue", { amount: issueAmountInput.value });
    if (result && typeof result === "object" && result.ok === false) {
      showMessage(result.error, true);
      return;
    }
    showMessage("Issued pool updated.");
    await refresh();
  } catch (error) {
    showMessage(error.message, true);
  }
}

async function onRedeem(id) {
  try {
    const result = await api("redeem", { holder: id, amount: Number(redeemAmountInput.value) });
    if (!result.ok) {
      showMessage(result.error, true);
      return;
    }
    showMessage("Redeemed " + redeemAmountInput.value + " for " + result.holder + ".");
    await refresh();
  } catch (error) {
    showMessage(error.message, true);
  }
}

async function lookup() {
  try {
    const value = await api("remaining", { holder: lookupIdInput.value });
    lookupResult.textContent = value == null
      ? "Holder not found"
      : "remaining=" + value;
  } catch (error) {
    lookupResult.textContent = error.message;
  }
}

issuerInput.value = ISSUER;

document.getElementById("add").addEventListener("click", addHolder);
document.getElementById("issue").addEventListener("click", issue);
document.getElementById("lookup").addEventListener("click", lookup);
document.querySelectorAll(".filters button").forEach((button) => {
  button.addEventListener("click", function () {
    statusFilter = button.getAttribute("data-filter");
    render();
  });
});

refresh().catch((error) => showMessage(error.message, true));
