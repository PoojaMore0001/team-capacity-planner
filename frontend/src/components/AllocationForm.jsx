import { useState } from 'react';
import api from '../services/api';
export default function AllocationForm({ members, projects, onCreated }) { // backend parent kdun front end child la props ale
    const [form, setForm] = useState( // ieth state manage hote ani drop down mahe dakvto member nad project
        {
            memberId: '',
            projectId: '',
            startDate: '2026-12-14',
            endDate: '2026-12-18',
            hoursPerDay: 4
        });

    const [error, setError] = useState('');
    const [conflicts, setConflicts] = useState([]);
    const [saving, setSaving] = useState(false); // when click on allocation button
    const change = e => setForm(
        {
            ...form, [e.target.name]: e.target.value
        });

    async function submit(e) {
        e.preventDefault();
        setError('');
        setConflicts([]);
        setSaving(true);
        try {
            await api.post('/allocations',
                { ...form, hoursPerDay: Number(form.hoursPerDay) });
            setError('');
            onCreated();
        } catch (err) {
            setError(err.response?.data?.message ||
                'Could not save allocation. Check whether the API is running.');
            setConflicts(err.response?.data?.conflicts || []);
        } finally {
            setSaving(false);
        }
    }


    return <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="mb-4 text-lg font-semibold">Create allocation</h2>
       

                <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
                 <label className="text-sm font-medium">Member

                       <select required name="memberId" value={form.memberId} 
                            onChange={change} className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2.5">
                            <option value="">Select member</option>
                             {
                               members.map(m => 
                            <option key={m._id} value={m._id}>{m.name} ({m.dailyCapacityHours}h/day)</option>
                             )}
                        </select>
                 </label>


            <label className="text-sm font-medium">Project
                <select required name="projectId" value={form.projectId} 
                   onChange={change} className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2.5">
                    <option value="">Select project</option>
                    {
                       projects.map(p =>
                         <option key={p._id} value={p._id}>{p.name} · {p.client}</option>
                    )}
                </select>
            </label>


            <label className="text-sm font-medium">Start date
                <input required type="date" name="startDate" value={form.startDate} 
                     onChange={change} className="mt-1 w-full rounded-lg border border-slate-300 p-2.5" />
            </label>


            <label className="text-sm font-medium">End date
                <input required type="date" name="endDate" value={form.endDate} 
                onChange={change} className="mt-1 w-full rounded-lg border border-slate-300 p-2.5" />
            </label>


            <label className="text-sm font-medium sm:col-span-2">Hours per working day
                <input required type="number" min="0.1" max="24" step="0.5" name="hoursPerDay" value={form.hoursPerDay} 
                   onChange={change} className="mt-1 w-full rounded-lg border border-slate-300 p-2.5" />
            </label>


            <button disabled=
            {
                saving || !members.length || !projects.length
            
            } className="rounded-lg bg-indigo-600 px-4 py-2.5 font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 sm:col-span-2">
                {
                  saving ? 'Saving…' : 'Create allocation'
                }
            </button>
        </form>

            {
               error && 
                <div role="alert" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">
                    <p className="font-semibold">{error}</p>
                    {
                      conflicts.length > 0 && <>
                      <p className="mt-2 font-medium">Conflicting working days:</p>
                      <ul className="mt-1 list-inside list-disc">
                        {
                          conflicts.map(c => 
                          <li key={c.date}>{c.date}: capacity {c.capacity}h, already booked {c.alreadyBooked}h, requested {c.requested}h
                          </li>
                        )
                        }
                        </ul>
                        </>
                        }
                        </div>
                        
                        }
    </section>;
}
