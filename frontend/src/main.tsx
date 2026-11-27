import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

import './index.css'
import { Toaster }            from './components/ui/sonner'
import { AuthProvider }       from './context/AuthContext.tsx'
import { useAuth }            from './hooks/useAuth.ts'
import { homeRoute } from './lib/homeRoute.ts'
import { ProtectedRoute }     from './components/auth/ProtectedRoute.tsx'
import { RoleRoute }          from './components/auth/RoleRoute.tsx'
import { AppLayout }          from './layouts/AppLayout.tsx'
import { RouteFallback }      from './components/layout/RouteFallback.tsx'

/*
  Every page below is split into its own chunk and fetched the first time its
  route is visited. Imported normally they all landed in one bundle, so a
  member opening the login screen was made to download the VP dashboards and
  their charting library before anything could render.

  LoginPage is the exception and stays eager: it is the first screen for anyone
  not signed in, and splitting it would only add a network round-trip in front
  of the thing people are waiting for.
*/

// Pages: authenticated
const ProfilePage            = lazy(() => import('./pages/ProfilePage.tsx'))
const ApprovalsPage          = lazy(() => import('./pages/ApprovalsPage.tsx'))
const MembersPage            = lazy(() => import('./pages/MembersPage.tsx'))
const MyCrmPage              = lazy(() => import('./pages/MyCrmPage.tsx'))
const DepartmentCrmPage      = lazy(() => import('./pages/DepartmentCrmPage.tsx'))
const MyDashboardPage        = lazy(() => import('./pages/MyDashboardPage.tsx'))
const TeamDashboardPage      = lazy(() => import('./pages/TeamDashboardPage.tsx'))
const GlobalDashboardPage    = lazy(() => import('./pages/GlobalDashboardPage.tsx'))
const BdDashboardPage        = lazy(() => import('./pages/BdDashboardPage.tsx'))
const ApplicantsPage         = lazy(() => import('./pages/ApplicantsPage.tsx'))
const ApprovedPage           = lazy(() => import('./pages/ApprovedPage.tsx'))
const MyApplicantsPage       = lazy(() => import('./pages/MyApplicantsPage.tsx'))
const ManualApplicantsPage   = lazy(() => import('./pages/ManualApplicantsPage.tsx'))
// Delivered by later build steps (spec §14); the routes are real already.
const ComingSoonPage         = lazy(() => import('./pages/ComingSoonPage.tsx'))

// Pages: public
import LoginPage             from './pages/LoginPage.tsx'

const SignupPage             = lazy(() => import('./pages/SignupPage.tsx'))
const CompleteGoogleSignupPage = lazy(() => import('./pages/CompleteGoogleSignupPage.tsx'))
const ForgotPasswordPage     = lazy(() => import('./pages/ForgotPasswordPage.tsx'))
const VerifyOtpPage          = lazy(() => import('./pages/VerifyOtpPage.tsx'))
const ResetPasswordPage      = lazy(() => import('./pages/ResetPasswordPage.tsx'))
const OAuthCallbackPage      = lazy(() => import('./pages/OAuthCallbackPage.tsx'))

/*
  Defaults matter more than they look here. Without them every query is stale
  the moment it resolves, so each navigation between the CRM and the
  dashboards refires the whole page's requests even when the user is just
  moving back and forth.

  The two times do different jobs and the difference is what people feel when
  they navigate:

  - staleTime is how long a cached result is served with no request at all.
  - gcTime is how long an unused result is KEPT. Navigating away unmounts the
    page, its queries go inactive, and when gcTime elapses the data is thrown
    out. Come back after that and there is nothing to show, so the page loads
    from scratch.

  Past staleTime but inside gcTime is the good case: the cached rows render
  immediately and a refetch runs behind them. So gcTime is the setting that
  decides whether returning to a page is instant, and the 5-minute default was
  far too short for how this app is used — people bounce between the CRM and
  a dashboard over a whole session. 30 minutes costs a few hundred KB of
  JSON and removes almost every reload.

  Refetch on reconnect stays on — coming back from a dropped connection is
  exactly when the screen is most likely to be wrong. Refetch on window focus
  is off: members leave this open all day and every tab-back was
  firing a fresh round of queries for data that had not moved.
*/
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      gcTime: 30 * 60_000,
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
      retry: 1,
    },
  },
})

/*
  Where signing in puts you. Not everyone keeps a CRM (spec §6): BD reviews
  the other two departments' CRMs, and the LCP and Admin look in on whichever
  department they have selected. See lib/homeRoute.
*/
function LandingRedirect() {
  const { user } = useAuth()
  return <Navigate to={homeRoute(user)} replace />
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <Toaster />
      <BrowserRouter>
        {/* AuthProvider is inside BrowserRouter so it can call useNavigate() */}
        <AuthProvider>
          {/*
            Covers the public auth pages. Authenticated routes have their own
            boundary inside AppLayout so the shell survives navigation.
          */}
          <Suspense fallback={<RouteFallback />}>
          <Routes>

            {/* Authenticated routes (sidebar layout)  */}
            <Route element={<ProtectedRoute />}>
              <Route element={<AppLayout />}>
                <Route index element={<LandingRedirect />} />

                {/*
                  A CRM of one's own: members, team leaders and VPs of IGV and
                  IGT. The server refuses anyone else; the sidebar never offers it.
                */}
                <Route element={<RoleRoute allowed={['MEMBER', 'TEAM_LEADER', 'VP']} />}>
                  <Route path="/crm"       element={<MyCrmPage />} />
                  <Route path="/my-applicants" element={<MyApplicantsPage />} />
                  <Route path="/dashboard" element={<MyDashboardPage />} />
                </Route>

                {/*
                  A department's CRM, read-only for everyone but each lead's
                  owner. Open to several roles at once — its team leaders and
                  VP, BD (which reviews both), the LCP and the Admin — so who
                  may see which department is decided by the server, not here.
                */}
                <Route path="/crm/:code" element={<DepartmentCrmPage />} />
                <Route path="/bd/dashboard" element={<BdDashboardPage />} />

                {/* EXPA (spec §11). The pages send BD and anyone without IGV/IGT home. */}
                {/* Members have My Applicants instead. */}
                <Route element={<RoleRoute allowed={['TEAM_LEADER', 'VP', 'LCP', 'ADMIN']} />}>
                  <Route path="/applicants" element={<ApplicantsPage />} />
                  <Route path="/manual-applicants" element={<ManualApplicantsPage />} />
                </Route>
                {/* Members too, read-only: the page offers them no assigning. */}
                <Route path="/approved" element={<ApprovedPage />} />
                <Route element={<RoleRoute allowed={['TEAM_LEADER', 'VP', 'LCP', 'ADMIN']} />}>
                  <Route path="/team/dashboard" element={<TeamDashboardPage />} />
                </Route>

                <Route element={<RoleRoute allowed={['VP', 'LCP', 'ADMIN']} />}>
                  <Route path="/global-dashboard" element={<GlobalDashboardPage />} />
                  <Route path="/approvals"        element={<ApprovalsPage />} />
                  <Route path="/members"          element={<MembersPage />} />
                </Route>

                <Route element={<RoleRoute allowed={['ADMIN']} />}>
                  <Route path="/admin" element={<ComingSoonPage title="Admin" subtitle="Data completion across the LC" step="step 6" />} />
                </Route>

                <Route path="/settings"  element={<ProfilePage />} />
              </Route>
            </Route>

            {/*  Public routes (auth flow)  */}
            <Route path="/login"           element={<LoginPage />} />
            <Route path="/signup"          element={<SignupPage />} />
            {/* Step 2 of the Google flow */}
            <Route path="/signup/complete" element={<CompleteGoogleSignupPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/verify-otp"      element={<VerifyOtpPage />} />
            <Route path="/reset-password"  element={<ResetPasswordPage />} />
            <Route path="/oauth/callback"  element={<OAuthCallbackPage />} />

          </Routes>
          </Suspense>
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
)