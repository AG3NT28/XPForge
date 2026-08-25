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
  Pencil,
  Trash2,
  CreditCard,
  Banknote,
  Building2,
  Smartphone,
} from "lucide-react";
import { formatCurrency, getCategoryMeta } from "../../lib/finance";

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

const PAYMENT_ICON_MAP = {
  Card: CreditCard,
  Cash: Banknote,
  "Bank Transfer": Building2,
  "Digital Wallet": Smartphone,
  "UPI / Digital": Smartphone,
};

export default function TransactionItem({ transaction, currency = "₹", onEdit, onDelete }) {
  const isIncome = transaction.type === "income";
  const meta = getCategoryMeta(transaction.category);
  const IconComponent = isIncome ? Banknote : (ICON_MAP[meta.icon] || Tag);
  const PayIcon = PAYMENT_ICON_MAP[transaction.paymentMethod] || CreditCard;

  return (
    <div className="ow-quest-card--flat p-3 flex items-center justify-between gap-3 bg-bone">
      {/* Category Icon */}
      <div
        className="w-8 h-8 border border-ink flex items-center justify-center shrink-0 shadow-retro-sm"
        style={{
          backgroundColor: isIncome ? "#2F6E4F" : (meta.color || "#2E5DD6"),
          color: "#FFFAEF",
        }}
      >
        <IconComponent size={16} strokeWidth={2.2} />
      </div>

      {/* Details */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className="font-pixel text-sm font-semibold text-ink truncate">
            {transaction.note ? transaction.note : (isIncome ? "Income / Inflow" : transaction.category)}
          </p>
        </div>

        <div className="flex items-center gap-2 mt-0.5 font-hud text-xs text-ink-soft flex-wrap">
          <span className={`px-1 border border-ink uppercase text-[11px] font-bold ${isIncome ? "bg-pine-moss/20 text-pine-moss" : "bg-parchment-light"}`}>
            {transaction.category}
          </span>
          <span>{transaction.date}</span>
          {transaction.paymentMethod && (
            <span className="flex items-center gap-0.5 uppercase">
              <PayIcon size={10} />
              {transaction.paymentMethod}
            </span>
          )}
        </div>
      </div>

      {/* Amount & Actions */}
      <div className="flex items-center gap-2 shrink-0">
        <div
          className={`text-right font-mono tracking-tight text-base font-bold tabular-nums ${
            isIncome ? "text-pine-moss" : "text-sunset"
          }`}
        >
          {isIncome ? "+" : "-"}{formatCurrency(transaction.amount, currency)}
        </div>

        <div className="flex items-center gap-1 ml-1">
          {onEdit && (
            <button
              onClick={() => onEdit(transaction)}
              className="p-1 border border-ink bg-bone hover:bg-parchment-dark shadow-retro-sm text-ink"
              aria-label="Edit expense"
            >
              <Pencil size={12} />
            </button>
          )}
          {onDelete && (
            <button
              onClick={() => {
                if (confirm("Delete this expense entry?")) {
                  onDelete(transaction.id);
                }
              }}
              className="p-1 border border-ink bg-bone hover:bg-sunset hover:text-bone shadow-retro-sm text-ink"
              aria-label="Delete expense"
            >
              <Trash2 size={12} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
