'use client';

import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { SiteContent } from '@/lib/siteContent';

interface CredentialsSectionProps {
  credentials: SiteContent['credentials'];
}

type DrawerTab = 'certifications' | 'roles';

function parseDrawerAction(action: string): DrawerTab | null {
  if (!action.startsWith('open:')) return null;
  const target = action.slice('open:'.length);
  if (target === 'certifications' || target === 'roles') {
    return target;
  }
  return null;
}

function formatRoleLine(entry: { period: string; role: string; org: string }): string {
  const period = entry.period.replace(/\s*—\s*$/, '').trim();
  return `${period} — ${entry.role}, ${entry.org}`;
}

export function CredentialsSection({ credentials }: CredentialsSectionProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<DrawerTab>('certifications');

  const totalCerts = credentials.certs.reduce(
    (count, group) => count + group.items.length,
    0
  );
  const salesforceCerts = credentials.certs.reduce(
    (count, group) =>
      group.group.trim().toLowerCase().startsWith('salesforce')
        ? count + group.items.length
        : count,
    0
  );
  const yearsInProduction = credentials.tiles[1]?.value ?? '11.5';

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const certsTabRef = useRef<HTMLButtonElement | null>(null);
  const rolesTabRef = useRef<HTMLButtonElement | null>(null);

  const headingId = useId();
  const certsTabId = useId();
  const rolesTabId = useId();
  const certsPanelId = useId();
  const rolesPanelId = useId();

  const closeDrawer = useCallback(() => {
    setIsOpen(false);
    requestAnimationFrame(() => {
      triggerRef.current?.focus();
    });
  }, []);

  const openDrawer = useCallback(
    (tab: DrawerTab, buttonEl: HTMLButtonElement) => {
      triggerRef.current = buttonEl;
      setActiveTab(tab);
      setIsOpen(true);
    },
    []
  );

  // Move focus into drawer when opened, lock body scroll, and handle Escape + focus trap
  useEffect(() => {
    if (!isOpen) return;

    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    const focusTimer = requestAnimationFrame(() => {
      closeBtnRef.current?.focus();
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeDrawer();
        return;
      }

      if (e.key === 'Tab' && dialogRef.current) {
        const focusable = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        ).filter((el) => el.offsetParent !== null);

        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      cancelAnimationFrame(focusTimer);
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, [isOpen, closeDrawer]);

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      const next: DrawerTab = activeTab === 'certifications' ? 'roles' : 'certifications';
      setActiveTab(next);
      (next === 'certifications' ? certsTabRef : rolesTabRef).current?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      setActiveTab('certifications');
      certsTabRef.current?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      setActiveTab('roles');
      rolesTabRef.current?.focus();
    }
  };

  return (
    <section
      id="credentials"
      className="dossier-section bg-[var(--surface)] border-b border-[var(--line)]"
    >
      <div className="dossier-container">
        <div className="max-w-[62ch]">
          <p className="dossier-mono-label text-[var(--copper)]">
            {credentials.kicker}
          </p>
          <h2 className="dossier-display mt-3 text-[36px] sm:text-[48px] leading-[1.06] font-medium text-[var(--ink)]">
            {credentials.title}
          </h2>
          <p className="mt-4 text-[17px] leading-[1.65] text-[var(--ink-70)]">
            {credentials.lead}
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2">
            <button
              type="button"
              onClick={(e) => openDrawer('certifications', e.currentTarget)}
              className="font-mono text-[12px] text-[var(--copper)] underline-offset-4 hover:underline cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface)]"
            >
              All {totalCerts} certifications <span aria-hidden="true">→</span>
            </button>
            <button
              type="button"
              onClick={(e) => openDrawer('roles', e.currentTarget)}
              className="font-mono text-[12px] text-[var(--copper)] underline-offset-4 hover:underline cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface)]"
            >
              11 years of roles <span aria-hidden="true">→</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-12">
          {credentials.tiles.map((tile) => {
            const targetTab = parseDrawerAction(tile.action);
            const tileContent = (
              <>
                <div className="flex items-baseline justify-between gap-4">
                  <span className="text-[34px] leading-none font-medium tabular-nums tracking-[-0.02em] text-[var(--ink)]">
                    {tile.value}
                  </span>
                  {targetTab && (
                    <span
                      aria-hidden="true"
                      className="font-mono text-sm text-[var(--ink-50)] group-hover:text-[var(--copper)] transition-all duration-200 group-hover:translate-x-0.5 shrink-0"
                    >
                      →
                    </span>
                  )}
                </div>

                <p className="mt-3 text-[15px] leading-[1.4] font-medium text-[var(--ink)]">
                  {tile.label}
                </p>

                <p className="mt-2 font-mono text-[11px] leading-[1.45] tracking-[0.06em] text-[var(--ink-50)]">
                  {tile.detail}
                </p>
              </>
            );

            if (targetTab) {
              return (
                <button
                  key={tile.label}
                  type="button"
                  onClick={(e) => openDrawer(targetTab, e.currentTarget)}
                  className="group w-full text-left border-t border-[var(--line)] pt-6 pb-2 transition-colors hover:border-[var(--copper)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface)]"
                >
                  {tileContent}
                </button>
              );
            }

            return (
              <div
                key={tile.label}
                className="border-t border-[var(--line)] pt-6 pb-2"
              >
                {tileContent}
              </div>
            );
          })}
        </div>

        <div className="mt-14 border-t border-[var(--line)] pt-10">
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
            <h3 className="dossier-mono-label text-[var(--copper)]">
              THE RECORD, IN FULL
            </h3>
            <span className="dossier-mono-label text-[var(--ink-50)]">
              {totalCerts} certs · {salesforceCerts} Salesforce · {yearsInProduction} yrs
            </span>
          </div>

          <div className="mt-8 grid grid-cols-1 lg:grid-cols-2 gap-x-12 gap-y-10">
            <div className="space-y-6">
              {credentials.certs.map((group) => (
                <div key={group.group}>
                  <h4 className="font-mono text-[10.5px] leading-[1.4] tracking-[0.16em] uppercase text-[var(--copper)]">
                    {group.group}
                  </h4>
                  <ul className="mt-2 border-t border-[var(--line)]">
                    {group.items.map((cert) => (
                      <li
                        key={cert}
                        className="py-2 border-b border-[var(--line)] text-[13px] leading-[1.45] text-[var(--ink-70)]"
                      >
                        {cert}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <div>
              <h4 className="font-mono text-[10.5px] leading-[1.4] tracking-[0.16em] uppercase text-[var(--copper)]">
                roles
              </h4>
              <ul className="mt-2 border-t border-[var(--line)]">
                {credentials.roles.map((entry) => (
                  <li
                    key={`${entry.period}-${entry.org}`}
                    className="py-3 border-b border-[var(--line)]"
                  >
                    <p className="text-[13px] leading-[1.45] text-[var(--ink-70)]">
                      {formatRoleLine(entry)}
                    </p>
                    <p className="mt-1 text-[13px] leading-[1.45] text-[var(--ink-50)]">
                      {entry.note}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>

      {isOpen && (
        <div
          data-cursor-trace="off"
          className="fixed inset-0 z-[70] flex justify-end"
        >
          {/* Backdrop */}
          <div
            aria-hidden="true"
            onClick={closeDrawer}
            className="fixed inset-0 bg-black/50 transition-opacity"
          />

          {/* Drawer (desktop: 480px right panel; mobile: full-screen sheet) */}
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={headingId}
            className="relative z-10 w-full h-full sm:w-[480px] sm:max-w-full bg-[var(--surface)] sm:border-l sm:border-[var(--line)] flex flex-col overflow-hidden shadow-[var(--shadow-hover)]"
          >
            {/* Sticky close & header row */}
            <div className="sticky top-0 z-10 bg-[var(--surface)] border-b border-[var(--line)] px-5 sm:px-6 pt-5 pb-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="dossier-mono-label text-[var(--copper)]">
                    {credentials.kicker}
                  </p>
                  <h2
                    id={headingId}
                    className="dossier-display mt-1.5 text-[26px] leading-[1.15] font-medium text-[var(--ink)]"
                  >
                    {credentials.title}
                  </h2>
                </div>

                <button
                  ref={closeBtnRef}
                  type="button"
                  onClick={closeDrawer}
                  aria-label="Close record drawer"
                  className="inline-flex items-center gap-2 py-1 font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--ink)] border-b border-[var(--line)] hover:border-[var(--copper)] hover:text-[var(--copper)] transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface)]"
                >
                  <span>Close</span>
                  <span aria-hidden="true">×</span>
                </button>
              </div>

              {/* Tabs */}
              <div
                role="tablist"
                aria-label="Record sections"
                className="mt-5 flex items-center gap-6 border-t border-[var(--line)] pt-3"
              >
                <button
                  ref={certsTabRef}
                  id={certsTabId}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'certifications'}
                  aria-controls={certsPanelId}
                  tabIndex={activeTab === 'certifications' ? 0 : -1}
                  onClick={() => setActiveTab('certifications')}
                  onKeyDown={handleTabKeyDown}
                  className={`relative pb-2 font-mono text-[11px] uppercase tracking-[0.16em] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface)] ${
                    activeTab === 'certifications'
                      ? 'text-[var(--ink)]'
                      : 'text-[var(--ink-50)] hover:text-[var(--ink)]'
                  }`}
                >
                  Certifications
                  <span
                    aria-hidden="true"
                    className={`absolute left-0 right-0 bottom-0 h-[2px] bg-[var(--copper)] transition-transform duration-200 origin-left ${
                      activeTab === 'certifications' ? 'scale-x-100' : 'scale-x-0'
                    }`}
                  />
                </button>

                <button
                  ref={rolesTabRef}
                  id={rolesTabId}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'roles'}
                  aria-controls={rolesPanelId}
                  tabIndex={activeTab === 'roles' ? 0 : -1}
                  onClick={() => setActiveTab('roles')}
                  onKeyDown={handleTabKeyDown}
                  className={`relative pb-2 font-mono text-[11px] uppercase tracking-[0.16em] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface)] ${
                    activeTab === 'roles'
                      ? 'text-[var(--ink)]'
                      : 'text-[var(--ink-50)] hover:text-[var(--ink)]'
                  }`}
                >
                  Roles
                  <span
                    aria-hidden="true"
                    className={`absolute left-0 right-0 bottom-0 h-[2px] bg-[var(--copper)] transition-transform duration-200 origin-left ${
                      activeTab === 'roles' ? 'scale-x-100' : 'scale-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* Scrollable body */}
            <div className="record-scroll flex-1 overflow-y-auto px-5 sm:px-6 py-6">
              {activeTab === 'certifications' ? (
                <div
                  id={certsPanelId}
                  role="tabpanel"
                  aria-labelledby={certsTabId}
                  className="space-y-7"
                >
                  {credentials.certs.map((group) => (
                    <div key={group.group}>
                      <h3 className="dossier-mono-label text-[var(--ink-50)] mb-2.5">
                        {group.group}
                      </h3>
                      <ul className="border-t border-[var(--line)]">
                        {group.items.map((cert) => (
                          <li
                            key={cert}
                            className="py-3 border-b border-[var(--line)] text-[15px] leading-[1.45] text-[var(--ink)] flex items-center justify-between gap-4"
                          >
                            <span>{cert}</span>
                            <span
                              aria-hidden="true"
                              className="w-1.5 h-1.5 rounded-full bg-[var(--copper)] shrink-0"
                            />
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}

                  <p className="pt-4 border-t border-[var(--line)] font-mono text-[11px] leading-[1.55] tracking-[0.04em] text-[var(--ink-50)]">
                    {credentials.note}
                  </p>
                </div>
              ) : (
                <div
                  id={rolesPanelId}
                  role="tabpanel"
                  aria-labelledby={rolesTabId}
                >
                  <ul className="border-t border-[var(--line)]">
                    {credentials.roles.map((entry) => (
                      <li
                        key={`${entry.period}-${entry.org}`}
                        className="py-5 border-b border-[var(--line)]"
                      >
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <span className="dossier-mono-label tabular-nums text-[var(--copper)]">
                            {entry.period}
                          </span>
                          <span className="dossier-mono-label text-[var(--ink-50)]">
                            {entry.org}
                          </span>
                        </div>
                        <h3 className="mt-2 text-[17px] leading-[1.3] font-medium text-[var(--ink)]">
                          {entry.role}
                        </h3>
                        <p className="mt-1.5 text-[14px] leading-[1.55] text-[var(--ink-70)]">
                          {entry.note}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
