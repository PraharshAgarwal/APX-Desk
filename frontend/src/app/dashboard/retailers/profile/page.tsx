'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/lib/api';
import { useAuthStore } from '@/store/authStore';

const fmt = (n: number) => '₹' + Number(n).toLocaleString('en-IN');

export default function BusinessProfilePage() {
  const { user } = useAuthStore();
  const [addAddr, setAddAddr] = useState(false);
  const [newAddr, setNewAddr] = useState({ label: '', address: '' });

  const { data: bizData, isLoading } = useQuery({
    queryKey: ['my-business', user?.businessId],
    queryFn: async () => {
      const res = await api.get(`/businesses/${user?.businessId}`);
      return res.data?.data ?? null;
    },
    enabled: !!user?.businessId,
  });

  // The API returns { profile: {...}, balance: {...} }
  const profile = bizData?.profile ?? bizData ?? null;
  const balance = bizData?.balance ?? null;

  // Parse address (stored as JSON object: { street, city, state, pin } or plain string)
  let addressObj: { street?: string; city?: string; state?: string; pin?: string } | null = null;
  if (profile?.address) {
    if (typeof profile.address === 'string') {
      try { addressObj = JSON.parse(profile.address); } catch { addressObj = { street: profile.address }; }
    } else {
      addressObj = profile.address;
    }
  }
  const addressStr = addressObj
    ? [addressObj.street, addressObj.city, addressObj.state, addressObj.pin].filter(Boolean).join(', ')
    : null;

  const memberSince = profile?.created_at
    ? new Date(profile.created_at).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })
    : '—';

  const assignedRep = profile?.assigned_exec_name || '—';

  if (isLoading) {
    return (
      <div className="animate-in" style={{ padding: 40, textAlign: 'center', color: '#9ca3af' }}>
        Loading profile…
      </div>
    );
  }

  const biz = profile || {
    name: user?.firstName ? `${user.firstName}'s Business` : 'My Business',
    contact: `${user?.firstName || ''} ${user?.lastName || ''}`.trim(),
    email: user?.email || '',
    phone: '',
    city: '',
    gstin: '',
    pan: '',
    credit_limit: balance?.credit_limit || 0,
    is_active: true,
    created_at: null,
    assigned_exec_name: null,
  };

  return (
    <div className="animate-in">
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 16, alignItems: 'start' }}>
        {/* Left — Business Info */}
        <div>
          <div className="card" style={{ marginBottom: 16 }}>
            <div className="card-header">
              <span className="card-title">Business Information</span>
              <span className="badge badge-green">{biz.is_active ? 'Active' : 'Inactive'}</span>
            </div>
            <div className="card-body">
              <div className="grid-2">
                {[
                  { label: 'Business Name',  value: biz.name },
                  { label: 'Contact Person', value: biz.contact },
                  { label: 'Email',          value: biz.email },
                  { label: 'Phone',          value: biz.phone || '—' },
                  { label: 'City',           value: biz.city || '—' },
                  { label: 'GSTIN',          value: biz.gstin || '—' },
                ].map(f => (
                  <div key={f.label} className="field-group">
                    <label className="field-label">{f.label}</label>
                    <div style={{ fontSize: 13, fontWeight: 500, padding: '8px 0', color: 'var(--text)' }}>{f.value || '—'}</div>
                  </div>
                ))}
              </div>
              <div className="field-group">
                <label className="field-label">PAN</label>
                <div style={{ fontSize: 13, fontWeight: 500, padding: '8px 0' }}>{biz.pan || '—'}</div>
              </div>
            </div>
          </div>

          {/* Delivery Address (from real API data) */}
          <div className="card">
            <div className="card-header">
              <span className="card-title">Delivery Address</span>
              <button
                type="button"
                className="btn-secondary"
                style={{ fontSize: 12, padding: '6px 14px' }}
                onClick={() => setAddAddr(v => !v)}
              >
                {addAddr ? 'Cancel' : '+ Add Address'}
              </button>
            </div>
            <div className="card-body" style={{ padding: 0 }}>
              {addressStr ? (
                <div style={{ padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3 }}>
                      <span style={{ fontWeight: 600, fontSize: 13 }}>Registered Address</span>
                      <span className="badge badge-green">Primary</span>
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{addressStr}</div>
                  </div>
                </div>
              ) : (
                <div style={{ padding: '20px', textAlign: 'center', color: '#9ca3af', fontSize: 13 }}>
                  No address on file
                </div>
              )}
              {addAddr && (
                <div style={{ padding: '16px 20px', borderTop: '1px solid var(--border)', background: 'var(--bg-subtle)' }}>
                  <div className="grid-2" style={{ marginBottom: 10 }}>
                    <div className="field-group" style={{ margin: 0 }}>
                      <label className="field-label">Label</label>
                      <input
                        className="form-input"
                        value={newAddr.label}
                        onChange={e => setNewAddr(p => ({ ...p, label: e.target.value }))}
                        placeholder="e.g. Main Store, Godown"
                      />
                    </div>
                    <div className="field-group" style={{ margin: 0 }}>
                      <label className="field-label">Full Address</label>
                      <input
                        className="form-input"
                        value={newAddr.address}
                        onChange={e => setNewAddr(p => ({ ...p, address: e.target.value }))}
                        placeholder="Street, City, PIN"
                      />
                    </div>
                  </div>
                  <div style={{ fontSize: 12, color: '#9ca3af' }}>
                    Note: Address changes must be requested through your sales rep.
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right — Account Overview */}
        <div>
          <div className="card" style={{ marginBottom: 16 }}>
            <div className="card-header"><span className="card-title">Account Overview</span></div>
            <div className="card-body">
              <div style={{ textAlign: 'center', marginBottom: 20 }}>
                <div style={{ width: 60, height: 60, borderRadius: '50%', background: '#ecfdf5', border: '2px solid #d1fae5', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 10px', fontFamily: 'var(--font-head)', fontSize: 22, fontWeight: 800, color: '#065f46' }}>
                  {(biz.name || 'B').charAt(0).toUpperCase()}
                </div>
                <div style={{ fontFamily: 'var(--font-head)', fontWeight: 700, fontSize: 15 }}>{biz.name}</div>
                <span className={`badge ${biz.is_active ? 'badge-green' : 'badge-red'}`} style={{ marginTop: 6 }}>
                  {biz.is_active ? 'Active Account' : 'Inactive'}
                </span>
              </div>
              {[
                ['Credit Limit', balance ? fmt(Number(balance.credit_limit || biz.credit_limit || 0)) : fmt(Number(biz.credit_limit || 0))],
                ['Account Type', 'Retailer'],
                ['Member Since', memberSince],
                ['Assigned Rep', assignedRep],
              ].map(([l, v]) => (
                <div key={l} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border)', fontSize: 13 }}>
                  <span style={{ color: 'var(--text-muted)' }}>{l}</span>
                  <span style={{ fontWeight: 600 }}>{v}</span>
                </div>
              ))}
            </div>
          </div>

          {assignedRep !== '—' && (
            <div className="card" style={{ background: 'linear-gradient(135deg,#065f46,#1e3a5f)', color: '#fff', border: 'none' }}>
              <div className="card-body">
                <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', opacity: 0.6, marginBottom: 8 }}>NEED HELP?</div>
                <div style={{ fontFamily: 'var(--font-head)', fontSize: 14, fontWeight: 700, marginBottom: 10 }}>Contact your Sales Rep</div>
                <div style={{ fontSize: 13, opacity: 0.8, marginBottom: 14 }}>{assignedRep}</div>
                <button type="button" style={{ width: '100%', padding: '8px', background: 'rgba(255,255,255,0.15)', border: '1px solid rgba(255,255,255,0.25)', borderRadius: 8, color: '#fff', fontSize: 13, cursor: 'pointer' }}>
                  💬 WhatsApp
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
