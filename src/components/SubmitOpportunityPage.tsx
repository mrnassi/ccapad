import React, { useState } from 'react';
import { OPPORTUNITY_CATEGORIES, type OpportunityCategory } from '../types';
import { submitExternalOpportunity } from '../lib/firestoreService';

export function SubmitOpportunityPage() {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<OpportunityCategory>('Grants');
  const [organisation, setOrganisation] = useState('');
  const [description, setDescription] = useState('');
  const [officialWebsite, setOfficialWebsite] = useState('');
  const [applicationUrl, setApplicationUrl] = useState('');
  const [deadline, setDeadline] = useState('');
  const [eligibleCountries, setEligibleCountries] = useState('Nigeria');
  const [contactInfo, setContactInfo] = useState('');
  const [supportingInfo, setSupportingInfo] = useState('');
  const [submitterName, setSubmitterName] = useState('');
  const [submitterEmail, setSubmitterEmail] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (honeypot) return; // Silent spam bot discard
    if (!/^https?:\/\//i.test(officialWebsite) || !/^https?:\/\//i.test(applicationUrl)) {
      setError('Official website and application link must begin with https:// or http://');
      return;
    }
    setState('sending');
    try {
      await submitExternalOpportunity({
        title: title.trim(),
        category,
        organisation: organisation.trim(),
        description: description.trim(),
        officialWebsite: officialWebsite.trim(),
        applicationUrl: applicationUrl.trim(),
        deadline: deadline.trim(),
        eligibleCountries: eligibleCountries.trim(),
        contactInfo: contactInfo.trim(),
        supportingInfo: supportingInfo.trim(),
        submitterName: submitterName.trim(),
        submitterEmail: submitterEmail.trim(),
      });
      setState('done');
    } catch {
      setState('error');
      setError('Could not submit opportunity. Please verify all required fields and try again.');
    }
  };

  if (state === 'done') {
    return (
      <div className="max-w-2xl mx-auto px-5 md:px-8 py-20 text-center space-y-4">
        <p className="text-xs font-medium uppercase tracking-wider text-[#134E2E]">Submission Received</p>
        <h1 className="font-display text-3xl font-semibold text-[#171C19]">
          Thank you for sharing this opportunity
        </h1>
        <p className="text-sm text-[#525C55] leading-relaxed">
          All external submissions enter the CCAPAD administrator review queue. Our team will verify
          the official source and Nigerian eligibility before publishing.
        </p>
        <button
          type="button"
          onClick={() => {
            setTitle('');
            setOrganisation('');
            setDescription('');
            setOfficialWebsite('');
            setApplicationUrl('');
            setState('idle');
          }}
          className="px-5 py-2.5 text-sm font-semibold bg-[#134E2E] text-white cursor-pointer"
        >
          Submit Another Opportunity
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-5 md:px-8 py-12">
      <div className="pb-6 border-b border-[#E3E0D8] mb-8">
        <p className="text-xs font-medium uppercase tracking-wider text-[#134E2E] mb-1">
          Community &amp; Donor Portal
        </p>
        <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#171C19]">
          Submit an Opportunity
        </h1>
        <p className="text-sm text-[#525C55] mt-2 leading-relaxed">
          Share a legitimate grant, scholarship, job, fellowship, training programme, or call for
          proposals relevant to Nigerians. Every submission is reviewed by CCAPAD staff prior to
          publication.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white border border-[#E3E0D8] p-6 md:p-8 space-y-5">
        {/* Anti-spam honeypot */}
        <input
          type="text"
          name="company_fax"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
          tabIndex={-1}
          autoComplete="off"
          className="hidden"
          aria-hidden="true"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#525C55] mb-1">Opportunity Title *</label>
            <input
              required
              minLength={3}
              maxLength={220}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full border border-[#D4CFC4] px-3 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#525C55] mb-1">Category *</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as OpportunityCategory)}
              className="w-full border border-[#D4CFC4] px-3 py-2.5 text-sm bg-white"
            >
              {OPPORTUNITY_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#525C55] mb-1">Offering Organisation *</label>
            <input
              required
              minLength={2}
              maxLength={180}
              value={organisation}
              onChange={(e) => setOrganisation(e.target.value)}
              className="w-full border border-[#D4CFC4] px-3 py-2.5 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#525C55] mb-1">Description *</label>
          <textarea
            required
            minLength={10}
            maxLength={4000}
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Include scope, target audience, eligibility summary, and funding or programme details..."
            className="w-full border border-[#D4CFC4] px-3 py-2.5 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#525C55] mb-1">Official Website (https://) *</label>
            <input
              required
              type="url"
              value={officialWebsite}
              onChange={(e) => setOfficialWebsite(e.target.value)}
              placeholder="https://..."
              className="w-full border border-[#D4CFC4] px-3 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#525C55] mb-1">Application Link (https://) *</label>
            <input
              required
              type="url"
              value={applicationUrl}
              onChange={(e) => setApplicationUrl(e.target.value)}
              placeholder="https://..."
              className="w-full border border-[#D4CFC4] px-3 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#525C55] mb-1">Deadline (YYYY-MM-DD or Rolling)</label>
            <input
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              placeholder="e.g. 2027-02-28"
              className="w-full border border-[#D4CFC4] px-3 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#525C55] mb-1">Eligible Countries</label>
            <input
              value={eligibleCountries}
              onChange={(e) => setEligibleCountries(e.target.value)}
              className="w-full border border-[#D4CFC4] px-3 py-2.5 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#525C55] mb-1">Organisation Contact (Optional)</label>
            <input
              maxLength={200}
              value={contactInfo}
              onChange={(e) => setContactInfo(e.target.value)}
              placeholder="Official email or phone desk"
              className="w-full border border-[#D4CFC4] px-3 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#525C55] mb-1">Supporting Information</label>
            <textarea
              rows={2}
              maxLength={1500}
              value={supportingInfo}
              onChange={(e) => setSupportingInfo(e.target.value)}
              placeholder="Any helpful context for reviewers..."
              className="w-full border border-[#D4CFC4] px-3 py-2.5 text-sm"
            />
          </div>
        </div>

        <div className="pt-4 border-t border-[#ECE9E1] grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#525C55] mb-1">Your Name *</label>
            <input
              required
              minLength={2}
              value={submitterName}
              onChange={(e) => setSubmitterName(e.target.value)}
              className="w-full border border-[#D4CFC4] px-3 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#525C55] mb-1">Your Email *</label>
            <input
              required
              type="email"
              value={submitterEmail}
              onChange={(e) => setSubmitterEmail(e.target.value)}
              className="w-full border border-[#D4CFC4] px-3 py-2.5 text-sm"
            />
          </div>
        </div>

        {error && <p className="text-xs text-[#991B1B]">{error}</p>}

        <button
          type="submit"
          disabled={state === 'sending'}
          className="px-6 py-3 text-sm font-semibold bg-[#134E2E] text-white hover:bg-[#0E3B22] disabled:opacity-60 cursor-pointer"
        >
          {state === 'sending' ? 'Submitting for review...' : 'Submit for Admin Review'}
        </button>
      </form>
    </div>
  );
}
