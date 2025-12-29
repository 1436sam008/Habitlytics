Chart.defaults.animation = false;

/* ================= DATE HELPERS ================= */
function getMonday(d) {
  const x = new Date(d);
  const day = x.getDay() || 7;
  if (day !== 1) x.setDate(x.getDate() - (day - 1));
  return x;
}
function fmt(d) {
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
}

let currentWeek = getMonday(new Date());
function weekKey(d = currentWeek) {
  return d.toISOString().slice(0, 10);
}

/* ================= STORAGE ================= */
let data = JSON.parse(localStorage.getItem("lifeSupremeStable")) || {
  weeks: {}
};

function ensureWeek(key = weekKey()) {
  if (!data.weeks[key]) {
    data.weeks[key] = {
      // 🔴 APPLY GLOBAL TEMPLATE HERE
      slots: data.slotTemplate
        ? data.slotTemplate.map(s => JSON.parse(JSON.stringify(s)))
        : [],
      notes: Array(7).fill(""),
      todos: [],
      focus: "",
      mobile: Array(7).fill("")
    };
  }
}

function save() {
  localStorage.setItem("lifeSupremeStable", JSON.stringify(data));
}

/* ================= DOM ================= */

const tableHead = document.getElementById("tableHead");
const tableBody = document.getElementById("tableBody");
const notes = document.getElementById("notes");
const todoList = document.getElementById("todoList");
const weeklyFocus = document.getElementById("weeklyFocus");
const mobileInputs = document.getElementById("mobileInputs");
const mobileCompare = document.getElementById("mobileCompare");
const weekLabel = document.getElementById("weekLabel");

const weekChartEl = document.getElementById("weekChart");
const monthChartEl = document.getElementById("monthChart");

weekChartEl.width = 160;
weekChartEl.height = 90;
monthChartEl.width = 160;
monthChartEl.height = 90;

let weekChart = null;
let monthChart = null;

/* ================= NAV ================= */
/* ================= NAV ================= */
prevWeek.onclick = () => {
  currentWeek.setDate(currentWeek.getDate() - 7);
  render();
  document.dispatchEvent(new Event("weekChanged"));
};

nextWeek.onclick = () => {
  currentWeek.setDate(currentWeek.getDate() + 7);
  render();
  document.dispatchEvent(new Event("weekChanged"));
};


/* ================= SLOT ACTIONS ================= */
addSlot.onclick = () => {
  ensureWeek();
  data.weeks[weekKey()].slots.push({
    time: "Time",
    activity: "Activity",
    days: [0,0,0,0,0,0,0]
  });
  save();
  render();
};

/* 🔁 ADD SLOT TO ALL WEEKS */
/* 🔁 ADD SLOT TO ALL WEEKS (MODAL) */
const slotModal = document.getElementById("slotModal");
const slotTimeInput = document.getElementById("slotTimeInput");
const slotActivityInput = document.getElementById("slotActivityInput");
const slotSave = document.getElementById("slotSave");
const slotCancel = document.getElementById("slotCancel");

addSlotAll.onclick = () => {
  slotTimeInput.value = "";
  slotActivityInput.value = "";
  slotModal.classList.remove("hidden");
};

slotCancel.onclick = () => {
  slotModal.classList.add("hidden");
};

slotSave.onclick = () => {
  const time = slotTimeInput.value.trim();
  const activity = slotActivityInput.value.trim();
  if (!time || !activity) return;

  const template = {
    time,
    activity,
    days: [0,0,0,0,0,0,0]
  };

  // 1️⃣ ensure current week exists FIRST
  ensureWeek();

  // 2️⃣ add slot to ALL weeks (including current)
  Object.keys(data.weeks).forEach(k => {
    data.weeks[k].slots.push(JSON.parse(JSON.stringify(template)));
  });

  save();
  render();

  slotModal.classList.add("hidden");
};


function removeSlot(index) {
  data.weeks[weekKey()].slots.splice(index, 1);
  save();
  render();
}

function toggleSlot(si, di) {
  data.weeks[weekKey()].slots[si].days[di] ^= 1;
  save();
  updateCharts();
}

/* ================= TODO ================= */
addTodo.onclick = () => {
  ensureWeek();
  data.weeks[weekKey()].todos.push({ text: "", done: false });
  save();
  render();
};

function removeTodo(index) {
  data.weeks[weekKey()].todos.splice(index, 1);
  save();
  render();
}

/* ================= MOBILE USAGE ================= */
function avg(arr) {
  const nums = arr.map(v => parseFloat(v)).filter(v => !isNaN(v));
  return nums.length ? nums.reduce((a,b)=>a+b,0)/nums.length : 0;
}

function updateMobileCompare() {
  ensureWeek();
  const w = data.weeks[weekKey()];

  const prev = new Date(currentWeek);
  prev.setDate(prev.getDate() - 7);
  const pw = data.weeks[weekKey(prev)];

  const now = avg(w.mobile);
  const last = pw ? avg(pw.mobile) : 0;
  const diff = (now - last).toFixed(2);

  mobileCompare.textContent =
    `This week: ${now.toFixed(2)}h | Last week: ${last.toFixed(2)}h | ${diff > 0 ? "↑" : "↓"} ${Math.abs(diff)}h`;
}


/* ================= RENDER ================= */
function render() {
  ensureWeek();
  const w = data.weeks[weekKey()];

  const end = new Date(currentWeek);
  end.setDate(end.getDate() + 6);
  weekLabel.textContent = `${fmt(currentWeek)} – ${fmt(end)}`;

  /* -------- FOCUS -------- */
  weeklyFocus.value = w.focus;
  weeklyFocus.oninput = () => {
    w.focus = weeklyFocus.value;
    save();
  };

  /* -------- TABLE HEAD -------- */
  tableHead.innerHTML = `
    <tr>
      <th>Time</th>
      <th>Activity</th>
      ${Array.from({length:7},(_,i)=>{
        const d=new Date(currentWeek); d.setDate(d.getDate()+i);
        return `<th>${d.toLocaleDateString("en-US",{weekday:"short"})}<br>${fmt(d)}</th>`;
      }).join("")}
      <th>✕</th>
    </tr>
  `;

  /* -------- TABLE BODY -------- */
  tableBody.innerHTML = "";
  w.slots.forEach((s,si)=>{
    const tr=document.createElement("tr");
    tr.innerHTML=`
      <td contenteditable>${s.time}</td>
      <td contenteditable>${s.activity}</td>
      ${s.days.map((v,di)=>`
        <td><input type="checkbox" ${v?"checked":""}
          onchange="toggleSlot(${si},${di})"></td>`).join("")}
      <td><button onclick="removeSlot(${si})">✕</button></td>
    `;
    tableBody.appendChild(tr);
  });

  /* -------- NOTES -------- */
  notes.innerHTML = w.notes.map((n,i)=>`
    <textarea placeholder="Note"
      oninput="data.weeks['${weekKey()}'].notes[${i}]=this.value;save()">${n}</textarea>
  `).join("");

  /* -------- TODO -------- */
  todoList.innerHTML = w.todos.map((t,i)=>`
    <div style="display:flex;align-items:center;gap:6px;">
      <input type="checkbox" ${t.done?"checked":""}
        onchange="data.weeks['${weekKey()}'].todos[${i}].done=this.checked;save()">
      <input value="${t.text}"
        oninput="data.weeks['${weekKey()}'].todos[${i}].text=this.value;save()">
      <button onclick="removeTodo(${i})">✕</button>
    </div>
  `).join("");

  /* -------- MOBILE -------- */
  mobileInputs.innerHTML = w.mobile.map((m,i)=>`
    <input placeholder="Day ${i+1} hrs" value="${m}"
      oninput="data.weeks['${weekKey()}'].mobile[${i}]=this.value;save();updateMobileCompare()">
  `).join("");

  updateMobileCompare();
  updateCharts();
}

/* ================= CHARTS ================= */
function updateCharts() {
  ensureWeek();

  const weekData = Array(7).fill(0);
  data.weeks[weekKey()].slots.forEach(s =>
    s.days.forEach((v,i)=>v && weekData[i]++)
  );

  if (!weekChart) {
    weekChart = new Chart(weekChartEl, {
      type: "bar",
      data: {
        labels: ["S","M","T","W","T","F","S"],
        datasets: [{ data: weekData, backgroundColor:"#2563eb" }]
      },
      options: {
        responsive: false,
        plugins:{legend:{display:false}},
        scales:{y:{display:false}}
      }
    });
  } else {
    weekChart.data.datasets[0].data = weekData;
    weekChart.update();
  }

  const month = [0,0,0,0,0];
  Object.entries(data.weeks).forEach(([k,w])=>{
    const d=new Date(k);
    if(d.getMonth()===currentWeek.getMonth()){
      const i=Math.floor((d.getDate()-1)/7);
      month[i]+=w.slots.reduce((a,s)=>a+s.days.filter(Boolean).length,0);
    }
  });

  if (!monthChart) {
    monthChart = new Chart(monthChartEl, {
      type:"line",
      data:{labels:["W1","W2","W3","W4","W5"],
      datasets:[{data:month,borderColor:"#e11d48"}]},
      options:{
        responsive:false,
        plugins:{legend:{display:false}},
        scales:{y:{display:false}}
      }
    });
  } else {
    monthChart.data.datasets[0].data = month;
    monthChart.update();
  }
}

/* ================= START ================= */
render();

