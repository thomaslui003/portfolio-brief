"use client";

export const DESK_VIEWS = [
  { id: "decision", key: "1", label: "Decision", hint: "Stance, attention, actions" },
  { id: "book", key: "2", label: "Book", hint: "Weights, valuation, clusters" },
  { id: "tape", key: "3", label: "Tape", hint: "Premarket, rotation, KPIs" },
  { id: "names", key: "4", label: "Names", hint: "Thesis, ratings, gates" },
  { id: "note", key: "5", label: "Note", hint: "Full source brief" },
] as const;

export type DeskViewId = (typeof DESK_VIEWS)[number]["id"];

export function isDeskView(v: string): v is DeskViewId {
  return DESK_VIEWS.some((x) => x.id === v);
}

type Props = {
  active: DeskViewId;
  onChange: (id: DeskViewId) => void;
};

export function ViewSwitcher({ active, onChange }: Props) {
  return (
    <div className="view-switch-wrap">
      <div
        className="view-switch"
        role="tablist"
        aria-label="Desk perspectives"
      >
        {DESK_VIEWS.map((v) => {
          const isActive = active === v.id;
          return (
            <button
              key={v.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={isActive ? "is-active" : undefined}
              title={`${v.hint} (Shortcut: ${v.key})`}
              onClick={() => onChange(v.id)}
            >
              <span className="view-switch__top">
                <span className="view-switch__label">{v.label}</span>
                <kbd className="view-switch__key" aria-hidden="true">
                  {v.key}
                </kbd>
              </span>
              <span className="view-switch__hint">{v.hint}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
