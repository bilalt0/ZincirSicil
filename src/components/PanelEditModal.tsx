import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import type { PanelId, PanelCondition } from "@/lib/types";
import {
  PANEL_LABELS,
  PANEL_CONDITION_LABELS,
  PANEL_CONDITION_COLORS,
} from "@/lib/types";

interface PanelEditModalProps {
  open: boolean;
  panelId: PanelId | null;
  currentCondition: PanelCondition;
  onSave: (panelId: PanelId, condition: PanelCondition) => void;
  onClose: () => void;
}

const CONDITIONS: PanelCondition[] = ["original", "painted", "replaced", "damaged"];

const CONDITION_BG: Record<PanelCondition, string> = {
  original: "bg-green-500/20 ring-green-500/50 text-green-400",
  painted: "bg-yellow-500/20 ring-yellow-500/50 text-yellow-400",
  replaced: "bg-orange-500/20 ring-orange-500/50 text-orange-400",
  damaged: "bg-red-500/20 ring-red-500/50 text-red-400",
};

const CONDITION_BG_ACTIVE: Record<PanelCondition, string> = {
  original: "bg-green-500/50 ring-green-400 text-green-300 shadow-lg",
  painted: "bg-yellow-500/50 ring-yellow-400 text-yellow-300 shadow-lg",
  replaced: "bg-orange-500/50 ring-orange-400 text-orange-300 shadow-lg",
  damaged: "bg-red-500/50 ring-red-400 text-red-300 shadow-lg",
};

const CONDITION_ICONS: Record<PanelCondition, string> = {
  original: "✅",
  painted: "🎨",
  replaced: "🔄",
  damaged: "💥",
};

export function PanelEditModal({
  open,
  panelId,
  currentCondition,
  onSave,
  onClose,
}: PanelEditModalProps) {
  if (!panelId) return null;

  const handleSelect = (condition: PanelCondition) => {
    onSave(panelId, condition);
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="font-display text-lg flex items-center gap-2">
            <span>Panel Durumu</span>
          </DialogTitle>
          <DialogDescription className="text-sm text-primary-glow font-medium">
            {PANEL_LABELS[panelId]}
          </DialogDescription>
        </DialogHeader>

        <div className="pt-2 space-y-3">
          <p className="text-xs text-muted-foreground">
            Panel durumunu seçin. Bu değişiklik, aşağıdaki olay formuyla birlikte blockchain'e yazılacaktır.
          </p>

          <div className="grid grid-cols-2 gap-2">
            {CONDITIONS.map((condition) => {
              const isActive = condition === currentCondition;
              return (
                <button
                  key={condition}
                  onClick={() => handleSelect(condition)}
                  className={`
                    flex flex-col items-center gap-2 rounded-xl px-4 py-3 ring-1 transition-all
                    ${isActive ? CONDITION_BG_ACTIVE[condition] : CONDITION_BG[condition]}
                    hover:scale-[1.03] active:scale-[0.97]
                  `}
                >
                  <span className="text-2xl">{CONDITION_ICONS[condition]}</span>
                  <span className="text-xs font-semibold">
                    {PANEL_CONDITION_LABELS[condition]}
                  </span>
                  {isActive && (
                    <span className="text-[10px] opacity-70">Mevcut</span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="rounded-lg bg-surface/60 ring-1 ring-border/40 px-3 py-2 text-[11px] text-muted-foreground">
            💡 Panel değişikliği tek başına kaydedilemez — mutlaka bir olay tipi seçilmeli ve açıklama yazılmalıdır.
          </div>

          <button
            onClick={onClose}
            className="w-full rounded-lg border border-border px-4 py-2 text-sm font-medium hover:bg-secondary/40 transition"
          >
            İptal
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
