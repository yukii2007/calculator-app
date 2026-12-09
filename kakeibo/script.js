(() => {
  const KEY = "million-savings-journal-v1";
  const GOAL = 10000000;
  const expenseCategories = ["食費","日用品","住居費","水道光熱費","通信費","交通費","美容・衣服","医療・健康","交際費","趣味・娯楽","旅行","教育","その他"];
  const incomeCategories = ["給与","賞与","副業","臨時収入","その他"];
  const $ = (id) => document.getElementById(id);
  const yen = (n) => new Intl.NumberFormat("ja-JP", {style:"currency",currency:"JPY",maximumFractionDigits:0}).format(Math.round(Number(n)||0));
  const localDate = () => { const d = new Date(); return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-"); };
  const localMonth = () => localDate().slice(0,7);
  let state = {transactions:[], openingSavings:0, monthlyBudget:0};
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "null");
    if (saved && Array.isArray(saved.transactions)) state = {...state,...saved};
  } catch (e) { console.warn("保存データを読み込めませんでした", e); }
  if (!Array.isArray(state.transactions)) state.transactions = [];
  state.openingSavings = Math.max(0, Number(state.openingSavings)||0);
  state.monthlyBudget = Math.max(0, Number(state.monthlyBudget)||0);

  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify(state)); $("formHint").textContent = "この端末のブラウザに保存しました。"; }
    catch (e) { $("formHint").textContent = "保存できませんでした。ブラウザの空き容量をご確認ください。"; }
  };
  const monthOf = (date) => String(date || "").slice(0,7);
  const sum = (items, type) => items.filter(x=>x.type===type).reduce((a,x)=>a+(Number(x.amount)||0),0);
  const monthRecords = (month) => state.transactions.filter(x=>monthOf(x.date)===month);
  const currentBalance = () => state.openingSavings + state.transactions.reduce((a,x)=>a+(x.type==="income"?1:-1)*(Number(x.amount)||0),0);

  function populateCategories(type) {
    const list = type === "income" ? incomeCategories : expenseCategories;
    $("category").replaceChildren(...list.map(name => { const o=document.createElement("option"); o.value=name; o.textContent=name; return o; }));
  }
  function render() {
    const month = $("monthFilter").value || localMonth();
    const records = monthRecords(month);
    const income = sum(records,"income"), expense = sum(records,"expense"), balance = income-expense;
    const savings = currentBalance(), safeSavings = Math.max(0,savings), percent = Math.max(0,Math.min(100,safeSavings/GOAL*100));
    $("currentSavings").textContent = yen(savings);
    $("goalPercent").textContent = percent.toFixed(1)+"%";
    $("goalProgress").style.width = percent+"%";
    $("remaining").textContent = savings>=GOAL ? "目標達成！" : "あと "+yen(GOAL-savings);
    $("monthIncome").textContent = yen(income);
    $("monthExpense").textContent = yen(expense);
    $("monthBalance").textContent = yen(balance);
    $("monthBalance").style.color = balance<0 ? "var(--red)" : "var(--green)";
    $("openingSavings").value = state.openingSavings || "";
    $("monthlyBudget").value = state.monthlyBudget || "";
    if (state.monthlyBudget>0) {
      const remaining = state.monthlyBudget-expense;
      $("budgetRemaining").textContent = yen(remaining);
      $("budgetRemaining").style.color = remaining<0 ? "var(--red)" : "var(--green-dark)";
      $("budgetProgress").style.width = Math.min(100,expense/state.monthlyBudget*100)+"%";
      $("budgetCaption").textContent = "予算 "+yen(state.monthlyBudget)+" ／ 支出 "+yen(expense);
    } else {
      $("budgetRemaining").textContent = "未設定";
      $("budgetProgress").style.width = "0%";
      $("budgetCaption").textContent = "支出予算を設定すると、残り金額を確認できます。";
    }
    renderTransactions(records);
    renderChart();
  }
  function renderTransactions(records) {
    const body = $("transactionRows");
    body.replaceChildren();
    const sorted = [...records].sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id);
    if (!sorted.length) {
      const tr=document.createElement("tr"), td=document.createElement("td");
      td.colSpan=5; td.className="empty-state"; td.textContent="この月の記録はありません。入出金を登録してみましょう。";
      tr.append(td); body.append(tr); return;
    }
    sorted.forEach(item => {
      const tr=document.createElement("tr");
      const date=document.createElement("td"); date.textContent=item.date.replaceAll("-","/"); tr.append(date);
      const memo=document.createElement("td"); memo.textContent=item.memo || item.category; tr.append(memo);
      const cat=document.createElement("td"); const pill=document.createElement("span"); pill.className="type-pill"; pill.textContent=item.category; cat.append(pill); tr.append(cat);
      const amount=document.createElement("td"); amount.className="align-right "+(item.type==="income"?"amount-income":"amount-expense"); amount.textContent=(item.type==="income"?"+":"−")+yen(item.amount); tr.append(amount);
      const action=document.createElement("td"); const del=document.createElement("button"); del.className="delete-btn"; del.type="button"; del.textContent="×"; del.setAttribute("aria-label","この記録を削除");
      del.addEventListener("click",()=>{ if(confirm("この記録を削除しますか？")) { state.transactions=state.transactions.filter(x=>x.id!==item.id); save(); render(); } });
      action.append(del); tr.append(action); body.append(tr);
    });
  }
  function renderChart() {
    const holder=$("monthlyChart"); holder.replaceChildren();
    const now = new Date(); const months=[];
    for(let i=5;i>=0;i--){ const d=new Date(now.getFullYear(),now.getMonth()-i,1); months.push(d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")); }
    const values=months.map(m=>{const r=monthRecords(m);return sum(r,"income")-sum(r,"expense");});
    const max=Math.max(1,...values.map(Math.abs));
    months.forEach((m,i)=>{
      const col=document.createElement("div"); col.className="chart-col";
      const value=document.createElement("span"); value.className="chart-value"; value.textContent=values[i]===0?"—":(values[i]>0?"+":"−")+yen(Math.abs(values[i])).replace("￥","¥");
      const area=document.createElement("div"); area.className="bar-area";
      const bar=document.createElement("div"); bar.className="bar"+(values[i]<0?" negative":""); bar.style.height=(values[i]===0?3:Math.max(5,Math.abs(values[i])/max*84))+"px"; area.append(bar);
      const label=document.createElement("span"); label.className="chart-month"; label.textContent=Number(m.slice(5))+"月";
      col.append(value,area,label); holder.append(col);
    });
  }

  $("date").value=localDate();
  $("monthFilter").value=localMonth();
  populateCategories("expense");
  document.querySelectorAll('input[name="type"]').forEach(el=>el.addEventListener("change",()=>populateCategories(el.value)));
  $("entryForm").addEventListener("submit",e=>{
    e.preventDefault();
    const data=new FormData(e.currentTarget), amount=Number(data.get("amount"));
    if(!Number.isFinite(amount)||amount<=0){$("formHint").textContent="金額は1円以上で入力してください。";return;}
    state.transactions.push({id:Date.now()+Math.floor(Math.random()*1000),type:data.get("type"),date:data.get("date"),amount:Math.round(amount),category:data.get("category"),memo:String(data.get("memo")||"").trim()});
    save(); e.currentTarget.reset(); $("date").value=localDate(); $("monthFilter").value=monthOf(data.get("date")); populateCategories("expense"); render();
  });
  $("saveSettings").addEventListener("click",()=>{
    state.openingSavings=Math.max(0,Math.round(Number($("openingSavings").value)||0));
    state.monthlyBudget=Math.max(0,Math.round(Number($("monthlyBudget").value)||0));
    save(); render();
  });
  $("monthFilter").addEventListener("change",render);
  $("exportBtn").addEventListener("click",()=>{
    const rows=[["日付","種類","費目","金額","メモ"],...state.transactions.map(x=>[x.date,x.type==="income"?"収入":"支出",x.category,x.amount,x.memo||""])];
    const csv="\uFEFF"+rows.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(",")).join("\r\n");
    const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));
    const a=document.createElement("a");a.href=url;a.download="家計簿_"+localDate()+".csv";a.click();URL.revokeObjectURL(url);
  });
  render();
})();