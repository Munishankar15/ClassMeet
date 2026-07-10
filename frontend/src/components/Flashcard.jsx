import React, { useState } from 'react';
import { RefreshCcw } from 'lucide-react';

const Flashcard = ({ flashcard }) => {
    const [flipped, setFlipped] = useState(false);

    return (
        <div
            className="group h-64 w-full [perspective:1000px] cursor-pointer"
            onClick={() => setFlipped(!flipped)}
        >
            <div className={`relative h-full w-full rounded-2xl shadow-xl transition-all duration-500 [transform-style:preserve-3d] ${flipped ? '[transform:rotateY(180deg)]' : ''}`}>
                {/* Front Side */}
                <div className="absolute inset-0 h-full w-full rounded-2xl bg-white dark:bg-gray-900 p-8 [backface-visibility:hidden]">
                    <div className="flex flex-col h-full items-center justify-center text-center">
                        <span className="mb-4 inline-block rounded-full bg-primary-50 px-3 py-1 text-xs font-bold text-primary-600 uppercase tracking-wider">Question</span>
                        <h3 className="text-xl font-bold text-gray-900 dark:text-gray-50 line-clamp-4">
                            {flashcard.front}
                        </h3>
                        <div className="mt-auto flex items-center text-xs text-gray-400 dark:text-gray-500 font-medium">
                            <RefreshCcw className="w-3 h-3 mr-1" />
                            Click to reveal answer
                        </div>
                    </div>
                </div>

                {/* Back Side */}
                <div className="absolute inset-0 h-full w-full rounded-2xl bg-primary-600 p-8 text-white [backface-visibility:hidden] [transform:rotateY(180deg)]">
                    <div className="flex flex-col h-full items-center justify-center text-center">
                        <span className="mb-4 inline-block rounded-full bg-white dark:bg-gray-900/20 px-3 py-1 text-xs font-bold text-white uppercase tracking-wider">Answer</span>
                        <p className="text-lg font-medium leading-relaxed overflow-y-auto max-h-[140px] px-2">
                            {flashcard.back}
                        </p>
                        <div className="mt-auto flex items-center text-xs text-white/60 font-medium">
                            <RefreshCcw className="w-3 h-3 mr-1" />
                            Click to see question
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Flashcard;
