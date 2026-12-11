import { Link } from 'react-router-dom';
import { Ticket } from 'lucide-react';

export function NotFoundPage() {
  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="text-center">
        <Ticket className="h-16 w-16 text-indigo-200 mx-auto mb-6" />
        <h1 className="text-6xl font-extrabold text-gray-900 mb-2">404</h1>
        <p className="text-xl text-gray-500 mb-8">Page not found</p>
        <Link to="/" className="btn-primary inline-block">
          Back to Events
        </Link>
      </div>
    </div>
  );
}
