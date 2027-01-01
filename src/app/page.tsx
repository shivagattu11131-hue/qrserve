import Link from "next/link";

function IconScan() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 7V5a2 2 0 0 1 2-2h2" /><path d="M17 3h2a2 2 0 0 1 2 2v2" /><path d="M21 17v2a2 2 0 0 1-2 2h-2" /><path d="M7 21H5a2 2 0 0 1-2-2v-2" />
      <rect x="7" y="7" width="4" height="4" rx="0.5" /><rect x="13" y="7" width="4" height="4" rx="0.5" /><rect x="7" y="13" width="4" height="4" rx="0.5" /><path d="M13 13h1.5M17 13v1.5M13 16.5V17M15.5 15.5H17M17 17h-.01" />
    </svg>
  );
}
function IconMenu() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 3h12a1 1 0 0 1 1 1v16l-3-2-3 2-3-2-3 2-3-2V4a1 1 0 0 1 1-1Z" /><path d="M9 8h6M9 12h6M9 16h3" />
    </svg>
  );
}
function IconStar() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3.5 14.9 9l6.1.9-4.4 4.3 1 6.1-5.6-2.9-5.6 2.9 1-6.1L1 9.9 7.1 9 12 3.5Z" />
    </svg>
  );
}
function IconRupee() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M7 4h10M7 9h10M7 9c0 3 2 5 5 5h0c3 0 5 2 5 5 0 1.5-.5 2.5-1.5 3.5M6 20l5.5-6" />
    </svg>
  );
}

export default function Home() {
  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="sticky top-0 z-40 bg-paper/95 backdrop-blur-md border-b border-line">
        <div className="container-page min-h-[72px] py-3 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5 group shrink-0" aria-label="QRServe home">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-[10px] bg-brand text-white shrink-0">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><path d="M14 14h2v2h-2zM17 17h4v4h-4zM19 14h2M14 19v2" />
              </svg>
            </span>
            <span className="font-display text-[1.45rem] sm:text-[1.6rem] tracking-tight text-ink leading-none mt-0.5">QRServe</span>
          </Link>
          <nav className="hidden md:flex items-center gap-7 text-[0.92rem] text-ink-muted">
            <a href="#how" className="hover:text-ink transition-colors">How it works</a>
            <a href="#features" className="hover:text-ink transition-colors">Features</a>
            <a href="#pricing" className="hover:text-ink transition-colors">Pricing</a>
            <Link href="/r/demo-cafe" className="hover:text-ink transition-colors">Live demo</Link>
          </nav>
          <div className="flex items-center gap-2 shrink-0">
            <Link href="/dashboard" className="btn btn-ghost hidden sm:inline-flex">Dashboard</Link>
            <Link href="/register" className="btn btn-primary px-4 sm:px-6 py-2.5 sm:py-3 text-[0.88rem] sm:text-[0.95rem]">Get started</Link>
          </div>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden border-b border-line bg-[linear-gradient(180deg,#f5fbf8_0%,#eef7f2_55%,#fbfdfc_100%)]">
          <div className="absolute -top-24 -right-24 w-[520px] h-[520px] rounded-full bg-[#d7ece3] blur-3xl opacity-70 pointer-events-none" />
          <div className="absolute -bottom-32 -left-16 w-[420px] h-[420px] rounded-full bg-[#f4e9dc] blur-3xl opacity-70 pointer-events-none" />
          <div className="container-page relative py-16 md:py-24 grid grid-cols-1 gap-10 md:gap-12">
            <div>
              <p className="animate-fade-up stagger-1 inline-flex items-center gap-2 text-[0.8rem] font-semibold tracking-[0.12em] uppercase text-brand mb-6">
                <span className="inline-block w-6 h-px bg-brand/60" />
                For restaurants &amp; cafes
              </p>
              <h1 className="animate-fade-up stagger-2 font-display text-[2.6rem] sm:text-[3.4rem] md:text-[4rem] leading-[1.06] tracking-tight text-ink max-w-[620px]">
                A QR on every table.
                <span className="block text-brand">Your whole counter.</span>
              </h1>
              <p className="animate-fade-up stagger-3 mt-6 text-[1.1rem] leading-[1.8] text-ink-muted max-w-[520px]">
                Give customers your digital menu, Google review link, and a direct UPI payment option &mdash; all from a single scan. No app. No commission.
              </p>
              <div className="animate-fade-up stagger-4 mt-9 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3">
                <Link href="/register" className="btn btn-primary px-6 sm:px-7 py-3.5 text-[1rem] w-full sm:w-auto whitespace-normal text-center leading-snug">Set up your restaurant</Link>
                <Link href="/r/demo-cafe" className="btn btn-outline px-6 sm:px-7 py-3.5 text-[1rem] w-full sm:w-auto whitespace-normal text-center leading-snug">See a live demo</Link>
              </div>
              <p className="animate-fade-up stagger-5 mt-6 text-sm text-ink-muted flex items-center gap-2">
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#4a9b6d]" />
                ₹699/month · ₹1,999 one-time setup · No payment gateway needed
              </p>
            </div>

            <div className="animate-fade-up stagger-3 relative mx-auto w-full max-w-[420px]">
              <div className="absolute -inset-4 rounded-[32px] bg-[#e8efe9]" aria-hidden="true" />
              <div className="relative bg-white rounded-[28px] border border-line shadow-[0_20px_60px_-20px_rgba(26,46,37,0.18)] p-7 sm:p-8">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-full bg-[#f4e9dc] flex items-center justify-center text-accent font-display text-lg">A</div>
                    <div>
                      <p className="font-semibold text-[0.95rem] text-ink leading-tight">ABC Restaurant</p>
                      <p className="text-[0.75rem] text-ink-muted mt-0.5">Indiranagar, Bengaluru</p>
                    </div>
                  </div>
                  <span className="text-[0.68rem] font-semibold tracking-[0.08em] uppercase text-brand bg-brand-pale px-2.5 py-1 rounded-full">Open now</span>
                </div>
                <p className="font-display text-[1.7rem] text-ink leading-tight mb-1">Welcome!</p>
                <p className="text-[0.9rem] text-ink-muted mb-6">What would you like to do?</p>
                <div className="space-y-3">
                  {[
                    { icon: "🍽️", title: "View Digital Menu", sub: "Browse dishes, prices & today's specials", accent: "bg-[#f3fbf7]" },
                    { icon: "⭐", title: "Rate Us on Google", sub: "Share your experience with others", accent: "bg-[#f3fbf7]" },
                    { icon: "💳", title: "Pay Now via UPI", sub: "Pay the restaurant directly", accent: "bg-brand-pale" },
                    { icon: "🔔", title: "Call Waiter", sub: "Request assistance at your table", accent: "bg-[#f3fbf7]" },
                  ].map((item) => (
                    <div key={item.title} className={`flex items-center gap-4 p-3.5 rounded-xl ${item.accent} border border-[#eee8df]`}>
                      <span className="text-[1.3rem] w-9 h-9 flex items-center justify-center bg-white rounded-lg border border-[#efe9df]" aria-hidden="true">{item.icon}</span>
                      <div className="min-w-0">
                        <p className="font-semibold text-[0.88rem] text-ink leading-tight">{item.title}</p>
                        <p className="text-[0.72rem] text-ink-muted mt-0.5 truncate">{item.sub}</p>
                      </div>
                      <svg className="ml-auto shrink-0 text-[#b8b1a6]" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="m9 18 6-6-6-6"/></svg>
                    </div>
                  ))}
                </div>
                <p className="mt-6 text-center text-[0.68rem] tracking-[0.08em] uppercase text-[#a8a29a]">Powered by QRServe</p>
              </div>
            </div>
          </div>
        </section>

        <section id="how" className="py-20 md:py-24 border-b border-line bg-paper-warm">
          <div className="container-page">
            <div className="max-w-xl mb-14">
              <p className="text-[0.8rem] font-semibold tracking-[0.12em] uppercase text-brand mb-4">How it works</p>
              <h2 className="font-display text-[2.2rem] md:text-[3rem] leading-[1.1] tracking-tight text-ink">Up and running in an afternoon.</h2>
              <p className="mt-4 text-ink-muted text-[1.02rem] leading-relaxed">No developer. No designer. Just your menu and QR stands on your tables.</p>
            </div>
            <div className="grid md:grid-cols-3 gap-8 md:gap-10">
              {[
                { num: "01", icon: <IconMenu />, title: "Add your details", body: "Create your restaurant, add your menu items, prices, photos, and your UPI ID in a simple dashboard." },
                { num: "02", icon: <IconScan />, title: "Put QRs on your tables", body: "Generate a QR for each table. Print it, place the stand, and you're live. The link stays the same even when you update your menu." },
                { num: "03", icon: <IconRupee />, title: "Customers scan & act", body: "Guests browse the menu, leave a Google review, or pay you directly via UPI. Money goes straight to your account." },
              ].map((s) => (
                <div key={s.num} className="relative">
                  <div className="flex items-center gap-4 mb-5">
                    <span className="w-12 h-12 rounded-xl bg-white text-brand border border-line flex items-center justify-center">{s.icon}</span>
                    <span className="font-display text-[2rem] text-[#c7d8d1] leading-none">{s.num}</span>
                  </div>
                  <h3 className="font-display text-[1.45rem] text-ink mb-2 tracking-tight">{s.title}</h3>
                  <p className="text-ink-muted leading-[1.75] text-[0.95rem] max-w-[340px]">{s.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="features" className="py-20 md:py-24 border-b border-line bg-paper">
          <div className="container-page">
            <div className="grid md:grid-cols-12 gap-10 items-start">
              <div className="md:col-span-5">
                <p className="text-[0.8rem] font-semibold tracking-[0.12em] uppercase text-brand mb-4">Everything you need</p>
                <h2 className="font-display text-[2.2rem] md:text-[3rem] leading-[1.1] tracking-tight text-ink">Small features that earn their place.</h2>
                <p className="mt-5 text-ink-muted leading-[1.8] text-[1rem] max-w-[420px]">
                  Built for the way Indian restaurants actually work. Update your menu in seconds, get more Google reviews, and let customers pay you directly &mdash; with zero commission.
                </p>
                <div className="mt-8 p-5 bg-brand-pale border border-[#cfe3d9] rounded-xl">
                  <p className="font-display text-[1.2rem] text-ink mb-1">No payment gateway.</p>
                  <p className="text-[0.9rem] text-ink-muted leading-relaxed">The Pay Now button opens the customer&apos;s own UPI app with your UPI ID. Money lands directly in your bank account.</p>
                </div>
              </div>
              <div className="md:col-span-7 grid sm:grid-cols-2 gap-4">
                {[
                  { icon: <IconMenu />, title: "Digital menu", desc: "Photos, prices, categories, and veg/non-veg markers. Edit anytime." },
                  { icon: <IconStar />, title: "Google reviews", desc: "A direct link to your Google review page, right where customers see it." },
                  { icon: <IconRupee />, title: "Direct UPI payment", desc: "Your UPI ID. Your money. No gateway, no commission, no delay." },
                  { icon: <IconScan />, title: "Table-wise QR codes", desc: "One QR per table so you know where waiter calls come from. Links stay the same when you update your menu." },
                  { icon: <span className="text-[1.4rem] leading-none">🔔</span>, title: "Call waiter", desc: "Customers can request help from their table. You see it on your dashboard." },
                  { icon: <span className="text-[1.4rem] leading-none">✨</span>, title: "Today's specials", desc: "Highlight a dish or offer of the day. Update it in seconds." },
                ].map((f) => (
                  <div key={f.title} className="bg-white border border-line rounded-xl p-5 hover:border-[#bfd6cb] transition-colors">
                    <div className="w-10 h-10 rounded-lg bg-brand-pale text-brand flex items-center justify-center mb-4">{f.icon}</div>
                    <h3 className="font-semibold text-[0.98rem] text-ink mb-1.5">{f.title}</h3>
                    <p className="text-[0.86rem] text-ink-muted leading-[1.7]">{f.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="pricing" className="py-20 md:py-24 border-b border-line bg-paper-warm">
          <div className="container-page">
            <div className="max-w-xl mx-auto text-center mb-14">
              <p className="text-[0.8rem] font-semibold tracking-[0.12em] uppercase text-brand mb-4">Simple pricing</p>
              <h2 className="font-display text-[2.2rem] md:text-[3rem] leading-[1.1] tracking-tight text-ink">One fair price. No surprises.</h2>
              <p className="mt-4 text-ink-muted text-[1.02rem] leading-relaxed">Less than the cost of reprinting menus once.</p>
            </div>
            <div className="grid md:grid-cols-2 gap-6 max-w-[860px] mx-auto">
              <div className="bg-white border border-line rounded-2xl p-8">
                <p className="text-[0.78rem] font-semibold tracking-[0.1em] uppercase text-ink-muted mb-3">Monthly</p>
                <div className="flex items-baseline gap-1 mb-1">
                  <span className="font-display text-[3rem] text-ink leading-none">₹699</span>
                  <span className="text-ink-muted">/month</span>
                </div>
                <p className="text-[0.88rem] text-ink-muted mb-7">+ ₹1,999 one-time setup (includes acrylic QR stand)</p>
                <ul className="space-y-3 mb-8">
                  {["Digital menu with photos & prices", "Google review link", "Direct UPI payment button", "Call waiter & today's specials", "Menu editing dashboard", "Table-wise QR codes", "Basic scan analytics"].map((x) => (
                    <li key={x} className="flex items-start gap-3 text-[0.9rem] text-ink-muted"><span className="mt-0.5 text-brand"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg></span><span>{x}</span></li>
                  ))}
                </ul>
                <Link href="/register" className="btn btn-outline w-full">Get started</Link>
              </div>
              <div className="bg-brand text-white rounded-2xl p-8 relative overflow-hidden shadow-[0_16px_40px_-16px_rgba(26,122,90,0.45)]">
                <div className="absolute top-0 right-0 w-48 h-48 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/3" aria-hidden="true" />
                <div className="inline-flex items-center gap-2 bg-white/15 text-white text-[0.72rem] font-semibold tracking-[0.08em] uppercase px-3 py-1.5 rounded-full mb-5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#a7e3c8]" /> Best value
                </div>
                <p className="text-[0.78rem] font-semibold tracking-[0.1em] uppercase text-white/70 mb-3">Annual</p>
                <div className="flex items-baseline gap-2 mb-1">
                  <span className="font-display text-[3rem] text-white leading-none">₹6,999</span>
                  <span className="text-white/70">/year</span>
                </div>
                <p className="text-[0.88rem] text-[#cfe6da] mb-7">+ ₹1,999 one-time setup · Save ₹1,389 a year</p>
                <ul className="space-y-3 mb-8">
                  {["Everything in Monthly", "2 months free", "Priority support on WhatsApp", "Free QR stand replacement once a year"].map((x) => (
                    <li key={x} className="flex items-start gap-3 text-[0.9rem] text-[#e6f2ec]">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0 text-[#a7e3c8] mt-0.5"><path d="M20 6 9 17l-5-5" /></svg>
                      <span>{x}</span>
                    </li>
                  ))}
                </ul>
                <Link href="/register" className="btn w-full bg-white text-brand hover:bg-[#f3f8f6]">Get started</Link>
              </div>
            </div>
            <p className="text-center text-[0.85rem] text-ink-muted mt-8">No commission on payments. Money goes directly to your bank account via UPI.</p>
          </div>
        </section>

        <section className="py-20 md:py-24 bg-paper">
          <div className="container-page">
            <div className="bg-brand text-white rounded-[28px] px-8 py-12 md:px-14 md:py-16 flex flex-col md:flex-row items-start md:items-center justify-between gap-8 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-72 h-72 bg-white/[0.06] rounded-full -translate-y-1/3 translate-x-1/4" aria-hidden="true" />
              <div className="relative">
                <h2 className="font-display text-[2rem] md:text-[2.8rem] leading-[1.1] tracking-tight max-w-[560px]">Your menu, reviews, and payments. One scan away.</h2>
                <p className="mt-4 text-[#d7ebe3] text-[1rem] leading-relaxed max-w-[480px]">Set up your restaurant in minutes. See how it looks to your customers before you commit.</p>
              </div>
              <div className="relative flex flex-col sm:flex-row gap-3 w-full md:w-auto">
                <Link href="/register" className="btn bg-white text-brand hover:bg-[#f3f8f6] px-7 w-full sm:w-auto">Create your QR</Link>
                <Link href="/r/demo-cafe" className="btn border border-white/35 text-white hover:bg-white/10 px-7 w-full sm:w-auto">View the demo</Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line bg-paper py-10">
        <div className="container-page flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-2.5 mb-2">
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-[8px] bg-brand text-white">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><path d="M14 14h2v2h-2zM17 17h4v4h-4z" /></svg>
              </span>
              <span className="font-display text-[1.25rem] text-ink">QRServe</span>
            </div>
            <p className="text-[0.84rem] text-ink-muted">Your restaurant&apos;s digital counter.</p>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2 text-[0.86rem] text-ink-muted">
            <a href="#features" className="hover:text-ink">Features</a>
            <a href="#pricing" className="hover:text-ink">Pricing</a>
            <Link href="/dashboard" className="hover:text-ink">Dashboard</Link>
            <Link href="/r/demo-cafe" className="hover:text-ink">Demo</Link>
          </div>
          <p className="text-[0.8rem] text-[#8a948f]">© 2027 QRServe. Made for restaurants.</p>
        </div>
      </footer>
    </div>
  );
}



