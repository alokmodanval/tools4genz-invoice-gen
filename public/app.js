(() => {
  "use strict";

  const itemsEditor = document.getElementById("itemsEditor");
  const addItemBtn = document.getElementById("addItemBtn");
  const printBtn = document.getElementById("printBtn");
  const invoiceSheet = document.getElementById("invoiceSheet");

  const fields = ["docType", "currency", "invNumber", "dueDate", "fromInfo", "toInfo", "taxPct", "discPct", "notesInput"];
  const els = Object.fromEntries(fields.map((id) => [id, document.getElementById(id)]));

  let items = [
    { desc: "UI/UX Design & Frontend Development", qty: 1, rate: 1200 },
    { desc: "Cloudflare Workers Deployment & SEO", qty: 1, rate: 400 },
  ];

  const escapeHtml = (s) =>
    String(s).replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));

  const fmt = (cur, n) =>
    cur + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  function renderItemsEditor() {
    itemsEditor.innerHTML = "";
    items.forEach((item, idx) => {
      const row = document.createElement("div");
      row.className = "item-row";

      const desc = document.createElement("input");
      desc.className = "input";
      desc.type = "text";
      desc.value = item.desc;
      desc.placeholder = "Description";
      desc.addEventListener("input", () => { items[idx].desc = desc.value; renderSheet(); });

      const qty = document.createElement("input");
      qty.className = "input";
      qty.type = "number";
      qty.min = "1";
      qty.value = String(item.qty);
      qty.addEventListener("input", () => { items[idx].qty = Math.max(0, parseFloat(qty.value) || 0); renderSheet(); });

      const rate = document.createElement("input");
      rate.className = "input";
      rate.type = "number";
      rate.min = "0";
      rate.value = String(item.rate);
      rate.addEventListener("input", () => { items[idx].rate = Math.max(0, parseFloat(rate.value) || 0); renderSheet(); });

      const del = document.createElement("button");
      del.type = "button";
      del.className = "btn btn-sm";
      del.textContent = "×";
      del.disabled = items.length <= 1;
      del.addEventListener("click", () => {
        if (items.length <= 1) return;
        items.splice(idx, 1);
        renderItemsEditor();
        renderSheet();
      });

      row.append(desc, qty, rate, del);
      itemsEditor.appendChild(row);
    });
  }

  function renderSheet() {
    const cur = els.currency.value;
    const subtotal = items.reduce((s, i) => s + i.qty * i.rate, 0);
    const discPct = Math.min(90, Math.max(0, parseFloat(els.discPct.value) || 0));
    const taxPct = Math.min(50, Math.max(0, parseFloat(els.taxPct.value) || 0));
    const discAmt = subtotal * (discPct / 100);
    const taxable = Math.max(0, subtotal - discAmt);
    const taxAmt = taxable * (taxPct / 100);
    const total = taxable + taxAmt;

    invoiceSheet.innerHTML = `
      <div class="sheet-top">
        <div>
          <div class="sheet-type">${escapeHtml(els.docType.value)}</div>
          <div style="font-size:12.5px;color:#64748b;font-family:var(--font-mono);margin-top:4px;">${escapeHtml(els.invNumber.value)}</div>
        </div>
        <div style="text-align:right;font-size:12.5px;color:#475569;">
          <div><strong>Issue Date:</strong> ${escapeHtml(new Date().toLocaleDateString("en-US"))}</div>
          <div><strong>Due Date:</strong> ${escapeHtml(els.dueDate.value)}</div>
        </div>
      </div>

      <div class="sheet-parties">
        <div>
          <div style="font-size:11px;text-transform:uppercase;color:#64748b;font-weight:700;margin-bottom:4px;">From</div>
          <div style="white-space:pre-line;">${escapeHtml(els.fromInfo.value)}</div>
        </div>
        <div>
          <div style="font-size:11px;text-transform:uppercase;color:#64748b;font-weight:700;margin-bottom:4px;">Bill To</div>
          <div style="white-space:pre-line;">${escapeHtml(els.toInfo.value)}</div>
        </div>
      </div>

      <div style="overflow-x:auto;margin-bottom:18px;">
      <table class="sheet-table" style="margin-bottom:0;">
        <thead>
          <tr><th>Description</th><th>Qty</th><th>Rate</th><th style="text-align:right;">Amount</th></tr>
        </thead>
        <tbody>
          ${items
            .map(
              (i) => `<tr>
            <td>${escapeHtml(i.desc)}</td>
            <td style="font-family:var(--font-mono);">${i.qty}</td>
            <td style="font-family:var(--font-mono);">${fmt(cur, i.rate)}</td>
            <td style="text-align:right;font-family:var(--font-mono);">${fmt(cur, i.qty * i.rate)}</td>
          </tr>`
            )
            .join("")}
        </tbody>
      </table>
      </div>

      <div class="sheet-totals">
        <div class="total-line"><span>Subtotal</span><span>${fmt(cur, subtotal)}</span></div>
        ${discPct > 0 ? `<div class="total-line"><span>Discount (${discPct}%)</span><span>-${fmt(cur, discAmt)}</span></div>` : ""}
        <div class="total-line"><span>Tax (${taxPct}%)</span><span>${fmt(cur, taxAmt)}</span></div>
        <div class="total-line total-grand"><span>Total Due</span><span>${fmt(cur, total)}</span></div>
      </div>

      <div style="margin-top:24px;padding-top:14px;border-top:1px solid var(--border);font-size:12.5px;color:#64748b;">
        ${escapeHtml(els.notesInput.value)}
      </div>
    `;
  }

  addItemBtn.addEventListener("click", () => {
    items.push({ desc: "Consulting Service", qty: 1, rate: 250 });
    renderItemsEditor();
    renderSheet();
  });

  printBtn.addEventListener("click", () => window.print());
  fields.forEach((id) => els[id].addEventListener("input", renderSheet));

  const qp = new URLSearchParams(window.location.search);
  if (qp.get("type") && els.docType) els.docType.value = qp.get("type");
  if (qp.get("currency") && els.currency) els.currency.value = qp.get("currency");
  if (qp.get("tax") !== null && els.taxPct && !isNaN(Number(qp.get("tax")))) els.taxPct.value = qp.get("tax");

  renderItemsEditor();
  renderSheet();
})();
