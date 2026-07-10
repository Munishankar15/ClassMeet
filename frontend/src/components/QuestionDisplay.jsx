import { useState } from 'react';
import { CheckCircle, XCircle, ChevronDown, ChevronUp, Save, Loader2, Calendar, Clock, BookOpen } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';

const QuestionDisplay = ({ questions, onClose, classroomId, classrooms, fileName }) => {
    const [visibleAnswers, setVisibleAnswers] = useState({});
    const [examTitle, setExamTitle] = useState('');
    const [selectedClassroomId, setSelectedClassroomId] = useState(classroomId || (classrooms && classrooms.length > 0 ? classrooms[0].id : ''));
    const [timeLimit, setTimeLimit] = useState(30);
    const [scheduledAt, setScheduledAt] = useState('');
    const [saving, setSaving] = useState(false);
    const [saveStatus, setSaveStatus] = useState(null); // 'success' | 'error'

    const toggleAnswer = (index) => {
        setVisibleAnswers(prev => ({
            ...prev,
            [index]: !prev[index]
        }));
    };

    const handleSave = async () => {
        if (!examTitle.trim()) {
            toast.error("Please enter an exam title");
            return;
        }

        if (!selectedClassroomId) {
            toast.error("Please select a classroom");
            return;
        }

        setSaving(true);
        setSaveStatus(null);
        try {
            const payload = {
                title: examTitle,
                classroomId: selectedClassroomId,
                fileName: fileName,
                timeLimit: parseInt(timeLimit) || 30,
                scheduledAt: scheduledAt ? new Date(scheduledAt).toISOString().split('.')[0] : null,
                questions: questions.map(q => ({
                    question: q.question,
                    options: q.options,
                    correctAnswer: q.correctAnswer
                }))
            };
            await api.post('/exams/save', payload);
            setSaveStatus('success');
            setTimeout(() => {
                onClose();
            }, 2000);
        } catch (err) {
            console.error("Error saving exam:", err);
            setSaveStatus('error');
        } finally {
            setSaving(false);
        }
    };

    if (!questions || questions.length === 0) return null;

    return (
        <div className="fixed inset-0 z-50 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
            <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
                <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" onClick={onClose}></div>

                <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>

                <div className="inline-block align-bottom bg-white dark:bg-gray-900 rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-4xl sm:w-full">
                    <div className="bg-white dark:bg-gray-900 px-6 pt-6 pb-6 border-b border-gray-100 dark:border-gray-800">
                        <div className="flex flex-col md:flex-row md:items-center justify-between mb-6">
                            <div>
                                <h3 className="text-2xl font-black text-gray-900 dark:text-gray-50 tracking-tight" id="modal-title">
                                    Generated Quiz Setup
                                </h3>
                                <p className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mt-1">Configure and save the generated questions to a classroom.</p>
                            </div>
                            <button
                                onClick={handleSave}
                                disabled={saving || saveStatus === 'success'}
                                className={`mt-4 md:mt-0 inline-flex items-center justify-center px-6 py-3 border border-transparent text-sm font-black rounded-xl shadow-lg transition-all uppercase tracking-wider
                                    ${saveStatus === 'success' 
                                        ? 'bg-green-600 text-white shadow-green-500/10' 
                                        : 'bg-primary-600 text-white hover:bg-primary-700 shadow-primary-500/10 active:scale-95'
                                    } 
                                    disabled:opacity-50`}
                            >
                                {saving ? (
                                    <Loader2 className="animate-spin w-4 h-4 mr-2" />
                                ) : saveStatus === 'success' ? (
                                    <CheckCircle className="w-4 h-4 mr-2" />
                                ) : (
                                    <Save className="w-4 h-4 mr-2" />
                                )}
                                {saving ? 'Saving...' : saveStatus === 'success' ? 'Saved!' : 'Save & Publish Exam'}
                            </button>
                        </div>

                        {/* Config Panel */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 p-5 bg-gray-50 dark:bg-gray-800/50 rounded-2xl border border-gray-100 dark:border-gray-800">
                            <div>
                                <label className="block text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-1.5">Target Classroom</label>
                                <select
                                    className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-2.5 text-sm font-bold text-gray-900 dark:text-gray-50 focus:outline-none focus:ring-2 focus:ring-primary-500 transition-all"
                                    value={selectedClassroomId}
                                    onChange={(e) => setSelectedClassroomId(e.target.value)}
                                >
                                    <option value="" disabled>Select Classroom</option>
                                    {classrooms && classrooms.map(c => (
                                        <option key={c.id} value={c.id}>{c.name}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-1.5">Exam Title</label>
                                <input
                                    type="text"
                                    placeholder="e.g. Midterm 1"
                                    className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-2.5 text-sm font-bold text-gray-900 dark:text-gray-50 focus:outline-none focus:ring-2 focus:ring-primary-500 transition-all"
                                    value={examTitle}
                                    onChange={(e) => setExamTitle(e.target.value)}
                                />
                            </div>
                            <div>
                                <label className="block text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-1.5">Time Limit (Minutes)</label>
                                <input
                                    type="number"
                                    min="1"
                                    className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-2.5 text-sm font-bold text-gray-900 dark:text-gray-50 focus:outline-none focus:ring-2 focus:ring-primary-500 transition-all"
                                    value={timeLimit}
                                    onChange={(e) => setTimeLimit(e.target.value)}
                                />
                            </div>
                            <div>
                                <label className="block text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-1.5">Scheduled Date & Time (Optional)</label>
                                <input
                                    type="datetime-local"
                                    className="w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-2.5 text-sm font-bold text-gray-900 dark:text-gray-50 focus:outline-none focus:ring-2 focus:ring-primary-500 transition-all"
                                    value={scheduledAt}
                                    onChange={(e) => setScheduledAt(e.target.value)}
                                />
                            </div>
                        </div>
                        {saveStatus === 'error' && (
                            <p className="mt-3 text-xs font-bold text-red-600 bg-red-50 p-3 rounded-xl border border-red-100">Failed to save exam. Please verify inputs and try again.</p>
                        )}
                    </div>

                    <div className="max-h-[60vh] overflow-y-auto px-4 py-5 sm:p-6">
                        <div className="space-y-6">
                            {questions.map((q, qIndex) => (
                                <div key={qIndex} className="bg-gray-50 dark:bg-gray-800 rounded-lg p-5 border border-gray-200 dark:border-gray-700">
                                    <p className="text-lg font-medium text-gray-900 dark:text-gray-50 mb-4">
                                        {qIndex + 1}. {q.question}
                                    </p>

                                    <div className="space-y-2 pl-4">
                                        {q.options.map((option, oIndex) => (
                                            <div key={oIndex} className="flex items-center">
                                                <span className="w-6 h-6 flex items-center justify-center bg-white dark:bg-gray-900 border border-gray-300 dark:border-gray-600 rounded-full text-xs text-gray-500 dark:text-gray-400 dark:text-gray-500 mr-3">
                                                    {String.fromCharCode(65 + oIndex)}
                                                </span>
                                                <span className="text-gray-700 dark:text-gray-200">{option}</span>
                                            </div>
                                        ))}
                                    </div>

                                    <div className="mt-4 pt-3 border-t border-gray-200 dark:border-gray-700">
                                        <button
                                            onClick={() => toggleAnswer(qIndex)}
                                            className="text-sm font-medium text-primary-600 hover:text-primary-700 flex items-center"
                                        >
                                            {visibleAnswers[qIndex] ? (
                                                <>Hide Answer <ChevronUp className="w-4 h-4 ml-1" /></>
                                            ) : (
                                                <>Show Answer <ChevronDown className="w-4 h-4 ml-1" /></>
                                            )}
                                        </button>

                                        {visibleAnswers[qIndex] && (
                                            <div className="mt-2 text-sm text-green-700 bg-green-50 p-2 rounded flex items-center">
                                                <CheckCircle className="w-4 h-4 mr-2" />
                                                Correct Answer: <span className="font-semibold ml-1">{q.correctAnswer}</span>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="bg-gray-50 dark:bg-gray-800 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse border-t border-gray-100 dark:border-gray-800">
                        <button
                            type="button"
                            onClick={onClose}
                            className="w-full inline-flex justify-center rounded-md border border-gray-300 dark:border-gray-600 shadow-sm px-4 py-2 bg-white dark:bg-gray-900 text-base font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 sm:ml-3 sm:w-auto sm:text-sm"
                        >
                            Close
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default QuestionDisplay;
