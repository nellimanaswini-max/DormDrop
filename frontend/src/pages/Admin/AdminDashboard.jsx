import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  Users,
  Package,
  MessageSquare,
  Star,
  ShieldCheck,
  Trash2,
  RefreshCw,
  Search,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  Activity,
  BarChart2,
  UserCheck,
} from "lucide-react";
import api from "../../services/api";

// ── Reusable KPI card ─────────────────────────────────────────────────────────
function KpiCard({ icon: Icon, label, value, sub, color = "stone" }) {
  const colors = {
    stone: "bg-stone-100 text-stone-700",
    emerald: "bg-emerald-100 text-emerald-700",
    amber: "bg-amber-100 text-amber-700",
    blue: "bg-blue-100 text-blue-700",
    red: "bg-red-100 text-red-700",
  };
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
      <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${colors[color]}`}>
        <Icon size={20} />
      </div>
      <p className="mt-4 text-xs font-semibold uppercase tracking-widest text-stone-400">{label}</p>
      <p className="mt-1 text-3xl font-black text-stone-900">{value}</p>
      {sub && <p className="mt-1 text-xs text-stone-400">{sub}</p>}
    </div>
  );
}

// ── Horizontal progress bar ───────────────────────────────────────────────────
function BarRow({ label, value, max, color = "bg-stone-800" }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div className="mb-3">
      <div className="flex justify-between text-xs font-semibold text-stone-600 mb-1">
        <span>{label}</span>
        <span>{value}</span>
      </div>
      <div className="h-2 w-full rounded-full bg-stone-100 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${color}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

// ── Status pill ───────────────────────────────────────────────────────────────
function StatusPill({ status }) {
  if (status === "Available")
    return (
      <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
        Available
      </span>
    );
  return (
    <span className="rounded-full bg-red-100 px-2.5 py-1 text-[11px] font-bold text-red-700">
      Sold
    </span>
  );
}

// ── Main dashboard ────────────────────────────────────────────────────────────
export default function AdminDashboard() {
  const navigate = useNavigate();

  // ── data ──────────────────────────────────────────────────────────────────
  const [analytics, setAnalytics] = useState(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(true);

  // ── tabs ──────────────────────────────────────────────────────────────────
  const [activeTab, setActiveTab] = useState("overview"); // overview | users | listings | activity

  // ── users table ──────────────────────────────────────────────────────────
  const [users, setUsers]             = useState([]);
  const [userSearch, setUserSearch]   = useState("");
  const [userPage, setUserPage]       = useState(1);
  const [userTotal, setUserTotal]     = useState(0);
  const [userPages, setUserPages]     = useState(1);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [roleUpdating, setRoleUpdating] = useState({});

  // ── listings table ────────────────────────────────────────────────────────
  const [listings, setListings]             = useState([]);
  const [listingSearch, setListingSearch]   = useState("");
  const [listingPage, setListingPage]       = useState(1);
  const [listingTotal, setListingTotal]     = useState(0);
  const [listingPages, setListingPages]     = useState(1);
  const [loadingListings, setLoadingListings] = useState(false);
  const [deletingId, setDeletingId]         = useState(null);

  // ── Verify admin role from localStorage ───────────────────────────────────
  useEffect(() => {
    const stored = (() => {
      try { return JSON.parse(localStorage.getItem("user") || "null"); }
      catch { return null; }
    })();
    if (!stored || stored.role !== "admin") {
      navigate("/home", { replace: true });
    }
  }, [navigate]);

  // ── Fetch analytics ────────────────────────────────────────────────────────
  const fetchAnalytics = useCallback(async () => {
    setLoadingAnalytics(true);
    try {
      const res = await api.get("/admin/analytics");
      setAnalytics(res.data);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load analytics.");
    } finally {
      setLoadingAnalytics(false);
    }
  }, []);

  useEffect(() => { fetchAnalytics(); }, [fetchAnalytics]);

  // ── Fetch users ────────────────────────────────────────────────────────────
  const fetchUsers = useCallback(async (page = 1, q = "") => {
    setLoadingUsers(true);
    try {
      const res = await api.get(`/admin/users?page=${page}&q=${encodeURIComponent(q)}`);
      setUsers(res.data.users);
      setUserTotal(res.data.total);
      setUserPages(res.data.pages);
      setUserPage(page);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load users.");
    } finally {
      setLoadingUsers(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === "users") fetchUsers(1, userSearch);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  // ── Fetch listings ─────────────────────────────────────────────────────────
  const fetchListings = useCallback(async (page = 1, q = "") => {
    setLoadingListings(true);
    try {
      const res = await api.get(`/admin/listings?page=${page}&q=${encodeURIComponent(q)}`);
      setListings(res.data.listings);
      setListingTotal(res.data.total);
      setListingPages(res.data.pages);
      setListingPage(page);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load listings.");
    } finally {
      setLoadingListings(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === "listings") fetchListings(1, listingSearch);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  // ── Handlers ──────────────────────────────────────────────────────────────
  const handleUserSearch = (e) => {
    e.preventDefault();
    fetchUsers(1, userSearch);
  };

  const handleListingSearch = (e) => {
    e.preventDefault();
    fetchListings(1, listingSearch);
  };

  const handleDeleteListing = async (id, title) => {
    if (!window.confirm(`Remove listing "${title}"? This cannot be undone.`)) return;
    setDeletingId(id);
    try {
      await api.delete(`/admin/listings/${id}`);
      toast.success("Listing removed.");
      setListings((prev) => prev.filter((l) => l._id !== id));
      setListingTotal((t) => t - 1);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete listing.");
    } finally {
      setDeletingId(null);
    }
  };

  const handleRoleToggle = async (userId, currentRole) => {
    const newRole = currentRole === "admin" ? "student" : "admin";
    if (!window.confirm(`Change this user's role to "${newRole}"?`)) return;
    setRoleUpdating((prev) => ({ ...prev, [userId]: true }));
    try {
      await api.patch(`/admin/users/${userId}/role`, { role: newRole });
      toast.success(`Role updated to ${newRole}.`);
      setUsers((prev) =>
        prev.map((u) => (u._id === userId ? { ...u, role: newRole } : u))
      );
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update role.");
    } finally {
      setRoleUpdating((prev) => ({ ...prev, [userId]: false }));
    }
  };

  // ── Tab definitions ────────────────────────────────────────────────────────
  const tabs = [
    { id: "overview", label: "Overview", icon: BarChart2 },
    { id: "users",    label: "Users",    icon: Users },
    { id: "listings", label: "Listings", icon: Package },
    { id: "activity", label: "Activity", icon: Activity },
  ];

  const ov = analytics?.overview;

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-stone-50 pb-16">

      {/* ── Page header ── */}
      <div className="bg-white border-b border-stone-200 px-4 sm:px-6 py-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-stone-400">
              Admin
            </p>
            <h1 className="mt-1 text-3xl font-black tracking-tight text-stone-900">
              Analytics &amp; Moderation
            </h1>
          </div>
          <button
            type="button"
            onClick={fetchAnalytics}
            disabled={loadingAnalytics}
            className="inline-flex items-center gap-2 rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-bold text-stone-700 hover:bg-stone-50 transition disabled:opacity-50"
          >
            <RefreshCw size={15} className={loadingAnalytics ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 mt-6">

        {/* ── KPI Grid ── */}
        {ov && (
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 mb-8">
            <KpiCard
              icon={Users}
              label="Total Users"
              value={ov.totalUsers}
              sub={`${ov.verifiedStudents} verified`}
              color="stone"
            />
            <KpiCard
              icon={UserCheck}
              label="Verified Students"
              value={ov.verifiedStudents}
              sub={`${Math.round((ov.verifiedStudents / Math.max(ov.totalUsers, 1)) * 100)}% of users`}
              color="emerald"
            />
            <KpiCard
              icon={Package}
              label="Listings"
              value={ov.totalListings}
              sub={`${ov.availableListings} active · ${ov.soldListings} sold`}
              color="amber"
            />
            <KpiCard
              icon={MessageSquare}
              label="Messages"
              value={ov.totalMessages}
              sub={`${ov.totalReviews} reviews · ★ ${ov.avgPlatformRating}`}
              color="blue"
            />
          </div>
        )}

        {/* ── Tabs ── */}
        <div className="flex gap-1 overflow-x-auto border-b border-stone-200 mb-6">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`flex items-center gap-2 whitespace-nowrap px-5 py-3 text-sm font-bold border-b-2 transition ${
                activeTab === id
                  ? "border-stone-900 text-stone-900"
                  : "border-transparent text-stone-400 hover:text-stone-700"
              }`}
            >
              <Icon size={15} />
              {label}
            </button>
          ))}
        </div>

        {/* ════════════════════ OVERVIEW TAB ════════════════════ */}
        {activeTab === "overview" && (
          <div className="grid gap-6 lg:grid-cols-2">

            {/* Campus breakdown */}
            <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-5">
                <TrendingUp size={18} className="text-stone-500" />
                <h2 className="text-base font-black text-stone-900">Campus Distribution</h2>
              </div>
              {analytics?.campusBreakdown?.length ? (
                analytics.campusBreakdown.map(({ campus, users: u, listings: l }) => {
                  const maxV = analytics.campusBreakdown[0].users + analytics.campusBreakdown[0].listings;
                  return (
                    <div key={campus} className="mb-4">
                      <div className="flex justify-between text-xs font-semibold text-stone-600 mb-1">
                        <span>{campus}</span>
                        <span className="text-stone-400">{u} users · {l} listings</span>
                      </div>
                      <div className="flex gap-1">
                        <div className="h-2 rounded-full bg-stone-800 transition-all"
                          style={{ width: `${Math.round((u / Math.max(maxV, 1)) * 100)}%`, minWidth: u > 0 ? "4px" : "0" }} />
                        <div className="h-2 rounded-full bg-amber-400 transition-all"
                          style={{ width: `${Math.round((l / Math.max(maxV, 1)) * 100)}%`, minWidth: l > 0 ? "4px" : "0" }} />
                      </div>
                    </div>
                  );
                })
              ) : (
                <p className="text-sm text-stone-400">No data yet.</p>
              )}
              <div className="flex items-center gap-4 mt-4 pt-4 border-t border-stone-100">
                <span className="flex items-center gap-1.5 text-xs text-stone-500">
                  <span className="inline-block h-2 w-4 rounded-full bg-stone-800" />Users
                </span>
                <span className="flex items-center gap-1.5 text-xs text-stone-500">
                  <span className="inline-block h-2 w-4 rounded-full bg-amber-400" />Listings
                </span>
              </div>
            </div>

            {/* Category breakdown */}
            <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-5">
                <BarChart2 size={18} className="text-stone-500" />
                <h2 className="text-base font-black text-stone-900">Category Breakdown</h2>
              </div>
              {analytics?.categoryBreakdown?.length ? (
                (() => {
                  const max = analytics.categoryBreakdown[0]?.count || 1;
                  const palette = ["bg-stone-800","bg-amber-500","bg-blue-500","bg-emerald-500","bg-red-400","bg-violet-500","bg-orange-400","bg-teal-500"];
                  return analytics.categoryBreakdown.map(({ category, count }, i) => (
                    <BarRow
                      key={category}
                      label={category}
                      value={count}
                      max={max}
                      color={palette[i % palette.length]}
                    />
                  ));
                })()
              ) : (
                <p className="text-sm text-stone-400">No data yet.</p>
              )}
            </div>

            {/* Recent users */}
            <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-4">
                <Users size={18} className="text-stone-500" />
                <h2 className="text-base font-black text-stone-900">Recent Signups</h2>
              </div>
              <div className="space-y-3">
                {(analytics?.recentUsers || []).slice(0, 8).map((u) => (
                  <div key={u._id} className="flex items-center justify-between gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-stone-100 text-sm font-black text-stone-600">
                      {(u.name || "?").charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-stone-900 truncate">{u.name}</p>
                      <p className="text-xs text-stone-400 truncate">{u.campus}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      {u.isCampusVerified && (
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                          <ShieldCheck size={10} /> Verified
                        </span>
                      )}
                      <span className="text-[10px] text-stone-400">
                        {new Date(u.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Recent listings */}
            <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-4">
                <Package size={18} className="text-stone-500" />
                <h2 className="text-base font-black text-stone-900">Recent Listings</h2>
              </div>
              <div className="space-y-3">
                {(analytics?.recentListings || []).slice(0, 8).map((l) => (
                  <div key={l._id} className="flex items-center justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-stone-900 truncate">{l.title}</p>
                      <p className="text-xs text-stone-400">{l.seller?.name} · {l.campus}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <StatusPill status={l.status} />
                      <span className="text-[10px] text-stone-400">
                        ₹{l.price}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        )}

        {/* ════════════════════ USERS TAB ════════════════════ */}
        {activeTab === "users" && (
          <div>
            <form onSubmit={handleUserSearch} className="flex gap-3 mb-5">
              <div className="relative flex-1">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search by name or email…"
                  className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-stone-300 bg-white text-sm text-stone-900 placeholder-stone-400 outline-none focus:border-stone-500"
                />
              </div>
              <button type="submit"
                className="rounded-xl bg-stone-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-stone-800 transition">
                Search
              </button>
            </form>

            <p className="text-xs text-stone-400 mb-3">{userTotal} users found</p>

            <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white shadow-sm">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="border-b border-stone-100 bg-stone-50">
                    {["Name", "Email", "Campus", "Verified", "Listings", "Joined", "Role"].map((h) => (
                      <th key={h} className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-stone-400 whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {loadingUsers ? (
                    <tr><td colSpan={7} className="py-10 text-center text-stone-400 text-sm">Loading…</td></tr>
                  ) : users.length === 0 ? (
                    <tr><td colSpan={7} className="py-10 text-center text-stone-400 text-sm">No users found.</td></tr>
                  ) : users.map((u) => (
                    <tr key={u._id} className="border-b border-stone-50 hover:bg-stone-50 transition">
                      <td className="px-4 py-3 font-semibold text-stone-900 whitespace-nowrap">{u.name}</td>
                      <td className="px-4 py-3 text-stone-500 whitespace-nowrap max-w-[180px] truncate">{u.email}</td>
                      <td className="px-4 py-3 text-stone-500 whitespace-nowrap">{u.campus}</td>
                      <td className="px-4 py-3">
                        {u.isCampusVerified
                          ? <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-700"><ShieldCheck size={11} />Yes</span>
                          : <span className="text-xs text-stone-400">—</span>
                        }
                      </td>
                      <td className="px-4 py-3 text-stone-700 font-semibold">{u.listingsCount}</td>
                      <td className="px-4 py-3 text-stone-400 whitespace-nowrap">
                        {new Date(u.createdAt).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          disabled={roleUpdating[u._id]}
                          onClick={() => handleRoleToggle(u._id, u.role)}
                          className={`rounded-lg px-3 py-1.5 text-xs font-bold transition disabled:opacity-50 ${
                            u.role === "admin"
                              ? "bg-amber-100 text-amber-800 hover:bg-amber-200"
                              : "bg-stone-100 text-stone-700 hover:bg-stone-200"
                          }`}
                        >
                          {u.role === "admin" ? "Admin ↓" : "Student →"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {userPages > 1 && (
              <div className="flex items-center justify-center gap-3 mt-5">
                <button onClick={() => fetchUsers(userPage - 1, userSearch)} disabled={userPage <= 1}
                  className="rounded-xl border border-stone-300 p-2 hover:bg-stone-100 disabled:opacity-30 transition">
                  <ChevronLeft size={16} />
                </button>
                <span className="text-sm text-stone-500 font-semibold">Page {userPage} / {userPages}</span>
                <button onClick={() => fetchUsers(userPage + 1, userSearch)} disabled={userPage >= userPages}
                  className="rounded-xl border border-stone-300 p-2 hover:bg-stone-100 disabled:opacity-30 transition">
                  <ChevronRight size={16} />
                </button>
              </div>
            )}
          </div>
        )}

        {/* ════════════════════ LISTINGS TAB ════════════════════ */}
        {activeTab === "listings" && (
          <div>
            <form onSubmit={handleListingSearch} className="flex gap-3 mb-5">
              <div className="relative flex-1">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
                <input
                  type="text"
                  value={listingSearch}
                  onChange={(e) => setListingSearch(e.target.value)}
                  placeholder="Search listing titles…"
                  className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-stone-300 bg-white text-sm text-stone-900 placeholder-stone-400 outline-none focus:border-stone-500"
                />
              </div>
              <button type="submit"
                className="rounded-xl bg-stone-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-stone-800 transition">
                Search
              </button>
            </form>

            <p className="text-xs text-stone-400 mb-3">{listingTotal} listings found</p>

            <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white shadow-sm">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="border-b border-stone-100 bg-stone-50">
                    {["Title", "Seller", "Campus", "Category", "Price", "Status", "Date", ""].map((h) => (
                      <th key={h} className="px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-stone-400 whitespace-nowrap">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {loadingListings ? (
                    <tr><td colSpan={8} className="py-10 text-center text-stone-400 text-sm">Loading…</td></tr>
                  ) : listings.length === 0 ? (
                    <tr><td colSpan={8} className="py-10 text-center text-stone-400 text-sm">No listings found.</td></tr>
                  ) : listings.map((l) => (
                    <tr key={l._id} className="border-b border-stone-50 hover:bg-stone-50 transition">
                      <td className="px-4 py-3 font-semibold text-stone-900 max-w-[180px] truncate whitespace-nowrap">{l.title}</td>
                      <td className="px-4 py-3 text-stone-500 whitespace-nowrap">{l.seller?.name || "—"}</td>
                      <td className="px-4 py-3 text-stone-500 whitespace-nowrap">{l.campus}</td>
                      <td className="px-4 py-3 text-stone-500 whitespace-nowrap">{l.category}</td>
                      <td className="px-4 py-3 text-stone-700 font-semibold whitespace-nowrap">₹{l.price}</td>
                      <td className="px-4 py-3"><StatusPill status={l.status} /></td>
                      <td className="px-4 py-3 text-stone-400 whitespace-nowrap">
                        {new Date(l.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          disabled={deletingId === l._id}
                          onClick={() => handleDeleteListing(l._id, l.title)}
                          className="flex items-center gap-1.5 rounded-lg bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-100 transition disabled:opacity-50"
                        >
                          <Trash2 size={13} />
                          {deletingId === l._id ? "Removing…" : "Remove"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {listingPages > 1 && (
              <div className="flex items-center justify-center gap-3 mt-5">
                <button onClick={() => fetchListings(listingPage - 1, listingSearch)} disabled={listingPage <= 1}
                  className="rounded-xl border border-stone-300 p-2 hover:bg-stone-100 disabled:opacity-30 transition">
                  <ChevronLeft size={16} />
                </button>
                <span className="text-sm text-stone-500 font-semibold">Page {listingPage} / {listingPages}</span>
                <button onClick={() => fetchListings(listingPage + 1, listingSearch)} disabled={listingPage >= listingPages}
                  className="rounded-xl border border-stone-300 p-2 hover:bg-stone-100 disabled:opacity-30 transition">
                  <ChevronRight size={16} />
                </button>
              </div>
            )}
          </div>
        )}

        {/* ════════════════════ ACTIVITY TAB ════════════════════ */}
        {activeTab === "activity" && (
          <div className="grid gap-6 lg:grid-cols-2">

            {/* Most active users */}
            <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-5">
                <Activity size={18} className="text-stone-500" />
                <h2 className="text-base font-black text-stone-900">Most Active Users</h2>
                <span className="text-xs text-stone-400">(by messages sent)</span>
              </div>
              {(analytics?.mostActiveUsers || []).length === 0 ? (
                <p className="text-sm text-stone-400">No message activity yet.</p>
              ) : (
                <div className="space-y-3">
                  {analytics.mostActiveUsers.map((u, i) => (
                    <div key={u._id || i} className="flex items-center gap-3">
                      <span className="text-xs font-black text-stone-300 w-5 shrink-0">{String(i + 1).padStart(2, "0")}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-stone-900 truncate">{u.name}</p>
                        <p className="text-xs text-stone-400">{u.campus}</p>
                      </div>
                      <span className="text-xs font-bold text-stone-600 shrink-0">{u.sentCount} msgs</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Platform stats at a glance */}
            <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-5">
                <Star size={18} className="text-amber-500" />
                <h2 className="text-base font-black text-stone-900">Platform Health</h2>
              </div>
              {ov ? (
                <div className="space-y-4">
                  <div className="flex justify-between items-center border-b border-stone-50 pb-3">
                    <span className="text-sm text-stone-500">Avg Platform Rating</span>
                    <span className="text-sm font-black text-stone-900">★ {ov.avgPlatformRating}</span>
                  </div>
                  <div className="flex justify-between items-center border-b border-stone-50 pb-3">
                    <span className="text-sm text-stone-500">Verification Rate</span>
                    <span className="text-sm font-black text-stone-900">
                      {Math.round((ov.verifiedStudents / Math.max(ov.totalUsers, 1)) * 100)}%
                    </span>
                  </div>
                  <div className="flex justify-between items-center border-b border-stone-50 pb-3">
                    <span className="text-sm text-stone-500">Sold Rate</span>
                    <span className="text-sm font-black text-stone-900">
                      {Math.round((ov.soldListings / Math.max(ov.totalListings, 1)) * 100)}%
                    </span>
                  </div>
                  <div className="flex justify-between items-center border-b border-stone-50 pb-3">
                    <span className="text-sm text-stone-500">Total Conversations</span>
                    <span className="text-sm font-black text-stone-900">{ov.totalConversations}</span>
                  </div>
                  <div className="flex justify-between items-center border-b border-stone-50 pb-3">
                    <span className="text-sm text-stone-500">Total Reviews</span>
                    <span className="text-sm font-black text-stone-900">{ov.totalReviews}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-stone-500">Messages / User</span>
                    <span className="text-sm font-black text-stone-900">
                      {ov.totalUsers > 0 ? (ov.totalMessages / ov.totalUsers).toFixed(1) : "—"}
                    </span>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-stone-400">Loading…</p>
              )}
            </div>

          </div>
        )}

      </div>
    </div>
  );
}
