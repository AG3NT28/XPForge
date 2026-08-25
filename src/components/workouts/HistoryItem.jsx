import { useState } from "react";
import { ChevronDown, ChevronUp, Trash2 } from "lucide-react";
import { format, parseISO } from "date-fns";
import { sessionVolume, formatDuration } from "../../lib/workouts";
import { useAppDispatch } from "../../context/AppContext";

export default function HistoryItem({ session }) {
  const dispatch = useAppDispatch();
  const [open, setOpen] = useState(false);

  return (
    <div className="ow-quest-card--flat p-3.5 bg-bone">
      <div className="flex items-center justify-between cursor-pointer" onClick={() => setOpen((o) => !o)}>
        <div>
          <h3 className="font-pixel text-sm font-bold text-ink uppercase">{session?.planName || "Combat Session"}</h3>
          <p className="font-hud text-xs text-ink-muted mt-0.5 uppercase">
            {session?.finishedAt ? format(parseISO(session.finishedAt), "d MMM, h:mm a") : "Recent"}
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <span className="font-mono tracking-tight text-sm font-bold text-pine-moss tabular-nums">
            {sessionVolume(session).toLocaleString("en-IN")} KG
          </span>
          <span className="font-hud text-xs text-ink-soft bg-parchment-dark border border-ink px-1.5 py-0.2">
            {formatDuration(session.durationSec)}
          </span>
          {open ? <ChevronUp size={16} className="text-ink" /> : <ChevronDown size={16} className="text-ink" />}
        </div>
      </div>

      {open && (
        <div className="mt-3 pt-3 border-t-2 border-dotted border-border-tan space-y-2">
          {session.exercises.map((ex) => (
            <div key={ex.id} className="bg-parchment-light border border-ink p-2">
              <p className="font-pixel text-xs font-bold text-ink uppercase">{ex.name}</p>
              <p className="font-hud text-xs text-ink-soft mt-0.5">
                {ex.sets.map((s) => `${s.weight}KG × ${s.reps}`).join("  •  ")}
              </p>
            </div>
          ))}
          <button
            onClick={() => confirm("Delete this combat chronicle?") && dispatch({ type: "DELETE_WORKOUT_HISTORY", payload: { id: session.id } })}
            className="flex items-center gap-1 font-hud text-xs text-sunset uppercase pt-1 hover:underline"
          >
            <Trash2 size={12} /> DELETE CHRONICLE ENTRY
          </button>
        </div>
      )}
    </div>
  );
}
