export const SECTIONS = [
  'Personal Info',
  'Estate & Legal',
  'Financial Legacy',
  'End-of-Life Wishes',
  'Digital Afterlife',
  'Business Interests',
  'Notes & Documents',
]

export type FieldDef = { k: string; l: string; t: 'text' | 'area'; ph?: string }

export const SECTION_FIELDS: Record<string, FieldDef[]> = {
  'Personal Info': [
    { k: 'fullName', l: 'Full name', t: 'text' },
    { k: 'dob', l: 'Date of birth', t: 'text', ph: 'MM/DD/YYYY' },
    { k: 'address', l: 'Home address', t: 'text' },
    { k: 'phone', l: 'Phone', t: 'text' },
    { k: 'email', l: 'Email', t: 'text' },
    { k: 'ssn', l: 'SSN (last 4 only)', t: 'text', ph: 'XXXX' },
    { k: 'relationship', l: 'Your relationship to this person', t: 'text', ph: 'e.g., Daughter, Executor, POA' },
    { k: 'executor', l: 'Executor of estate', t: 'text' },
    { k: 'healthProxy', l: 'Healthcare proxy', t: 'text' },
    { k: 'attorney', l: 'Attorney name & phone', t: 'text' },
    { k: 'notes1', l: 'Additional personal notes', t: 'area' },
  ],
  'Estate & Legal': [
    { k: 'willLocation', l: 'Will location', t: 'text' },
    { k: 'trustName', l: 'Trust name (if any)', t: 'text' },
    { k: 'trustLocation', l: 'Trust document location', t: 'text' },
    { k: 'poaName', l: 'Power of attorney — name', t: 'text' },
    { k: 'realProperty', l: 'Real property / address(es)', t: 'area' },
    { k: 'deedLocation', l: 'Deed location', t: 'text' },
    { k: 'personalProperty', l: 'Valuable personal property & intended recipients', t: 'area', ph: 'e.g., Gold jewelry → [Name]' },
    { k: 'legalNotes', l: 'Additional estate notes', t: 'area' },
  ],
  'Financial Legacy': [
    { k: 'bankAccounts', l: 'Bank accounts (institution, type, last 4)', t: 'area' },
    { k: 'investmentAccounts', l: 'Investment / brokerage accounts', t: 'area' },
    { k: 'retirementAccounts', l: 'Retirement accounts (401k, IRA, etc.)', t: 'area' },
    { k: 'lifeInsurance', l: 'Life insurance — company, policy #, benefit amount', t: 'area' },
    { k: 'primaryBeneficiary', l: 'Primary beneficiary', t: 'text' },
    { k: 'contingentBeneficiary', l: 'Contingent beneficiary', t: 'text' },
    { k: 'debts', l: 'Outstanding debts (creditor, balance, account)', t: 'area' },
    { k: 'safeDepositBox', l: 'Safe deposit box location & key location', t: 'text' },
    { k: 'financialNotes', l: 'Additional financial notes', t: 'area' },
  ],
  'End-of-Life Wishes': [
    { k: 'organDonation', l: 'Organ donation preference', t: 'text', ph: 'Yes / No / Specify' },
    { k: 'resuscitation', l: 'Resuscitation / CPR / DNR preference', t: 'text' },
    { k: 'lifeSupportPref', l: 'Life support preference', t: 'text' },
    { k: 'burialPref', l: 'Burial vs. cremation', t: 'text' },
    { k: 'funeralHome', l: 'Preferred funeral home', t: 'text' },
    { k: 'serviceType', l: 'Memorial service type', t: 'text', ph: 'e.g., Celebration of life, church service' },
    { k: 'serviceChurch', l: 'Preferred church / officiant', t: 'text' },
    { k: 'serviceMusic', l: 'Music preferences', t: 'text' },
    { k: 'casketPref', l: 'Open casket preference', t: 'text', ph: 'Yes / No' },
    { k: 'clothingPref', l: 'Clothing / dress preference', t: 'text' },
    { k: 'eolNotes', l: 'Additional end-of-life notes', t: 'area' },
  ],
  'Digital Afterlife': [
    { k: 'passwordMgr', l: 'Password manager app', t: 'text' },
    { k: 'masterPwLocation', l: 'Master password / key location', t: 'text' },
    { k: 'email1', l: 'Primary email — action upon death', t: 'text', ph: 'e.g., Gmail — forward to X / delete' },
    { k: 'socialMedia', l: 'Social media accounts & instructions', t: 'area' },
    { k: 'subscriptions', l: 'Subscriptions to cancel', t: 'area' },
    { k: 'crypto', l: 'Cryptocurrency / digital assets', t: 'text' },
    { k: 'domains', l: 'Domain names owned', t: 'text' },
    { k: 'digitalNotes', l: 'Additional digital notes', t: 'area' },
  ],
  'Business Interests': [
    { k: 'bizName', l: 'Business name(s)', t: 'text' },
    { k: 'bizType', l: 'Entity type', t: 'text', ph: 'LLC, S-Corp, etc.' },
    { k: 'bizEIN', l: 'EIN', t: 'text' },
    { k: 'bizSuccessor', l: 'Designated successor / inheritor', t: 'text' },
    { k: 'bizOpAgreement', l: 'Operating agreement location', t: 'text' },
    { k: 'bizBankAcct', l: 'Business bank account(s)', t: 'text' },
    { k: 'bizContracts', l: 'Active contracts / obligations', t: 'area' },
    { k: 'bizNotes', l: 'Additional business notes', t: 'area' },
  ],
  'Notes & Documents': [
    { k: 'legacyLetter', l: 'Legacy letter / personal message', t: 'area', ph: 'A personal note to family, loved ones, or institution leaders...' },
    { k: 'fileList', l: 'Important documents & where they are stored', t: 'area' },
    { k: 'additionalNotes', l: 'Any additional notes or wishes', t: 'area' },
    { k: 'lastReviewed', l: 'Last reviewed date', t: 'text', ph: 'MM/DD/YYYY' },
  ],
}

export function fieldLabel(k: string): string {
  for (const sec of Object.values(SECTION_FIELDS)) {
    const f = sec.find(x => x.k === k)
    if (f) return f.l
  }
  return k
}

export function completionPct(data: Record<string, string>): number {
  const all = Object.values(SECTION_FIELDS).flat()
  const filled = all.filter(f => data[f.k]?.trim()).length
  return Math.round((filled / all.length) * 100)
}

export function emptyPlanData(): Record<string, string> {
  const d: Record<string, string> = {}
  Object.values(SECTION_FIELDS).forEach(sec => sec.forEach(f => { d[f.k] = '' }))
  return d
}
