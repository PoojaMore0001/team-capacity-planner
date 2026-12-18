import { useCallback, useEffect, useState } from 'react';
import api from './services/api';
import WeeklyGrid from './components/WeeklyGrid';
import AllocationForm from './components/AllocationForm';


function mondayOf(date) {
    const d = new Date(date);
    d.setHours(12, 0, 0, 0);
    const day = d.getDay();
    d.setDate(d.getDate() + (day === 0 ? -6 : 1 - day));
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export default function App() {
    const [members, setMembers] = useState([]), 
          [projects, setProjects] = useState([]), 
          [allocations, setAllocations] = useState([]), 
          [leaves, setLeaves] = useState([]);

    const [weekStart, setWeekStart] = useState(() => mondayOf(new Date())); 
    const [loading, setLoading] = useState(true); 
    const [apiError, setApiError] = useState('');
    const load = useCallback(async () => {
        setLoading(true);
        setApiError('');
        try {
            const [m, p, a, l] = await Promise.all([api.get('/members'), 
                api.get('/projects'), 
                api.get('/allocations'), 
                api.get('/leaves')]);
            setMembers(m.data);
            setProjects(p.data);
            setAllocations(a.data);
            setLeaves(l.data);
        } catch (e) {
            setApiError(e.response?.data?.message || 'Cannot connect to the backend API. Start MongoDB and the backend, then retry.');

        } finally { setLoading(false); }
    }, []);
    useEffect(() => { load();
            }, [load]);
            
    return <main className="min-h-screen">
        <header className="border-b bg-white">
            <div className="mx-auto max-w-7xl px-5 py-4">
                <h1 className="text-xl font-bold">Capacity Planner</h1>
                </div>
        </header>
        <div className="mx-auto max-w-7xl space-y-6 px-5 py-7">
            {
             apiError && 
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
                <span> <strong>API unavailable:</strong> {apiError}</span>
                <button onClick={load} className="rounded-lg border border-rose-300 px-3 py-1.5 font-semibold">Retry</button>
                </div>
            }
            {
             loading ? 
             <div className="rounded-2xl border bg-white p-12 text-center text-slate-500">Loading team capacity…</div> 
                 : <><WeeklyGrid 
                        members={members} 
                        allocations={allocations} 
                        leaves={leaves} 
                        weekStart={weekStart} 
                        onWeekChange={setWeekStart} 
                    />
                 <AllocationForm 
                         members={members} 
                         projects={projects}
                          onCreated={load} 
                    />
                    <Utilization weekStart={weekStart} />
             </>
            }
            </div>
            </main>;
}
        function Stat({ label, value }) 
        { 
        
         return <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                   <p className="text-sm text-slate-500">{label}</p>
               <p className="mt-1 text-2xl font-bold">{value}</p>
            </div> 
        }

       
       
        function Utilization({ weekStart }) 
        { const [data, setData] = useState(null); 
            const [error, setError] = useState('');  //used to hanlde api request
            // send request to backend
            useEffect(() => { api.get('/reports/utilization', 
                {
                    params: { weekStart } }).then(r =>
                         {
                             setData(r.data);  // report received from backend store in this
                             setError('');  //clear old error msg
                        }).catch(e =>     // when api fails this code executes
                            setError(e.response?.data?.message  //try to get error  msg from backend
                             || 'Could not load utilization report.'));  //if not print this
                            }, 
                            [weekStart]);  //call api for new week

                        return <section className="rounded-2xl border bg-white p-5 shadow-sm">
                            <h2 className="text-lg font-semibold">Weekly utilization</h2>
                            <p className="mb-4 text-sm text-slate-500">Under 70% = under · 70–100% = healthy · Above 100% = over</p>
                            {
                      error ? 
                        <p className="text-sm text-rose-700">{error}</p> : !data ? 
                        <p className="text-sm text-slate-500">Loading report…</p> : 
                        <div className="overflow-x-auto">
                        <table className="w-full min-w-[550px] text-left text-sm">
                            <thead className="border-b text-xs uppercase text-slate-500">
                                <tr>
                                    <th className="py-2">Member</th>
                                    <th>Available</th>
                                    <th>Booked</th>
                                    <th>Utilization</th>
                                    <th>Status</th>
                                </tr>
                                </thead>
                            <tbody>{data.members.map(m => <tr key={m.memberId} className="border-b last:border-0">
                                <td className="py-3 font-medium">{m.name}</td>
                                <td>{m.availableHours}h</td>
                                <td>{m.bookedHours}h</td>
                                <td>{m.utilizationPercent}%</td>
                                <td>
                                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold 
                                    ${m.status === 'healthy' ? 'text-emerald-800' :
                                     m.status === 'over' ? ' text-rose-800' : 
                                     m.status === 'on leave' ? 'text-slate-700' : 
                                     'text-amber-800'}`}>{m.status}</span>
                                </td>
                                </tr>
                            )
                        }
                                </tbody>
                                </table>
                                </div>
                                }
                                </section>
                                 }
