/* 搜尋選項（首頁、找工作頁共用）：讀取 data/options.json
   - searchOptions：地區、時段下拉選單與熱門關鍵字（js/dropdown.js、js/main.js、js/jobs.js 使用）
   - searchOptionsReady：讀完 JSON 後完成的 Promise，用到選項的程式要先等它
   - 讀不到 JSON（例如直接用 file:// 開啟）時，使用下面的備用選項 */
const searchOptions = {
  location: ["全部地區", "桃園市", "台北市", "新北市", "新竹市", "新竹縣", "苗栗縣", "台中市", "台南市", "嘉義縣", "高雄市", "基隆市"],
  time: ["全部時段", "日班", "中班", "夜班"],
  hotKeywords: []
};

window.searchOptionsReady = fetch("data/options.json")
  .then(res => {
    if (!res.ok) throw new Error(res.status);
    return res.json();
  })
  .then(data => {
    ["location", "time", "hotKeywords"].forEach(k => {
      if (Array.isArray(data[k]) && data[k].length) searchOptions[k] = data[k];
    });
  })
  .catch(err => console.warn("無法讀取 data/options.json，改用備用選項（請用本機伺服器開啟）", err));
