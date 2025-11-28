'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTheme } from './ThemeProvider';
import { useAuth } from './AuthProvider';
import { useState } from 'react';
import { 
  Sun, 
  Moon, 
  Sparkles, 
  LayoutDashboard, 
  Zap,
  LogOut,
  User,
  ChevronDown
} from 'lucide-react';

export function Navigation() {
  const pathname = usePathname();
  const { theme, toggleTheme, mounted } = useTheme();
  const { user, signOut, loading } = useAuth();
  const [dropdownOpen, setDropdownOpen] = useState(false);

  // Don't show navigation on auth pages
  const authPages = ['/login', '/signup'];
  if (authPages.includes(pathname)) {
    return null;
  }

  const links = [
    { href: '/', label: 'Generate', icon: Sparkles },
    { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  ];

  const handleSignOut = async () => {
    setDropdownOpen(false);
    await signOut();
  };

  // Get user display name
  const displayName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'User';
  const userEmail = user?.email || '';

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 border-b border-[var(--border)] bg-[var(--card)]/80 backdrop-blur-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 group">
            <div className="w-10 h-10 rounded-xl gradient-bg flex items-center justify-center group-hover:animate-pulse-glow transition-all">
              <Zap className="w-6 h-6 text-white" />
            </div>
            <div className="hidden sm:block">
              <h1 className="font-bold text-lg gradient-text">Multi-Agent</h1>
              <p className="text-xs text-[var(--muted-foreground)] -mt-1">Content Ops</p>
            </div>
          </Link>

          {/* Navigation Links */}
          <div className="flex items-center gap-1">
            {links.map((link) => {
              const Icon = link.icon;
              const isActive = pathname === link.href || 
                (link.href !== '/' && pathname.startsWith(link.href));
              
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`
                    flex items-center gap-2 px-4 py-2 rounded-lg transition-all
                    ${isActive 
                      ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' 
                      : 'hover:bg-[var(--muted)] text-[var(--muted-foreground)] hover:text-[var(--foreground)]'
                    }
                  `}
                >
                  <Icon className="w-4 h-4" />
                  <span className="hidden sm:inline text-sm font-medium">{link.label}</span>
                </Link>
              );
            })}

            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              className="ml-2 p-2 rounded-lg hover:bg-[var(--muted)] transition-all"
              aria-label="Toggle theme"
            >
              {!mounted ? (
                <Moon className="w-5 h-5 text-[var(--primary)]" />
              ) : theme === 'dark' ? (
                <Sun className="w-5 h-5 text-[var(--warning)]" />
              ) : (
                <Moon className="w-5 h-5 text-[var(--primary)]" />
              )}
            </button>

            {/* User Menu */}
            {!loading && user && (
              <div className="relative ml-2">
                <button
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-[var(--muted)] transition-all"
                >
                  <div className="w-8 h-8 rounded-full gradient-bg flex items-center justify-center">
                    <User className="w-4 h-4 text-white" />
                  </div>
                  <span className="hidden md:block text-sm font-medium text-[var(--foreground)] max-w-[120px] truncate">
                    {displayName}
                  </span>
                  <ChevronDown className={`w-4 h-4 text-[var(--muted-foreground)] transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} />
                </button>

                {/* Dropdown */}
                {dropdownOpen && (
                  <>
                    {/* Backdrop */}
                    <div 
                      className="fixed inset-0 z-10" 
                      onClick={() => setDropdownOpen(false)}
                    />
                    
                    {/* Dropdown Menu */}
                    <div className="absolute right-0 mt-2 w-64 rounded-xl border border-[var(--border)] bg-[var(--card)] shadow-xl z-20 overflow-hidden">
                      {/* User Info */}
                      <div className="px-4 py-3 border-b border-[var(--border)]">
                        <p className="text-sm font-medium text-[var(--foreground)] truncate">
                          {displayName}
                        </p>
                        <p className="text-xs text-[var(--muted-foreground)] truncate">
                          {userEmail}
                        </p>
                      </div>

                      {/* Actions */}
                      <div className="p-2">
                        <button
                          onClick={handleSignOut}
                          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-[var(--error)] hover:bg-[var(--error)]/10 transition-all"
                        >
                          <LogOut className="w-4 h-4" />
                          <span className="text-sm font-medium">Sign Out</span>
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
