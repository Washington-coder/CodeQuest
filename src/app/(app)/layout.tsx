import { Sidebar } from "@/components/layout/sidebar";
import { Navbar } from "@/components/layout/navbar";
import { RequireSession } from "@/components/auth/session-guards";
import { OnboardingGuard } from "@/components/onboarding/onboarding-guard";
import { PageTransition } from "@/components/layout/page-transition";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen w-full">
      <Sidebar />
      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <Navbar />
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-6xl">
            <RequireSession>
              <OnboardingGuard>
                <PageTransition>{children}</PageTransition>
              </OnboardingGuard>
            </RequireSession>
          </div>
        </main>
      </div>
    </div>
  );
}
