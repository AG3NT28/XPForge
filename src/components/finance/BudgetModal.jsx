import { useState } from "react";
import { useAppDispatch, useAppState } from "../../context/AppContext";
import { EXPENSE_CATEGORIES } from "../../lib/finance";
import PixelButton from "../pixel/PixelButton";

export default function BudgetModal({ onDone }) {
  const dispatch = useAppDispatch();
  const state = useAppState();
  const currentFinances = state.finances || {};

  const [currency] = useState("₹");
  const [monthlyBudget, setMonthlyBudget] = useState(
    currentFinances.monthlyBudget !== undefined ? String(currentFinances.monthlyBudget) : "25000"
  );
  const [categoryBudgets, setCategoryBudgets] = useState({
    ...(currentFinances.categoryBudgets || {}),
  });

  const handleCategoryChange = (catName, value) => {
    const num = Math.max(0, parseFloat(value) || 0);
    setCategoryBudgets((prev) => ({
      ...prev,
      [catName]: num,
    }));
  };

  const handleSave = (e) => {
    e.preventDefault();
    dispatch({
      type: "SET_FINANCE_SETTINGS",
      payload: {
        currency: "₹",
        monthlyBudget: Math.max(0, parseFloat(monthlyBudget) || 0),
        categoryBudgets,
      },
    });
    onDone();
  };

  return (
    <form onSubmit={handleSave} className="space-y-4">
      {/* Currency Selection */}
      <div>
        <label className="font-hud text-base tracking-wider text-ink uppercase block mb-1">
          [COINAGE DENOMINATION]
        </label>
        <div className="inline-flex items-center gap-2 py-1.5 px-3 bg-ink text-bone font-hud text-sm border-2 border-ink shadow-retro-sm font-bold uppercase">
          <span>🪙 INDIAN RUPEE (₹)</span>
          <span className="text-gold-sand">• LOCKED AS PRIMARY CURRENCY</span>
        </div>
      </div>

      {/* Monthly Budget Target */}
      <div>
        <label className="font-hud text-base tracking-wider text-ink uppercase block mb-1">
          [MONTHLY VAULT SPENDING CEILING]
        </label>
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 font-pixel text-lg font-bold text-ink">
            {currency}
          </span>
          <input
            type="number"
            inputMode="decimal"
            min="0"
            step="10"
            value={monthlyBudget}
            onChange={(e) => setMonthlyBudget(e.target.value)}
            className="w-full bg-bone border-2 border-ink shadow-retro-sm pl-8 pr-3 py-2 font-mono text-lg font-bold text-ink outline-none"
          />
        </div>
      </div>

      {/* Category Budgets */}
      <div>
        <label className="font-hud text-base tracking-wider text-ink uppercase block mb-1">
          [CATEGORY ALLOCATIONS]
        </label>
        <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1 scrollbar-thin">
          {EXPENSE_CATEGORIES.map((cat) => {
            const val = categoryBudgets[cat.name] ?? 0;
            return (
              <div
                key={cat.id}
                className="flex items-center justify-between gap-2 bg-bone border border-ink px-2.5 py-1.5"
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className="w-2.5 h-2.5 border border-ink shrink-0"
                    style={{ backgroundColor: cat.color }}
                  />
                  <span className="font-hud text-xs text-ink uppercase truncate">{cat.name}</span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <span className="font-hud text-xs text-ink">{currency}</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="10"
                    value={val === 0 ? "" : val}
                    placeholder="0"
                    onChange={(e) => handleCategoryChange(cat.name, e.target.value)}
                    className="w-18 bg-parchment-light border border-ink px-1.5 py-0.5 font-pixel text-xs text-ink text-right outline-none"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Save Button */}
      <PixelButton
        type="submit"
        variant="sunset"
        hudChar="✓"
        label="SAVE VAULT SETTINGS"
        className="w-full mt-2"
      />
    </form>
  );
}
