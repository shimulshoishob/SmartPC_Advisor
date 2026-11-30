"use client";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { bdt, fmtDate } from "@/lib/format";

export default function PriceChart({ records }: { records: { recorded_at: string; amount: number }[] }) {
  return (
    <ResponsiveContainer><LineChart data={records.map((r) => ({ d: fmtDate(r.recorded_at), v: r.amount }))}><CartesianGrid stroke="#e5e5ea" vertical={false} /><XAxis dataKey="d" tick={{ fontSize: 11 }} /><YAxis tick={{ fontSize: 11 }} width={60} domain={["auto", "auto"]} /><Tooltip formatter={(v: any) => bdt(Number(v))} /><Line type="monotone" dataKey="v" stroke="#0071e3" strokeWidth={2} dot /></LineChart></ResponsiveContainer>
  );
}
