import { useState, useEffect, useRef, useCallback } from 'react'
import Head from 'next/head'
import { SECTIONS, SECTION_FIELDS, fieldLabel, completionPct, emptyPlanData } from '../lib/fields'

type Person = {
  id: string
  name: string
  relationship: string
  created_at: string
  current_data: Record<string, string>
}

type Version = {
  id: string
  person_id: string
  note: string
  created_at: string
  data: Record<string, string>
}

type View = 'pin' | 'dashboard' | 'editor' | 'history'

const AVATAR_COLORS = ['#B5D4F4','#9FE1CB','#F5C4B3','#FAC775','#F4C0D1','#C0DD97']
const AVATAR_TEXT   = ['#0C447C','#085041','#993C1D','#633806','#722B3E','#3B6D11']

function avatarStyle(name: string, idx: number) {
  const i = (((name || '?').charCodeAt(0) || 0) + idx) % AVATAR_COLORS.length
  return { background: AVATAR_COLORS[i], color: AVATAR_TEXT[i] }
}

function initials(name: string) {
  return (name || '?').split(' ').slice(0,2).map(w => w[0] || '').join('').toUpperCase() || '?'
}

function ago(ts: string) {
  const diff = Math.floor((Date.now() - new Date(ts).getTime()) / 1000)
  if (diff < 60) return 'just now'
  if (diff < 3600) return `${Math.floor(diff/60)}m ago`
  if (diff < 86400) return `${Math.floor(diff/3600)}h ago`
  if (diff < 604800) return `${Math.floor(diff/86400)}d ago`
  return new Date(ts).toLocaleDateString()
}

function CompletionBadge({ pct }: { pct: number }) {
  const cls = pct >= 80 ? 'badge-green' : pct >= 40 ? 'badge-amber' : 'badge-gray'
  return <span className={`badge ${cls}`}>{pct}% complete</span>
}

export default function Home() {
  const [view, setView]           = useState<View>('pin')
  const [pin, setPin]             = useState('')
  const [pinInput, setPinInput]   = useState('')
  const [pinConfirm, setPinConfirm] = useState('')
  const [pinSetup, setPinSetup]   = useState(false)
  const [pinErr, setPinErr]       = useState('')
  const [people, setPeople]       = useState<Person[]>([])
  const [activePerson, setActivePerson] = useState<Person | null>(null)
  const [activeSection, setActiveSection] = useState(0)
  const [draft, setDraft]         = useState<Record<string, string>>({})
  const [versions, setVersions]   = useState<Version[]>([])
  const [selectedVersion, setSelectedVersion] = useState<number | null>(null)
  const [loading, setLoading]     = useState(false)
  const [saving, setSaving]       = useState(false)
  const [newPersonName, setNewPersonName] = useState('')
  const [showNewModal, setShowNewModal] = useState(false)
  const [toast, setToast]         = useState('')
  const [showChangePinModal, setShowChangePinModal] = useState(false)
  const [cpCurrent, setCpCurrent] = useState('')
  const [cpNew, setCpNew]         = useState('')
  const [cpConfirm, setCpConfirm] = useState('')
  const [cpErr, setCpErr]         = useState('')

  const pinRef = useRef(pin)
  pinRef.current = pin

  function showToast(msg: string) {
    setToast(msg)
    setTimeout(() => setToast(''), 2500)
  }

  function headers() {
    return { 'Content-Type': 'application/json', 'x-pin': pinRef.current }
  }

  // Check if PIN is set
  useEffect(() => {
    fetch('/api/pin').then(r => r.json()).then(d => {
      if (!d.hasPin) { setPinSetup(true) }
    })
  }, [])

  async function handlePinSubmit() {
    setPinErr('')
    if (pinSetup) {
      if (pinInput.length < 4) { setPinErr('PIN must be 4 digits.'); return }
      if (pinInput !== pinConfirm) { setPinErr('PINs do not match.'); return }
      const r = await fetch('/api/pin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'setup', pin: pinInput }) })
      const d = await r.json()
      if (!d.ok) { setPinErr(d.error || 'Error'); return }
      setPin(pinInput); setPinSetup(false); await loadPeople(pinInput); setView('dashboard')
    } else {
      const r = await fetch('/api/pin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'verify', pin: pinInput }) })
      const d = await r.json()
      if (!d.ok) { setPinErr('Incorrect PIN.'); return }
      setPin(pinInput); await loadPeople(pinInput); setView('dashboard')
    }
  }

  async function loadPeople(p?: string) {
    setLoading(true)
    const r = await fetch('/api/people', { headers: { 'x-pin': p || pin } })
    const d = await r.json()
    setPeople(d || [])
    setLoading(false)
  }

  async function createPerson() {
    const name = newPersonName.trim() || 'Unnamed'
    const r = await fetch('/api/people', { method: 'POST', headers: headers(), body: JSON.stringify({ name }) })
    const person = await r.json()
    setPeople(prev => [...prev, person])
    setNewPersonName(''); setShowNewModal(false)
    openPerson(person)
  }

  async function deletePerson(id: string) {
    if (!confirm('Delete this plan permanently? This cannot be undone.')) return
    await fetch('/api/people', { method: 'DELETE', headers: headers(), body: JSON.stringify({ id }) })
    setPeople(prev => prev.filter(p => p.id !== id))
  }

  async function saveDraft(note?: string) {
    if (!activePerson) return
    setSaving(true)
    const name = draft.fullName || activePerson.name
    // Update current
    await fetch('/api/people', { method: 'PATCH', headers: headers(), body: JSON.stringify({ id: activePerson.id, current_data: draft, name }) })
    // Save version
    const vr = await fetch('/api/versions', { method: 'POST', headers: headers(), body: JSON.stringify({ personId: activePerson.id, note: note || 'Manual save', data: draft }) })
    const v = await vr.json()
    setVersions(prev => [...prev, v])
    // Update local people list
    setPeople(prev => prev.map(p => p.id === activePerson.id ? { ...p, current_data: draft, name } : p))
    setActivePerson(prev => prev ? { ...prev, current_data: draft, name } : prev)
    setSaving(false)
    showToast(`Version saved`)
  }

  async function autoSave() {
    if (!activePerson) return
    const name = draft.fullName || activePerson.name
    await fetch('/api/people', { method: 'PATCH', headers: headers(), body: JSON.stringify({ id: activePerson.id, current_data: draft, name }) })
    setPeople(prev => prev.map(p => p.id === activePerson.id ? { ...p, current_data: draft, name } : p))
  }

  function openPerson(person: Person) {
    setActivePerson(person)
    setDraft({ ...emptyPlanData(), ...person.current_data })
    setActiveSection(0)
    setView('editor')
  }

  async function openHistory() {
    if (!activePerson) return
    await autoSave()
    const r = await fetch(`/api/versions?personId=${activePerson.id}`, { headers: headers() })
    const data = await r.json()
    setVersions(data || [])
    setSelectedVersion(null)
    setView('history')
  }

  async function restoreVersion(idx: number) {
    if (!activePerson) return
    if (!confirm('Restore this version? Your current plan will be auto-saved first.')) return
    // Save current as a version
    await fetch('/api/versions', { method: 'POST', headers: headers(), body: JSON.stringify({ personId: activePerson.id, note: 'Auto-save before restore', data: draft }) })
    const restored = versions[idx].data
    // Save restored as new version
    const vr = await fetch('/api/versions', { method: 'POST', headers: headers(), body: JSON.stringify({ personId: activePerson.id, note: `Restored from ${new Date(versions[idx].created_at).toLocaleDateString()}`, data: restored }) })
    const v = await vr.json()
    await fetch('/api/people', { method: 'PATCH', headers: headers(), body: JSON.stringify({ id: activePerson.id, current_data: restored, name: restored.fullName || activePerson.name }) })
    setDraft({ ...emptyPlanData(), ...restored })
    setVersions(prev => [...prev, v])
    setView('editor')
    showToast('Version restored')
  }

  function exportVersion(idx: number) {
    if (!activePerson) return
    const v = versions[idx]
    let txt = `LEGACY PLAN EXPORT\n${activePerson.name}\nVersion: ${v.note} — ${new Date(v.created_at).toLocaleString()}\n${'='.repeat(50)}\n\n`
    SECTIONS.forEach(sec => {
      txt += `\n${sec.toUpperCase()}\n${'-'.repeat(30)}\n`
      SECTION_FIELDS[sec].forEach(f => {
        const val = v.data[f.k]
        if (val?.trim()) txt += `${f.l}: ${val}\n`
      })
    })
    const blob = new Blob([txt], { type: 'text/plain' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `${activePerson.name.replace(/\s+/g,'_')}_plan_v${idx+1}.txt`
    a.click()
  }

  function getDiff(a: Record<string,string>, b: Record<string,string>) {
    const all = Object.values(SECTION_FIELDS).flat()
    return all.filter(f => (a[f.k]||'') !== (b[f.k]||'')).map(f => ({
      key: f.k, label: f.l, before: a[f.k]||'', after: b[f.k]||''
    }))
  }

  async function handleChangePin() {
    setCpErr('')
    if (cpNew !== cpConfirm) { setCpErr('New PINs do not match.'); return }
    if (cpNew.length < 4) { setCpErr('PIN must be 4 digits.'); return }
    const r = await fetch('/api/pin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'change', pin: cpCurrent, newPin: cpNew }) })
    const d = await r.json()
    if (!d.ok) { setCpErr(d.error || 'Error'); return }
    setPin(cpNew); setShowChangePinModal(false); setCpCurrent(''); setCpNew(''); setCpConfirm('')
    showToast('PIN updated')
  }

  // Auto-save on blur/section change
  const autoSaveRef = useRef(autoSave)
  autoSaveRef.current = autoSave

  // PIN screen
  if (view === 'pin') return (
    <>
      <Head><title>Legacy Repository</title></Head>
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg)' }}>
        <div style={{ width: 320, textAlign: 'center' }}>
          <div style={{ fontSize: 28, fontWeight: 600, marginBottom: 6 }}>Legacy Repository</div>
          <div style={{ fontSize: 14, color: 'var(--text-muted)', marginBottom: 32 }}>
            {pinSetup ? 'Create a 4-digit PIN to protect this repository' : 'Enter your PIN to continue'}
          </div>
          <div style={{ display: 'grid', gap: 10 }}>
            <input
              type="password" inputMode="numeric" maxLength={4} placeholder="● ● ● ●"
              value={pinInput} onChange={e => setPinInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handlePinSubmit()}
              style={{ textAlign: 'center', fontSize: 24, letterSpacing: '0.5rem', width: '100%' }}
              autoFocus
            />
            {pinSetup && pinInput.length === 4 && (
              <input
                type="password" inputMode="numeric" maxLength={4} placeholder="Confirm PIN"
                value={pinConfirm} onChange={e => setPinConfirm(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handlePinSubmit()}
                style={{ textAlign: 'center', fontSize: 24, letterSpacing: '0.5rem', width: '100%' }}
                autoFocus
              />
            )}
          </div>
          {pinErr && <div style={{ color: '#A32D2D', fontSize: 13, marginTop: 8 }}>{pinErr}</div>}
          <button className="primary" onClick={handlePinSubmit} style={{ width: '100%', marginTop: 16, padding: '10px' }}>
            {pinSetup ? 'Set PIN' : 'Unlock'}
          </button>
        </div>
      </div>
    </>
  )

  // Dashboard
  if (view === 'dashboard') return (
    <>
      <Head><title>Legacy Repository</title></Head>
      <div style={{ maxWidth: 960, margin: '0 auto', padding: '2rem 1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '2rem' }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 600 }}>Legacy Repository</div>
            <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>{people.length} plan{people.length !== 1 ? 's' : ''} stored</div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="ghost" onClick={() => setShowChangePinModal(true)}>Change PIN</button>
            <button className="primary" onClick={() => setShowNewModal(true)}>+ Add person</button>
          </div>
        </div>

        {loading && <div style={{ color: 'var(--text-muted)', padding: '2rem 0' }}>Loading...</div>}

        {!loading && people.length === 0 && (
          <div style={{ textAlign: 'center', padding: '5rem 0', color: 'var(--text-muted)' }}>
            <div style={{ fontSize: 16, marginBottom: 6 }}>No plans yet</div>
            <div style={{ fontSize: 13 }}>Add the first person to get started</div>
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(270px, 1fr))', gap: 12 }}>
          {people.map((p, i) => (
            <div key={p.id} className="card" style={{ cursor: 'pointer' }} onClick={() => openPerson(p)}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                <div style={{ width: 40, height: 40, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 600, flexShrink: 0, ...avatarStyle(p.name, i) }}>
                  {initials(p.name)}
                </div>
                <div>
                  <div style={{ fontWeight: 500, fontSize: 15 }}>{p.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{p.relationship || p.current_data?.relationship || 'No relationship set'}</div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
                <CompletionBadge pct={completionPct(p.current_data || {})} />
              </div>
              <div style={{ display: 'flex', gap: 6 }} onClick={e => e.stopPropagation()}>
                <button style={{ flex: 1 }} onClick={() => openPerson(p)}>Open plan</button>
                <button className="danger" onClick={() => deletePerson(p.id)} style={{ padding: '7px 10px' }}>✕</button>
              </div>
            </div>
          ))}
        </div>

        {/* New person modal */}
        {showNewModal && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
            <div className="card" style={{ width: 340 }}>
              <div style={{ fontWeight: 500, fontSize: 16, marginBottom: 12 }}>Add person</div>
              <div className="field-row">
                <label className="field-label">Full name</label>
                <input type="text" placeholder="e.g., Mom, Dad, Sister Jane" value={newPersonName} onChange={e => setNewPersonName(e.target.value)} onKeyDown={e => e.key === 'Enter' && createPerson()} autoFocus />
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 16, justifyContent: 'flex-end' }}>
                <button onClick={() => { setShowNewModal(false); setNewPersonName('') }}>Cancel</button>
                <button className="primary" onClick={createPerson}>Create plan</button>
              </div>
            </div>
          </div>
        )}

        {/* Change PIN modal */}
        {showChangePinModal && (
          <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100 }}>
            <div className="card" style={{ width: 340 }}>
              <div style={{ fontWeight: 500, fontSize: 16, marginBottom: 12 }}>Change PIN</div>
              <div style={{ display: 'grid', gap: 10 }}>
                <div className="field-row"><label className="field-label">Current PIN</label><input type="password" inputMode="numeric" maxLength={4} value={cpCurrent} onChange={e => setCpCurrent(e.target.value)} /></div>
                <div className="field-row"><label className="field-label">New PIN</label><input type="password" inputMode="numeric" maxLength={4} value={cpNew} onChange={e => setCpNew(e.target.value)} /></div>
                <div className="field-row"><label className="field-label">Confirm new PIN</label><input type="password" inputMode="numeric" maxLength={4} value={cpConfirm} onChange={e => setCpConfirm(e.target.value)} /></div>
              </div>
              {cpErr && <div style={{ color: '#A32D2D', fontSize: 13, marginTop: 6 }}>{cpErr}</div>}
              <div style={{ display: 'flex', gap: 8, marginTop: 16, justifyContent: 'flex-end' }}>
                <button onClick={() => { setShowChangePinModal(false); setCpCurrent(''); setCpNew(''); setCpConfirm(''); setCpErr('') }}>Cancel</button>
                <button className="primary" onClick={handleChangePin}>Update PIN</button>
              </div>
            </div>
          </div>
        )}

        {toast && (
          <div style={{ position: 'fixed', bottom: 24, right: 24, background: 'var(--text)', color: 'var(--surface)', padding: '10px 18px', borderRadius: 8, fontSize: 13, zIndex: 200 }}>{toast}</div>
        )}
      </div>
    </>
  )

  // Editor
  if (view === 'editor' && activePerson) {
    const sec = SECTIONS[activeSection]
    const fields = SECTION_FIELDS[sec]
    return (
      <>
        <Head><title>{activePerson.name} — Legacy Repository</title></Head>
        <div style={{ maxWidth: 800, margin: '0 auto', padding: '1.5rem' }}>
          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: '1.25rem', flexWrap: 'wrap' }}>
            <button className="ghost" onClick={async () => { await autoSave(); setView('dashboard') }}>← Back</button>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1 }}>
              <div style={{ fontSize: 16, fontWeight: 500 }}>{activePerson.name}</div>
              <CompletionBadge pct={completionPct(draft)} />
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button onClick={openHistory}>History</button>
              <button className="primary" disabled={saving} onClick={async () => {
                const note = window.prompt('Version note:', 'Manual save') || 'Manual save'
                await saveDraft(note)
              }}>{saving ? 'Saving...' : 'Save version'}</button>
            </div>
          </div>

          {/* Section tabs */}
          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: '1rem' }}>
            {SECTIONS.map((s, idx) => (
              <button key={s} onClick={async () => { await autoSave(); setActiveSection(idx) }}
                style={{ fontSize: 12, padding: '5px 10px', ...(idx === activeSection ? { background: 'var(--text)', color: 'var(--surface)', borderColor: 'transparent' } : {}) }}>
                {s}
              </button>
            ))}
          </div>

          {/* Fields */}
          <div className="card">
            <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-muted)', marginBottom: '1rem' }}>{sec}</div>
            <div style={{ display: 'grid', gap: 14 }}>
              {fields.map(f => (
                <div key={f.k} className="field-row">
                  <label className="field-label">{f.l}</label>
                  {f.t === 'area'
                    ? <textarea placeholder={f.ph || ''} value={draft[f.k] || ''} onChange={e => setDraft(prev => ({ ...prev, [f.k]: e.target.value }))} />
                    : <input type="text" placeholder={f.ph || ''} value={draft[f.k] || ''} onChange={e => setDraft(prev => ({ ...prev, [f.k]: e.target.value }))} />
                  }
                </div>
              ))}
            </div>
          </div>
        </div>
        {toast && <div style={{ position: 'fixed', bottom: 24, right: 24, background: 'var(--text)', color: 'var(--surface)', padding: '10px 18px', borderRadius: 8, fontSize: 13, zIndex: 200 }}>{toast}</div>}
      </>
    )
  }

  // History
  if (view === 'history' && activePerson) {
    const revVersions = [...versions].reverse()
    const selV = selectedVersion !== null ? versions[selectedVersion] : null
    const prevV = selectedVersion !== null && selectedVersion > 0 ? versions[selectedVersion - 1] : null
    const diff = selV ? getDiff(prevV?.data || {}, selV.data) : []

    return (
      <>
        <Head><title>{activePerson.name} — History</title></Head>
        <div style={{ maxWidth: 960, margin: '0 auto', padding: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: '1.25rem' }}>
            <button className="ghost" onClick={() => setView('editor')}>← Back to plan</button>
            <div style={{ fontSize: 16, fontWeight: 500 }}>{activePerson.name} — Version history</div>
          </div>

          {versions.length === 0 && (
            <div style={{ color: 'var(--text-muted)', padding: '2rem 0' }}>No versions saved yet. Use "Save version" in the plan editor.</div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '220px 1fr', gap: 12, alignItems: 'start' }}>
            {/* Version list */}
            <div>
              {revVersions.map((v, ri) => {
                const realIdx = versions.length - 1 - ri
                return (
                  <div key={v.id} onClick={() => setSelectedVersion(realIdx)}
                    style={{ cursor: 'pointer', padding: '10px 12px', borderRadius: 8, border: `1px solid ${selectedVersion === realIdx ? 'var(--gold)' : 'var(--border)'}`, background: selectedVersion === realIdx ? 'var(--gold-bg)' : 'var(--surface)', marginBottom: 6 }}>
                    <div style={{ fontSize: 13, fontWeight: 500 }}>{v.note}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{ago(v.created_at)}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-faint)' }}>{new Date(v.created_at).toLocaleString()}</div>
                  </div>
                )
              })}
            </div>

            {/* Diff panel */}
            <div>
              {selectedVersion === null
                ? <div style={{ color: 'var(--text-muted)', fontSize: 13, paddingTop: 8 }}>Select a version to see what changed</div>
                : (
                  <div className="card">
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', gap: 8, flexWrap: 'wrap' }}>
                      <div>
                        <div style={{ fontWeight: 500 }}>{selV?.note}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{selV && new Date(selV.created_at).toLocaleString()}</div>
                      </div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button onClick={() => exportVersion(selectedVersion)} style={{ fontSize: 12 }}>Export .txt</button>
                        <button className="primary" onClick={() => restoreVersion(selectedVersion)}>Restore</button>
                      </div>
                    </div>
                    {diff.length === 0 && (
                      <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>
                        {selectedVersion === 0 ? 'First version — baseline snapshot.' : 'No changes from previous version.'}
                      </div>
                    )}
                    {diff.map(d => (
                      <div key={d.key} style={{ marginBottom: 12, paddingBottom: 12, borderBottom: '1px solid var(--border)' }}>
                        <div style={{ fontSize: 12, fontWeight: 500, color: 'var(--text-muted)', marginBottom: 4 }}>{d.label}</div>
                        {d.before && <div style={{ fontSize: 13, background: 'var(--red-bg)', color: 'var(--red-text)', padding: '5px 8px', borderRadius: 4, marginBottom: 4, whiteSpace: 'pre-wrap' }}>− {d.before}</div>}
                        {d.after  && <div style={{ fontSize: 13, background: 'var(--green-bg)', color: 'var(--green-text)', padding: '5px 8px', borderRadius: 4, whiteSpace: 'pre-wrap' }}>+ {d.after}</div>}
                      </div>
                    ))}
                  </div>
                )
              }
            </div>
          </div>
        </div>
        {toast && <div style={{ position: 'fixed', bottom: 24, right: 24, background: 'var(--text)', color: 'var(--surface)', padding: '10px 18px', borderRadius: 8, fontSize: 13, zIndex: 200 }}>{toast}</div>}
      </>
    )
  }

  return null
}
