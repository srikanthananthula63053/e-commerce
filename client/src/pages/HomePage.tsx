import { Link } from 'react-router-dom';
import { usePageTitle } from '../hooks/usePageTitle';
import { Button } from '../components/ui/Button';

// The landing page: always renders here at '/', with no auth-based redirect away
// from it — visiting '/' directly should stay on '/', whether or not a session exists.
export function HomePage() {
  usePageTitle();

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50 px-4 text-center">
      <h1 className="text-3xl font-semibold text-slate-900">WELCOME TO STORE</h1>
      <h1 className="text-3xl font-semibold text-slate-900">SRIKANTH E-Commerce</h1>
      <Link to="/register">
        <Button>Create an Account</Button>
      </Link>
    </main>
  );
}
