'use client';

import { useState } from 'react';
import { Search, LogOut, Menu, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { NotificationDropdown } from './NotificationDropdown';
/* AUTH_DISABLED_TEMPORARILY (Supabase/StackAuth)
   REASON: Temporarily disabling remote auth for local testing.
   ROLLBACK_INSTRUCTIONS:
     - Remove surrounding comment markers on UserButton import and JSX usage.
     - Restore env vars and provider wrappers.
*/
// import { UserButton } from '@stackframe/stack';

interface HeaderProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
}

export function Header({ searchQuery, onSearchChange }: HeaderProps) {
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    // Search is handled in real-time via onSearchChange
  };

  const handleLogout = async () => {
    try {
      const res = await fetch('/api/auth/logout', {
        method: 'POST'
      });
      if (res.ok) {
        // Parse JSON response to get redirect URL
        const data = await res.json();
        
        // Clear any cached data
        if ('caches' in window) {
          caches.keys().then(names => {
            names.forEach(name => caches.delete(name));
          });
        }
        
        // Force navigation without allowing back button
        if (data.success && data.redirect) {
          window.location.replace(data.redirect);
        } else {
          // Fallback to login page
          window.location.replace('/login');
        }
      }
    } catch (error) {
      console.error('Logout failed:', error);
      window.location.replace('/login');
    }
  };

  return (
    <header className="bg-black border-b border-gray-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
        <div className="flex items-center justify-between">
          {/* Logo and Desktop Nav */}
          <div className="flex items-center gap-8 lg:gap-12">
            <a href="/dashboard" aria-label="Go to dashboard" className="flex items-center gap-3">
              <img src="/luh_logo.png" alt="Let Us Hack Logo" className="w-8 h-8" />
              <span className="text-white text-xl font-semibold">Let Us Hack</span>
            </a>

            {/* Desktop Navigation - hidden on mobile */}
            <nav className="hidden lg:flex items-center gap-6 xl:gap-8">
              <a href="/leaderboard" className="text-white hover:text-gray-300 transition-colors">Leaderboard</a>
              <a href="#" className="text-white hover:text-gray-300 transition-colors">Courses</a>
              <a href="#" className="text-white hover:text-gray-300 transition-colors">Challenges</a>
              <a href="#" className="text-white hover:text-gray-300 transition-colors">Community</a>
            </nav>
          </div>

          {/* Desktop Actions */}
          <div className="hidden lg:flex items-center gap-4">
            <form onSubmit={handleSearch} className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search challenges..."
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                className="bg-gray-900 text-white border border-gray-700 rounded-lg pl-12 pr-4 py-2.5 w-64 focus:outline-none focus:border-gray-600 transition-colors"
              />
            </form>

            <NotificationDropdown />

            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-4 py-2 text-white hover:bg-gray-900 rounded-lg transition-colors"
              title="Logout"
            >
              <LogOut className="w-5 h-5" />
              <span>Logout</span>
            </button>

            {/* AUTH_DISABLED_TEMPORARILY: User menu hidden in guest mode. ROLLBACK: Uncomment UserButton below. */}
            {/**
            <div className="flex items-center">
              <UserButton />
            </div>
            */}
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden text-white p-2 hover:bg-gray-900 rounded-lg transition-colors"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden mt-4 pb-4 border-t border-gray-800 pt-4">
            {/* Mobile Search */}
            <form onSubmit={handleSearch} className="relative mb-4">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search challenges..."
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                className="w-full bg-gray-900 text-white border border-gray-700 rounded-lg pl-12 pr-4 py-2.5 focus:outline-none focus:border-gray-600 transition-colors"
              />
            </form>

            {/* Mobile Navigation */}
            <nav className="flex flex-col gap-3 mb-4">
              <a 
                href="/leaderboard" 
                className="text-white hover:text-gray-300 transition-colors py-2 px-4 hover:bg-gray-900 rounded-lg"
                onClick={() => setMobileMenuOpen(false)}
              >
                Leaderboard
              </a>
              <a 
                href="#" 
                className="text-white hover:text-gray-300 transition-colors py-2 px-4 hover:bg-gray-900 rounded-lg"
                onClick={() => setMobileMenuOpen(false)}
              >
                Courses
              </a>
              <a 
                href="#" 
                className="text-white hover:text-gray-300 transition-colors py-2 px-4 hover:bg-gray-900 rounded-lg"
                onClick={() => setMobileMenuOpen(false)}
              >
                Challenges
              </a>
              <a 
                href="#" 
                className="text-white hover:text-gray-300 transition-colors py-2 px-4 hover:bg-gray-900 rounded-lg"
                onClick={() => setMobileMenuOpen(false)}
              >
                Community
              </a>
            </nav>

            {/* Mobile Actions */}
            <div className="flex flex-col gap-3 border-t border-gray-800 pt-4">
              <div className="px-4">
                <NotificationDropdown />
              </div>
              <button
                onClick={handleLogout}
                className="flex items-center gap-2 px-4 py-2 text-white hover:bg-gray-900 rounded-lg transition-colors"
              >
                <LogOut className="w-5 h-5" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}