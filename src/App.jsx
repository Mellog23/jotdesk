import { configProblem } from './lib/supabase';
import { useAuth } from './hooks/useAuth';
import { useTheme } from './hooks/useTheme';
import Dashboard from './pages/Dashboard';
import SignIn from './pages/SignIn';
import Logo from './components/Logo';
import { Loader2 } from 'lucide-react';

export default function App() {
  return configProblem ? <SetupNeeded /> : <SignedInGate />;
}

function SignedInGate() {
  const { user, recovering, finishRecovery } = useAuth();
  const themeState = useTheme();

  if (user === undefined) {
    return (
      <div className="grid h-full place-items-center" role="status" aria-label="Loading">
        <Loader2 className="size-6 animate-spin text-muted" />
      </div>
    );
  }
  if (!user || recovering) return <SignIn recovering={recovering && !!user} onRecovered={finishRecovery} />;
  return <Dashboard key={user.id} user={user} {...themeState} />;
}

function SetupNeeded() {
  return (
    <main className="grid h-full place-items-center p-6">
      <div className="max-w-md">
        <Logo />
        <h1 className="mt-8 text-2xl font-bold tracking-tight">Connect Supabase to start</h1>
        <p className="mt-3 text-muted">{configProblem}</p>
        <p className="mt-3 text-muted">The README has the full steps.</p>
      </div>
    </main>
  );
}
