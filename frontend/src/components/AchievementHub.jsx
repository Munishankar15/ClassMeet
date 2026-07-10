import React from 'react';
import { Award, Flame, Zap, Trophy, Lock, Sparkles, Star } from 'lucide-react';

const AchievementHub = ({ user }) => {
    // Fallback safe values
    const xp = user?.xp || 0;
    const streak = user?.streak || 0;
    const currentBadgesString = user?.badges || '';
    const badgeList = currentBadgesString.split(',').filter(b => b.trim() !== '');

    // Level progression calculations (500 XP per level)
    const level = Math.floor(xp / 500) + 1;
    const levelProgressXp = xp % 500;
    const levelProgressPercent = Math.min(100, Math.round((levelProgressXp / 500) * 100));
    const xpToNextLevel = 500 - levelProgressXp;

    // Badges definitions
    const badges = [
        {
            id: 'NEW_SCHOLAR',
            title: 'New Scholar',
            description: 'Initiated your learning journey on the AI classroom platform.',
            icon: Sparkles,
            color: 'from-blue-500 to-cyan-500',
            bg: 'bg-blue-50 dark:bg-blue-950/20'
        },
        {
            id: 'FIRST_ATTEMPT',
            title: 'First Attempt',
            description: 'Successfully submitted your first online exam attempt.',
            icon: Trophy,
            color: 'from-amber-500 to-orange-500',
            bg: 'bg-amber-50 dark:bg-amber-950/20'
        },
        {
            id: 'PERFECT_SCORE',
            title: 'Perfect Score',
            description: 'Achieved 100% correct answers on any classroom exam.',
            icon: Star,
            color: 'from-emerald-500 to-teal-500',
            bg: 'bg-emerald-50 dark:bg-emerald-950/20'
        },
        {
            id: 'ELITE_SCHOLAR',
            title: 'Elite Scholar',
            description: 'Unlocked by gathering a total score of 1,000 XP or more.',
            icon: Award,
            color: 'from-purple-500 to-pink-500',
            bg: 'bg-purple-50 dark:bg-purple-950/20'
        }
    ];

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            {/* Level Card & Stats Row */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Level Progress */}
                <div className="bg-white dark:bg-gray-900 p-8 rounded-3xl border border-gray-100 dark:border-gray-800 shadow-sm lg:col-span-2 relative overflow-hidden flex flex-col justify-between group">
                    <div className="absolute top-0 right-0 w-48 h-48 bg-primary-500/5 rounded-full blur-3xl pointer-events-none group-hover:bg-primary-500/10 transition-colors"></div>
                    
                    <div className="flex items-start justify-between mb-4 relative z-10">
                        <div>
                            <span className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest block mb-1">Rank & progression</span>
                            <h3 className="text-3xl font-black text-gray-950 dark:text-white flex items-center gap-2">
                                Level {level} <span className="text-sm font-bold text-primary-500 uppercase bg-primary-50 dark:bg-primary-950/30 px-2.5 py-1 rounded-xl border border-primary-100 dark:border-primary-900/30">Scholar</span>
                            </h3>
                        </div>
                        <div className="text-right">
                            <span className="text-sm font-black text-gray-900 dark:text-gray-100">{xp} XP</span>
                            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{xpToNextLevel} XP to Level {level + 1}</p>
                        </div>
                    </div>

                    <div className="space-y-2.5 relative z-10 mt-6">
                        <div className="flex justify-between text-xs font-bold text-gray-500 dark:text-gray-400">
                            <span>Progress</span>
                            <span>{levelProgressPercent}%</span>
                        </div>
                        <div className="h-4 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden p-0.5 border border-gray-200 dark:border-gray-700/50">
                            <div 
                                className="h-full bg-gradient-to-r from-primary-500 via-indigo-500 to-purple-500 rounded-full shadow-sm transition-all duration-1000" 
                                style={{ width: `${levelProgressPercent}%` }} 
                            />
                        </div>
                    </div>
                </div>

                {/* Daily Streak Indicator */}
                <div className="bg-white dark:bg-gray-900 p-8 rounded-3xl border border-gray-100 dark:border-gray-800 shadow-sm flex flex-col justify-between relative overflow-hidden group">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500/5 rounded-full blur-2xl pointer-events-none group-hover:bg-orange-500/10 transition-colors"></div>
                    
                    <div className="p-3.5 rounded-2xl bg-orange-50 dark:bg-orange-950/20 text-orange-600 dark:text-orange-400 w-fit mb-4">
                        <Flame className="w-6 h-6 animate-pulse" />
                    </div>
                    <div>
                        <span className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest block mb-1">Study Streak</span>
                        <h4 className="text-3xl font-black text-gray-950 dark:text-white tracking-tight">
                            {streak} {streak === 1 ? 'Day' : 'Days'}
                        </h4>
                        <p className="text-xs text-gray-400 dark:text-gray-500 font-semibold mt-1">Keep studying daily to grow your streak!</p>
                    </div>
                </div>
            </div>

            {/* Badges Section */}
            <div className="bg-white dark:bg-gray-900 p-8 rounded-3xl border border-gray-100 dark:border-gray-800 shadow-sm">
                <div className="flex items-center justify-between mb-8">
                    <div>
                        <h3 className="text-xl font-black text-gray-900 dark:text-white uppercase tracking-tight">Achievement Badges</h3>
                        <p className="text-xs text-gray-400 dark:text-gray-500 font-semibold mt-0.5">Collect trophies by studying and completing assessments</p>
                    </div>
                    <span className="bg-primary-50 dark:bg-primary-950/30 text-primary-600 dark:text-primary-400 text-[10px] font-black px-3.5 py-2 rounded-xl border border-primary-100 dark:border-primary-900/30 uppercase tracking-widest">
                        {badgeList.length} / {badges.length} Unlocked
                    </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    {badges.map((badge) => {
                        const isUnlocked = badgeList.includes(badge.id);
                        const IconComponent = badge.icon;

                        return (
                            <div 
                                key={badge.id}
                                className={`relative p-6 rounded-3xl border transition-all duration-300 group flex flex-col items-center text-center justify-between ${
                                    isUnlocked 
                                    ? 'bg-white dark:bg-gray-950 border-gray-100 dark:border-gray-800 hover:shadow-xl hover:border-primary-100 dark:hover:border-primary-900/30 hover:-translate-y-1' 
                                    : 'bg-gray-50/50 dark:bg-gray-950/20 border-gray-100/50 dark:border-gray-900/50 opacity-60'
                                }`}
                            >
                                {/* Unlock state absolute background glow */}
                                {isUnlocked && (
                                    <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-transparent to-primary-500/2 rounded-3xl pointer-events-none"></div>
                                )}

                                {/* Icon wrapper */}
                                <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-5 relative ${
                                    isUnlocked 
                                    ? `bg-gradient-to-br ${badge.color} text-white shadow-lg shadow-primary-500/10 scale-100 group-hover:scale-110 transition-transform duration-300` 
                                    : 'bg-gray-100 dark:bg-gray-850 text-gray-400 dark:text-gray-650'
                                }`}>
                                    <IconComponent className="w-8 h-8" />
                                    {!isUnlocked && (
                                        <div className="absolute -bottom-1 -right-1 bg-gray-200 dark:bg-gray-800 border border-white dark:border-gray-950 rounded-full p-1 text-gray-400">
                                            <Lock className="w-3 h-3" />
                                        </div>
                                    )}
                                </div>

                                <div>
                                    <h4 className={`text-base font-black tracking-tight mb-2 ${
                                        isUnlocked ? 'text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-500'
                                    }`}>
                                        {badge.title}
                                    </h4>
                                    <p className="text-xs text-gray-400 dark:text-gray-500 font-semibold leading-relaxed px-2">
                                        {badge.description}
                                    </p>
                                </div>

                                <div className="mt-5">
                                    {isUnlocked ? (
                                        <span className="text-[9px] font-black text-emerald-500 uppercase tracking-widest bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/30 px-3 py-1.5 rounded-xl">
                                            Unlocked
                                        </span>
                                    ) : (
                                        <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest bg-gray-100 dark:bg-gray-850 px-3 py-1.5 rounded-xl">
                                            Locked
                                        </span>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};

export default AchievementHub;
