// Budget Tracker JS

// ...existing code...

// Data keys
const BUDGET_KEY = 'monthlyBudget';
const EXPENSES_KEY = 'expenses';

// DOM elements
const budgetForm = document.getElementById('budget-form');
const monthlyBudgetInput = document.getElementById('monthly-budget');
const totalSpentSpan = document.getElementById('total-spent');
const remainingBudgetSpan = document.getElementById('remaining-budget');
const warningAlert = document.getElementById('warning-alert');
const expenseForm = document.getElementById('expense-form');
const expenseDateInput = document.getElementById('expense-date');
const expenseDescInput = document.getElementById('expense-desc');
const expenseAmountInput = document.getElementById('expense-amount');
const expenseTableBody = document.querySelector('#expense-table tbody');
const monthFilterDiv = document.getElementById('month-filter');
const downloadCsvBtn = document.getElementById('download-csv');
const expenseChartCanvas = document.getElementById('expense-chart');

let expenses = [];
let monthlyBudget = 0;
let selectedMonth = '';
let chartInstance = null;

// Load data from localStorage
function loadBudget() {
    monthlyBudget = Number(localStorage.getItem(BUDGET_KEY)) || 0;
    monthlyBudgetInput.value = monthlyBudget;
}
function loadExpenses() {
    expenses = JSON.parse(localStorage.getItem(EXPENSES_KEY) || '[]');
    expenses.sort((a, b) => new Date(a.date) - new Date(b.date));
}

// Save data to localStorage
function saveBudget() {
    localStorage.setItem(BUDGET_KEY, monthlyBudget);
}
function saveExpenses() {
    localStorage.setItem(EXPENSES_KEY, JSON.stringify(expenses));
}

// Render budget summary
function renderBudgetSummary() {
    const totalSpent = expenses.filter(e => !selectedMonth || e.date.startsWith(selectedMonth)).reduce((sum, e) => sum + Number(e.amount), 0);
    const remaining = monthlyBudget - totalSpent;
    totalSpentSpan.textContent = totalSpent;
    remainingBudgetSpan.textContent = remaining;
    warningAlert.classList.toggle('d-none', remaining > 200);
    // Also render below the list
    const listSummary = document.getElementById('list-summary');
    if (listSummary) {
        listSummary.innerHTML = `<span class="spent">Total Spent: ₹${totalSpent}</span> <span class="remaining">Remaining: ₹${remaining}</span>`;
    }
}

// Render expenses table
function renderExpenses() {
    let filtered = expenses;
    if (selectedMonth) {
        filtered = expenses.filter(e => e.date.startsWith(selectedMonth));
    }
    expenseTableBody.innerHTML = filtered.map((e, i) => `<tr><td>${i + 1}</td><td>${e.date}</td><td>${e.desc}</td><td>${e.amount}</td></tr>`).join('');
}

// Render month filter buttons
function renderMonthFilter() {
    const months = [...new Set(expenses.map(e => e.date.slice(0,7)))];
    // Helper to convert YYYY-MM to Month Name
        function getMonthName(ym) {
            const [year, month] = ym.split('-');
            const date = new Date(year, month - 1);
            return date.toLocaleString('default', { month: 'long' });
        }
        monthFilterDiv.innerHTML = months.map(m => `<button class="btn btn-sm btn-outline-primary${selectedMonth===m?' active':''}" onclick="selectMonth('${m}')">${getMonthName(m)}</button>`).join('');
}
window.selectMonth = function(month) {
    selectedMonth = month;
    renderBudgetSummary();
    renderExpenses();
    renderMonthFilter();
    renderChart();
};

// Render chart
function renderChart() {
    const filtered = expenses.filter(e => !selectedMonth || e.date.startsWith(selectedMonth));
    const days = [...new Set(filtered.map(e => e.date))];
    const dayTotals = days.map(d => filtered.filter(e => e.date === d).reduce((sum, e) => sum + Number(e.amount), 0));
    if (chartInstance) chartInstance.destroy();
    chartInstance = new Chart(expenseChartCanvas, {
        type: 'bar',
        data: {
            labels: days,
            datasets: [
                {
                    label: 'Spent Amount',
                    data: dayTotals,
                    backgroundColor: '#dc3545', // red for spent
                }
            ]
        },
        options: {
            responsive: true,
            plugins: {
                legend: { display: true },
            },
            scales: {
                x: { stacked: false },
                y: { stacked: false }
            }
        }
    });
}

// Download CSV
function downloadCSV() {
    const filtered = expenses.filter(e => !selectedMonth || e.date.startsWith(selectedMonth));
    let csv = 'Date,Description,Amount\n';
    filtered.forEach(e => {
        csv += `${e.date},${e.desc},${e.amount}\n`;
    });
    const totalSpent = filtered.reduce((sum, e) => sum + Number(e.amount), 0);
    const remaining = monthlyBudget - totalSpent;
    csv += `Total Spent,,${totalSpent}\nRemaining Budget,,${remaining}\n`;
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `expenses_${selectedMonth||'all'}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

// Event listeners
budgetForm.addEventListener('submit', function(e) {
    e.preventDefault();
    monthlyBudget = Number(monthlyBudgetInput.value) || 0;
    saveBudget();
    renderBudgetSummary();
});

expenseForm.addEventListener('submit', function(e) {
    e.preventDefault();
    const date = expenseDateInput.value;
    const desc = expenseDescInput.value.trim();
    const amount = Number(expenseAmountInput.value);
    if (!date || !desc || !amount) return;
    expenses.push({ date, desc, amount });
    expenses.sort((a, b) => new Date(a.date) - new Date(b.date));
    saveExpenses();
    renderBudgetSummary();
    renderExpenses();
    renderMonthFilter();
    renderChart();
    expenseForm.reset();
});

downloadCsvBtn.addEventListener('click', downloadCSV);

// Initial load
loadBudget();
loadExpenses();
renderBudgetSummary();
renderExpenses();
renderMonthFilter();
renderChart();

// About/Charts button logic
const aboutSection = document.getElementById('about-section');
const chartsSection = document.getElementById('charts-section');
const aboutBtn = document.getElementById('about-btn');
const chartsBtn = document.getElementById('charts-btn');

aboutBtn.addEventListener('click', function() {
    aboutSection.style.display = '';
    chartsSection.style.display = 'none';
});

chartsBtn.addEventListener('click', function() {
    aboutSection.style.display = 'none';
    chartsSection.style.display = '';
    renderChart(); // re-render chart in case of resize
});
