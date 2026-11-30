'use client';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { useAuthStore } from '@/store/authStore';

const fmt = (n: number) => '₹' + Number(n).toLocaleString('en-IN');
const pct = (a: number, b: number) => b > 0 ? Math.min(100, Math.round(Math.max(0, a) / b * 100)) : 0;

export default function AccountCreditPage() {
  const { user } = useAuthStore();

  const { data: balanceData, isLoading: balanceLoading } = useQuery({
    queryKey: ['my-balance', user?.businessId],
    queryFn: async () => (await api.get(`/finance/balance/${user?.businessId}`)).data?.data ?? null,
    enabled: !!user?.businessId,
  });

  const { data: ledgerRaw, isLoading: ledgerLoading } = useQuery({
    queryKey: ['ledger', user?.businessId],
    queryFn: async () => {
      const res = await api.get(`/finance/ledger/${user?.businessId}`);
      const d = res.data?.data;
      return Array.isArray(d) ? d : (d?.data ?? []);
    },
    enabled: !!user?.businessId,
  });

  const ledger: any[] = Array.isArray(ledgerRaw) ? ledgerRaw : [];

  if (balanceLoading) {
    return (
      <div className="animate-in" style={{ padding: 40, textAlign: 'center', color: '#9ca3af' }}>
        Loading account details…
      </div>
    );
  }

  if (!balanceData) {
    return (
      <div className="animate-in" style={{ padding: 40, textAlign: 'center', color: '#9ca3af' }}>
        Could not load account data. Please refresh.
      </div>
    );
  }

  const outstanding = Math.max(0, Number(balanceData.current_balance || 0));
  const limit = Number(balanceData.credit_limit || 0);
  const available = Number(balanceData.available_credit ?? Math.max(0, limit - outstanding));
  const totalDebits = Number(balanceData.total_debits || 0);
  const totalCredits = Number(balanceData.total_credits || 0);
  const utilPct = pct(outstanding, limit);

  // Group credit entries by month for chart (last 6 months)
  const now = new Date();
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
    return {
      label: d.toLocaleDateString('en-IN', { month: 'short' }),
      year: d.getFullYear(),
      month: d.getMonth(),
    };
  });

  const monthlyPayments = months.map(m => {
    const entries = ledger.filter(e => {
      if (e.type !== 'credit') return false;
      const d = new Date(e.created_at);
      return d.getFullYear() === m.year && d.getMonth() === m.month;
    });
    return {
      label: m.label,
      amount: entries.reduce((s: number, e: any) => s + Number(e.amount), 0),
      count: entries.length,
    };
  });
  const maxMonthly = Math.max(...monthlyPayments.map(m => m.amount), 1);

  // Recent ledger entries (last 10)
  const recentEntries = [...ledger]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 10);

  return (
    <div className="animate-in">
      {/* Top stat cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 16, marginBottom: 24 }}>
        <div className="stat-card violet">
          <div style={{ fontSize: 11, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>Credit Limit</div>
          <div style={{ fontFamily: 'var(--font-head)', fontSize: 22, fontWeight: 800 }}>{fmt(limit)}</div>
          <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 4 }}>Approved limit</div>
        </div>
        <div className={`stat-card ${utilPct > 80 ? 'red' : utilPct > 50 ? 'amber' : ''}`}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>Outstanding</div>
          <div style={{ fontFamily: 'var(--font-head)', fontSize: 22, fontWeight: 800, color: utilPct > 80 ? '#dc2626' : '#1a1d23' }}>{fmt(outstanding)}</div>
          <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 4 }}>{utilPct}% of limit used</div>
        </div>
        <div className="stat-card red">
          <div style={{ fontSize: 11, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>Total Debits</div>
          <div style={{ fontFamily: 'var(--font-head)', fontSize: 22, fontWeight: 800, color: '#dc2626' }}>{fmt(totalDebits)}</div>
          <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 4 }}>All orders placed</div>
        </div>
        <div className="stat-card">
          <div style={{ fontSize: 11, fontWeight: 700, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 8 }}>Total Credits</div>
          <div style={{ fontFamily: 'var(--font-head)', fontSize: 22, fontWeight: 800, color: '#059669' }}>{fmt(totalCredits)}</div>
          <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 4 }}>Payments received</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        {/* Credit Utilisation */}
        <div className="card">
          <div className="card-header"><span className="card-title">Credit Utilisation</span></div>
          <div className="card-body">
            <div style={{ marginBottom: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 8 }}>
                <span>Outstanding / Limit</span>
                <span style={{ fontWeight: 700, color: utilPct > 80 ? '#dc2626' : utilPct > 50 ? '#d97706' : '#059669' }}>{utilPct}%</span>
              </div>
              <div style={{ height: 12, background: '#f3f4f6', borderRadius: 6, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${utilPct}%`, background: utilPct > 80 ? '#ef4444' : utilPct > 50 ? '#f59e0b' : '#10b981', borderRadius: 6, transition: 'width 0.5s ease' }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#9ca3af', marginTop: 4 }}>
                <span>₹0</span><span>{fmt(limit)}</span>
              </div>
            </div>
            {[
              ['Outstanding Balance', fmt(outstanding), utilPct > 80 ? '#dc2626' : '#1a1d23'],
              ['Available Credit', fmt(available), '#059669'],
              ['Total Debits', fmt(totalDebits), '#dc2626'],
              ['Total Credits', fmt(totalCredits), '#059669'],
            ].map(([l, v, c]) => (
              <div key={l} style={{ display: 'flex', justifyContent: 'space-between', padding: '9px 0', borderBottom: '1px solid var(--border)', fontSize: 13 }}>
                <span style={{ color: 'var(--text-muted)' }}>{l}</span>
                <span style={{ fontWeight: 600, color: c as string }}>{v}</span>
              </div>
            ))}
            <div style={{ marginTop: 20, background: '#ecfdf5', border: '1px solid #d1fae5', borderRadius: 8, padding: 14 }}>
              <div style={{ fontWeight: 600, fontSize: 13, color: '#065f46', marginBottom: 4 }}>Need more credit?</div>
              <div style={{ fontSize: 12, color: '#047857', marginBottom: 10 }}>Request a credit limit increase. Your rep will review within 2 business days.</div>
              <button type="button" className="btn-primary" style={{ fontSize: 12, padding: '6px 16px' }}>Request Limit Increase</button>
            </div>
          </div>
        </div>

        {/* Payment History (real data from ledger) */}
        <div className="card">
          <div className="card-header"><span className="card-title">Payment History (Last 6 Months)</span></div>
          <div className="card-body">
            {ledgerLoading ? (
              <div style={{ textAlign: 'center', color: '#9ca3af', padding: 30 }}>Loading…</div>
            ) : (
              <>
                {/* Bar chart */}
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 120, marginBottom: 16 }}>
                  {monthlyPayments.map(m => (
                    <div key={m.label} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                      <div style={{ fontSize: 10, fontWeight: 700, color: m.amount > 0 ? '#059669' : '#9ca3af' }}>
                        {m.amount > 0 ? fmt(m.amount) : '—'}
                      </div>
                      <div style={{ width: '100%', borderRadius: '3px 3px 0 0', background: m.amount > 0 ? '#10b981' : '#e5e7eb', height: Math.round((m.amount / maxMonthly) * 90) + 2 }} />
                      <div style={{ fontSize: 10, color: '#9ca3af' }}>{m.label}</div>
                    </div>
                  ))}
                </div>

                {/* Recent ledger rows */}
                {recentEntries.length === 0 ? (
                  <div style={{ textAlign: 'center', color: '#9ca3af', padding: 20 }}>No transactions yet</div>
                ) : (
                  recentEntries.map(e => (
                    <div key={e.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border)', fontSize: 13 }}>
                      <div>
                        <div style={{ fontWeight: 500, color: '#1a1d23' }}>{e.description || (e.type === 'credit' ? 'Payment' : 'Order Debit')}</div>
                        <div style={{ fontSize: 11, color: '#9ca3af' }}>
                          {new Date(e.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                          {e.created_by_name ? ` · ${e.created_by_name}` : ''}
                        </div>
                      </div>
                      <span style={{ fontWeight: 700, color: e.type === 'credit' ? '#059669' : '#dc2626' }}>
                        {e.type === 'credit' ? '+' : '-'}{fmt(Number(e.amount))}
                      </span>
                    </div>
                  ))
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
