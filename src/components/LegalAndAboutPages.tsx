import React, { useState } from 'react';
import { ArrowRight, ChevronDown, MapPin } from 'lucide-react';
import { PEACEBUILDING_IMAGE, type AnnouncementItem } from '../types';
import { submitUnsubscribeRequest } from '../lib/firestoreService';
import { MarkdownView } from './MarkdownView';
import { Reveal } from './Reveal';

const FOCUS_AREAS = [
  { title: 'Peacebuilding & Conflict Transformation', desc: 'Dialogue circles, mediation committees, and early warning networks across communities.' },
  { title: 'Interfaith & Community Dialogue', desc: 'Bridging divides between neighbours, youth groups, and traditional/religious leaders.' },
  { title: 'Women & Girls’ Empowerment', desc: 'Livelihoods, leadership inclusion, protection, and voice in local decision-making.' },
  { title: 'Youth Empowerment & Livelihoods', desc: 'Skills building, civic leadership, entrepreneurship, and resilient career pathways.' },
  { title: 'Good Governance & Civic Participation', desc: 'Citizen engagement, accountability town halls, and transparent local development.' },
  { title: 'Human Rights & Gender Equality', desc: 'Advocacy, safeguarding awareness, and survivor-centred community support.' },
  { title: 'Education & Capacity Building', desc: 'Training grassroots CBOs on proposals, finance, MEL, and institutional governance.' },
  { title: 'Trauma Healing & Psychosocial Support', desc: 'Compassionate recovery programmes for communities affected by displacement or conflict.' },
  { title: 'Community Resilience & Humanitarian Action', desc: 'Preparedness, climate adaptation, and rapid grassroots response across Nigeria.' },
];

const JOURNEY = [
  { year: '2010', title: 'Founded in Jos, Plateau State', text: 'Established as a registered Nigerian non-profit dedicated to grassroots peacebuilding and inclusive community action.' },
  { year: 'Regional', title: 'Expanded to Mubi, Adamawa State', text: 'Strengthened humanitarian response, interfaith dialogue, and women & youth programmes across Northern Nigeria.' },
  { year: 'Today', title: 'CCAPAD Opportunity Hub', text: 'Connecting NGOs, students, and young professionals nationwide to vetted opportunities, practical guides, and AI drafting tools.' },
];

export function AboutPage({ faqs, onNavigate }: { faqs: AnnouncementItem[]; onNavigate: (path: string) => void }) {
  const [openFaqId, setOpenFaqId] = useState<string | null>(faqs[0]?.id ?? null);

  return (
    <div className="max-w-6xl mx-auto px-5 md:px-8 py-12 space-y-16">
      <section className="grid grid-cols-1 md:grid-cols-12 gap-10 items-stretch">
        <div className="md:col-span-6 space-y-5 flex flex-col justify-center">
          <p className="text-xs font-medium uppercase tracking-wider text-[#134E2E] hero-stagger hero-delay-1">
            About CCAPAD
          </p>
          <h1 className="font-display text-3xl md:text-4xl lg:text-[42px] font-semibold text-[#171C19] leading-[1.12] headline-balance hero-stagger hero-delay-2">
            Centre for Community Action for Peace and Development
          </h1>
          <p className="text-sm md:text-[15px] text-[#3F4842] leading-relaxed hero-stagger hero-delay-3">
            Formally established in 2010 in Jos, Plateau State, Nigeria (with regional presence in
            Mubi, Adamawa State), CCAPAD is a non-governmental, non-profit civil society organisation
            working toward peaceful, inclusive, empowered, and resilient communities.
          </p>
          <p className="text-sm md:text-[15px] text-[#3F4842] leading-relaxed hero-stagger hero-delay-3">
            We created CCAPAD Opportunity Hub so grassroots NGOs, youth-led groups, women’s
            organisations, students, and development practitioners across Nigeria — including rural
            and underserved communities — can reliably discover opportunities, strengthen governance,
            and prepare stronger applications.
          </p>
          <div className="pt-2 flex flex-wrap gap-3 hero-stagger hero-delay-4">
            <a
              href="https://ccapadngo.org"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold bg-[#134E2E] text-white hover:bg-[#0E3B22] btn-press arrow-nudge"
            >
              Visit ccapadngo.org <ArrowRight className="w-3.5 h-3.5" />
            </a>
            <button
              type="button"
              onClick={() => onNavigate('/opportunities')}
              className="px-5 py-2.5 text-xs font-semibold border border-[#134E2E] text-[#134E2E] hover:bg-[#F2F5F2] btn-press cursor-pointer"
            >
              Explore Hub
            </button>
          </div>
          <p className="text-xs text-[#525C55] inline-flex items-center gap-1.5 hero-stagger hero-delay-5">
            <MapPin className="w-3.5 h-3.5 text-[#134E2E]" />
            Jos, Plateau State &amp; Mubi, Adamawa State, Nigeria
          </p>
        </div>
        <div className="md:col-span-6 min-h-[280px] bg-[#E8EBE8] border border-[#D4CFC4] overflow-hidden media-zoom hero-stagger hero-delay-3">
          <img
            src={PEACEBUILDING_IMAGE}
            alt="CCAPAD community dialogue circle in Nigeria"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </section>

      {/* Journey Strip */}
      <Reveal>
        <section className="border-y border-[#E3E0D8] py-12">
          <p className="text-xs font-medium uppercase tracking-wider text-[#134E2E] mb-1">
            Our Journey
          </p>
          <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#171C19] mb-8">
            Serving communities across Nigeria
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {JOURNEY.map((step, idx) => (
              <div
                key={step.year}
                className="bg-white border border-[#E3E0D8] p-6 space-y-2 card-lift hover:border-[#9EB0A3]"
              >
                <div className="flex items-center justify-between text-xs text-[#525C55]">
                  <span className="font-mono font-semibold text-[#134E2E] tabular-nums">{step.year}</span>
                  <span className="font-mono text-[#758079]">0{idx + 1}</span>
                </div>
                <h3 className="font-display text-lg font-semibold text-[#171C19]">{step.title}</h3>
                <p className="text-sm text-[#525C55] leading-relaxed">{step.text}</p>
              </div>
            ))}
          </div>
        </section>
      </Reveal>

      <Reveal>
        <section>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-[#134E2E] mb-1">
                What We Do
              </p>
              <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#171C19]">
                Core Focus Areas
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/ngo-studio')}
              className="text-xs font-semibold text-[#134E2E] link-underline self-start sm:self-auto cursor-pointer"
            >
              Open NGO Development Studio
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {FOCUS_AREAS.map((item) => (
              <div
                key={item.title}
                className="bg-white border border-[#E3E0D8] p-5 space-y-1.5 card-lift hover:border-[#134E2E]"
              >
                <h3 className="font-display text-base font-semibold text-[#171C19]">{item.title}</h3>
                <p className="text-xs text-[#525C55] leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>
      </Reveal>

      {faqs.length > 0 && (
        <Reveal>
          <section className="border-t border-[#E3E0D8] pt-10 space-y-5">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-[#134E2E] mb-1">
                Help &amp; Guidance
              </p>
              <h2 className="font-display text-2xl md:text-3xl font-semibold text-[#171C19]">
                Frequently Asked Questions
              </h2>
            </div>
            <div className="divide-y divide-[#E3E0D8] border-y border-[#E3E0D8] bg-white">
              {faqs.map((faq) => {
                const isOpen = openFaqId === faq.id;
                return (
                  <div key={faq.id}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                      className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-[#FAF9F6] transition-colors cursor-pointer"
                    >
                      <span className="font-display text-base md:text-lg font-semibold text-[#171C19]">
                        {faq.title}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-[#134E2E] shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    <div className={`accordion-body ${isOpen ? 'is-open' : ''}`}>
                      <div className="accordion-inner">
                        <div className="px-5 pb-5">
                          <MarkdownView content={faq.body} className="text-sm text-[#525C55]" />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </Reveal>
      )}
    </div>
  );
}

export function PrivacyPolicyPage() {
  return (
    <div className="max-w-3xl mx-auto px-5 md:px-8 py-12 space-y-6 text-sm text-[#3F4842] leading-relaxed">
      <h1 className="font-display text-3xl font-semibold text-[#171C19]">
        Privacy Policy (Nigeria Data Protection Act 2023)
      </h1>
      <p className="text-xs text-[#525C55]">Effective Date: December 2026 · Centre for Community Action for Peace and Development (CCAPAD)</p>
      <p>
        CCAPAD Opportunity Hub respects your privacy and handles personal data in accordance with the
        Nigeria Data Protection Act (NDPA) 2023. You may browse public opportunities and resources
        without registering an account.
      </p>
      <h2 className="font-display text-xl font-semibold text-[#171C19] pt-2">Data We Collect</h2>
      <ul className="list-disc pl-5 space-y-1.5">
        <li>Account identity (name, email) supplied voluntarily through Google Sign-In.</li>
        <li>Optional Individual or NGO profile preferences (state, intervention areas, voluntarily supplied CAC number).</li>
        <li>Private saved bookmarks, deadline reminders, AI chat history, and AI NGO Studio drafts tied exclusively to your account.</li>
        <li>Newsletter subscription name, email, and category preferences based on explicit consent.</li>
      </ul>
      <h2 className="font-display text-xl font-semibold text-[#171C19] pt-2">Protection &amp; AI Handling</h2>
      <p>
        User profiles, saved drafts, and private AI conversations are isolated to the account owner
        and never exposed to other users. API credentials remain strictly on the server. Do not submit
        sensitive beneficiary PII into AI prompts.
      </p>
      <h2 className="font-display text-xl font-semibold text-[#171C19] pt-2">Retention &amp; Deletion</h2>
      <p>
        Signed-in users can permanently delete their profile, saved opportunities, AI conversations,
        and saved drafts directly from the Account Dashboard at any time.
      </p>
    </div>
  );
}

export function TermsPage() {
  return (
    <div className="max-w-3xl mx-auto px-5 md:px-8 py-12 space-y-6 text-sm text-[#3F4842] leading-relaxed">
      <h1 className="font-display text-3xl font-semibold text-[#171C19]">Terms of Use</h1>
      <p className="text-xs text-[#525C55]">CCAPAD Opportunity Hub</p>
      <p>
        CCAPAD Opportunity Hub connects Nigerians with publicly available funding, scholarship, job,
        fellowship, training, and capacity-building information. External applications take place on
        third-party websites outside CCAPAD’s control.
      </p>
      <p>
        We never guarantee eligibility, selection, or funding. Always verify official guidelines,
        deadlines, and legitimacy directly through the offering organisation before applying or paying
        any fee. Never pay application fees to unverified intermediaries.
      </p>
      <p>
        Drafts produced by the AI NGO Development Assistant and suggestions from the AI Opportunity
        Assistant are educational starting points only and do not constitute legal advice or approved
        donor submissions.
      </p>
    </div>
  );
}

export function UnsubscribePage() {
  const [email, setEmail] = useState('');
  const [reason, setReason] = useState('');
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitUnsubscribeRequest(email.trim(), reason.trim());
    setDone(true);
  };

  return (
    <div className="max-w-lg mx-auto px-5 md:px-8 py-16">
      <h1 className="font-display text-3xl font-semibold text-[#171C19] mb-2">
        Unsubscribe from Weekly Digest
      </h1>
      <p className="text-sm text-[#525C55] mb-6">
        Enter the email address you subscribed with and we will remove you from future CCAPAD Weekly
        Opportunity Digest emails.
      </p>
      {done ? (
        <div className="bg-white border border-[#134E2E] p-6 text-sm text-[#134E2E]">
          Your unsubscribe request has been recorded for {email}.
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="bg-white border border-[#E3E0D8] p-6 space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#525C55] mb-1">Email Address</label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-[#D4CFC4] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#525C55] mb-1">Reason (optional)</label>
            <textarea
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full border border-[#D4CFC4] px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 text-sm font-semibold bg-[#134E2E] text-white hover:bg-[#0E3B22] cursor-pointer"
          >
            Confirm Unsubscribe Request
          </button>
        </form>
      )}
    </div>
  );
}
