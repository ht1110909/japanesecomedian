async function search() {
  const q = document.getElementById("q").value.trim();
  const status = document.getElementById("status");
  const out = document.getElementById("results");

  if (!q) return;

  status.textContent = "Loading...";
  out.innerHTML = "";

  try {
    const res = await fetch(`/api/search?name=${encodeURIComponent(q)}`);
    const data = await res.json();

    status.textContent = `Found ${data.count} results`;

    data.results.forEach(item => {
        const div = document.createElement("div");
        div.className = "event";
        const fcfs_saleStart = item.fcfs_sales_start_datetime
            ? new Date(item.fcfs_sales_start_datetime).toLocaleString("ja-JP")
            : "None";
        const reserve_saleStart = item.reserve_sales_start_datetime
            ? new Date(item.reserve_sales_start_datetime).toLocaleString("ja-JP")
            : "None";

        const saleClass = isOver(item.reserve_sales_status) ? "saleover" : "sale";

        let reserveHtml = "";

        if (item.reserve_sales_start_datetime) {
        reserveHtml = `
            <div class="${saleClass}">🎫 先行発売開始: ${escapeHtml(reserve_saleStart)}
                <a target="_blank" rel="noopener noreferrer" href = ${item.reserve_sales_url}>購入する</a>
            </div>
        `;
        }

      div.innerHTML = `
        <div><b>${escapeHtml(item.name ?? "")}</b></div>
        <div>📅 ${item.date ?? ""}</div>
        <div> ${escapeHtml(item.start_time ?? "")}</div>
        <div>📍 ${escapeHtml(item.venue ?? "")}</div>
        <div>🎫 一般発売開始: ${escapeHtml(fcfs_saleStart)}
            <a target="_blank" rel="noopener noreferrer" href = ${item.fcfs_sales_url}>購入する</a>
        </div>
        ${reserveHtml}
      `;

      out.appendChild(div);
    });

  } catch (e) {
    status.textContent = "Error loading data";
  }

  function escapeHtml(s) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
  }

    function isOver(status){
        return status === "抽選受付終了";
    }
}

// auto search on load
search();
