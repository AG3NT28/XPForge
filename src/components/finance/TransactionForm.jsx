import { useState } from "react";
import { useAppDispatch } from "../../context/AppContext";
import {
  EXPENSE_CATEGORIES,
  PAYMENT_METHODS,
} from "../../lib/finance";
import { todayISO } from "../../lib/dateUtils";
import {
  Utensils,
  ShoppingCart,
  Home,
  Car,
  Zap,
  Film,
  ShoppingBag,
  HeartPulse,
  BookOpen,
  MoreHorizontal,
  Tag,
} from "lucide-react";
import PixelButton from "../pixel/PixelButton";

const ICON_MAP = {
  Utensils,
  ShoppingCart,
  Home,
  Car,
  Zap,
  Film,
  ShoppingBag,
  HeartPulse,
  BookOpen,
  MoreHorizontal,
  Tag,
};

export default function TransactionForm({ transaction, onDone }) {
  const dispatch = useAppDispatch();
  const currency = "₹";
  const isEdit = !!transaction;

  const [type, setType] = useState(transaction?.type || "expense"); // "expense" | "income"
  const [amount, setAmount] = useState(transaction ? String(transaction.amount) : "");
  const [category, setCategory] = useState(
    transaction?.category || (type === "income" ? "Income" : EXPENSE_CATEGORIES[0].name)
  );
  const [date, setDate] = useState(transaction?.date ? transaction.date.slice(0, 10) : todayISO());
  const [paymentMethod, setPaymentMethod] = useState(transaction?.paymentMethod || "Card");
  const [recurrence, setRecurrence] = useState(transaction?.recurrence || "none");
  const [note, setNote] = useState(transaction?.note || "");

  const submit = (e) => {
    e.preventDefault();
    const numAmount = parseFloat(amount);
    if (!numAmount || numAmount <= 0) return;

    const payload = {
      type,
      amount: numAmount,
      category: type === "income" ? (category.trim() || "Income") : category,
      date: date || todayISO(),
      paymentMethod,
      recurrence: recurrence !== "none" ? recurrence : null,
      note: note.trim(),
    };

    if (isEdit) {
      dispatch({
        type: "EDIT_TRANSACTION",
        payload: { id: transaction.id, changes: payload },
      });
    } else {
      dispatch({ type: "ADD_TRANSACTION", payload });
    }

    onDone();
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      {/* Type Toggle: Expense vs Income */}
      <div>
        <label className="font-hud text-base tracking-wider text-ink uppercase block mb-1">
          [TRANSACTION FLOW TYPE]
        </label>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setType("expense");
              if (category === "Income") setCategory(EXPENSE_CATEGORIES[0].name);
            }}
            className={`py-2 px-3 border-2 font-hud text-base uppercase flex items-center justify-center gap-1.5 transition-all ${
              type === "expense"
                ? "bg-sunset text-bone border-ink shadow-retro font-bold"
                : "bg-bone text-ink border-ink hover:bg-parchment-dark shadow-retro-sm"
            }`}
          >
            <span>💸 OUTFLOW (EXPENSE)</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setType("income");
              setCategory("Income");
            }}
            className={`py-2 px-3 border-2 font-hud text-base uppercase flex items-center justify-center gap-1.5 transition-all ${
              type === "income"
                ? "bg-pine-moss text-bone border-ink shadow-retro font-bold"
                : "bg-bone text-ink border-ink hover:bg-parchment-dark shadow-retro-sm"
            }`}
          >
            <span>💰 INFLOW (INCOME)</span>
          </button>
        </div>
      </div>

      {/* Amount Input */}
      <div>
        <label className="font-hud text-base tracking-wider text-ink uppercase block mb-1">
          {type === "income" ? "[GOLD / COINAGE INFLOW]" : "[GOLD / COINAGE OUTFLOW]"}
        </label>
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 font-mono text-xl font-bold text-ink">
            {currency}
          </span>
          <input
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0.01"
            autoFocus
            required
            placeholder="0"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full bg-bone border-2 border-ink shadow-retro-sm pl-9 pr-3 py-2.5 font-mono text-xl font-bold text-ink placeholder:text-ink-muted outline-none tabular-nums"
          />
        </div>
      </div>

      {/* Category Selection (Only for expenses or custom income memo) */}
      {type === "expense" ? (
        <div>
          <label className="font-hud text-base tracking-wider text-ink uppercase block mb-1">
            [OUTLAY CATEGORY]
          </label>
          <div className="grid grid-cols-2 gap-1.5 max-h-44 overflow-y-auto pr-1 scrollbar-thin">
            {EXPENSE_CATEGORIES.map((cat) => {
              const Icon = ICON_MAP[cat.icon] || Tag;
              const isSelected = category === cat.name;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.name)}
                  className={`flex items-center gap-2 px-2.5 py-1.5 border-2 text-xs font-hud uppercase transition-all text-left ${
                    isSelected
                      ? "border-ink bg-ink text-bone font-bold shadow-retro-sm"
                      : "border-ink bg-bone text-ink hover:bg-parchment-dark"
                  }`}
                >
                  <span
                    className="w-4 h-4 border border-ink flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: cat.color,
                      color: "#FFFAEF",
                    }}
                  >
                    <Icon size={10} strokeWidth={3} />
                  </span>
                  <span className="truncate">{cat.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div>
          <label className="font-hud text-base tracking-wider text-ink uppercase block mb-1">
            [INCOME SOURCE / TAG]
          </label>
          <div className="grid grid-cols-3 gap-2">
            {["Pocket Money", "Gift", "Salary", "Bonus", "Side Bounty", "Other"].map((src) => (
              <button
                key={src}
                type="button"
                onClick={() => setCategory(src)}
                className={`py-1.5 px-2 border-2 text-xs font-hud uppercase transition-all text-center ${
                  category === src
                    ? "border-ink bg-pine-moss text-bone font-bold shadow-retro-sm"
                    : "border-ink bg-bone text-ink hover:bg-parchment-dark"
                }`}
              >
                {src}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Date & Payment Method */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="font-hud text-base tracking-wider text-ink uppercase block mb-1">
            [DATE]
          </label>
          <input
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full bg-bone border-2 border-ink shadow-retro-sm px-2.5 py-1.5 text-xs text-ink outline-none"
          />
        </div>
        <div>
          <label className="font-hud text-base tracking-wider text-ink uppercase block mb-1">
            [METHOD]
          </label>
          <select
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value)}
            className="w-full bg-bone border-2 border-ink shadow-retro-sm px-2.5 py-1.5 text-xs text-ink outline-none uppercase font-hud"
          >
            {PAYMENT_METHODS.map((pm) => (
              <option key={pm} value={pm}>
                {pm}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Note / Description & Recurring Cadence */}
      <div className="grid grid-cols-3 gap-2">
        <div className="col-span-2">
          <label className="font-hud text-base tracking-wider text-ink uppercase block mb-1">
            [DESCRIPTION / MEMO]
          </label>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={type === "income" ? "e.g. Monthly allowance, Birthday gift" : "e.g. Tavern tab, Supplies, Guild tax"}
            className="w-full bg-bone border-2 border-ink shadow-retro-sm px-3 py-2 text-xs text-ink placeholder:text-ink-muted outline-none font-body"
          />
        </div>
        <div>
          <label className="font-hud text-base tracking-wider text-ink uppercase block mb-1">
            [CADENCE]
          </label>
          <select
            value={recurrence}
            onChange={(e) => setRecurrence(e.target.value)}
            className="w-full bg-bone border-2 border-ink shadow-retro-sm px-2 py-2 text-xs text-ink outline-none uppercase font-hud"
          >
            <option value="none">One-time</option>
            <option value="monthly">Monthly</option>
            <option value="weekly">Weekly</option>
          </select>
        </div>
      </div>

      {/* Submit button */}
      <PixelButton
        type="submit"
        variant={type === "income" ? "pine" : "sunset"}
        hudChar="🪙"
        label={
          isEdit
            ? "SAVE RECORD CHANGES"
            : type === "income"
            ? "RECORD INFLOW (+)"
            : "RECORD EXPENSE OUTFLOW (-)"
        }
        className="w-full mt-2"
      />
    </form>
  );
}
