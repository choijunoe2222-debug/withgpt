const STORAGE_KEY = 'bible_reader_v1';
const BOOKS = [
  ['창세기', 50], ['출애굽기', 40], ['레위기', 27], ['민수기', 36], ['신명기', 34],
  ['여호수아', 24], ['사사기', 21], ['룻기', 4], ['사무엘상', 31], ['사무엘하', 24],
  ['열왕기상', 22], ['열왕기하', 25], ['역대상', 29], ['역대하', 36], ['에스라', 10],
  ['느헤미야', 13], ['에스더', 10], ['욥기', 42], ['시편', 150], ['잠언', 31],
  ['전도서', 12], ['아가', 8], ['이사야', 66], ['예레미야', 52], ['예레미야애가', 5],
  ['에스겔', 48], ['다니엘', 12], ['호세아', 14], ['요엘', 3], ['아모스', 9],
  ['오바댜', 1], ['요나', 4], ['미가', 7], ['나훔', 3], ['하박국', 3], ['스바냐', 3],
  ['학개', 2], ['스가랴', 14], ['말라기', 4], ['마태복음', 28], ['마가복음', 16],
  ['누가복음', 24], ['요한복음', 21], ['사도행전', 28], ['로마서', 16], ['고린도전서', 16],
  ['고린도후서', 13], ['갈라디아서', 6], ['에베소서', 6], ['빌립보서', 4], ['골로새서', 4],
  ['데살로니가전서', 5], ['데살로니가후서', 3], ['디모데전서', 6], ['디모데후서', 4], ['디도서', 3],
  ['빌레몬서', 1], ['히브리서', 13], ['야고보서', 5], ['베드로전서', 5], ['베드로후서', 3],
  ['요한1서', 5], ['요한2서', 1], ['요한3서', 1], ['유다서', 1], ['요한계시록', 22],
];

const today = new Date();
const yyyyMmDd = toDateInput(today);

function initState() {
  const defaultStart = yyyyMmDd;
  const defaultEnd = toDateInput(new Date(today.getFullYear(), today.getMonth(), today.getDate() + 364));
  const defaultState = {
    settings: {
      startDate: defaultStart,
      targetEndDate: defaultEnd,
      recoveryModeEnabled: true,
      currentReadingCompleted: { book: '여호수아', chapter: 3 },
    },
    logs: {},
  };

  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultState));
    return defaultState;
  }
  return JSON.parse(saved);
}

function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function toDateInput(date) {
  return date.toISOString().slice(0, 10);
}

function parseDate(input) {
  return new Date(`${input}T00:00:00`);
}

function allChapters() {
  const items = [];
  for (const [book, count] of BOOKS) {
    if (book === '잠언') continue;
    for (let chapter = 1; chapter <= count; chapter += 1) {
      items.push({ book, chapter });
    }
  }
  return items;
}

function readingPlan() {
  const chapters = allChapters();
  const days = 365;
  const base = Math.floor(chapters.length / days);
  let remainder = chapters.length % days;
  const plan = [];
  let cursor = 0;

  for (let day = 1; day <= days; day += 1) {
    const size = base + (remainder > 0 ? 1 : 0);
    remainder = Math.max(0, remainder - 1);
    const start = chapters[cursor];
    const end = chapters[cursor + size - 1] ?? chapters[chapters.length - 1];
    cursor += size;
    plan.push({ day, start, end, display: `${start.book} ${start.chapter}장 ~ ${end.book} ${end.chapter}장` });
  }
  return plan;
}

function compareRef(a, b) {
  const indexByBook = new Map(BOOKS.map(([name], i) => [name, i]));
  const delta = indexByBook.get(a.book) - indexByBook.get(b.book);
  if (delta !== 0) return delta;
  return a.chapter - b.chapter;
}

function nextChapter(ref) {
  const bookIndex = BOOKS.findIndex(([book]) => book === ref.book);
  const max = BOOKS[bookIndex][1];
  if (ref.chapter < max) return { book: ref.book, chapter: ref.chapter + 1 };
  const nextBook = BOOKS[bookIndex + 1];
  if (!nextBook) return null;
  return { book: nextBook[0], chapter: 1 };
}

function dayIndexFromStart(startDate) {
  const start = parseDate(startDate);
  const diff = Math.floor((parseDate(yyyyMmDd) - start) / (1000 * 60 * 60 * 24));
  return Math.min(365, Math.max(1, diff + 1));
}

function formatRef(ref) {
  return `${ref.book} ${ref.chapter}장`;
}

function currentStreak(logs) {
  let streak = 0;
  for (let offset = 0; offset < 366; offset += 1) {
    const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset);
    const key = toDateInput(day);
    const row = logs[key];
    if (row?.fullDayCompleted) {
      streak += 1;
    } else {
      break;
    }
  }
  return streak;
}

function render() {
  const state = initState();
  const plan = readingPlan();
  const dayIndex = dayIndexFromStart(state.settings.startDate);
  const todayPlan = plan[dayIndex - 1];
  const proverb = today.getDate() > 31 ? 31 : today.getDate();

  const completedThrough = state.settings.currentReadingCompleted;
  const nextStart = nextChapter(completedThrough);

  const completedDays = Object.values(state.logs).filter((log) => log.fullDayCompleted).length;
  const progress = Math.round((completedDays / 365) * 100);

  const overdue = Math.max(0, dayIndex - completedDays);

  document.getElementById('todayLabel').textContent = `기준일: ${yyyyMmDd}`;
  document.getElementById('todayMain').textContent = todayPlan.display;
  document.getElementById('todayProverb').textContent = `잠언 ${proverb}장`;
  document.getElementById('completedDays').textContent = `${completedDays} / 365일`;
  document.getElementById('progressRate').textContent = `${progress}%`;
  document.getElementById('streak').textContent = `${currentStreak(state.logs)}일`;
  document.getElementById('currentReading').textContent = formatRef(completedThrough);
  document.getElementById('nextReading').textContent = nextStart ? formatRef(nextStart) : '완독';
  document.getElementById('overdueDays').textContent = `${overdue}일`;

  document.getElementById('startDate').value = state.settings.startDate;
  document.getElementById('targetEndDate').value = state.settings.targetEndDate;
  document.getElementById('recoveryMode').checked = state.settings.recoveryModeEnabled;

  const todayLog = state.logs[yyyyMmDd] ?? { mainReadCompleted: false, proverbCompleted: false, fullDayCompleted: false };

  document.getElementById('checkMain').onclick = () => {
    state.logs[yyyyMmDd] = { ...todayLog, mainReadCompleted: true, fullDayCompleted: todayLog.proverbCompleted };
    saveState(state);
    render();
  };

  document.getElementById('checkProverb').onclick = () => {
    state.logs[yyyyMmDd] = { ...todayLog, proverbCompleted: true, fullDayCompleted: todayLog.mainReadCompleted };
    saveState(state);
    render();
  };

  document.getElementById('checkAll').onclick = () => {
    state.logs[yyyyMmDd] = { mainReadCompleted: true, proverbCompleted: true, fullDayCompleted: true, completedAt: new Date().toISOString() };
    state.settings.currentReadingCompleted = todayPlan.end;
    saveState(state);
    render();
  };

  document.getElementById('saveSettings').onclick = () => {
    state.settings.startDate = document.getElementById('startDate').value;
    state.settings.targetEndDate = document.getElementById('targetEndDate').value;
    state.settings.recoveryModeEnabled = document.getElementById('recoveryMode').checked;
    saveState(state);
    render();
  };

  document.getElementById('resetData').onclick = () => {
    localStorage.removeItem(STORAGE_KEY);
    render();
  };

  const table = document.getElementById('recordTable');
  table.innerHTML = '';
  for (let offset = 0; offset < 30; offset += 1) {
    const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset);
    const key = toDateInput(day);
    const row = state.logs[key] ?? {};
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${key}</td><td>${row.mainReadCompleted ? '✅' : '—'}</td><td>${row.proverbCompleted ? '✅' : '—'}</td><td>${row.fullDayCompleted ? '✅' : '—'}</td>`;
    table.appendChild(tr);
  }

  const recoverySection = document.getElementById('recoverySection');
  recoverySection.style.display = state.settings.recoveryModeEnabled ? 'block' : 'none';

  const recoverySummary = document.getElementById('recoverySummary');
  recoverySummary.textContent = `밀린 일수 ${overdue}일. 아래 목록을 참고해 자율적으로 따라잡으세요.`;

  const recoveryList = document.getElementById('recoveryList');
  recoveryList.innerHTML = '';
  if (overdue === 0) {
    recoveryList.innerHTML = '<li>현재 밀린 분량이 없습니다.</li>';
  } else {
    const fromDay = Math.max(1, dayIndex - overdue + 1);
    for (let d = fromDay; d <= dayIndex; d += 1) {
      const li = document.createElement('li');
      li.textContent = `Day ${d}: ${plan[d - 1].display}`;
      recoveryList.appendChild(li);
    }
  }
}

render();
