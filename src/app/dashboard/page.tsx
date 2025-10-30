'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Header } from './components/Header';
import { CategoryFilter } from './components/CategoryFilter';
import { ChallengeCard } from './components/ChallengeCard';
import { challenges } from './data/challenges';
import { Category } from './types/challenge';

// AUTH_RESTRICTION_REENABLED
// Explanation: Dashboard and internal pages now require login.
// To disable again, comment out the auth checks in this file and middleware.ts.

export default function DashboardPage() {
  const router = useRouter();
  const [activeCategory, setActiveCategory] = useState<Category>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [user, setUser] = useState<{ roll_number: string; name?: string } | null>(null);

  useEffect(() => {
    // Use the auth check endpoint instead of manual cookie parsing
    async function checkAuth() {
      try {
        const res = await fetch('/api/auth/check');
        if (!res.ok) {
          throw new Error('Authentication check failed');
        }
        const data = await res.json();
        if (data.authenticated && data.user) {
          setUser(data.user);
        } else {
          router.replace('/login?from=/dashboard');
        }
      } catch (err) {
        console.error('Auth check error:', err);
        router.replace('/login?from=/dashboard');
      }
    }

    checkAuth();
  }, [router]);

  const filteredChallenges = challenges
    .filter(challenge => {
      // Category filter
      const categoryMatch = activeCategory === 'All' || challenge.category === activeCategory;
      
      // Search filter - search in title, description, and category
      const searchMatch = searchQuery === '' || 
        challenge.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        challenge.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        challenge.category.toLowerCase().includes(searchQuery.toLowerCase());
      
      return categoryMatch && searchMatch;
    });

  return (
    <div className="min-h-screen bg-black">
      <Header 
        searchQuery={searchQuery} 
        onSearchChange={setSearchQuery} 
      />

      <main className="max-w-7xl mx-auto px-6 py-12">
        <div className="mb-12">
          <h1 className="text-white text-4xl font-bold mb-3">
            Welcome back, {user?.name ?? user?.roll_number ?? 'User'}
          </h1>
          <p className="text-gray-400 text-lg">Ready to test your skills in the arena?</p>
        </div>

        <div className="mb-8 flex items-center justify-between">
          <h2 className="text-white text-2xl font-semibold">Available CTF Challenges</h2>
          <CategoryFilter
            activeCategory={activeCategory}
            onCategoryChange={setActiveCategory}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredChallenges.map((challenge) => (
            <ChallengeCard key={challenge.id} challenge={challenge} />
          ))}
        </div>

        {filteredChallenges.length === 0 && (
          <div className="text-center py-12">
            <div className="text-gray-400 text-6xl mb-4">🔍</div>
            <h3 className="text-white text-xl font-semibold mb-2">No challenges found</h3>
            <p className="text-gray-400">Try selecting a different category or check back later for new challenges.</p>
          </div>
        )}
      </main>
    </div>
  );
}