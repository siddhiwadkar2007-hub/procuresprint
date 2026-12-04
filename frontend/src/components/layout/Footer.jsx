import React from 'react';
import { Link } from 'react-router-dom';
import Logo from '../common/Logo';

export default function Footer() {
  return (
    <footer className="border-t border-slate-800 bg-[#102B4E] text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <Logo light />
            <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-300">
              ProcureSprint is a structured government innovation and startup procurement workflow platform enabling
              public departments to define measurable challenges, evaluate AI-matched startups with human experts,
              conduct controlled pilots, and record evidence-based scale-up decisions.
            </p>
            <p className="mt-3 text-xs text-slate-400">
              Prototype Notice: Designed for structured innovation workflows and pilot evidence tracking. Does not
              execute live external procurement integrations or automated financial transactions.
            </p>
          </div>

          <div>
            <h4 className="font-display text-sm font-semibold uppercase tracking-wider text-white">Platform</h4>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <a href="/#about" className="transition hover:text-[#16A6A0]">
                  About ProcureSprint
                </a>
              </li>
              <li>
                <a href="/#how-it-works" className="transition hover:text-[#16A6A0]">
                  6-Stage Workflow
                </a>
              </li>
              <li>
                <a href="/#challenges" className="transition hover:text-[#16A6A0]">
                  Open Challenges
                </a>
              </li>
              <li>
                <a href="/#contact" className="transition hover:text-[#16A6A0]">
                  Contact Desk
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-sm font-semibold uppercase tracking-wider text-white">Access Portals</h4>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/login" className="transition hover:text-[#16A6A0]">
                  Government / Startup / Expert Login
                </Link>
              </li>
              <li>
                <Link to="/register" className="transition hover:text-[#16A6A0]">
                  Register Department or Startup
                </Link>
              </li>
              <li>
                <Link to="/admin/login" className="transition hover:text-[#16A6A0]">
                  Administrator Portal
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-slate-700/70 pt-6 text-xs text-slate-400 sm:flex-row">
          <p>© {new Date().getFullYear()} ProcureSprint — Public Innovation & Pilot Validation Platform.</p>
          <p>Built with transparent human-in-the-loop governance.</p>
        </div>
      </div>
    </footer>
  );
}
