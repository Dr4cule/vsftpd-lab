'use client';

import { Challenge } from '../types/challenge';

interface ChallengeCardProps {
  challenge: Challenge;
}

export function ChallengeCard({ challenge }: ChallengeCardProps) {

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'Web':
        return 'bg-blue-100 text-blue-800';
      case 'Crypto':
        return 'bg-purple-100 text-purple-800';
      case 'Forensics':
        return 'bg-orange-100 text-orange-800';
      case 'Reverse Engineering':
        return 'bg-pink-100 text-pink-800';
      case 'Binary Exploitation':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 hover:border-gray-700 transition-colors group">
      <div className="flex items-center mb-4">
        <span className={`px-3 py-1 rounded-full text-xs font-medium ${getCategoryColor(challenge.category)}`}>
          {challenge.category}
        </span>
      </div>

      <h3 className="text-white text-lg font-semibold mb-2 group-hover:text-red-400 transition-colors">
        {challenge.title}
      </h3>

      <p className="text-gray-400 text-sm mb-4 line-clamp-2">
        {challenge.description}
      </p>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <span className="text-red-400 font-semibold">{challenge.points} pts</span>
          {challenge.solved && (
            <span className="bg-green-100 text-green-800 px-2 py-1 rounded text-xs font-medium">
              Solved
            </span>
          )}
        </div>

        <button 
          className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          suppressHydrationWarning
        >
          Start Challenge
        </button>
      </div>


    </div>
  );
}