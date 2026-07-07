"use client";

import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from "recharts";

type DataPoint = { time: number; points: number };
type TeamLine = { name: string; color: string; data: DataPoint[] };

type Props = {
  teams: TeamLine[];
};

function formatTime(ts: number) {
  const d = new Date(ts);
  return `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
}

function formatDate(ts: number) {
  const d = new Date(ts);
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`;
}

export default function ScoreboardChart({ teams }: Props) {
  if (!teams || teams.length === 0) return null;

  const allTimes = [...new Set(teams.flatMap((t) => t.data.map((d) => d.time)))].sort(
    (a, b) => a - b,
  );

  const chartData = allTimes.map((time) => {
    const point: Record<string, number> = { time };
    for (const team of teams) {
      let score = 0;
      for (const dp of team.data) {
        if (dp.time <= time) score = dp.points;
        else break;
      }
      point[team.name] = score;
    }
    return point;
  });

  const maxScore = Math.max(...teams.map((t) => t.data[t.data.length - 1]?.points ?? 0));

  return (
    <div className="mb-8 rounded-2xl border border-white/10 bg-[#0a0a0a] p-6">
      <div className="mb-4">
        <h2 className="text-lg font-bold text-white">Score Progression</h2>
      </div>
      <div className="h-[400px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 10, right: 20, bottom: 30, left: 10 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
            <XAxis
              dataKey="time"
              type="number"
              domain={[allTimes[0], allTimes[allTimes.length - 1]]}
              tickFormatter={(ts) => {
                const d = new Date(ts);
                const hours = d.getUTCHours();
                if (hours === 0 || ts === allTimes[0]) return formatDate(ts);
                return formatTime(ts);
              }}
              tick={{ fill: "rgba(255,255,255,0.4)", fontSize: 11 }}
              stroke="rgba(255,255,255,0.1)"
              tickLine={false}
            />
            <YAxis
              tick={{ fill: "rgba(255,255,255,0.4)", fontSize: 11 }}
              stroke="rgba(255,255,255,0.1)"
              tickLine={false}
              domain={[0, Math.ceil(maxScore * 1.05)]}
              tickFormatter={(v: number) =>
                v >= 1000 ? `${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}k` : String(v)
              }
            />
            <Tooltip
              contentStyle={{
                background: "#111",
                border: "1px solid rgba(255,255,255,0.15)",
                borderRadius: 8,
                color: "#fff",
                fontSize: 12,
              }}
              labelFormatter={(ts) => new Date(Number(ts)).toUTCString()}
              formatter={(value, name) => [value, name]}
            />
            <Legend
              wrapperStyle={{ fontSize: 12, color: "rgba(255,255,255,0.7)" }}
              iconType="circle"
              iconSize={8}
            />
            {teams.map((team) => (
              <Line
                key={team.name}
                type="stepAfter"
                dataKey={team.name}
                stroke={team.color}
                strokeWidth={2}
                dot={{ r: 3, fill: team.color, stroke: team.color }}
                activeDot={{ r: 5 }}
                connectNulls
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
