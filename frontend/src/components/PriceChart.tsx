"use client";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { bdt, fmtDate } from "@/lib/format";

export default function PriceChart({ records }: { records: { recorded_at: string; amount: number }[] }) {
  return (
    <ResponsiveContainer><LineChart data={records.map((r) => ({ d: fmtDate(r.recorded_at), v: r.amount }))}><CartesianGrid stroke="rgb(var(--c-line))" vertical={false} /><XAxis dataKey="d" tick={{ fontSize: 11, fill: "rgb(var(--c-muted))" }} /><YAxis tick={{ fontSize: 11, fill: "rgb(var(--c-muted))" }} width={60} domain={["auto", "auto"]} /><Tooltip contentStyle={{ background: "rgb(var(--c-card))", border: "1px solid rgb(var(--c-line))", borderRadius: 12, color: "rgb(var(--c-ink))" }} formatter={(v: any) => bdt(Number(v))} /><Line type="monotone" dataKey="v" stroke="rgb(var(--c-accent))" strokeWidth={2} dot /></LineChart></ResponsiveContainer>
  );
}
