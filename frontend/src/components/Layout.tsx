import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, FileText, PlusCircle, LogOut, User, Menu, X, Settings as SettingsIcon, HelpCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [isSidebarOpen, setIsSidebarOpen] = React.useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const NavItem = ({ to, icon: Icon, label }: { to: string; icon: any; label: string }) => (
    <Link
      to={to}
      className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${
        location.pathname === to
          ? 'bg-blue-600 text-white'
          : 'text-gray-300 hover:bg-gray-800 hover:text-white'
      }`}
      onClick={() => setIsSidebarOpen(false)}
    >
      <Icon size={20} />
      <span>{label}</span>
    </Link>
  );

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Official Top Header */}
      <header className="bg-blue-900 text-white border-b-4 border-yellow-600 z-50 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            <div className="flex items-center space-x-4">
              <div className="flex-shrink-0 bg-white p-1.5 rounded-full">
                {/* Emblem Placeholder */}
                <div className="w-10 h-10 rounded-full border-2 border-blue-900 flex items-center justify-center bg-blue-50 text-blue-900 font-serif font-bold text-xl">
                  W
                </div>
              </div>
              <div>
                <h1 className="text-2xl font-serif font-bold leading-none tracking-wide">WARD ISSUE</h1>
                <p className="text-xs text-blue-200 uppercase tracking-widest mt-1">Official Reporting Portal</p>
              </div>
            </div>
            
            {/* Desktop Navigation */}
            <div className="hidden lg:flex items-center space-x-8">
              <div className="flex items-center space-x-2 text-sm text-blue-100">
                <User size={16} />
                <span className="font-medium">{user?.name}</span>
                <span className="bg-blue-800 px-2 py-0.5 rounded text-xs uppercase border border-blue-700">{user?.role}</span>
              </div>
              <button
                onClick={handleLogout}
                className="flex items-center space-x-2 text-red-200 hover:text-white transition-colors text-sm font-medium"
              >
                <LogOut size={18} />
                <span>Sign Out</span>
              </button>
            </div>

            {/* Mobile Menu Button */}
            <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="lg:hidden text-white">
              {isSidebarOpen ? <X size={28} /> : <Menu size={28} />}
            </button>
          </div>
        </div>
      </header>

      <div className="flex flex-1 max-w-7xl mx-auto w-full">
        {/* Sidebar Navigation */}
        <aside
          className={`fixed lg:static inset-y-0 left-0 z-40 w-64 bg-white border-r border-gray-200 transform transition-transform duration-200 ease-in-out lg:translate-x-0 lg:block ${
            isSidebarOpen ? 'translate-x-0 top-20' : '-translate-x-full'
          }`}
        >
          <nav className="p-4 space-y-1">
            <div className="pb-4 mb-4 border-b border-gray-100 lg:hidden">
              <div className="flex items-center space-x-3 px-4 py-2">
                <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-900">
                  <User size={16} />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">{user?.name}</p>
                  <p className="text-xs text-gray-500 capitalize">{user?.role}</p>
                </div>
              </div>
            </div>

            <p className="px-4 text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 mt-2">Menu</p>
            
            <Link
              to="/"
              className={`flex items-center space-x-3 px-4 py-3 rounded-md transition-colors ${
                location.pathname === '/'
                  ? 'bg-blue-50 text-blue-900 border-l-4 border-blue-900 font-medium'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              }`}
              onClick={() => setIsSidebarOpen(false)}
            >
              <LayoutDashboard size={20} />
              <span>Dashboard</span>
            </Link>

            {user?.role === 'citizen' && (
              <Link
                to="/create-complaint"
                className={`flex items-center space-x-3 px-4 py-3 rounded-md transition-colors ${
                  location.pathname === '/create-complaint'
                    ? 'bg-blue-50 text-blue-900 border-l-4 border-blue-900 font-medium'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
                onClick={() => setIsSidebarOpen(false)}
              >
                <PlusCircle size={20} />
                <span>New Complaint</span>
              </Link>
            )}

            <div className="pt-4 mt-4 border-t border-gray-100">
              <p className="px-4 text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">System</p>
              <Link
                to="/settings"
                className={`flex items-center space-x-3 px-4 py-3 rounded-md transition-colors ${
                  location.pathname === '/settings'
                    ? 'bg-blue-50 text-blue-900 border-l-4 border-blue-900 font-medium'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
                onClick={() => setIsSidebarOpen(false)}
              >
                <SettingsIcon size={20} />
                <span>Settings</span>
              </Link>
              <Link
                to="/help"
                className={`flex items-center space-x-3 px-4 py-3 rounded-md transition-colors ${
                  location.pathname === '/help'
                    ? 'bg-blue-50 text-blue-900 border-l-4 border-blue-900 font-medium'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
                onClick={() => setIsSidebarOpen(false)}
              >
                <HelpCircle size={20} />
                <span>Help & Support</span>
              </Link>
            </div>
            
            <div className="lg:hidden pt-4 mt-4 border-t border-gray-100">
              <button
                onClick={handleLogout}
                className="w-full flex items-center space-x-3 px-4 py-3 text-red-600 hover:bg-red-50 rounded-md transition-colors"
              >
                <LogOut size={20} />
                <span>Sign Out</span>
              </button>
            </div>
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-8 flex flex-col min-h-[calc(100vh-5rem)]">
          <div className="flex-1">
            {children}
          </div>
          
          <footer className="mt-12 pt-6 border-t border-gray-200 text-center">
            <div className="flex justify-center space-x-8 mb-4">
              <a href="#" className="text-sm text-gray-500 hover:text-blue-900">Privacy Policy</a>
              <a href="#" className="text-sm text-gray-500 hover:text-blue-900">Terms of Service</a>
              <a href="#" className="text-sm text-gray-500 hover:text-blue-900">Contact Us</a>
            </div>
            <p className="text-xs text-gray-500 max-w-2xl mx-auto leading-relaxed">
              Disclaimer: This is an official government portal for civic issue reporting. 
              False reporting is a punishable offense under the Civic Administration Act. 
              For life-threatening emergencies, please dial 112 immediately.
            </p>
            <p className="text-xs text-gray-400 mt-4 font-serif">
              &copy; {new Date().getFullYear()} Ward Issue Reporting System. Official Government Portal.
            </p>
          </footer>
        </main>
      </div>

      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {isSidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsSidebarOpen(false)}
            className="fixed inset-0 bg-black/50 z-30 lg:hidden"
          />
        )}
      </AnimatePresence>
    </div>
  );
}
