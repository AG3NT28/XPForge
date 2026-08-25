import { useState, useMemo } from "react";
import { format, addMonths, subMonths } from "date-fns";
import TopBar from "../components/layout/TopBar";
import QuestCard from "../components/pixel/QuestCard";
import PixelButton from "../components/pixel/PixelButton";
import Modal from "../components/ui/Modal";
import TransactionForm from "../components/finance/TransactionForm";
import TransactionItem from "../components/finance/TransactionItem";
import BudgetModal from "../components/finance/BudgetModal";
import { useAppState, useAppDispatch } from "../context/AppContext";
import {
  getMonthlySummary,
  getCategoryBreakdown,
  getMonthlyTransactions,
  groupTransactionsByDate,
  formatCurrency,
  formatCurrencyCompact,
} from "../lib/finance";
import {
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  Receipt,
  PieChart,
} from "lucide-react";

const TABS = ["LEDGER", "BREAKDOWN"];

export default function Finances() {
  const state = useAppState();
  const dispatch = useAppDispatch();

  const [currentDate, setCurrentDate] = useState(new Date());
  const [activeTab, setActiveTab] = useState("LEDGER");

  const [formOpen, setFormOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState(null);
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);

  const finances = state.finances || {
    currency: "₹",
    monthlyBudget: 25000,
    categoryBudgets: {},
    transactions: [],
  };

  const currency = "₹";
  const monthlyBudget = finances.monthlyBudget || 0;
  const currentMonthISO = format(currentDate, "yyyy-MM");
  const monthDisplay = format(currentDate, "MMMM yyyy");

  const isCurrentMonth = format(new Date(), "yyyy-MM") === currentMonthISO;

  // Month navigation
  const prevMonth = () => setCurrentDate((d) => subMonths(d, 1));
  const nextMonth = () => setCurrentDate((d) => addMonths(d, 1));
  const resetToCurrentMonth = () => setCurrentDate(new Date());

  // Calculations
  const summary = useMemo(
    () => getMonthlySummary(finances.transactions, currentMonthISO),
    [finances.transactions, currentMonthISO]
  );

  const categoryBreakdown = useMemo(
    () => getCategoryBreakdown(finances.transactions, currentMonthISO, finances.categoryBudgets),
    [finances.transactions, currentMonthISO, finances.categoryBudgets]
  );

  const monthlyTransactions = useMemo(
    () => getMonthlyTransactions(finances.transactions, currentMonthISO),
    [finances.transactions, currentMonthISO]
  );

  const groupedTransactions = useMemo(
    () => groupTransactionsByDate(monthlyTransactions),
    [monthlyTransactions]
  );

  // Budget calculations
  const budgetSpentPct =
    monthlyBudget > 0 ? Math.min(100, Math.round((summary.totalExpense / monthlyBudget) * 100)) : 0;
  const isOverBudget = monthlyBudget > 0 && summary.totalExpense > monthlyBudget;
  const remainingBudget = monthlyBudget > 0 ? monthlyBudget - summary.totalExpense : 0;

  // Handlers
  const handleEdit = (transaction) => {
    setEditingTransaction(transaction);
    setFormOpen(true);
  };

  const handleDelete = (id) => {
    dispatch({ type: "DELETE_TRANSACTION", payload: { id } });
  };

  const handleCloseForm = () => {
    setFormOpen(false);
    setEditingTransaction(null);
  };

  return (
    <div className="pb-44 min-h-screen bg-[#F5EFE0]">
      <TopBar
        title="Merchant's Ledger"
        subtitle={
          <div className="flex items-center gap-2 mt-0.5 font-hud">
            <button
              onClick={prevMonth}
              className="p-1.5 hover:bg-parchment-dark border border-ink text-ink leading-none active:scale-90 transition-transform"
              aria-label="Previous month"
            >
              <ChevronLeft size={14} />
            </button>
            <span className="font-hud text-sm font-bold text-ink uppercase">
              {monthDisplay}
            </span>
            <button
              onClick={nextMonth}
              className="p-1.5 hover:bg-parchment-dark border border-ink text-ink leading-none active:scale-90 transition-transform"
              aria-label="Next month"
            >
              <ChevronRight size={14} />
            </button>
            {!isCurrentMonth && (
              <button
                onClick={resetToCurrentMonth}
                className="text-xs bg-ink text-bone px-1.5 py-0.5 border border-ink leading-none ml-1 uppercase font-bold active:scale-95 transition-transform"
              >
                CURRENT
              </button>
            )}
          </div>
        }
        right={
          <button
            onClick={() => setBudgetModalOpen(true)}
            aria-label="Budget Settings"
            className="ow-retro-btn p-2 text-ink flex items-center justify-center"
          >
            <SlidersHorizontal size={18} />
          </button>
        }
      />

      <div className="max-w-md mx-auto px-5 space-y-4 mt-4">
        {/* Main Merchant Quest Card */}
        <QuestCard
          badge={`MERCHANT COINAGE • ${budgetSpentPct}% SPENT`}
          kicker="GUILD TREASURY & OUTLAYS"
          title="Monthly Vault Ledger"
          copy="Audit gold inflows and trade expenditures to keep the guild in prosperous balance."
          imageSrc="/images/Money.png"
          stampLeft={`INFLOW: +${formatCurrencyCompact(summary.totalIncome, currency)}`}
          stampRight={
            monthlyBudget > 0
              ? isOverBudget
                ? `OVER BY ${formatCurrency(Math.abs(remainingBudget), currency)}`
                : `${formatCurrency(remainingBudget, currency)} BUDGET LEFT`
              : `NET: ${summary.netBalance >= 0 ? "+" : ""}${formatCurrencyCompact(summary.netBalance, currency)}`
          }
        >
          {/* 16-Bit Gold Spend Bar */}
          <div className="mb-2 mt-1">
            <div className="flex items-center justify-between font-hud text-base mb-1 uppercase">
              <span className="text-ink-soft">GOLD OUTFLOW (SPEND)</span>
              <span className="text-sunset font-bold font-mono tracking-tight text-lg tabular-nums">
                {formatCurrency(summary.totalExpense, currency)}{" "}
                {monthlyBudget > 0 && (
                  <span className="font-hud text-sm text-ink-muted">
                    / {formatCurrency(monthlyBudget, currency)}
                  </span>
                )}
              </span>
            </div>
            <div className="w-full h-5 bg-parchment-dark border-2 border-ink p-0.5 flex">
              <div
                className={`h-full border-r border-ink transition-all duration-300 ${
                  isOverBudget ? "bg-sunset" : "bg-gold-sand"
                }`}
                style={{ width: `${budgetSpentPct}%` }}
              />
            </div>
          </div>
        </QuestCard>

        {/* Quick Stats Grid: Income, Expense, Net Balance */}
        <div className="grid grid-cols-3 gap-2">
          <div className="bg-bone border-2 border-ink shadow-retro-sm p-2 text-center">
            <span className="font-hud text-xs text-ink-muted block uppercase">TOTAL INFLOW</span>
            <span className="font-mono tracking-tight text-base font-bold text-pine-moss tabular-nums">
              +{formatCurrencyCompact(summary.totalIncome, currency)}
            </span>
          </div>
          <div className="bg-bone border-2 border-ink shadow-retro-sm p-2 text-center">
            <span className="font-hud text-xs text-ink-muted block uppercase">TOTAL OUTFLOW</span>
            <span className="font-mono tracking-tight text-base font-bold text-sunset tabular-nums">
              -{formatCurrencyCompact(summary.totalExpense, currency)}
            </span>
          </div>
          <div className="bg-bone border-2 border-ink shadow-retro-sm p-2 text-center">
            <span className="font-hud text-xs text-ink-muted block uppercase">NET BALANCE</span>
            <span className={`font-mono tracking-tight text-base font-bold tabular-nums ${
              summary.netBalance >= 0 ? "text-pine-moss" : "text-sunset"
            }`}>
              {summary.netBalance >= 0 ? "+" : ""}{formatCurrencyCompact(summary.netBalance, currency)}
            </span>
          </div>
        </div>

        {/* Switcher Tabs */}
        <div className="flex bg-parchment-dark border-2 border-ink p-1 gap-1 shadow-retro-sm">
          {TABS.map((t) => {
            const isSelected = activeTab === t;
            return (
              <button
                key={t}
                onClick={() => setActiveTab(t)}
                className={`flex-1 py-1 font-hud text-base uppercase border transition-all ${
                  isSelected
                    ? "bg-ink text-bone border-ink font-bold shadow-retro-sm"
                    : "bg-bone text-ink border-transparent hover:border-ink"
                }`}
              >
                {t}
              </button>
            );
          })}
        </div>

        {/* Tab 1: Ledger */}
        {activeTab === "LEDGER" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between px-1 font-hud text-sm text-ink-soft uppercase">
              <span>{monthlyTransactions.length} ENTRIES IN {monthDisplay}</span>
              <button
                onClick={() => {
                  setEditingTransaction(null);
                  setFormOpen(true);
                }}
                className="text-sunset font-bold underline"
              >
                + RECORD EXPENSE
              </button>
            </div>

            {groupedTransactions.length === 0 ? (
              <div className="ow-quest-card--flat p-10 text-center bg-bone">
                <Receipt size={36} className="mx-auto mb-2 opacity-50 text-ink" />
                <p className="font-pixel text-base text-ink uppercase">No transactions recorded for {monthDisplay}</p>
                <p className="font-hud text-sm text-ink-muted mt-1 uppercase">Tap Record Expense below to add a transaction.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {groupedTransactions.map((group) => (
                  <div key={group.date} className="space-y-2">
                    <div className="flex items-center justify-between font-hud text-sm px-1 text-ink uppercase font-bold border-b border-border-tan pb-0.5">
                      <span>{group.date}</span>
                      <span className="text-sunset font-bold font-mono tracking-tight tabular-nums">
                        -{formatCurrency(group.dayExpense, currency)}
                      </span>
                    </div>

                    <div className="space-y-2">
                      {group.items.map((txn) => (
                        <TransactionItem
                          key={txn.id}
                          transaction={txn}
                          currency={currency}
                          onEdit={handleEdit}
                          onDelete={handleDelete}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Breakdown */}
        {activeTab === "BREAKDOWN" && (
          <div className="space-y-3">
            {categoryBreakdown.length === 0 || summary.totalExpense === 0 ? (
              <div className="ow-quest-card--flat p-10 text-center bg-bone">
                <PieChart size={36} className="mx-auto mb-2 opacity-50 text-ink" />
                <p className="font-pixel text-base text-ink uppercase">No outflow data for this cycle</p>
              </div>
            ) : (
              categoryBreakdown
                .filter((item) => item.spent > 0 || item.budget > 0)
                .map((item) => {
                  const isOverCat = item.budget > 0 && item.spent > item.budget;
                  return (
                    <div
                      key={item.category}
                      className="ow-quest-card--flat p-3.5 bg-bone space-y-1.5"
                    >
                      <div className="flex items-center justify-between font-hud text-sm uppercase">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className="w-2.5 h-2.5 border border-ink"
                            style={{ backgroundColor: item.color }}
                          />
                          <span className="font-bold text-ink truncate">
                            {item.category}
                          </span>
                          <span className="text-ink-muted font-mono text-xs">
                            ({item.count} TXNS)
                          </span>
                        </div>

                        <div className="text-right shrink-0 font-mono tracking-tight text-sm font-bold text-ink tabular-nums">
                          {formatCurrency(item.spent, currency)}
                          {item.budget > 0 && (
                            <span className="font-hud text-xs text-ink-muted">
                              {" "}
                              / {formatCurrencyCompact(item.budget, currency)}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* 16-bit Progress Bar */}
                      <div className="w-full bg-parchment-dark h-3 border border-ink p-0.5 flex">
                        <div
                          className="h-full border-r border-ink transition-all duration-300"
                          style={{
                            width: `${Math.min(100, item.budget > 0 ? item.pctOfBudget : item.pctOfTotal)}%`,
                            backgroundColor: isOverCat ? "#E2522E" : item.color,
                          }}
                        />
                      </div>

                      <div className="flex items-center justify-between font-hud text-xs text-ink-soft uppercase">
                        <span>{item.pctOfTotal}% OF TOTAL OUTLAY</span>
                        {item.budget > 0 && (
                          <span className={isOverCat ? "text-sunset font-bold" : ""}>
                            {item.pctOfBudget}% OF LIMIT {isOverCat && "• OVER CAP"}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
            )}
          </div>
        )}

        {/* Quick Log Button */}
        <div className="pt-2">
          <PixelButton
            onClick={() => {
              setEditingTransaction(null);
              setFormOpen(true);
            }}
            variant="sunset"
            hudChar="🪙"
            label="RECORD EXPENSE OUTFLOW"
            className="w-full"
          />
        </div>
      </div>

      {/* Expense Modal */}
      <Modal
        open={formOpen}
        onClose={handleCloseForm}
        title={editingTransaction ? "EDIT EXPENSE ENTRY" : "RECORD EXPENSE ENTRY"}
      >
        <TransactionForm transaction={editingTransaction} onDone={handleCloseForm} />
      </Modal>

      {/* Budget Modal */}
      <Modal
        open={budgetModalOpen}
        onClose={() => setBudgetModalOpen(false)}
        title="ADJUST VAULT LIMITS"
      >
        <BudgetModal onDone={() => setBudgetModalOpen(false)} />
      </Modal>
    </div>
  );
}
