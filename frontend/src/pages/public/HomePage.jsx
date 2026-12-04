import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Rocket,
  Cpu,
  ClipboardCheck,
  FlaskConical,
  BarChart3,
  CheckCircle2,
  Search,
  Calendar,
  MapPin,
  Mail,
  Send,
  ShieldCheck,
  Layers,
  Award,
} from 'lucide-react';
import PublicNavbar from '../../components/layout/PublicNavbar';
import Footer from '../../components/layout/Footer';
import StatusBadge from '../../components/common/StatusBadge';
import api from '../../api/client';

const WORKFLOW_STAGES = [
  {
    step: '01',
    title: 'Challenge Identification',
    desc: 'Government departments define real operational problems, eligibility criteria, timelines, and measurable KPIs.',
    icon: Building2,
  },
  {
    step: '02',
    title: 'AI-based Startup Matching',
    desc: 'Our Node.js TF-IDF and cosine similarity engine ranks relevant startups by skills, technologies, and sector fit.',
    icon: Cpu,
  },
  {
    step: '03',
    title: 'Expert Evaluation',
    desc: 'Authorized domain experts review proposals across feasibility, innovation, relevance, capability, and impact.',
    icon: ClipboardCheck,
  },
  {
    step: '04',
    title: 'Controlled Pilot Testing',
    desc: 'Selected startups execute scoped, non-commercial technical pilots with structured milestones and evidence logs.',
    icon: FlaskConical,
  },
  {
    step: '05',
    title: 'KPI & Evidence Validation',
    desc: 'Experts and departments verify submitted milestone artifacts and validate achieved metrics against KPI targets.',
    icon: BarChart3,
  },
  {
    step: '06',
    title: 'Scale-up Decision',
    desc: 'Departments record transparent evidence-backed scale-up decisions—supporting accountable public adoption.',
    icon: Award,
  },
];

const CATEGORIES = [
  'All',
  'Smart Mobility & Traffic',
  'Water & Environment',
  'GovTech & Digital Governance',
  'Public HealthTech',
  'AgriTech & Supply Chain',
  'Clean Energy & Smart Grids',
];

export default function HomePage() {
  const [stats, setStats] = useState(null);
  const [challenges, setChallenges] = useState([]);
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [loadingChallenges, setLoadingChallenges] = useState(true);

  const [contactForm, setContactForm] = useState({
    name: '',
    email: '',
    organization: '',
    role_type: 'Government Department',
    subject: '',
    message: '',
  });
  const [contactStatus, setContactStatus] = useState({ type: '', text: '' });
  const [sendingContact, setSendingContact] = useState(false);

  useEffect(() => {
    api
      .get('/public/stats')
      .then((res) => setStats(res.data.stats))
      .catch(() => {});
  }, []);

  useEffect(() => {
    setLoadingChallenges(true);
    api
      .get('/public/challenges', { params: { category, search } })
      .then((res) => setChallenges(res.data.challenges || []))
      .catch(() => setChallenges([]))
      .finally(() => setLoadingChallenges(false));
  }, [category, search]);

  const handleContactSubmit = async (e) => {
    e.preventDefault();
    setSendingContact(true);
    setContactStatus({ type: '', text: '' });
    try {
      const res = await api.post('/public/contact', contactForm);
      setContactStatus({ type: 'success', text: res.data.message });
      setContactForm({
        name: '',
        email: '',
        organization: '',
        role_type: 'Government Department',
        subject: '',
        message: '',
      });
    } catch (err) {
      setContactStatus({
        type: 'error',
        text: err.response?.data?.message || 'Unable to submit inquiry. Please try again.',
      });
    } finally {
      setSendingContact(false);
    }
  };

  return (
    <div id="home" className="min-h-screen bg-[#F2F5F9]">
      <PublicNavbar />

      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-[#102B4E] text-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-22 lg:px-8 lg:py-24">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#16A6A0]/40 bg-[#16A6A0]/15 px-3.5 py-1 text-xs font-semibold text-teal-200">
                <ShieldCheck className="h-4 w-4 text-[#16A6A0]" />
                Structured Government Innovation & Pilot Validation
              </div>
              <h1 className="mt-5 font-display text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
                Connecting Government Challenges with Startup Innovation
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-200 sm:text-lg">
                ProcureSprint enables public departments to publish outcome-based problem statements, discover
                AI-matched startups, conduct independent expert evaluations, run controlled technical pilots, and make
                evidence-backed scale-up decisions.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <a href="#challenges" className="btn-teal px-6 py-3 text-base">
                  Explore Challenges
                  <ArrowRight className="h-4 w-4" />
                </a>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 rounded-lg border border-white/30 bg-white/10 px-6 py-3 text-base font-semibold text-white transition hover:bg-white/20"
                >
                  Register Organization
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-white/15 bg-white/5 p-6 backdrop-blur-xs">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <span className="text-xs font-semibold uppercase tracking-wider text-teal-300">
                    Live Platform Metrics
                  </span>
                  <span className="rounded-full bg-[#16A6A0]/20 px-2.5 py-0.5 text-[11px] font-medium text-teal-200">
                    Database Live
                  </span>
                </div>
                <div className="mt-5 grid grid-cols-2 gap-4">
                  <div className="rounded-xl bg-white/10 p-4">
                    <p className="text-2xl font-bold text-white">{stats ? stats.publishedChallenges : '—'}</p>
                    <p className="mt-1 text-xs text-slate-300">Open Challenges</p>
                  </div>
                  <div className="rounded-xl bg-white/10 p-4">
                    <p className="text-2xl font-bold text-[#1FC4BD]">{stats ? stats.registeredStartups : '—'}</p>
                    <p className="mt-1 text-xs text-slate-300">Verified Startups</p>
                  </div>
                  <div className="rounded-xl bg-white/10 p-4">
                    <p className="text-2xl font-bold text-white">{stats ? stats.controlledPilots : '—'}</p>
                    <p className="mt-1 text-xs text-slate-300">Controlled Pilots</p>
                  </div>
                  <div className="rounded-xl bg-white/10 p-4">
                    <p className="text-2xl font-bold text-[#1FC4BD]">{stats ? stats.scaleUpApproved : '—'}</p>
                    <p className="mt-1 text-xs text-slate-300">Approved for Scale-up</p>
                  </div>
                </div>
                <p className="mt-4 text-xs text-slate-300">
                  {stats
                    ? `${stats.governmentDepartments} Government Departments • ${stats.verifiedMilestones} Verified Pilot Milestones`
                    : 'Connecting to live procurement innovation database...'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ABOUT SECTION */}
      <section id="about" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <span className="text-xs font-bold uppercase tracking-wider text-[#16A6A0]">About ProcureSprint</span>
            <h2 className="mt-2 font-display text-2xl font-bold text-[#102B4E] sm:text-3xl">
              A Transparent, Pilot-First Bridge Between Public Agencies and Innovators
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-base">
              Traditional public procurement often struggles to evaluate early-stage technology startups due to rigid
              specifications and lack of pilot validation mechanisms. ProcureSprint introduces an outcome-driven,
              accountable workflow where departments define measurable KPIs first, use advisory AI matching to discover
              capable startups, and rely on independent expert evaluation before initiating controlled pilots.
            </p>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {[
                'Outcome & KPI-based problem statements',
                'Human-in-the-loop expert evaluation',
                'Structured milestone & evidence verification',
                'Complete audit trail for governance accountability',
              ].map((point) => (
                <div key={point} className="flex items-start gap-2.5 rounded-lg bg-white p-3 shadow-xs border border-slate-200/70">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#16A6A0]" />
                  <span className="text-xs font-medium text-slate-700 sm:text-sm">{point}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="card grid gap-4 p-6 sm:grid-cols-2">
              <div className="rounded-xl bg-[#F2F5F9] p-4">
                <Layers className="h-6 w-6 text-[#102B4E]" />
                <h3 className="mt-3 text-sm font-bold text-[#102B4E]">Advisory AI Matching</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Deterministic TF-IDF and cosine similarity scoring assists discovery without ever automating startup
                  selection.
                </p>
              </div>
              <div className="rounded-xl bg-[#F2F5F9] p-4">
                <FlaskConical className="h-6 w-6 text-[#16A6A0]" />
                <h3 className="mt-3 text-sm font-bold text-[#102B4E]">Controlled Pilot Workflow</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Startups conduct testing in agreed scopes and submit milestone artifacts for expert verification.
                </p>
              </div>
              <div className="rounded-xl bg-[#F2F5F9] p-4">
                <BarChart3 className="h-6 w-6 text-[#16A6A0]" />
                <h3 className="mt-3 text-sm font-bold text-[#102B4E]">Evidence-Based KPI Review</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Every pilot tracks achieved metrics against pre-defined baselines and departmental targets.
                </p>
              </div>
              <div className="rounded-xl bg-[#F2F5F9] p-4">
                <ShieldCheck className="h-6 w-6 text-[#102B4E]" />
                <h3 className="mt-3 text-sm font-bold text-[#102B4E]">Clear Decision Governance</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Scale-up decisions are formally documented by authorized government officers with full audit logs.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS - 6 STAGES */}
      <section id="how-it-works" className="border-y border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-bold uppercase tracking-wider text-[#16A6A0]">Structured Workflow</span>
            <h2 className="mt-2 font-display text-2xl font-bold text-[#102B4E] sm:text-3xl">
              How ProcureSprint Works
            </h2>
            <p className="mt-3 text-sm text-slate-600 sm:text-base">
              Six transparent stages taking public-sector problems from challenge definition to verified scale-up
              decisions.
            </p>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {WORKFLOW_STAGES.map((stage) => {
              const Icon = stage.icon;
              return (
                <div
                  key={stage.step}
                  className="rounded-xl border border-slate-200 bg-[#F2F5F9]/60 p-6 transition hover:border-[#16A6A0]/50 hover:bg-white hover:shadow-elevated"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#102B4E] text-white">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="font-display text-2xl font-bold text-[#16A6A0]/40">{stage.step}</span>
                  </div>
                  <h3 className="mt-4 font-display text-base font-bold text-[#102B4E]">{stage.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{stage.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* LATEST CHALLENGES */}
      <section id="challenges" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#16A6A0]">Public Demand Board</span>
            <h2 className="mt-1 font-display text-2xl font-bold text-[#102B4E] sm:text-3xl">
              Latest Government Innovation Challenges
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Browse active and recently completed challenges published by government departments.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search challenges or tech..."
                className="input-field pl-9 w-64"
              />
            </div>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="input-field w-56"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loadingChallenges ? (
          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="card h-64 animate-pulse bg-white p-6" />
            ))}
          </div>
        ) : challenges.length === 0 ? (
          <div className="card mt-8 p-10 text-center text-slate-500">
            No published challenges match your current filter.
          </div>
        ) : (
          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {challenges.map((ch) => (
              <div key={ch.id} className="card flex flex-col justify-between p-6 transition hover:shadow-elevated">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md bg-[#102B4E]/5 px-2.5 py-1 text-xs font-semibold text-[#102B4E]">
                      {ch.category}
                    </span>
                    <StatusBadge status={ch.status} />
                  </div>
                  <h3 className="mt-3 font-display text-base font-bold text-[#102B4E] line-clamp-2">
                    {ch.title}
                  </h3>
                  <p className="mt-2 text-xs font-medium text-[#16A6A0]">{ch.department_name}</p>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600 line-clamp-3">{ch.description}</p>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {String(ch.required_technologies || '')
                      .split(',')
                      .slice(0, 3)
                      .map((t) => t.trim())
                      .filter(Boolean)
                      .map((tech) => (
                        <span
                          key={tech}
                          className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600"
                        >
                          {tech}
                        </span>
                      ))}
                  </div>
                </div>

                <div className="mt-5 border-t border-slate-100 pt-4">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      Deadline: {String(ch.submission_deadline).slice(0, 10)}
                    </span>
                    <span>{ch.kpi_count} KPIs</span>
                  </div>
                  <Link
                    to={`/challenges/${ch.id}`}
                    className="btn-outline mt-3 w-full py-2 text-xs"
                  >
                    View Challenge Details
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* BENEFITS FOR GOVERNMENT & STARTUPS */}
      <section className="border-t border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-2">
            {/* Government Benefits */}
            <div className="rounded-2xl border border-slate-200 bg-[#102B4E] p-8 text-white">
              <div className="inline-flex items-center gap-2 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold text-teal-300">
                <Building2 className="h-4 w-4" />
                For Government Departments
              </div>
              <h3 className="mt-4 font-display text-2xl font-bold">
                De-Risk Public Innovation Before Full Adoption
              </h3>
              <ul className="mt-6 space-y-3.5 text-sm text-slate-200">
                {[
                  'Publish clear problem statements with measurable KPIs instead of rigid legacy specifications.',
                  'Discover relevant startups quickly using transparent TF-IDF AI matching.',
                  'Rely on structured scoring and remarks from authorized domain experts.',
                  'Monitor controlled pilot milestones, submitted evidence, and KPI validation in one workspace.',
                  'Maintain complete audit logs supporting transparent scale-up decisions.',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#16A6A0]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Startup Benefits */}
            <div className="rounded-2xl border border-slate-200 bg-[#F2F5F9] p-8">
              <div className="inline-flex items-center gap-2 rounded-lg bg-[#16A6A0]/15 px-3 py-1.5 text-xs font-semibold text-[#11837E]">
                <Rocket className="h-4 w-4" />
                For Startups & Innovators
              </div>
              <h3 className="mt-4 font-display text-2xl font-bold text-[#102B4E]">
                Fair, Structured Access to Real Public-Sector Pilots
              </h3>
              <ul className="mt-6 space-y-3.5 text-sm text-slate-700">
                {[
                  'Showcase capabilities, technologies, and prior deployments in one verified startup profile.',
                  'See real-time AI match scores and matching skill explanations for every open challenge.',
                  'Submit focused technical proposals directly to government innovation teams.',
                  'Track proposal review status, expert evaluations, and pilot selection transparently.',
                  'Prove real-world impact through structured milestone evidence and KPI validation.',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#16A6A0]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* CONTACT SECTION */}
      <section id="contact" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="card overflow-hidden">
          <div className="grid lg:grid-cols-12">
            <div className="bg-[#102B4E] p-8 text-white lg:col-span-5">
              <span className="text-xs font-bold uppercase tracking-wider text-teal-300">Contact Desk</span>
              <h2 className="mt-2 font-display text-2xl font-bold">Connect with ProcureSprint</h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                Questions about onboarding a government department, registering an innovative startup, or requesting an
                authorized expert evaluator account? Send us a message.
              </p>

              <div className="mt-8 space-y-4 text-sm text-slate-200">
                <div className="flex items-center gap-3">
                  <Mail className="h-4 w-4 text-[#16A6A0]" />
                  <span>desk@procuresprint.gov.in</span>
                </div>
                <div className="flex items-center gap-3">
                  <MapPin className="h-4 w-4 text-[#16A6A0]" />
                  <span>Public Innovation Secretariat, Digital Governance Hub</span>
                </div>
              </div>
            </div>

            <form onSubmit={handleContactSubmit} className="p-8 lg:col-span-7">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label-text">Full Name *</label>
                  <input
                    required
                    type="text"
                    value={contactForm.name}
                    onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                    className="input-field"
                    placeholder="Your name"
                  />
                </div>
                <div>
                  <label className="label-text">Email Address *</label>
                  <input
                    required
                    type="email"
                    value={contactForm.email}
                    onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                    className="input-field"
                    placeholder="you@organization.in"
                  />
                </div>
                <div>
                  <label className="label-text">Organization / Department</label>
                  <input
                    type="text"
                    value={contactForm.organization}
                    onChange={(e) => setContactForm({ ...contactForm, organization: e.target.value })}
                    className="input-field"
                    placeholder="Department or startup name"
                  />
                </div>
                <div>
                  <label className="label-text">Inquiry Category</label>
                  <select
                    value={contactForm.role_type}
                    onChange={(e) => setContactForm({ ...contactForm, role_type: e.target.value })}
                    className="input-field"
                  >
                    <option>Government Department</option>
                    <option>Startup / Innovator</option>
                    <option>Expert Evaluator</option>
                    <option>General Support</option>
                  </select>
                </div>
              </div>

              <div className="mt-4">
                <label className="label-text">Subject *</label>
                <input
                  required
                  type="text"
                  value={contactForm.subject}
                  onChange={(e) => setContactForm({ ...contactForm, subject: e.target.value })}
                  className="input-field"
                  placeholder="How can we help?"
                />
              </div>

              <div className="mt-4">
                <label className="label-text">Message *</label>
                <textarea
                  required
                  rows={3}
                  value={contactForm.message}
                  onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                  className="input-field"
                  placeholder="Share details of your challenge, startup solution, or onboarding inquiry..."
                />
              </div>

              {contactStatus.text && (
                <div
                  className={`mt-4 rounded-lg px-4 py-2.5 text-sm ${
                    contactStatus.type === 'success'
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                      : 'bg-rose-50 text-rose-800 border border-rose-200'
                  }`}
                >
                  {contactStatus.text}
                </div>
              )}

              <button type="submit" disabled={sendingContact} className="btn-primary mt-5">
                <Send className="h-4 w-4" />
                {sendingContact ? 'Submitting...' : 'Send Inquiry'}
              </button>
            </form>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
