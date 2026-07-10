import { useState, useEffect } from 'react';
import { Loader2, CheckCircle, ArrowRight, ArrowLeft, Send, AlertCircle, Trophy, Sparkles, ClipboardCheck, Clock, Zap } from 'lucide-react';
import api from '../services/api';
import Leaderboard from './Leaderboard';
import ConfirmModal from './ConfirmModal';
import toast from 'react-hot-toast';

const ExamInterface = ({ examId, examTitle, timeLimit = 30, onClose }) => {
    const [questions, setQuestions] = useState([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [answers, setAnswers] = useState({});
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [result, setResult] = useState(null);
    const [error, setError] = useState('');
    const [showLeaderboard, setShowLeaderboard] = useState(false);
    const [explanations, setExplanations] = useState({}); // { questionIndex: { text, loading } }
    const [timeLeft, setTimeLeft] = useState((timeLimit || 30) * 60);
    const [confirmModal, setConfirmModal] = useState({
        isOpen: false,
        title: '',
        message: '',
        onConfirm: () => {},
        isDestructive: true
    });

    useEffect(() => {
        if (loading || submitting || result) return;
        const timer = setInterval(() => {
            setTimeLeft(prev => prev > 0 ? prev - 1 : 0);
        }, 1000);
        return () => clearInterval(timer);
    }, [loading, submitting, result]);

    useEffect(() => {
        if (timeLeft === 0 && !submitting && !result && questions.length > 0) {
            handleSubmit();
        }
    }, [timeLeft, submitting, result, questions]);

    const formatTime = (seconds) => {
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${m}:${s.toString().padStart(2, '0')}`;
    };

    useEffect(() => {
        fetchQuestions();
    }, [examId]);

    const fetchQuestions = async () => {
        try {
            const res = await api.get(`/student/exam/${examId}/questions`);
            setQuestions(res.data);
        } catch (err) {
            console.error("Failed to fetch questions", err);
            setError("Could not load exam questions. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    const handleOptionSelect = (option) => {
        setAnswers(prev => ({
            ...prev,
            [questions[currentIndex].question]: option
        }));
    };

    const handleSubmit = async () => {
        const answeredCount = Object.keys(answers).length;
        if (answeredCount < questions.length) {
            setConfirmModal({
                isOpen: true,
                title: 'Incomplete Exam',
                message: `You have only answered ${answeredCount} out of ${questions.length} questions. Submit anyway?`,
                confirmText: 'Submit Anyway',
                cancelText: 'Continue Exam',
                isDestructive: false,
                onConfirm: performSubmit
            });
            return;
        }
        performSubmit();
    };

    const performSubmit = async () => {
        setSubmitting(true);
        try {
            const submission = {
                examId,
                answers: Object.entries(answers).map(([q, a]) => ({
                    question: q,
                    selectedOption: a
                }))
            };
            const res = await api.post('/student/exam/submit', submission);
            setResult(res.data);
            toast.success("Exam submitted successfully!");
        } catch (err) {
            console.error("Failed to submit exam", err);
            const msg = err.response?.data?.message || err.response?.data || "Submission failed. Please check your connection.";
            toast.error(msg);
        } finally {
            setSubmitting(false);
        }
    };

    const handleExplain = async (idx, question, correctAnswer) => {
        setExplanations(prev => ({
            ...prev,
            [idx]: { loading: true }
        }));

        try {
            const res = await api.post(`/exams/explain?question=${encodeURIComponent(question)}&correctAnswer=${encodeURIComponent(correctAnswer)}&fileName=${encodeURIComponent(result.fileName)}`);
            setExplanations(prev => ({
                ...prev,
                [idx]: { text: res.data, loading: false }
            }));
        } catch (err) {
            console.error("Failed to fetch explanation", err);
            setExplanations(prev => ({
                ...prev,
                [idx]: { text: "Error generating explanation. Please try again.", loading: false }
            }));
        }
    };

    if (loading) {
        return (
            <div className="fixed inset-0 z-50 bg-white dark:bg-gray-900 flex items-center justify-center">
                <div className="text-center">
                    <Loader2 className="w-12 h-12 animate-spin text-primary-600 mx-auto" />
                    <p className="mt-4 text-gray-600 dark:text-gray-300 font-medium">Loading Exam...</p>
                </div>
            </div>
        );
    }

    if (result) {
        return (
            <div className="fixed inset-0 z-50 bg-gray-50 dark:bg-gray-800 flex flex-col overflow-y-auto">
                <div className="max-w-4xl mx-auto w-full py-12 px-4">
                    <div className="bg-white dark:bg-gray-900 rounded-3xl shadow-xl overflow-hidden border border-gray-100 dark:border-gray-800">
                        <div className="bg-gradient-to-r from-primary-600 to-indigo-600 px-8 py-12 text-center text-white">
                            <div className="w-20 h-20 bg-white dark:bg-gray-900/20 backdrop-blur-md rounded-full flex items-center justify-center mx-auto mb-6">
                                <CheckCircle className="w-12 h-12 text-white" />
                            </div>
                            <h2 className="text-4xl font-black mb-2">Exam Completed!</h2>
                            <p className="text-primary-100 font-medium tracking-wide uppercase text-sm">Great job finishing {examTitle}</p>
                        </div>

                        <div className="p-8 md:p-12">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
                                <div className="bg-gray-50 dark:bg-gray-800 rounded-2xl p-8 border border-gray-100 dark:border-gray-800 text-center">
                                    <div className="text-xs text-gray-400 dark:text-gray-500 uppercase tracking-widest font-black mb-2">Final Score</div>
                                    <div className="text-6xl font-black text-primary-600 mb-2">
                                        {result.score} <span className="text-2xl text-gray-300">/ {result.total}</span>
                                    </div>
                                    <div className="inline-flex items-center px-3 py-1 bg-primary-100 text-primary-700 rounded-full text-xs font-bold">
                                        {((result.score / result.total) * 100).toFixed(0)}% Accuracy
                                    </div>
                                </div>

                                <div className="bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-indigo-950/20 dark:to-purple-950/20 rounded-2xl p-8 border border-indigo-100 dark:border-indigo-900/30 text-center relative overflow-hidden flex flex-col justify-center items-center">
                                    <div className="text-xs text-indigo-500 dark:text-indigo-450 uppercase tracking-widest font-black mb-2">Points Gained</div>
                                    <div className="text-4xl font-black text-indigo-600 dark:text-indigo-400 mb-2 flex items-center justify-center gap-1.5 animate-pulse">
                                        <Zap className="w-6 h-6 fill-current" /> +{result.xpEarned || 0} XP
                                    </div>
                                    <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Streak: 🔥 {result.streak || 1} {result.streak === 1 ? 'day' : 'days'}</p>
                                    {result.newBadgesUnlocked && result.newBadgesUnlocked.length > 0 && (
                                        <div className="mt-4 animate-bounce">
                                            <span className="bg-yellow-100 text-yellow-800 dark:bg-yellow-950/40 dark:text-yellow-400 text-[10px] font-black px-2.5 py-1.5 rounded-xl uppercase tracking-wider border border-yellow-200 dark:border-yellow-900/30">
                                                🏆 Badge Unlocked: {result.newBadgesUnlocked[0]}
                                            </span>
                                        </div>
                                    )}
                                </div>

                                <div className="flex flex-col justify-center space-y-3">
                                    <button
                                        onClick={() => setShowLeaderboard(true)}
                                        className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 flex items-center justify-center"
                                    >
                                        <Trophy className="w-5 h-5 mr-3" /> View Leaderboard
                                    </button>
                                    <button
                                        onClick={onClose}
                                        className="w-full py-4 bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 rounded-2xl font-bold border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:bg-gray-800 transition-all"
                                    >
                                        Return to Dashboard
                                    </button>
                                </div>
                            </div>

                            <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-50 mb-6 flex items-center">
                                <ClipboardCheck className="w-6 h-6 mr-3 text-primary-600" />
                                Answer Breakdown
                            </h3>

                            <div className="space-y-6">
                                {result.results.map((res, idx) => (
                                    <div key={idx} className={`rounded-2xl border-2 p-6 transition-all ${res.isCorrect ? 'border-green-100 bg-green-50/30' : 'border-red-100 bg-red-50/30'}`}>
                                        <div className="flex items-start justify-between mb-4">
                                            <h4 className="text-lg font-bold text-gray-900 dark:text-gray-50 pr-8 leading-tight">
                                                {idx + 1}. {res.question}
                                            </h4>
                                            {res.isCorrect ? (
                                                <div className="bg-green-500 p-1.5 rounded-full flex-shrink-0 animate-in fade-in zoom-in">
                                                    <CheckCircle className="w-5 h-5 text-white" />
                                                </div>
                                            ) : (
                                                <div className="bg-red-500 p-1.5 rounded-full flex-shrink-0 animate-in fade-in zoom-in">
                                                    <AlertCircle className="w-5 h-5 text-white" />
                                                </div>
                                            )}
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm mb-4">
                                            <div className="space-y-1">
                                                <span className="text-gray-400 dark:text-gray-500 font-bold uppercase text-[10px] tracking-widest">Your Answer</span>
                                                <div className={`font-bold ${res.isCorrect ? 'text-green-700' : 'text-red-700'}`}>
                                                    {res.studentAnswer || '(Skipped)'}
                                                </div>
                                            </div>
                                            {!res.isCorrect && (
                                                <div className="space-y-1">
                                                    <span className="text-gray-400 dark:text-gray-500 font-bold uppercase text-[10px] tracking-widest">Correct Answer</span>
                                                    <div className="text-green-700 font-bold">{res.correctAnswer}</div>
                                                </div>
                                            )}
                                        </div>

                                        {/* AI Explainer Toggle */}
                                        {!res.isCorrect && (
                                            <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-800">
                                                {explanations[idx] ? (
                                                    <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                                                        <div className="flex items-center mb-2">
                                                            <Sparkles className="w-4 h-4 text-primary-600 mr-2" />
                                                            <span className="text-xs font-black text-primary-600 uppercase tracking-widest" >AI Explanation</span>
                                                        </div>
                                                        {explanations[idx].loading ? (
                                                            <div className="flex items-center text-gray-400 dark:text-gray-500 py-2">
                                                                <Loader2 className="w-4 h-4 animate-spin mr-2" />
                                                                <span className="text-sm font-medium italic" >Gemini is thinking...</span>
                                                            </div>
                                                        ) : (
                                                            <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed bg-white dark:bg-gray-900/50 p-4 rounded-xl italic border border-primary-50">
                                                                "{explanations[idx].text}"
                                                            </p>
                                                        )}
                                                    </div>
                                                ) : (
                                                    <button
                                                        onClick={() => handleExplain(idx, res.question, res.correctAnswer)}
                                                        className="inline-flex items-center text-xs font-black text-primary-600 hover:text-primary-700 bg-primary-50 px-4 py-2 rounded-lg transition-all active:scale-95"
                                                    >
                                                        <Sparkles className="w-4 h-4 mr-2" />
                                                        EXPLAIN WHY
                                                    </button>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

                {showLeaderboard && (
                    <Leaderboard
                        examId={examId}
                        examTitle={examTitle}
                        onClose={() => setShowLeaderboard(false)}
                    />
                )}
            </div>
        );
    }

    const currentQuestion = questions[currentIndex];

    return (
        <div className="fixed inset-0 z-50 bg-gray-50 dark:bg-gray-800 flex flex-col">
            {/* Header */}
            <div className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700 px-6 py-4 flex items-center justify-between shadow-sm">
                <div className="flex items-center space-x-4">
                    <div className="bg-primary-100 p-2 rounded-lg">
                        <AlertCircle className="w-6 h-6 text-primary-600" />
                    </div>
                    <div>
                        <h2 className="text-lg font-bold text-gray-900 dark:text-gray-50">{examTitle}</h2>
                        <div className="flex items-center text-xs text-gray-500 dark:text-gray-400 dark:text-gray-500 font-medium uppercase tracking-widest mt-0.5">
                            <span className="mr-3">Question {currentIndex + 1} of {questions.length}</span>
                            <div className={`flex items-center px-2 py-0.5 rounded ${timeLeft < 60 ? 'bg-red-100 text-red-600 animate-pulse' : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'}`}>
                                <Clock className="w-3 h-3 mr-1" />
                                {formatTime(timeLeft)}
                            </div>
                        </div>
                    </div>
                </div>
                <button
                    onClick={() => {
                        setConfirmModal({
                            isOpen: true,
                            title: 'Exit Exam',
                            message: 'Are you sure you want to exit the exam? All progress will be lost.',
                            confirmText: 'Exit',
                            cancelText: 'Cancel',
                            isDestructive: true,
                            onConfirm: onClose
                        });
                    }}
                    className="text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:text-gray-300 text-sm font-medium transition-colors"
                >
                    Exit Exam
                </button>
            </div>

            {/* Progress Bar */}
            <div className="w-full bg-gray-200 dark:bg-gray-700 h-1.5">
                <div
                    className="bg-primary-600 h-full transition-all duration-500"
                    style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
                ></div>
            </div>

            {/* Main Content */}
            <div className="flex-1 overflow-y-auto p-6 sm:p-12">
                <div className="max-w-3xl mx-auto">
                    {error ? (
                        <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
                            <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
                            <p className="text-red-700 font-medium">{error}</p>
                            <button onClick={fetchQuestions} className="mt-4 text-primary-600 font-bold hover:underline">Try Again</button>
                        </div>
                    ) : (
                        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                            <div className="bg-white dark:bg-gray-900 rounded-2xl p-8 shadow-sm border border-gray-100 dark:border-gray-800">
                                <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-50 leading-tight">
                                    {currentQuestion.question}
                                </h3>
                            </div>

                            <div className="grid grid-cols-1 gap-4">
                                {currentQuestion.options.map((option, idx) => (
                                    <button
                                        key={idx}
                                        onClick={() => handleOptionSelect(option)}
                                        className={`group relative flex items-center p-5 rounded-2xl border-2 transition-all text-left
                                            ${answers[currentQuestion.question] === option
                                                ? 'border-primary-600 bg-primary-50 ring-4 ring-primary-100'
                                                : 'border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 hover:border-primary-200 hover:bg-gray-50 dark:bg-gray-800'}`}
                                    >
                                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 mr-4 font-bold text-lg
                                            ${answers[currentQuestion.question] === option
                                                ? 'bg-primary-600 text-white'
                                                : 'bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 dark:text-gray-500 group-hover:bg-primary-100 group-hover:text-primary-600'}`}>
                                            {String.fromCharCode(65 + idx)}
                                        </div>
                                        <span className={`text-lg font-medium ${answers[currentQuestion.question] === option ? 'text-primary-900' : 'text-gray-700 dark:text-gray-200'}`}>
                                            {option}
                                        </span>
                                        {answers[currentQuestion.question] === option && (
                                            <div className="absolute right-6">
                                                <CheckCircle className="w-6 h-6 text-primary-600" />
                                            </div>
                                        )}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Footer */}
            <div className="bg-white dark:bg-gray-900 border-t border-gray-200 dark:border-gray-700 px-6 py-6 flex items-center justify-between shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
                <button
                    disabled={currentIndex === 0}
                    onClick={() => setCurrentIndex(prev => prev - 1)}
                    className="flex items-center px-6 py-3 rounded-xl font-bold text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:bg-gray-800 disabled:opacity-0 transition-all border border-transparent"
                >
                    <ArrowLeft className="w-5 h-5 mr-2" /> Back
                </button>

                <div className="flex space-x-4">
                    {currentIndex < questions.length - 1 ? (
                        <button
                            onClick={() => setCurrentIndex(prev => prev + 1)}
                            className="flex items-center px-8 py-3 bg-primary-600 text-white rounded-xl font-bold hover:bg-primary-700 shadow-lg shadow-primary-100 transition-all"
                        >
                            Next <ArrowRight className="w-5 h-5 ml-2" />
                        </button>
                    ) : (
                        <button
                            onClick={handleSubmit}
                            disabled={submitting}
                            className="flex items-center px-8 py-3 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 shadow-lg shadow-indigo-100 transition-all disabled:opacity-50"
                        >
                            {submitting ? (
                                <Loader2 className="w-5 h-5 animate-spin mr-2" />
                            ) : (
                                <Send className="w-5 h-5 mr-2" />
                            )}
                            {submitting ? 'Submitting...' : 'Submit Exam'}
                        </button>
                    )}
                </div>
            </div>
            {/* Confirm Modal */}
            <ConfirmModal 
                {...confirmModal} 
                onClose={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))} 
            />
        </div>
    );
};

export default ExamInterface;
