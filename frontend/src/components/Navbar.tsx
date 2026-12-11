import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Ticket, LogOut, User, Calendar, Shield } from 'lucide-react';

export function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path: string) =>
    location.pathname === path
      ? 'text-indigo-600 font-semibold'
      : 'text-gray-600 hover:text-indigo-600';

  return (
    <nav className="bg-white border-b border-gray-100 sticky top-0 z-50 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2">
            <div className="bg-indigo-600 p-1.5 rounded-lg">
              <Ticket className="h-5 w-5 text-white" />
            </div>
            <span className="text-xl font-bold text-gray-900">TicketHub</span>
          </Link>

          {/* Nav links */}
          {isAuthenticated ? (
            <div className="flex items-center gap-6">
              <Link to="/" className={`flex items-center gap-1.5 text-sm ${isActive('/')}`}>
                <Calendar className="h-4 w-4" />
                Events
              </Link>
              <Link
                to="/my-bookings"
                className={`flex items-center gap-1.5 text-sm ${isActive('/my-bookings')}`}
              >
                <Ticket className="h-4 w-4" />
                My Bookings
              </Link>
              {user?.role === 'admin' && (
                <Link
                  to="/admin"
                  className={`flex items-center gap-1.5 text-sm ${isActive('/admin')}`}
                >
                  <Shield className="h-4 w-4" />
                  Admin
                </Link>
              )}

              {/* User menu */}
              <div className="flex items-center gap-3 pl-3 border-l border-gray-200">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center">
                    <User className="h-4 w-4 text-indigo-600" />
                  </div>
                  <div className="hidden sm:block">
                    <p className="text-sm font-medium text-gray-900">{user?.name}</p>
                    {user?.role === 'admin' && (
                      <p className="text-xs text-indigo-600 font-medium">Admin</p>
                    )}
                  </div>
                </div>
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-red-600 transition-colors"
                >
                  <LogOut className="h-4 w-4" />
                  <span className="hidden sm:inline">Logout</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <Link to="/login" className="text-sm text-gray-600 hover:text-indigo-600 font-medium">
                Sign In
              </Link>
              <Link to="/register" className="btn-primary text-sm py-2 px-4">
                Get Started
              </Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}
