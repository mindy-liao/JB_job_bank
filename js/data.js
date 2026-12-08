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

/* 搜尋下拉選單選項 */
const searchOptions = {
  location: ["全部地區", "台北市", "新北市", "桃園市", "新竹市", "新竹縣", "苗栗縣", "台中市", "台南市"],
  time: ["全部時段", "日班", "中班", "晚班"]
};
