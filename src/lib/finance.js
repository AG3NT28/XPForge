import { format, getDate, getDaysInMonth } from "date-fns";

export const EXPENSE_CATEGORIES = [
  { id: "food", name: "Food & Dining", color: "#F59E0B", icon: "Utensils" },
  { id: "groceries", name: "Groceries", color: "#10B981", icon: "ShoppingCart" },
  { id: "housing", name: "Housing & Rent", color: "#6366F1", icon: "Home" },
  { id: "transport", name: "Transport", color: "#06B6D4", icon: "Car" },
  { id: "bills", name: "Utilities & Bills", color: "#EAB308", icon: "Zap" },
  { id: "entertainment", name: "Entertainment", color: "#A855F7", icon: "Film" },
  { id: "shopping", name: "Shopping", color: "#EC4899", icon: "ShoppingBag" },
  { id: "health", name: "Health & Fitness", color: "#14B8A6", icon: "HeartPulse" },
  { id: "education", name: "Education", color: "#3B82F6", icon: "BookOpen" },
  { id: "other", name: "Personal & Other", color: "#64748B", icon: "MoreHorizontal" },
];

export const PAYMENT_METHODS = [
  "Card",
  "Cash",
  "Bank Transfer",
  "Digital Wallet",
];

export const CURRENCIES = [
  { symbol: "₹", label: "INR (₹)", code: "INR" },
];

export function getCategoryMeta(categoryName) {
  const found = EXPENSE_CATEGORIES.find((c) => c.name === categoryName);
  return found || { id: "custom", name: categoryName, color: "#64748B", icon: "Tag" };
}

export function formatCurrency(amount, symbol = "₹") {
  const num = Number(amount) || 0;
  const hasDecimals = num % 1 !== 0;
  return `${symbol}${num.toLocaleString("en-IN", {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
}

export function formatCurrencyCompact(amount, symbol = "₹") {
  const num = Number(amount) || 0;
  if (Math.abs(num) >= 10000000) {
    const cr = num / 10000000;
    return `${symbol}${cr % 1 !== 0 ? cr.toFixed(2) : cr.toFixed(0)}Cr`;
  }
  if (Math.abs(num) >= 100000) {
    const l = num / 100000;
    return `${symbol}${l % 1 !== 0 ? l.toFixed(1) : l.toFixed(0)}L`;
  }
  if (Math.abs(num) >= 1000) {
    const k = num / 1000;
    return `${symbol}${k % 1 !== 0 ? k.toFixed(1) : k.toFixed(0)}k`;
  }
  return `${symbol}${num.toLocaleString("en-IN")}`;
}

/**
 * Filter transactions for a given month (format "yyyy-MM")
 */
export function getMonthlyTransactions(transactions = [], yearMonthISO) {
  if (!yearMonthISO) {
    yearMonthISO = format(new Date(), "yyyy-MM");
  }
  return transactions.filter((t) => {
    if (!t.date) return false;
    return t.date.slice(0, 7) === yearMonthISO;
  });
}

/**
 * Compute monthly totals for income, expenses, and net balance
 */
export function getMonthlySummary(transactions = [], yearMonthISO) {
  const monthly = getMonthlyTransactions(transactions, yearMonthISO);

  let totalExpense = 0;
  let totalIncome = 0;

  for (const t of monthly) {
    const amt = Math.abs(Number(t.amount) || 0);
    if (t.type === "income") {
      totalIncome += amt;
    } else {
      totalExpense += amt;
    }
  }

  const netBalance = totalIncome - totalExpense;

  // Calculate daily average for expenses
  const now = new Date();
  const currentMonthISO = format(now, "yyyy-MM");
  let daysDivisor;

  if (yearMonthISO === currentMonthISO) {
    daysDivisor = Math.max(1, getDate(now));
  } else {
    try {
      const [y, m] = yearMonthISO.split("-").map(Number);
      daysDivisor = getDaysInMonth(new Date(y, m - 1));
    } catch {
      daysDivisor = 30;
    }
  }

  const dailyAverage = totalExpense / daysDivisor;

  return {
    totalIncome,
    totalExpense,
    netBalance,
    dailyAverage,
    transactionCount: monthly.length,
    incomeCount: monthly.filter((t) => t.type === "income").length,
    expenseCount: monthly.filter((t) => t.type !== "income").length,
  };
}

/**
 * Breakdown of expenses by category for a month (Income is excluded so it doesn't count against budgets)
 */
export function getCategoryBreakdown(transactions = [], yearMonthISO, categoryBudgets = {}) {
  const monthly = getMonthlyTransactions(transactions, yearMonthISO);

  const catMap = {};
  let totalSpent = 0;

  for (const t of monthly) {
    if (t.type === "income") continue; // Exclude income from expense category budgets
    const amt = Math.abs(Number(t.amount) || 0);
    totalSpent += amt;
    if (!catMap[t.category]) {
      catMap[t.category] = { spent: 0, count: 0 };
    }
    catMap[t.category].spent += amt;
    catMap[t.category].count += 1;
  }

  // Build items including categories that have a budget even if 0 spent
  const allCatNames = new Set([...Object.keys(catMap), ...Object.keys(categoryBudgets)]);
  const results = [];

  for (const catName of allCatNames) {
    const data = catMap[catName] || { spent: 0, count: 0 };
    const budget = Number(categoryBudgets[catName]) || 0;
    const meta = getCategoryMeta(catName);
    const pctOfTotal = totalSpent > 0 ? Math.round((data.spent / totalSpent) * 100) : 0;
    const pctOfBudget = budget > 0 ? Math.round((data.spent / budget) * 100) : 0;

    results.push({
      category: catName,
      spent: data.spent,
      count: data.count,
      budget,
      pctOfTotal,
      pctOfBudget,
      color: meta.color,
      meta,
    });
  }

  // Sort descending by amount spent
  return results.sort((a, b) => b.spent - a.spent);
}

/**
 * Group transactions by date string (e.g. "2026-08-25")
 */
export function groupTransactionsByDate(transactions = []) {
  const sorted = [...transactions].sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  const groups = {};

  for (const t of sorted) {
    const d = t.date ? t.date.slice(0, 10) : "No Date";
    if (!groups[d]) {
      groups[d] = [];
    }
    groups[d].push(t);
  }

  return Object.entries(groups).map(([date, items]) => {
    let dayExpense = 0;
    let dayIncome = 0;
    for (const item of items) {
      const amt = Math.abs(Number(item.amount) || 0);
      if (item.type === "income") {
        dayIncome += amt;
      } else {
        dayExpense += amt;
      }
    }
    return {
      date,
      items,
      dayExpense,
      dayIncome,
    };
  });
}
