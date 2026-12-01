const STORAGE_KEY = "smartspend.data.v1";
const DEFAULT_EXPENSES = [
  { id: "sample-1", title: "Campus canteen", category: "Food", amount: 120, date: "2026-12-01" },
  { id: "sample-2", title: "Metro recharge", category: "Transport", amount: 250, date: "2026-11-30" },
  { id: "sample-3", title: "Stationery shop", category: "Study", amount: 185, date: "2026-11-29" },
  { id: "sample-4", title: "Lunch with Ananya", category: "Food", amount: 220, date: "2026-11-28" },
  { id: "sample-5", title: "Laundry", category: "Other", amount: 80, date: "2026-11-27" }
];

const freshData = () => ({
  user: null,
  currency: "INR",
  budget: 10000,
  expenses: DEFAULT_EXPENSES.map((expense) => ({ ...expense }))
});

function loadData() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && Array.isArray(saved.expenses)) return { ...freshData(), ...saved, currency: "INR" };
  } catch (error) {
    console.warn("SmartSpend could not load saved data.", error);
  }
  return freshData();
}

let data = loadData();
let activeView = "home";
let selectedMonth = new Date().toISOString().slice(0, 7);
const app = document.querySelector("#app");

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

function currency(value) {
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency", currency: "INR", maximumFractionDigits: 2
    }).format(value);
  } catch {
    return `₹${Number(value).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
  }
}

function initials(name) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0] || "").join("");
}

function displayDate(dateString) {
  const date = new Date(`${dateString}T12:00:00`);
  return new Intl.DateTimeFormat("en-IN", { month: "short", day: "numeric" }).format(date);
}

function renderLogin() {
  app.innerHTML = `
    <section class="auth-shell">
      <div class="auth-story">
        <div class="brand"><span class="brand-mark" aria-hidden="true">↗</span> SmartSpend</div>
        <div class="story-copy">
          <p class="eyebrow">A little more in control</p>
          <h1>Your money.<br>Less mystery.</h1>
          <p>Keep an eye on everyday spending, set a monthly limit, and make room for the things that matter.</p>
        </div>
        <div class="story-note"><span class="note-dot"></span> Made for real-life student budgets</div>
      </div>
      <div class="auth-panel">
        <form class="auth-form" id="login-form" novalidate>
          <h2>Welcome to SmartSpend</h2>
          <p class="auth-intro">Sign in to pick up where you left off.</p>
          <div class="field"><label for="login-name">Your name</label><input id="login-name" name="name" autocomplete="name" placeholder="e.g. Aarav Sharma" required></div>
          <div class="field"><label for="login-email">College email</label><input id="login-email" name="email" type="email" autocomplete="email" placeholder="aarav@college.ac.in" required></div>
          <div class="field"><label for="login-password">Password</label><input id="login-password" name="password" type="password" autocomplete="current-password" placeholder="Enter your password" required></div>
          <p class="form-error" id="login-error" role="alert"></p>
          <button class="primary-btn" type="submit">Continue to SmartSpend</button>
          <p class="auth-foot">Student demo · Any 4+ character password · Data stays in this browser</p>
        </form>
      </div>
    </section>`;

  document.querySelector("#login-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name")).trim();
    const email = String(form.get("email")).trim();
    const password = String(form.get("password"));
    const error = document.querySelector("#login-error");
    if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 4) {
      error.textContent = "Add your name, a valid email, and a password of at least 4 characters.";
      return;
    }
    data.user = { name, email };
    saveData();
    renderApp();
  });
}

function navButton(view, label, symbol) {
  return `<button class="nav-item ${activeView === view ? "active" : ""}" data-view="${view}" type="button" ${activeView === view ? 'aria-current="page"' : ""}><span class="nav-symbol" aria-hidden="true">${symbol}</span>${label}</button>`;
}

function renderShell() {
  const name = escapeHTML(data.user.name);
  const email = escapeHTML(data.user.email);
  const mark = escapeHTML(initials(data.user.name));
  const today = new Intl.DateTimeFormat("en-IN", { weekday: "long", month: "long", day: "numeric" }).format(new Date());
  app.innerHTML = `
    <div class="app-shell">
      <aside class="sidebar">
        <div class="brand"><span class="brand-mark" aria-hidden="true">↗</span> SmartSpend</div>
        <p class="side-label">Workspace</p>
        <nav class="nav-list" aria-label="Main navigation">
          ${navButton("home", "Overview", "⌂")}
          ${navButton("profile", "My profile", "◎")}
        </nav>
        <div class="sidebar-bottom">
          <div class="side-tip"><strong>Small steps add up.</strong><p>A quick check-in today can make the end of the month feel a lot easier.</p></div>
          <div class="user-chip"><span class="avatar">${mark}</span><div class="user-chip-copy"><strong>${name}</strong><span>${email}</span></div></div>
        </div>
      </aside>
      <section class="main-area">
        <header class="topbar">
          <div class="brand mobile-brand"><span class="brand-mark" aria-hidden="true">↗</span> SmartSpend</div>
          <span class="topbar-date">${today}</span>
          <button class="topbar-profile" data-view="profile" type="button" aria-label="Open profile"><span class="avatar">${mark}</span><span>${name}</span></button>
        </header>
        <div id="view-content"></div>
      </section>
    </div>`;
  app.querySelectorAll("[data-view]").forEach((button) => {
    button.addEventListener("click", () => {
      activeView = button.dataset.view;
      renderApp();
    });
  });
  if (activeView === "profile") renderProfile();
  else renderHome();
}

function monthExpenses(month = selectedMonth) {
  return data.expenses.filter((expense) => expense.date.slice(0, 7) === month);
}

function expenseRow(expense) {
  const categoryClass = expense.category.toLowerCase();
  return `<div class="transaction"><span class="category-mark ${categoryClass}">${escapeHTML(expense.category[0])}</span><div class="transaction-info"><strong>${escapeHTML(expense.title)}</strong><span>${escapeHTML(expense.category)} · ${displayDate(expense.date)}</span></div><span class="transaction-amount">−${currency(expense.amount)}</span></div>`;
}

function renderHome() {
  const content = document.querySelector("#view-content");
  const monthItems = monthExpenses();
  const spent = monthItems.reduce((sum, item) => sum + Number(item.amount), 0);
  const remaining = Math.max(0, data.budget - spent);
  const percentage = data.budget > 0 ? Math.min(100, (spent / data.budget) * 100) : 0;
  const categories = ["Food", "Transport", "Study", "Other"];
  const categoryRows = categories.map((category) => {
    const total = monthItems.filter((item) => item.category === category).reduce((sum, item) => sum + Number(item.amount), 0);
    return `<div class="category-row"><i></i><span>${category}</span><span>${currency(total)}</span></div>`;
  }).join("");
  const recent = [...data.expenses].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
  const monthLabel = new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${selectedMonth}-01T12:00:00Z`));

  content.innerHTML = `
    <main class="page">
      <div class="page-heading">
        <div><p class="eyebrow">Your money at a glance</p><h1>Hey, ${escapeHTML(data.user.name.split(/\s+/)[0])}.</h1><p>Here’s how your everyday spending is looking.</p></div>
        <label><span class="hidden">Choose month</span><input class="month-select" id="month-select" type="month" value="${selectedMonth}" aria-label="Choose month"></label>
      </div>
      <section class="summary-grid" aria-label="Monthly summary">
        <article class="summary-card"><div class="summary-label"><i></i>Monthly budget</div><div class="summary-value">${currency(data.budget)}</div><div class="summary-foot">Your personal spending limit</div></article>
        <article class="summary-card"><div class="summary-label"><i></i>Spent this month</div><div class="summary-value">${currency(spent)}</div><div class="summary-foot">${monthItems.length} ${monthItems.length === 1 ? "expense" : "expenses"} recorded</div></article>
        <article class="summary-card"><div class="summary-label"><i></i>Left to spend</div><div class="summary-value">${currency(remaining)}</div><div class="summary-foot">${spent > data.budget ? "You’re over your monthly budget" : "You’ve got this"}</div></article>
      </section>
      <section class="dashboard-grid">
        <article class="panel">
          <div class="panel-heading"><div><h2>Recent expenses</h2><small>Your latest money moves</small></div><button class="text-btn" id="show-all" type="button">See all</button></div>
          <div class="transactions">${recent.length ? recent.map(expenseRow).join("") : '<div class="empty-state">No expenses yet. Add your first one below.</div>'}</div>
        </article>
        <article class="panel budget-panel">
          <div class="panel-heading"><div><h2>Budget check-in</h2><small>${escapeHTML(monthLabel)}</small></div></div>
          <div class="budget-total"><div class="budget-numbers"><strong>${currency(spent)}</strong><span>of ${currency(data.budget)}</span></div><div class="progress-track" role="progressbar" aria-label="Monthly budget spent" aria-valuenow="${Math.round(percentage)}" aria-valuemin="0" aria-valuemax="100"><div class="progress-fill" style="width:${percentage}%;${spent > data.budget ? "background:#e98269" : ""}"></div></div><p class="budget-caption">${spent > data.budget ? `${currency(spent - data.budget)} over budget. You can adjust your limit in Profile.` : `${Math.round(percentage)}% of your monthly budget used`}</p></div>
          <div class="category-list">${categoryRows}</div>
        </article>
      </section>
      <section class="panel add-panel">
        <div class="panel-heading"><div><h2>Add an expense</h2><small>Little purchases count too</small></div></div>
        <form class="expense-form" id="expense-form">
          <input name="title" maxlength="48" placeholder="What was it?" aria-label="Expense name" required>
          <select name="category" aria-label="Category"><option>Food</option><option>Transport</option><option>Study</option><option>Other</option></select>
          <input name="amount" type="number" min="0.01" max="1000000" step="0.01" placeholder="Amount" aria-label="Amount" required>
          <input name="date" type="date" value="${new Date().toISOString().slice(0, 10)}" aria-label="Date" required>
          <button class="primary-btn" type="submit">+ Add expense</button>
        </form>
      </section>
    </main>`;

  content.querySelector("#month-select").addEventListener("change", (event) => {
    if (event.target.value) {
      selectedMonth = event.target.value;
      renderHome();
    }
  });
  content.querySelector("#expense-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const amount = Number(form.get("amount"));
    if (!Number.isFinite(amount) || amount <= 0) return;
    data.expenses.push({
      id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
      title: String(form.get("title")).trim(),
      category: String(form.get("category")),
      amount,
      date: String(form.get("date"))
    });
    saveData();
    selectedMonth = String(form.get("date")).slice(0, 7);
    renderApp();
  });
  content.querySelector("#show-all").addEventListener("click", (event) => {
    const button = event.currentTarget;
    const list = content.querySelector(".transactions");
    const showingAll = button.dataset.all === "true";
    const items = [...data.expenses].sort((a, b) => b.date.localeCompare(a.date));
    list.innerHTML = (showingAll ? items.slice(0, 5) : items).map(expenseRow).join("") || '<div class="empty-state">No expenses yet. Add your first one below.</div>';
    button.dataset.all = String(!showingAll);
    button.textContent = showingAll ? "See all" : "Show recent";
  });
}

function renderProfile() {
  const content = document.querySelector("#view-content");
  const mark = escapeHTML(initials(data.user.name));
  const totalCount = data.expenses.length;
  const totalSpent = data.expenses.reduce((sum, expense) => sum + Number(expense.amount), 0);
  content.innerHTML = `
    <main class="page">
      <div class="page-heading"><div><p class="eyebrow">Your account</p><h1>My profile</h1><p>Keep your details and monthly plan up to date.</p></div></div>
      <div class="profile-layout">
        <section class="panel profile-form-panel">
          <h2>Personal details</h2>
          <form id="profile-form">
            <div class="field"><label for="profile-name">Name</label><input id="profile-name" name="name" value="${escapeHTML(data.user.name)}" maxlength="60" required></div>
            <div class="field"><label for="profile-email">College email</label><input id="profile-email" name="email" type="email" value="${escapeHTML(data.user.email)}" required></div>
            <div class="field"><label for="profile-budget">Monthly budget</label><input id="profile-budget" name="budget" type="number" min="1" max="1000000" step="1" value="${data.budget}" required></div>
            <div class="field"><label for="profile-currency">Currency</label><input id="profile-currency" value="Indian rupee (INR)" readonly aria-readonly="true"></div>
            <button class="primary-btn" type="submit">Save changes</button>
            <p class="success-message" id="profile-success" role="status"></p>
          </form>
        </section>
        <aside class="panel profile-side-panel">
          <h2>Your SmartSpend</h2>
          <span class="profile-avatar">${mark}</span>
          <p>Every expense you add helps build a clearer picture of your day-to-day spending.</p>
          <div class="profile-stats"><div class="profile-stat"><strong>${totalCount}</strong><span>expenses tracked</span></div><div class="profile-stat"><strong>${currency(totalSpent)}</strong><span>all-time spending</span></div></div>
          <div class="profile-actions"><span class="topbar-date">Your data stays on this device.</span><button class="danger-btn" id="sign-out" type="button">Sign out</button></div>
        </aside>
      </div>
    </main>`;

  content.querySelector("#profile-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name")).trim();
    const email = String(form.get("email")).trim();
    const budget = Number(form.get("budget"));
    if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !Number.isFinite(budget) || budget <= 0) return;
    data.user = { name, email };
    data.budget = budget;
    data.currency = "INR";
    saveData();
    renderShell();
    activeView = "profile";
    renderApp();
    document.querySelector("#profile-success").textContent = "Your changes are saved.";
  });
  content.querySelector("#sign-out").addEventListener("click", () => {
    data.user = null;
    saveData();
    renderLogin();
  });
}

function renderApp() {
  if (!data.user) {
    renderLogin();
    return;
  }
  renderShell();
}

renderApp();