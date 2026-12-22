/* 職缺假資料（之後可改接 API） */
const featuredJobs = Array.from({ length: 8 }, () => ({
  image: "assets/images/card/job-card.png",
  title: "新北八里220/H💰食品大廠理貨｜免經驗｜可日/週領｜短期到年前",
  price: "時薪200~250元"
}));

const hotJobs = Array.from({ length: 6 }, () => ({
  title: "大園🍤長/臨派🍤時薪200~315元🉑日領",
  shifts: ["日班", "午班", "晚班"],
  salary: "時薪 200-315 元",
  city: "桃園市"
}));

/* 首頁 banner 備用資料：只在讀不到 data/banners.json（例如直接用 file:// 開啟）時使用。
   正式內容請改 data/banners.json，這裡只放長期不變的下載 APP 圖與宣導橫幅 */
const fallbackBanners = {
  carousel: [
    {
      id: "app-download",
      image: "assets/images/banner/639031ea630b9de8657ab37d474cc8d8175372a922302b1f97656210785f0082.jpg",
      alt: "傑報人力銀行 APP：手機就能查詢職缺、我要報班",
      link: "https://hr.jbjob.com.tw/jobapp1",
      newTab: true,
      focus: "70% 50%"
    }
  ],
  notice: {
    desktop: "assets/images/banner/banner-desktop.png",
    tablet: "assets/images/banner/banner-tablet.png",
    mobile: "assets/images/banner/banner-mobile.png",
    alt: "不會要求繳聘任合約、支付保證金、交證件資料"
  }
};

/* 搜尋下拉選單選項：已移到 js/options.js（data/options.json） */
