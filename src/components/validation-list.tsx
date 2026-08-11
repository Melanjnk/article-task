import type { ValidationResult } from "@/domain/validation";

const STATUS_STYLES: Record<
  ValidationResult["status"],
  string
> = {
  pass: "bg-emerald-50 text-emerald-800 border-emerald-200",
  warning: "bg-amber-50 text-amber-900 border-amber-200",
  error: "bg-red-50 text-red-800 border-red-200",
};

export function ValidationList({
  title,
  items,
}: {
  title: string;
  items: ValidationResult[];
}) {
  if (items.length === 0) {
    return (
      <section className="min-w-0 rounded-lg border border-slate-200 bg-white p-4">
        <h3 className="text-sm font-semibold text-slate-800">{title}</h3>
        <p className="mt-2 text-sm text-slate-500">None</p>
      </section>
    );
  }

  return (
    <section className="min-w-0 rounded-lg border border-slate-200 bg-white p-4">
      <h3 className="text-sm font-semibold text-slate-800">
        {title}{" "}
        <span className="font-normal text-slate-500">({items.length})</span>
      </h3>
      <ul className="mt-3 space-y-2">
        {items.map((item, index) => (
          <li
            key={`${item.ruleId}-${item.title}-${index}`}
            className={`min-w-0 overflow-hidden rounded-md border px-3 py-2 text-sm ${STATUS_STYLES[item.status]}`}
          >
            <div className="font-medium break-words">{item.title}</div>
            <p className="mt-1 break-all opacity-90 [overflow-wrap:anywhere]">
              {item.message}
            </p>
            {item.location ? (
              <p className="mt-1 break-all text-xs opacity-70 [overflow-wrap:anywhere]">
                Location: {item.location}
              </p>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
