import { useState } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, User, Building2, ArrowRight, MousePointerClick, Pencil, Trash2, Bell, Info, Calculator } from 'lucide-react'
import { PublicLayout } from '../layouts/Layouts.jsx'
import Reveal from '../components/Reveal.jsx'

/* page, route, purpose, steps, inputs [field, desc], validation rules, worked example, pro tips */
const PERSONAL = [
  {
    page: 'Dashboard', route: '/app/personal',
    purpose: 'Your live command center. Every number is computed from YOUR logged activities — nothing is demo data. Open it each morning to see where you stand.',
    use: ['Log activities on the Activities page first — empty accounts show a friendly empty state with a shortcut button.', 'Total CO₂e sums every record you ever logged; Last 7 days compares against the prior week with an up/down % chip.', 'The 7-day outlook card projects your next week from your own history (needs 2+ active days).', 'Top actions shows your 2 most urgent AI recommendations — click through to AI Insights for the full list.'],
    inputs: [['No inputs', 'This page is read-only; all data flows in from Activities, Targets and AI runs.']],
    validation: [],
    example: '',
    tips: ['No data yet? The empty-state button jumps straight to logging.', 'A falling 14-day trend + completed targets = you are on track.'],
  },
  {
    page: 'Activities', route: '/app/personal/activities',
    purpose: 'The single place where carbon enters the system. Each save validates, calculates CO₂e = quantity × emission factor, stores the record, and shows the result instantly.',
    use: ['Pick a category — the unit auto-fills to match (kWh, litre, km, kg, meal).', 'Enter quantity (> 0), date and scope; add an optional note.', 'Optionally tap the mini-map to geo-tag the activity point (green dot).', 'Press Save activity — a green banner shows the computed CO₂e, e.g. 41 kg.', 'Scroll down to manage Emission factors used in every calculation.'],
    inputs: [['Category', 'Electricity, Fuel, Transportation, College Bus, Water, Waste, Food, Flights'], ['Quantity', 'Any number greater than 0'], ['Unit', 'Must exactly match the category unit or saving is rejected'], ['Date', 'Any valid calendar date'], ['Scope', 'Scope 1 (direct), 2 (energy) or 3 (indirect)'], ['Map point', 'Tap map to attach lat/long; Clear point removes it'], ['Notes', 'Free text shown in History']],
    validation: ['Unknown category → 422 error', 'Wrong unit for category → 422', 'Duplicate record (same everything) → 422', 'Suspiciously huge quantity → 422 with the allowed max'],
    example: '50 kWh × 0.82 (Electricity factor) = 41.0 kgCO₂e',
    tips: ['Duplicate protection means double-clicking Save is safe.', 'Log daily — 5+ active days unlocks reliable forecasts.'],
  },
  {
    page: 'History', route: '/app/personal/history',
    purpose: 'Your complete ledger: every record with edit, delete and 10-per-page navigation.',
    use: ['Pencil opens the edit form with all fields pre-filled — saving recomputes CO₂e.', 'Trash asks for confirmation, then deletes permanently.', 'Deleting the last row of a page steps you back one page automatically.', 'Page indicator shows "Page X of Y · N activities".'],
    inputs: [['Edit form', 'Category, quantity, unit, date, scope, notes — same rules as logging'], ['Delete', 'Confirm dialog; cannot be undone'], ['Pager', 'Prev / numbered / Next, 10 records per page']],
    validation: ['Edits re-run full validation (unit match, duplicates excluding self, suspicious caps).'],
    example: '',
    tips: ['Fix a typo with edit instead of delete + re-log — history stays clean.'],
  },
  {
    page: 'Carbon Calculation', route: '/app/personal/calculation',
    purpose: 'Audit-grade traceability: the exact formula, factor and source behind every kilogram.',
    use: ['Read the banner: Activity Quantity × Emission Factor = CO₂e.', 'Each card shows quantity × factor value = result, plus factor source and scope.', 'Totals/average at the top always cover ALL records (not just the visible page).'],
    inputs: [],
    validation: [],
    example: '10 litre × 2.31 (DEFRA petrol, Scope 1) = 23.1 kgCO₂e',
    tips: ['Show this page to anyone questioning your numbers — every figure traces to a factor.'],
  },
  {
    page: 'Carbon Footprint', route: '/app/personal/footprint',
    purpose: 'Category + scope anatomy of your footprint with 7D/30D/90D/1Y/All range switching.',
    use: ['Switch range pills — totals, donuts, ranking and top-5 all re-slice instantly.', 'Donut centers show the range total; ranking bars show each share % of it.', 'Week comparison pits last 7 days against the prior 7 with a verdict message.'],
    inputs: [['Range', '7D, 30D, 90D, 1Y or All — default All time']],
    validation: [],
    example: '',
    tips: ['Shrink the range to spot recent spikes; widen it to see habits.'],
  },
  {
    page: 'Map', route: '/app/personal/map',
    purpose: 'Your geo-tagged activities as category-colored dots that keep the same colors as every chart.',
    use: ['Dots come only from activities where you tapped a map point while logging.', 'Click any dot for its category, date and computed CO₂e.', 'Legend is built live from your own categories.'],
    inputs: [],
    validation: [],
    example: '',
    tips: ['No dots? Re-open History — dots only exist where a point was tapped.'],
  },
  {
    page: 'AI Insights', route: '/app/personal/insights',
    purpose: 'Trained-model inference (Isolation Forest + HistGradientBoostingRegressor) with explanations, driver graphs and gated recommendations.',
    use: ['Anomaly card: Load sample values (22 power features) → Detect anomalies → read severity badge (high/medium/low), Why-text and the red/green driver graph.', 'Forecast card: review 19 features, check the auto-filled CO₂e factor → Run forecast → read value, CO₂e and drivers.', 'Clear all wipes a card in one click; Load sample restores demo values.', 'Past runs lists your stored scans/forecasts from the database.', 'Recommendations unlock only AFTER a prediction runs on this page or Forecast.'],
    inputs: [['22 anomaly features', 'Hourly power readings + hour/day/month + sin/cos + lags + rolling stats'], ['19 forecast features', 'Calendar fields + lag_1/7/14/30 + rolling means/std'], ['Factor', 'CO₂e per unit, auto-filled from your Electricity factor, editable']],
    validation: ['Wrong feature count → 422 naming the expected 22/19 features.', 'Empty inputs are treated as 0.'],
    example: 'Spiked active_power_mean (12 kW) → high severity, drivers blame active_power_mean/active_power_max.',
    tips: ['The driver graph (red = pushes toward anomaly) is the real explanation — read it before the text.'],
  },
  {
    page: 'Forecast', route: '/app/personal/forecast',
    purpose: 'Future emissions from YOUR history — no manual features at all.',
    use: ['Set horizon 1–30 days → Project forward.', 'Read the R² fit quality, daily cards and the Why explanation with slope.', 'Running here also unlocks recommendations on AI Insights.'],
    inputs: [['Horizon', '1 to 30 days']],
    validation: ['0 active days → error asking you to log first.', '1 day → flat repeat (honestly labeled); 2–4 days → rough fit; 5+ → reliable trend.'],
    example: '',
    tips: ['R² near 1 = trustworthy; near 0 = log more consistently.'],
  },
  {
    page: 'Targets', route: '/app/personal/targets',
    purpose: 'Reduction goals with live progress bars, statuses and remaining kg — computed from emissions since each start date.',
    use: ['New target: title, baseline, goal, start + deadline, optional scope/category filter.', 'Cards show baseline → current → goal, % bar, status chip and remaining kg.', 'Pencil edits (merged validation), trash deletes with confirm.', 'Status logic: completed (current ≤ goal), overdue (past deadline), else active.'],
    inputs: [['Title', 'Min 2 characters, e.g. Cut hostel electricity'], ['Baseline / Target', 'kgCO₂e ≥ 0; target must not exceed baseline'], ['Dates', 'Deadline must not precede start date'], ['Scope / Category', 'Blank = whole footprint']],
    validation: ['Target > baseline → 422', 'Deadline < start → 422', 'Bad scope/category → 422 naming valid values'],
    example: 'Baseline 100, current 41, goal 30 → (100−41)/(100−30) = 84.3% active.',
    tips: ['Narrow a target to one category to attack your biggest source directly.'],
  },
  {
    page: 'Reports', route: '/app/personal/reports',
    purpose: 'One-page summary plus one-click CSV and PDF export for documentation.',
    use: ['Review totals, category/scope tables and per-target progress.', 'CSV downloads every activity row; PDF downloads the formatted report.'],
    inputs: [],
    validation: [],
    example: '',
    tips: ['Attach the PDF to college submissions; keep the CSV for your own analysis.'],
  },
  {
    page: 'Profile', route: '/app/personal/profile',
    purpose: 'Identity, photo, and password control.',
    use: ['Save changes updates your display name.', 'Password change needs current + new (min 6, must differ) + confirm.', 'Click the avatar → upload JPG/PNG/WebP under 5 MB; it appears in the navbar too. Old photos are deleted automatically.'],
    inputs: [['Full Name', 'Min 2 characters'], ['Current / New / Confirm password', 'New must differ from current'], ['Photo', 'JPG/PNG/WebP, max 5 MB, auto-resized to 512px']],
    validation: ['Wrong current password → 400', 'Mismatched confirm → 400', 'Non-image or oversize file → 400'],
    example: '',
    tips: ['Email addresses can never be changed — they identify the account.'],
  },
]

const INSTITUTIONAL = [
  {
    page: 'Dashboard', route: '/app/institutional',
    purpose: 'Organization-wide command view aggregating every member: totals, 30-day trend, building comparison, hotspot preview and the AI strip.',
    use: ['All numbers span your whole organization, not just you.', 'Top-building + hotspot preview tells you where to send the maintenance team first.'],
    inputs: [],
    validation: [],
    example: '',
    tips: ['Compare the 30-day trend against target deadlines for board-ready talking points.'],
  },
  {
    page: 'Activities', route: '/app/institutional/activities',
    purpose: 'Log activities pre-tagged to YOUR campus and building (auto-selected for whoever logs in).',
    use: ['Campus/Building dropdowns arrive showing your own unit — change only to log elsewhere.', 'Green dot = this activity point (tap map); grey dot = building pin reference.', 'Everything else validates exactly like personal logging.'],
    inputs: [['Campus / Building', 'Auto-selected per login; override to log for another unit'], ['Category…Notes', 'Same 8 categories, units, scopes and validation'], ['Map point', 'Per-activity coordinates, independent of the building pin']],
    validation: ['Same 422 rules: unknown category, unit mismatch, duplicates, suspicious quantities.'],
    example: '',
    tips: ['Tagging the right building is what feeds Hotspots, Analytics and the map.'],
  },
  {
    page: 'Organization', route: '/app/institutional/org',
    purpose: 'Your Organization → Campus → Building tree plus exact map-pin management.',
    use: ['Green chips show placed pins with coordinates; amber badges flag buildings with no location.', 'Set location / Move pin opens the click-on-map picker → Save persists instantly.'],
    inputs: [['Pin', 'Click map or drag marker, coordinates shown live before saving']],
    validation: ['Latitude −90…90, longitude −180…180; both required together.', 'Cross-organization edits → 403.'],
    example: '',
    tips: ['Place every pin once, correctly — all map views share these coordinates.'],
  },
  {
    page: 'Carbon Analytics', route: '/app/institutional/analytics',
    purpose: 'Deep org analytics with 7D/30D/90D/1Y/All switching: trend, building + campus comparison, leaderboard, splits.',
    use: ['Switch ranges — every aggregate and the trend window re-query the backend.', 'Building leaderboard ranks retrofit priority; campus bars compare sites.'],
    inputs: [['Range', '7D, 30D, 90D, 1Y or All (backend ?days= filter)']],
    validation: [],
    example: '',
    tips: ['90D/1Y views expose seasonal patterns the 30D view hides.'],
  },
  {
    page: 'Hotspots', route: '/app/institutional/hotspots',
    purpose: 'Ranked contributors with shares: categories, buildings (including zero-emission ones as Low), scopes, top activities.',
    use: ['Attack rank #1 first — biggest share, fastest payback.', 'Zero-activity buildings appear as Low so clean units get credit.'],
    inputs: [],
    validation: [],
    example: '',
    tips: ['A building stuck at High for 3 straight months needs an audit, not awareness posters.'],
  },
  {
    page: 'Map Hotspots', route: '/app/institutional/map',
    purpose: 'Live Leaflet map: building circles sized/colored by level plus per-activity dots.',
    use: ['Circles: red >66%, amber >33%, green below — all relative to YOUR top building.', 'Levels table below: click any row to fly the map there and pop its details.', 'Dots are individual activities in category colors; legend included.'],
    inputs: [],
    validation: [],
    example: '',
    tips: ['Fallback-grid pins mean "location not set" — fix them on the Organization page.'],
  },
  {
    page: 'AI Insights', route: '/app/institutional/insights',
    purpose: 'Identical trained-model workflow as personal; recommendations additionally consider org hotspots and top building.',
    use: ['Sample → run → severity + Why + driver graph → unlocked, org-aware recommendations.'],
    inputs: [['Features', 'Same 22/19 inputs; Clear all per card']],
    validation: ['Same 422 feature-count errors as personal.'],
    example: '',
    tips: ['Run scans after logging a heavy week for the most relevant drivers.'],
  },
  {
    page: 'Forecast', route: '/app/institutional/forecast',
    purpose: 'History-based projection using your own logged history.',
    use: ['Horizon 1–30 → Project forward → R² + Why; also unlocks recommendations.'],
    inputs: [['Horizon', '1 to 30 days']],
    validation: ['Same history-depth rules as personal (1 flat / 2–4 rough / 5+ reliable).'],
    example: '',
    tips: [],
  },
  {
    page: 'Targets', route: '/app/institutional/targets',
    purpose: 'Goals scoped to the whole account or down to org/campus/building/category/scope.',
    use: ['Organization → Campus → Building cascade narrows a target to one unit.', 'Progress counts only matching emissions logged since the start date.', 'Personal users never see these selectors — their targets are whole-account.'],
    inputs: [['Scope selectors', 'Org, campus, building, category, scope — blank = whole footprint'], ['Baseline / Target / Dates', 'Same rules: target ≤ baseline, deadline ≥ start']],
    validation: ['Unknown org/campus/building IDs → 422; mismatched campus↔org or building↔campus → 422.'],
    example: '',
    tips: ['One target per worst building beats one vague org-wide target.'],
  },
  {
    page: 'History · Calculation · Reports · Profile', route: '/app/institutional/history',
    purpose: 'Same record tools as personal, org-aware where it matters.',
    use: ['History edits/deletes your records with pagination.', 'Calculation shows the same formula ledger.', 'Reports export the same CSV/PDF.', 'Profile additionally reassigns organization/campus/building and uploads your photo.'],
    inputs: [],
    validation: [],
    example: '',
    tips: [],
  },
]

const TABS = [
  { key: 'personal', label: 'Personal User', icon: User },
  { key: 'institutional', label: 'Institutional User', icon: Building2 },
]

const RULES = [
  ['Progress math', '(baseline − current) ÷ (baseline − goal) × 100, clamped 0–100; equal baseline/goal → 100 if current ≤ goal else 0.'],
  ['Status logic', 'completed if current ≤ goal · overdue if past deadline · else active.'],
  ['Map levels', 'Relative to YOUR top building: >66% High (red), >33% Medium (amber), else Low (green).'],
  ['Anomaly severity', 'Isolation Forest score < −0.05 high · < 0 medium · else low.'],
  ['Duplicates', 'Same user + category + quantity + unit + date + scope = rejected (422).'],
  ['Units', 'Must exactly match the category factor unit or saving is rejected.'],
  ['Photos', 'JPG/PNG/WebP ≤ 5 MB, auto-resized to 512px, old file deleted.'],
  ['Alerts fire on', 'Overdue targets · due-within-7-days · >20% weekly spike · high-severity AI scan · completed goals.'],
]

export default function Docs() {
  const [tab, setTab] = useState('personal')
  const pages = tab === 'personal' ? PERSONAL : INSTITUTIONAL
  return (
    <PublicLayout>
      <section className="py-12 text-center">
        <div className="card-enter">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700 dark:border-brand-500/30 dark:bg-brand-500/10 dark:text-brand-300">
            <BookOpen size={13} /> Documentation
          </span>
          <h1 className="mx-auto mt-4 max-w-2xl text-4xl font-extrabold tracking-tight sm:text-5xl">
            Every page, <span className="text-gradient">explained in detail</span>
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-pine-600 dark:text-pine-100">
            Purpose, step-by-step usage, every input, validation rules, worked examples and pro tips — for both roles.
          </p>
          <div className="mt-6 inline-flex rounded-2xl border border-pine-200 bg-white p-1.5 shadow-sm dark:border-white/10 dark:bg-[#121715]">
            {TABS.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                onClick={() => setTab(key)}
                className={`flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-extrabold transition-all duration-300 ${tab === key ? 'bg-gradient-to-r from-brand-600 to-brand-500 text-white shadow-soft' : 'text-pine-500 hover:text-brand-700 dark:text-pine-300'}`}
              >
                <Icon size={16} /> {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="grid gap-4 pb-6 md:grid-cols-2">
        {pages.map((p, i) => (
          <Reveal key={p.page} delay={(i % 2) * 80}>
            <div className="hover-lift h-full rounded-3xl border border-pine-200/70 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#121715]">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-extrabold">{p.page}</h2>
                <code className="rounded-lg bg-pine-50 px-2 py-0.5 text-[11px] font-bold text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">{p.route}</code>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-pine-600 dark:text-white">{p.purpose}</p>
              <p className="mt-3 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest text-brand-600 dark:text-brand-400"><MousePointerClick size={13} /> How to use</p>
              <ul className="mt-1.5 space-y-1.5">
                {p.use.map((s) => (
                  <li key={s} className="flex items-start gap-2 text-sm text-pine-600 dark:text-white">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" /> {s}
                  </li>
                ))}
              </ul>
              {p.inputs.length > 0 && (
                <>
                  <p className="mt-3 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest text-brand-600 dark:text-brand-400"><Pencil size={13} /> Key inputs</p>
                  <div className="mt-1.5 space-y-1.5">
                    {p.inputs.map(([f, d]) => (
                      <div key={f} className="flex gap-2 rounded-xl bg-pine-50/70 px-3 py-2 text-sm dark:bg-white/5">
                        <span className="shrink-0 font-extrabold">{f}</span>
                        <span className="text-pine-600 dark:text-white">{d}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
              {p.validation.length > 0 && (
                <>
                  <p className="mt-3 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest text-amber-600 dark:text-amber-400"><Info size={13} /> Validation rules</p>
                  <ul className="mt-1.5 space-y-1">
                    {p.validation.map((v) => (
                      <li key={v} className="rounded-xl border border-amber-200/60 bg-amber-50/60 px-3 py-1.5 text-xs leading-relaxed text-amber-800 dark:border-amber-500/20 dark:bg-amber-500/5 dark:text-amber-200">{v}</li>
                    ))}
                  </ul>
                </>
              )}
              {p.example && (
                <p className="mt-3 flex items-start gap-1.5 rounded-xl bg-brand-50/70 px-3 py-2 text-xs leading-relaxed dark:bg-brand-500/10">
                  <Calculator size={14} className="mt-0.5 shrink-0 text-brand-600 dark:text-brand-400" />
                  <span><span className="font-extrabold">Example: </span>{p.example}</span>
                </p>
              )}
              {p.tips.length > 0 && (
                <ul className="mt-2 space-y-1">
                  {p.tips.map((t) => (
                    <li key={t} className="text-xs italic leading-relaxed text-pine-700 dark:text-pine-100">💡 {t}</li>
                  ))}
                </ul>
              )}
            </div>
          </Reveal>
        ))}
      </section>

      <section className="pb-6">
        <Reveal>
          <div className="rounded-3xl border border-brand-200/60 bg-gradient-to-br from-brand-50 via-white to-emerald-50 p-6 sm:p-8 dark:border-brand-500/20 dark:from-brand-500/10 dark:via-transparent dark:to-transparent">
            <h2 className="text-center text-2xl font-extrabold tracking-tight">Rules engine cheat-sheet</h2>
            <p className="mx-auto mt-1 max-w-lg text-center text-sm text-pine-700 dark:text-pine-100">The exact numbers behind statuses, levels, rejections and alerts.</p>
            <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
              {RULES.map(([t, d]) => (
                <div key={t} className="hover-lift rounded-2xl border border-white bg-white/70 p-3.5 text-sm shadow-sm dark:border-white/10 dark:bg-white/5">
                  <p className="font-extrabold text-brand-700 dark:text-brand-300">{t}</p>
                  <p className="mt-1 leading-relaxed text-pine-600 dark:text-white">{d}</p>
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </section>

      <section className="pb-6">
        <Reveal>
          <div className="rounded-3xl border border-pine-200/70 bg-white p-6 shadow-sm sm:p-8 dark:border-white/10 dark:bg-[#121715]">
            <h2 className="flex items-center gap-2 text-xl font-extrabold"><Trash2 size={19} className="text-brand-600" /> Edit, delete & alerts — everywhere</h2>
            <div className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
              <div className="rounded-2xl bg-pine-50/70 p-4 dark:bg-white/5"><p className="font-extrabold">Pencil = edit</p><p className="mt-1 text-pine-600 dark:text-white">History records, targets and factors reopen the same validated form. Saving recomputes everything downstream — progress bars, charts, maps.</p></div>
              <div className="rounded-2xl bg-pine-50/70 p-4 dark:bg-white/5"><p className="font-extrabold">Trash = delete</p><p className="mt-1 text-pine-600 dark:text-white">Always confirms first and cannot be undone. Deleting the last row of a History page steps you back one page automatically.</p></div>
              <div className="rounded-2xl bg-pine-50/70 p-4 dark:bg-white/5"><p className="flex items-center gap-1.5 font-extrabold"><Bell size={15} /> Bell = alerts</p><p className="mt-1 text-pine-600 dark:text-white">Overdue/due-soon targets, &gt;20% weekly spikes, high-severity scans, completed goals. Unread badge, mark-all-read, click-to-jump, resolved alerts vanish on their own.</p></div>
            </div>
          </div>
        </Reveal>
      </section>

      <section className="pb-14 text-center">
        <Reveal>
          <p className="text-pine-700 dark:text-pine-100">Ready to try it hands-on?</p>
          <div className="mt-3 flex flex-wrap justify-center gap-3">
            <Link to="/register" className="btn-shine inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-600 to-brand-500 px-6 py-3 text-sm font-bold text-white shadow-soft hover:shadow-glow">Create free account <ArrowRight size={15} /></Link>
            <Link to="/use-cases" className="rounded-xl border border-pine-300 px-6 py-3 text-sm font-bold transition-all hover:-translate-y-0.5 hover:border-brand-400 hover:shadow-soft dark:border-white/15">See use cases</Link>
          </div>
        </Reveal>
      </section>
    </PublicLayout>
  )
}
