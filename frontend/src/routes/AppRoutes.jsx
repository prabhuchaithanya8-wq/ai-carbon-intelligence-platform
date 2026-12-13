import { Routes, Route } from 'react-router-dom'
import Landing from '../pages/Landing.jsx'
import About from '../pages/About.jsx'
import UseCases from '../pages/UseCases.jsx'
import Contact from '../pages/Contact.jsx'
import Docs from '../pages/Docs.jsx'
import Faq from '../pages/Faq.jsx'
import Methodology from '../pages/Methodology.jsx'
import Privacy from '../pages/Privacy.jsx'
import Login from '../pages/Login.jsx'
import Register from '../pages/Register.jsx'
import { PersonalDashboard, InstitutionalDashboard } from '../pages/Dashboards.jsx'
import Targets from '../pages/Targets.jsx'
import { Activities } from '../pages/Activities.jsx'
import { History } from '../pages/History.jsx'
import { Calculation } from '../pages/Calculation.jsx'
import { Footprint } from '../pages/Footprint.jsx'
import { PersonalMap } from '../pages/PersonalMap.jsx'
import { Analytics } from '../pages/Analytics.jsx'
import { Reports } from '../pages/Reports.jsx'
import { AIInsights } from '../pages/AIInsights.jsx'
import { Forecast } from '../pages/Forecast.jsx'
import { Hotspots } from '../pages/Hotspots.jsx'
import { MapHotspots } from '../pages/MapHotspots.jsx'
import { OrgStructure } from '../pages/OrgStructure.jsx'
import { Profile } from '../pages/Profile.jsx'
import { DashboardLayout } from '../layouts/Layouts.jsx'
import { ProtectedRoute, RoleProtectedRoute, PublicOnlyRoute } from '../components/ProtectedRoute.jsx'
import { PERSONAL_NAV, INSTITUTIONAL_NAV } from '../components/Sidebar.jsx'

function NotFound() {
  return <div className="flex min-h-screen items-center justify-center"><p className="text-pine-700 dark:text-pine-100">Page not found — <a href="/" className="text-brand-600 font-bold">home</a></p></div>
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/about" element={<About />} />
      <Route path="/use-cases" element={<UseCases />} />
      <Route path="/contact" element={<Contact />} />
      <Route path="/docs" element={<Docs />} />
      <Route path="/faq" element={<Faq />} />
      <Route path="/methodology" element={<Methodology />} />
      <Route path="/privacy" element={<Privacy />} />
      <Route path="/login" element={<PublicOnlyRoute><Login /></PublicOnlyRoute>} />
      <Route path="/register" element={<PublicOnlyRoute><Register /></PublicOnlyRoute>} />

      <Route element={<ProtectedRoute />}>
        <Route element={<RoleProtectedRoute allow={['PERSONAL_USER']} />}>
          <Route path="/app/personal" element={<DashboardLayout navItems={PERSONAL_NAV} />}>
            <Route index element={<PersonalDashboard />} />
            <Route path="activities" element={<Activities />} />
            <Route path="history" element={<History />} />
            <Route path="calculation" element={<Calculation />} />
            <Route path="footprint" element={<Footprint />} />
            <Route path="map" element={<PersonalMap />} />
            <Route path="insights" element={<AIInsights />} />
            <Route path="forecast" element={<Forecast />} />
            <Route path="targets" element={<Targets />} />
            <Route path="reports" element={<Reports />} />
            <Route path="profile" element={<Profile />} />
          </Route>
        </Route>
        <Route element={<RoleProtectedRoute allow={['INSTITUTIONAL_USER']} />}>
          <Route path="/app/institutional" element={<DashboardLayout navItems={INSTITUTIONAL_NAV} />}>
            <Route index element={<InstitutionalDashboard />} />
            <Route path="activities" element={<Activities institutional />} />
            <Route path="history" element={<History />} />
            <Route path="calculation" element={<Calculation />} />
            <Route path="org" element={<OrgStructure />} />
            <Route path="analytics" element={<Analytics />} />
            <Route path="hotspots" element={<Hotspots />} />
            <Route path="map" element={<MapHotspots />} />
            <Route path="insights" element={<AIInsights />} />
            <Route path="forecast" element={<Forecast />} />
            <Route path="targets" element={<Targets />} />
            <Route path="reports" element={<Reports />} />
            <Route path="profile" element={<Profile />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
