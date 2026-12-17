import { useEffect, useState, useCallback } from 'react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from 'recharts';
import {
  BarChart3,
  UserCheck,
  Tags,
  Activity,
  Scale,
  Users,
  Check,
  X,
} from 'lucide-react';
import { api } from '../api/client';
import { formatDate, formatINR, STATUS_COLORS } from '../utils/format';
import { LoadingSpinner, ErrorBanner } from '../components/StateViews';

const ADMIN_TABS = [
  { key: 'analytics', label: 'Analytics & KPIs', icon: BarChart3 },
  { key: 'approvals', label: 'Approvals', icon: UserCheck },
  { key: 'categories', label: 'Categories', icon: Tags },
  { key: 'activity', label: 'Orders & Requests', icon: Activity },
  { key: 'disputes', label: 'Disputes', icon: Scale },
  { key: 'users', label: 'Users', icon: Users },
];

export default function AdminDashboardPage() {
  const [tab, setTab] = useState('analytics');
  const [analytics, setAnalytics] = useState(null);
  const [entrepreneurs, setEntrepreneurs] = useState([]);
  const [categories, setCategories] = useState([]);
  const [activity, setActivity] = useState({ orders: [], requests: [] });
  const [complaints, setComplaints] = useState([]);
  const [users, setUsers] = useState([]);
  const [catForm, setCatForm] = useState({ name: '', nameHi: '', description: '', skillsText: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');

  const loadAdmin = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [aRes, eRes, cRes, actRes, compRes, uRes] = await Promise.all([
        api.get('/admin/analytics'),
        api.get('/admin/entrepreneurs'),
        api.get('/admin/categories'),
        api.get('/admin/activity'),
        api.get('/admin/complaints'),
        api.get('/admin/users'),
      ]);
      setAnalytics(aRes.data);
      setEntrepreneurs(eRes.data.entrepreneurs || []);
      setCategories(cRes.data.categories || []);
      setActivity(actRes.data || { orders: [], requests: [] });
      setComplaints(compRes.data.complaints || []);
      setUsers(uRes.data.users || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load admin control panel');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdmin();
  }, [loadAdmin]);

  const notify = (t) => {
    setMsg(t);
    setTimeout(() => setMsg(''), 3000);
  };

  const verifyEnt = async (id, status) => {
    try {
      await api.patch(`/admin/entrepreneurs/${id}/verify`, { status });
      notify(`Entrepreneur marked as ${status}`);
      loadAdmin();
    } catch (err) {
      setError(err.response?.data?.message || 'Verification failed');
    }
  };

  const toggleUserStatus = async (id, current) => {
    try {
      const next = current === 'active' ? 'blocked' : 'active';
      await api.patch(`/admin/users/${id}/status`, { status: next });
      notify(`User account ${next}`);
      loadAdmin();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update user');
    }
  };

  const updateComplaint = async (id, status, adminNotes) => {
    try {
      await api.patch(`/admin/complaints/${id}`, { status, adminNotes });
      notify(`Complaint updated to ${status}`);
      loadAdmin();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update dispute');
    }
  };

  const createCategory = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/categories', {
        name: catForm.name,
        nameHi: catForm.nameHi,
        description: catForm.description,
        suggestedSkills: catForm.skillsText.split(',').map((s) => s.trim()).filter(Boolean),
      });
      setCatForm({ name: '', nameHi: '', description: '', skillsText: '' });
      notify('Category added!');
      loadAdmin();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not add category');
    }
  };

  if (loading) return <LoadingSpinner label="Loading HunarHub Admin Panel..." />;
  const kpis = analytics?.kpis || {};

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold text-stone-900">HunarHub Admin Control Panel</h1>
          <p className="text-sm text-stone-600 mt-1">
            Platform KPIs, artisan verifications, categories, order monitoring &amp; disputes
          </p>
        </div>
        <div className="px-3.5 py-2 rounded-xl bg-amber-100 text-[#9A3412] text-xs font-bold">
          {kpis.pendingApprovals || 0} Pending Approvals
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 pb-2 border-b border-stone-200">
        {ADMIN_TABS.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition cursor-pointer ${
                tab === t.key
                  ? 'bg-[#14532D] text-white'
                  : 'bg-white border border-stone-300 text-stone-700 hover:bg-amber-50'
              }`}
            >
              <Icon className="w-4 h-4" /> {t.label}
            </button>
          );
        })}
      </div>

      <ErrorBanner message={error} onRetry={loadAdmin} />
      {msg && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold">
          {msg}
        </div>
      )}

      {/* ANALYTICS */}
      {tab === 'analytics' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              { label: 'Registered Entrepreneurs', val: kpis.registeredEntrepreneurs, sub: `${kpis.approvedEntrepreneurs} approved · ${kpis.pendingApprovals} pending` },
              { label: 'Active Users', val: kpis.activeUsers, sub: 'Customers + Artisans + Admin' },
              { label: 'Service Conversion Rate', val: `${kpis.serviceConversionRate}%`, sub: `${kpis.completedRequests} of ${kpis.totalRequests} completed` },
              { label: 'Product Sales Volume', val: formatINR(kpis.productSalesVolume), sub: `${kpis.totalOrders} non-cancelled COD orders` },
              { label: 'Avg Entrepreneur Earnings', val: formatINR(kpis.avgEntrepreneurEarnings), sub: 'Across approved artisans' },
              { label: 'Customer Satisfaction', val: `${kpis.customerSatisfaction} ★`, sub: `Across ${kpis.totalReviews} verified reviews` },
            ].map((c) => (
              <div key={c.label} className="card-craft p-5">
                <div className="text-xs font-bold text-stone-500 uppercase">{c.label}</div>
                <div className="text-2xl sm:text-3xl font-extrabold text-[#14532D] mt-1">{c.val}</div>
                <div className="text-xs text-stone-500 mt-1">{c.sub}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="card-craft p-6">
              <h2 className="font-display text-lg font-bold mb-4">Artisans &amp; Earnings by Category</h2>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics?.categoryBreakdown || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                    <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="entrepreneurs" name="Artisans" fill="#C2410C" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="earnings" name="Earnings (INR)" fill="#14532D" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card-craft p-6">
              <h2 className="font-display text-lg font-bold mb-4">Monthly Orders &amp; Service Requests</h2>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={analytics?.monthlyTrend || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="orders" name="Product Orders" stroke="#C2410C" strokeWidth={3} />
                    <Line type="monotone" dataKey="requests" name="Service Bookings" stroke="#14532D" strokeWidth={3} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* APPROVALS */}
      {tab === 'approvals' && (
        <div className="space-y-3">
          {entrepreneurs.map((ent) => (
            <div key={ent._id} className="card-craft p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-stone-900">{ent.businessName}</span>
                  <span className={`px-2.5 py-0.5 rounded-full border text-[11px] font-bold uppercase ${STATUS_COLORS[ent.verificationStatus] || ''}`}>
                    {ent.verificationStatus}
                  </span>
                </div>
                <div className="text-xs text-stone-600 mt-0.5">
                  Owner: {ent.user?.name} ({ent.user?.email}) · {ent.categoryName} · {ent.city}
                </div>
              </div>
              <div className="flex gap-2">
                {ent.verificationStatus !== 'approved' && (
                  <button
                    type="button"
                    onClick={() => verifyEnt(ent._id, 'approved')}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#14532D] text-white text-xs font-bold cursor-pointer"
                  >
                    <Check className="w-4 h-4" /> Approve
                  </button>
                )}
                {ent.verificationStatus !== 'rejected' && (
                  <button
                    type="button"
                    onClick={() => verifyEnt(ent._id, 'rejected')}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-rose-300 text-rose-700 text-xs font-bold cursor-pointer"
                  >
                    <X className="w-4 h-4" /> Reject
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* CATEGORIES */}
      {tab === 'categories' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={createCategory} className="lg:col-span-4 card-craft p-5 space-y-3">
            <h2 className="font-display text-lg font-bold">Add Category</h2>
            <input
              type="text"
              required
              placeholder="Category Name (e.g. Weaver)"
              value={catForm.name}
              onChange={(e) => setCatForm((c) => ({ ...c, name: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
            />
            <input
              type="text"
              placeholder="Hindi Label (Optional)"
              value={catForm.nameHi}
              onChange={(e) => setCatForm((c) => ({ ...c, nameHi: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
            />
            <input
              type="text"
              placeholder="Suggested Skills (comma separated)"
              value={catForm.skillsText}
              onChange={(e) => setCatForm((c) => ({ ...c, skillsText: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
            />
            <textarea
              rows={2}
              placeholder="Description"
              value={catForm.description}
              onChange={(e) => setCatForm((c) => ({ ...c, description: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-stone-300 text-sm"
            />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-[#C2410C] text-white font-bold text-sm cursor-pointer">
              Add Category
            </button>
          </form>

          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {categories.map((cat) => (
              <div key={cat._id} className="card-craft p-4 space-y-1.5">
                <div className="font-bold text-stone-900">
                  {cat.name} {cat.nameHi ? `(${cat.nameHi})` : ''}
                </div>
                <p className="text-xs text-stone-600">{cat.description}</p>
                <div className="text-[11px] font-semibold text-[#C2410C]">
                  Skills: {(cat.suggestedSkills || []).join(', ')}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ORDERS & REQUESTS MONITOR */}
      {tab === 'activity' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card-craft p-5 space-y-3 overflow-x-auto">
            <h2 className="font-display text-lg font-bold">Recent Orders ({activity.orders?.length || 0})</h2>
            <table className="w-full text-xs text-left">
              <thead className="border-b border-stone-200 text-stone-500">
                <tr>
                  <th className="py-2">Order</th>
                  <th>Customer</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {(activity.orders || []).slice(0, 20).map((o) => (
                  <tr key={o._id}>
                    <td className="py-2 font-bold">{o.orderNumber}</td>
                    <td>{o.customer?.name}</td>
                    <td className="font-bold text-[#14532D]">{formatINR(o.totalAmount)}</td>
                    <td><span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold uppercase ${STATUS_COLORS[o.status] || ''}`}>{o.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="card-craft p-5 space-y-3 overflow-x-auto">
            <h2 className="font-display text-lg font-bold">Recent Service Requests ({activity.requests?.length || 0})</h2>
            <table className="w-full text-xs text-left">
              <thead className="border-b border-stone-200 text-stone-500">
                <tr>
                  <th className="py-2">Service</th>
                  <th>Artisan</th>
                  <th>Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {(activity.requests || []).slice(0, 20).map((r) => (
                  <tr key={r._id}>
                    <td className="py-2 font-bold">{r.serviceTitle}</td>
                    <td>{r.entrepreneur?.businessName}</td>
                    <td>{r.scheduledDate}</td>
                    <td><span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold uppercase ${STATUS_COLORS[r.status] || ''}`}>{r.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* DISPUTES */}
      {tab === 'disputes' && (
        <div className="space-y-3">
          {complaints.map((c) => (
            <div key={c._id} className="card-craft p-5 space-y-2">
              <div className="flex flex-wrap justify-between items-center gap-2">
                <div>
                  <div className="font-bold text-stone-900">{c.subject}</div>
                  <div className="text-xs text-stone-500">
                    Raised by {c.raisedBy?.name} ({c.raisedBy?.email}) · {formatDate(c.createdAt)}
                  </div>
                </div>
                <span className={`px-3 py-0.5 rounded-full border text-xs font-bold uppercase ${STATUS_COLORS[c.status] || ''}`}>
                  {c.status.replace('_', ' ')}
                </span>
              </div>
              <p className="text-sm text-stone-700">{c.description}</p>
              <div className="flex flex-wrap gap-2 pt-2">
                {c.status !== 'in_review' && c.status !== 'resolved' && (
                  <button
                    type="button"
                    onClick={() => updateComplaint(c._id, 'in_review', 'Admin reviewing this case with the artisan.')}
                    className="px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-bold cursor-pointer"
                  >
                    Mark In Review
                  </button>
                )}
                {c.status !== 'resolved' && (
                  <button
                    type="button"
                    onClick={() => updateComplaint(c._id, 'resolved', 'Resolved by HunarHub Support Team.')}
                    className="px-3 py-1.5 rounded-lg bg-[#14532D] text-white text-xs font-bold cursor-pointer"
                  >
                    Resolve Dispute
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* USERS */}
      {tab === 'users' && (
        <div className="card-craft p-5 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="border-b border-stone-200 text-xs text-stone-500 uppercase">
              <tr>
                <th className="py-2.5">Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>City</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {users.map((u) => (
                <tr key={u._id}>
                  <td className="py-2.5 font-semibold">{u.name}</td>
                  <td className="text-stone-600">{u.email}</td>
                  <td className="capitalize font-medium">{u.role}</td>
                  <td>{u.city || '—'}</td>
                  <td>
                    <span className={`px-2.5 py-0.5 rounded-full border text-[11px] font-bold uppercase ${STATUS_COLORS[u.status] || ''}`}>
                      {u.status}
                    </span>
                  </td>
                  <td>
                    {u.role !== 'admin' && (
                      <button
                        type="button"
                        onClick={() => toggleUserStatus(u._id, u.status)}
                        className={`px-3 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                          u.status === 'active'
                            ? 'border-rose-300 text-rose-700 hover:bg-rose-50'
                            : 'border-emerald-300 text-emerald-700 hover:bg-emerald-50'
                        }`}
                      >
                        {u.status === 'active' ? 'Block' : 'Unblock'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
