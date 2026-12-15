function isoDate(date) { return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`; }
function getWeekDates(weekStart) { return Array.from({length:5},(_,i)=>{const d=new Date(`${weekStart}T12:00:00`);d.setDate(d.getDate()+i);return isoDate(d);}); }
export default function WeeklyGrid({ members, allocations, leaves, weekStart, onWeekChange }) {
  const dates=getWeekDates(weekStart);
  function cellFor(member,date) {
    const onLeave=leaves.some(l=>String(l.memberId?._id||l.memberId)===String(member._id)&&l.startDate<=date&&l.endDate>=date);
    const booked=allocations.filter(a=>String(a.memberId?._id||a.memberId)===String(member._id)&&a.startDate<=date&&a.endDate>=date).reduce((sum,a)=>sum+Number(a.hoursPerDay),0);
    const capacity=onLeave?0:member.dailyCapacityHours;
    const state=onLeave?'leave':booked===0?'free':booked>=capacity?'full':'partial';
    const styles={leave:'bg-rose-100 text-rose-800',free:'bg-emerald-50 text-emerald-700',partial:'bg-amber-100 text-amber-800',full:'bg-slate-200 text-slate-800'};
    return <div key={date} title={onLeave?'On leave':`${booked} booked / ${capacity} capacity`} className={`min-w-20 rounded-lg px-2 py-3 text-center text-sm font-semibold ${styles[state]}`}>{onLeave?'Leave':`${booked} / ${capacity}`}</div>;
  }
  const move=(amount)=>{const d=new Date(`${weekStart}T12:00:00`);d.setDate(d.getDate()+amount*7);onWeekChange(isoDate(d));};
  return <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-semibold">Weekly team capacity</h2><p className="text-sm text-slate-500">Booked hours / daily capacity</p></div><div className="flex items-center gap-2"><button onClick={()=>move(-1)} className="rounded-lg border px-3 py-2 hover:bg-slate-50">← Previous</button><span className="text-sm font-medium">{dates[0]} – {dates[4]}</span><button onClick={()=>move(1)} className="rounded-lg border px-3 py-2 hover:bg-slate-50">Next →</button></div></div>
    <div className="overflow-x-auto"><div className="min-w-[760px]"><div className="grid grid-cols-[190px_repeat(5,minmax(0,1fr))] gap-2 border-b pb-3 text-xs font-semibold uppercase tracking-wide text-slate-500"><div>Team member</div>{dates.map(d=><div key={d} className="text-center">{new Date(`${d}T12:00:00`).toLocaleDateString('en-IN',{weekday:'short'})}<div className="mt-1 text-slate-400">{d.slice(5)}</div></div>)}</div>
    {members.map(m=><div key={m._id} className="grid grid-cols-[190px_repeat(5,minmax(0,1fr))] items-center gap-2 border-b py-3 last:border-0"><div><p className="font-medium">{m.name}</p><p className="text-xs text-slate-500">{m.role} · {m.dailyCapacityHours}h/day</p></div>{dates.map(d=>cellFor(m,d))}</div>)}
    {members.length===0&&<p className="py-8 text-center text-sm text-slate-500">No team members found. Seed the database to get started.</p>}</div></div>
    <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-600">{[['bg-emerald-100','Free'],['bg-amber-100','Partly booked'],['bg-slate-200','Full'],['bg-rose-100','On leave']].map(([c,l])=><span key={l} className="flex items-center gap-2"><i className={`h-3 w-3 rounded ${c}`}/>{l}</span>)}</div>
  </section>;
}
