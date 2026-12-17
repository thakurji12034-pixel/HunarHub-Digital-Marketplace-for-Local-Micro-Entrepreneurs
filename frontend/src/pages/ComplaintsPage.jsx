import { useEffect, useState, useCallback } from 'react';
import { MessageSquareWarning } from 'lucide-react';
import { api } from '../api/client';
import { formatDate, STATUS_COLORS } from '../utils/format';
import { ErrorBanner, LoadingSpinner } from '../components/StateViews';

export default function ComplaintsPage() {
  const [complaints, setComplaints] = useState([]);
  const [entrepreneurs, setEntrepreneurs] = useState([]);
  const [relatedType, setRelatedType] = useState('order');
  const [againstEntrepreneurId, setAgainstEntrepreneurId] = useState('');
  const [relatedRef, setRelatedRef] = useState('');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [cRes, eRes] = await Promise.all([
        api.get('/complaints/mine'),
        api.get('/marketplace/entrepreneurs?limit=50'),
      ]);
      setComplaints(cRes.data.complaints || []);
      setEntrepreneurs(eRes.data.entrepreneurs || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load support tickets');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMsg('');
    try {
      await api.post('/complaints', {
        relatedType,
        againstEntrepreneurId: againstEntrepreneurId || undefined,
        relatedRef: relatedRef.trim(),
        subject: subject.trim(),
        description: description.trim(),
      });
      setSubject('');
      setDescription('');
      setRelatedRef('');
      setMsg('Complaint raised. Our admin team will review it shortly.');
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not submit complaint');
    }
  };

  if (loading) return <LoadingSpinner label="Loading support tickets..." />;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <form onSubmit={handleSubmit} className="lg:col-span-5 card-craft p-6 space-y-4">
        <h1 className="font-display text-2xl font-bold text-stone-900 flex items-center gap-2">
          <MessageSquareWarning className="w-5 h-5 text-[#C2410C]" /> Raise a Dispute / Help
        </h1>
        <ErrorBanner message={error} />
        {msg && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold">
            {msg}
          </div>
        )}

        <div>
          <label className="block text-xs font-bold mb-1">Issue Category</label>
          <select
            value={relatedType}
            onChange={(e) => setRelatedType(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm bg-white"
          >
            <option value="order">Product Order Issue</option>
            <option value="service_request">Service Booking Issue</option>
            <option value="platform">General Platform Help</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold mb-1">Artisan / Vendor (Optional)</label>
          <select
            value={againstEntrepreneurId}
            onChange={(e) => setAgainstEntrepreneurId(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm bg-white"
          >
            <option value="">Platform / Not Specific</option>
            {entrepreneurs.map((ent) => (
              <option key={ent._id} value={ent._id}>
                {ent.businessName} ({ent.city})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold mb-1">Order # or Service Reference</label>
          <input
            type="text"
            value={relatedRef}
            onChange={(e) => setRelatedRef(e.target.value)}
            placeholder="e.g. HH-260103"
            className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-bold mb-1">Subject</label>
          <input
            type="text"
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Short summary of the issue"
            className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-bold mb-1">Description</label>
          <textarea
            rows={3}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Explain what happened..."
            className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
          />
        </div>

        <button
          type="submit"
          className="w-full py-3 rounded-xl bg-[#C2410C] text-white font-bold text-sm hover:bg-[#9A3412] cursor-pointer"
        >
          Submit Complaint
        </button>
      </form>

      <div className="lg:col-span-7 space-y-4">
        <h2 className="font-display text-2xl font-bold text-stone-900">Your Support Tickets ({complaints.length})</h2>
        {complaints.length === 0 ? (
          <div className="card-craft p-8 text-center text-sm text-stone-500">
            No complaints raised yet.
          </div>
        ) : (
          complaints.map((c) => (
            <div key={c._id} className="card-craft p-5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-stone-900">{c.subject}</span>
                <span className={`px-3 py-0.5 rounded-full border text-xs font-bold uppercase ${STATUS_COLORS[c.status] || ''}`}>
                  {c.status.replace('_', ' ')}
                </span>
              </div>
              <p className="text-sm text-stone-600">{c.description}</p>
              {c.adminNotes && (
                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-stone-800">
                  <strong>Admin Response:</strong> {c.adminNotes}
                </div>
              )}
              <div className="text-xs text-stone-400">
                {c.relatedType.replace('_', ' ')} {c.relatedRef ? `· ${c.relatedRef}` : ''} · {formatDate(c.createdAt)}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
