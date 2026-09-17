import type { ActivityStore } from "../types";
import { buildHeatmap } from "../lib/activity";

interface ActivityHeatmapProps {
  activity: ActivityStore;
  weeks?: number;
}

function levelClass(count: number, future: boolean): string {
  if (future) return "bg-transparent";
  if (count === 0) return "bg-gray-100 dark:bg-gray-700";
  if (count < 10) return "bg-emerald-200 dark:bg-emerald-900";
  if (count < 30) return "bg-emerald-400 dark:bg-emerald-700";
  return "bg-emerald-600 dark:bg-emerald-500";
}

const DAY_LABELS = ["日", "一", "二", "三", "四", "五", "六"];

export default function ActivityHeatmap({ activity, weeks = 16 }: ActivityHeatmapProps) {
  const columns = buildHeatmap(activity, weeks);

  return (
    <div className="overflow-x-auto" data-testid="activity-heatmap">
      <div className="flex gap-1 min-w-max">
        <div className="flex flex-col gap-1 pr-1 text-[10px] leading-3 text-gray-400 dark:text-gray-500">
          {DAY_LABELS.map((label, i) => (
            <div key={label} className="h-3 flex items-center">{i % 2 === 1 ? label : ""}</div>
          ))}
        </div>
        {columns.map((col, i) => (
          <div key={i} className="flex flex-col gap-1">
            {col.map((cell) => (
              <div
                key={cell.date}
                title={cell.future ? "" : `${cell.date}：${cell.count} 次複習`}
                className={`w-3 h-3 rounded-sm ${levelClass(cell.count, cell.future)}`}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="flex items-center justify-end gap-1 mt-2 text-[10px] text-gray-400 dark:text-gray-500">
        <span>少</span>
        <div className="w-3 h-3 rounded-sm bg-gray-100 dark:bg-gray-700" />
        <div className="w-3 h-3 rounded-sm bg-emerald-200 dark:bg-emerald-900" />
        <div className="w-3 h-3 rounded-sm bg-emerald-400 dark:bg-emerald-700" />
        <div className="w-3 h-3 rounded-sm bg-emerald-600 dark:bg-emerald-500" />
        <span>多</span>
      </div>
    </div>
  );
}
