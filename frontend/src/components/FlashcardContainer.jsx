import React, { useState } from 'react';
import api from '../services/api';
import Flashcard from './Flashcard';
import { BookOpen, Sparkles, Loader2, ChevronLeft, ChevronRight, X } from 'lucide-react';
import toast from 'react-hot-toast';

const FlashcardContainer = ({ fileName, onClose }) => {
    const [flashcards, setFlashcards] = useState([]);
    const [loading, setLoading] = useState(false);
    const [currentIndex, setCurrentIndex] = useState(0);

    const generateFlashcards = async () => {
        setLoading(true);
        try {
            const response = await api.post(`/exams/generate-flashcards?fileName=${fileName}`);
            setFlashcards(response.data);
            setCurrentIndex(0);
        } catch (err) {
            console.error("Failed to generate flashcards", err);
            toast.error("Failed to generate flashcards. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    const nextCard = () => {
        if (currentIndex < flashcards.length - 1) {
            setCurrentIndex(currentIndex + 1);
        }
    };

    const prevCard = () => {
        if (currentIndex > 0) {
            setCurrentIndex(currentIndex - 1);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/60 backdrop-blur-md p-4">
            <div className="bg-white dark:bg-gray-900 rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in duration-300">
                <div className="px-8 py-6 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between bg-white dark:bg-gray-900 sticky top-0 z-10">
                    <div className="flex items-center">
                        <div className="bg-primary-50 p-2.5 rounded-xl mr-4">
                            <BookOpen className="w-6 h-6 text-primary-600" />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-gray-900 dark:text-gray-50">AI Flashcards</h2>
                            <p className="text-sm text-gray-500 dark:text-gray-400 dark:text-gray-500 line-clamp-1">{fileName}</p>
                        </div>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:bg-gray-800 rounded-full transition-all"
                    >
                        <X className="w-6 h-6" />
                    </button>
                </div>

                <div className="p-8">
                    {flashcards.length === 0 ? (
                        <div className="text-center py-12">
                            <div className="bg-primary-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
                                <Sparkles className="w-10 h-10 text-primary-600 animate-pulse" />
                            </div>
                            <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-50 mb-3">Ready to Study?</h3>
                            <p className="text-gray-500 dark:text-gray-400 dark:text-gray-500 max-w-xs mx-auto mb-10 leading-relaxed">
                                Our AI will scan your notes and create 10 perfect flashcards for quick revision.
                            </p>
                            <button
                                onClick={generateFlashcards}
                                disabled={loading}
                                className="inline-flex items-center px-8 py-4 bg-primary-600 text-white rounded-2xl font-bold text-lg hover:bg-primary-700 shadow-lg shadow-primary-200 transition-all active:scale-95 disabled:opacity-50"
                            >
                                {loading ? (
                                    <>
                                        <Loader2 className="w-5 h-5 mr-3 animate-spin" />
                                        Generating...
                                    </>
                                ) : (
                                    <>
                                        <Sparkles className="w-5 h-5 mr-3" />
                                        Generate Flashcards
                                    </>
                                )}
                            </button>
                        </div>
                    ) : (
                        <div className="space-y-10">
                            {/* Progress Indicator */}
                            <div className="flex items-center justify-between">
                                <span className="text-sm font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest">
                                    Card {currentIndex + 1} of {flashcards.length}
                                </span>
                                <div className="flex-1 h-2 bg-gray-100 dark:bg-gray-800 rounded-full mx-6 relative overflow-hidden">
                                    <div
                                        className="absolute inset-y-0 left-0 bg-primary-600 rounded-full transition-all duration-500"
                                        style={{ width: `${((currentIndex + 1) / flashcards.length) * 100}%` }}
                                    ></div>
                                </div>
                            </div>

                            {/* Flashcard with nav */}
                            <div className="relative flex items-center justify-between gap-6">
                                <button
                                    onClick={prevCard}
                                    disabled={currentIndex === 0}
                                    className={`p-3 rounded-2xl transition-all ${currentIndex === 0 ? 'text-gray-200 cursor-not-allowed' : 'text-gray-400 dark:text-gray-500 hover:text-primary-600 hover:bg-primary-50 shadow-sm border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900'}`}
                                >
                                    <ChevronLeft className="w-8 h-8" />
                                </button>

                                <Flashcard flashcard={flashcards[currentIndex]} key={currentIndex} />

                                <button
                                    onClick={nextCard}
                                    disabled={currentIndex === flashcards.length - 1}
                                    className={`p-3 rounded-2xl transition-all ${currentIndex === flashcards.length - 1 ? 'text-gray-200 cursor-not-allowed' : 'text-gray-400 dark:text-gray-500 hover:text-primary-600 hover:bg-primary-50 shadow-sm border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900'}`}
                                >
                                    <ChevronRight className="w-8 h-8" />
                                </button>
                            </div>

                            <p className="text-center text-sm text-gray-400 dark:text-gray-500 font-medium">
                                Pro tip: Flip the card before moving to the next one!
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default FlashcardContainer;
