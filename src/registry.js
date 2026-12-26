function findHolder(holderId, holders = []) {
  if (holderId == null || String(holderId).trim() === "") {
    return null;
  }

  const normalizedId = String(holderId).toLowerCase();
  return holders.find((row) => String(row.id).toLowerCase() === normalizedId) || null;
}

class Registry {
  constructor(issuer = "admin") {
    this.issuer = issuer;
    this.pool = 0;
    this.holders = [];
  }

  getHolders() {
    return this.holders;
  }

  remaining(holderId) {
    const row = findHolder(holderId, this.holders);
    return row ? row.remaining : null;
  }

  addHolder(caller, holderId, allocation = 100, label = "", status = "eligible") {
    if (caller == null || caller !== this.issuer) {
      return { ok: false, error: "Only the issuer can add holders" };
    }
    if (holderId == null || String(holderId).trim() === "") {
      return { ok: false, error: "Holder id is required" };
    }
    if (!Number.isFinite(allocation) || allocation < 0) {
      return { ok: false, error: "Allocation must be a non-negative number" };
    }
    if (findHolder(holderId, this.holders)) {
      return { ok: false, error: "Holder already exists" };
    }

    const id = String(holderId).trim();
    this.holders.push({
      id,
      remaining: allocation,
      label: label || id,
      status: status || "eligible",
    });
    console.log("added " + id + " by " + caller);
    return true;
  }

  issue(amount) {
    if (!Number.isFinite(amount) || amount <= 0) {
      return { ok: false, error: "Issue amount must be greater than 0" };
    }

    this.pool += amount;
    return this.pool;
  }

  redeem(holderId, amount) {
    if (!Number.isFinite(amount) || amount <= 0) {
      return { ok: false, error: "Redeem amount must be greater than 0" };
    }

    const row = findHolder(holderId, this.holders);
    if (!row) {
      return { ok: false, error: "Holder not found" };
    }
    if (amount > row.remaining) {
      return { ok: false, error: "Redeem amount exceeds remaining allocation" };
    }
    if (amount > this.pool) {
      return { ok: false, error: "Redeem amount exceeds the issued pool" };
    }

    row.remaining -= amount;
    this.pool -= amount;
    return { ok: true, pool: this.pool, holder: row.id, remaining: row.remaining };
  }
}

module.exports = { Registry, findHolder };
