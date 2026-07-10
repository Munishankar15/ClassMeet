import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { BookOpen, ClipboardCheck, Trophy, ChevronDown, ChevronUp, Loader2 } from 'lucide-react';

const PerformanceOverview = ({ classrooms, classroomExams }) => {
    const [attempts, setAttempts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [expandedSection, setExpandedSection] = useState('joined'); // Default to having joined open

    useEffect(() => {
        fetchAttempts();
    }, []);

    const fetchAttempts = async () => {
        try {
            const res = await api.get('/student/exam/my-attempts');
            setAttempts(res.data);
        } catch (err) {
            console.error("Failed to fetch attempts", err);
        } finally {
            setLoading(false);
        }
    };

    const toggleSection = (section) => {
        setExpandedSection(prev => prev === section ? null : section);
    };

    // Helper to find exam title mapped from ID
    const getExamTitle = (examId) => {
        for (const classId in classroomExams) {
            const exams = classroomExams[classId];
            const found = exams.find(e => e.id === examId);
            if (found) return found.title;
        }
        return `Exam #${examId}`; // Fallback if title not found
    };

    if (loading) {
         return (
             <div className="flex justify-center py-20">
                 <Loader2 className="w-8 h-8 animate-spin text-primary-600" />
             </div>
         );
    }

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Joined Classrooms */}
            <div className="bg-white dark:bg-gray-900 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-800 overflow-hidden">
                <button 
                    onClick={() => toggleSection('joined')}
                    className="w-full flex items-center justify-between p-6 hover:bg-gray-50 dark:bg-gray-800 transition-colors focus:outline-none focus:ring-2 focus:ring-inset focus:ring-primary-100"
                >
                    <div className="flex items-center">
                        <div className="bg-primary-50 p-3 rounded-xl mr-4 text-primary-600">
                            <BookOpen className="w-6 h-6" />
                        </div>
                        <h3 className="text-xl font-black text-gray-900 dark:text-gray-50">Joined Classrooms</h3>
                    </div>
                    {expandedSection === 'joined' ? <ChevronUp className="w-6 h-6 text-gray-400 dark:text-gray-500" /> : <ChevronDown className="w-6 h-6 text-gray-400 dark:text-gray-500" />}
                </button>
                
                {expandedSection === 'joined' && (
                    <div className="px-6 pb-6 border-t border-gray-100 dark:border-gray-800 pt-4">
                        {(!classrooms || classrooms.length === 0) ? (
                            <p className="text-gray-500 dark:text-gray-400 dark:text-gray-500 italic">No classrooms joined yet.</p>
                        ) : (
                            <ul className="space-y-3">
                                {classrooms.map(c => (
                                    <li key={c.id} className="p-4 bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-800 flex justify-between items-center group hover:bg-white dark:bg-gray-900 hover:shadow-md transition-all">
                                        <div>
                                            <p className="font-bold text-gray-900 dark:text-gray-50 group-hover:text-primary-600 transition-colors">{c.name}</p>
                                            <p className="text-xs text-gray-500 dark:text-gray-400 dark:text-gray-500 uppercase tracking-wider mt-1">{c.subject}</p>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                )}
            </div>

            {/* Attended Exams */}
            <div className="bg-white dark:bg-gray-900 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-800 overflow-hidden">
                <button 
                    onClick={() => toggleSection('attended')}
                    className="w-full flex items-center justify-between p-6 hover:bg-gray-50 dark:bg-gray-800 transition-colors focus:outline-none focus:ring-2 focus:ring-inset focus:ring-indigo-100"
                >
                    <div className="flex items-center">
                        <div className="bg-indigo-50 p-3 rounded-xl mr-4 text-indigo-600">
                            <ClipboardCheck className="w-6 h-6" />
                        </div>
                        <h3 className="text-xl font-black text-gray-900 dark:text-gray-50">Attended Exams</h3>
                    </div>
                    {expandedSection === 'attended' ? <ChevronUp className="w-6 h-6 text-gray-400 dark:text-gray-500" /> : <ChevronDown className="w-6 h-6 text-gray-400 dark:text-gray-500" />}
                </button>
                
                {expandedSection === 'attended' && (
                    <div className="px-6 pb-6 border-t border-gray-100 dark:border-gray-800 pt-4">
                         {attempts.length === 0 ? (
                            <p className="text-gray-500 dark:text-gray-400 dark:text-gray-500 italic">No exams attended yet.</p>
                        ) : (
                            <ul className="space-y-3">
                                {attempts.map(a => (
                                    <li key={a.id} className="p-4 bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-800 flex items-center group hover:bg-white dark:bg-gray-900 hover:shadow-md transition-all">
                                        <div className="w-2 h-2 rounded-full bg-indigo-400 mr-4"></div>
                                        <p className="font-bold text-gray-900 dark:text-gray-50 group-hover:text-indigo-600 transition-colors">{getExamTitle(a.examId)}</p>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                )}
            </div>

            {/* Total Exam Scores */}
            <div className="bg-white dark:bg-gray-900 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-800 overflow-hidden">
                <button 
                    onClick={() => toggleSection('scores')}
                    className="w-full flex items-center justify-between p-6 hover:bg-gray-50 dark:bg-gray-800 transition-colors focus:outline-none focus:ring-2 focus:ring-inset focus:ring-green-100"
                >
                    <div className="flex items-center">
                        <div className="bg-green-50 p-3 rounded-xl mr-4 text-green-600">
                            <Trophy className="w-6 h-6" />
                        </div>
                        <h3 className="text-xl font-black text-gray-900 dark:text-gray-50">Total Exam Scores</h3>
                    </div>
                    {expandedSection === 'scores' ? <ChevronUp className="w-6 h-6 text-gray-400 dark:text-gray-500" /> : <ChevronDown className="w-6 h-6 text-gray-400 dark:text-gray-500" />}
                </button>
                
                {expandedSection === 'scores' && (
                    <div className="px-6 pb-6 border-t border-gray-100 dark:border-gray-800 pt-4">
                         {attempts.length === 0 ? (
                            <p className="text-gray-500 dark:text-gray-400 dark:text-gray-500 italic">No scores available yet.</p>
                        ) : (
                            <ul className="space-y-3">
                                {attempts.map(a => (
                                    <li key={a.id} className="p-4 bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-800 flex justify-between items-center group hover:bg-white dark:bg-gray-900 hover:shadow-md transition-all">
                                        <p className="font-bold text-gray-900 dark:text-gray-50 group-hover:text-green-600 transition-colors">{getExamTitle(a.examId)}</p>
                                        <div className="flex flex-col items-end">
                                            <span className="text-2xl font-black text-green-600 bg-green-50 px-4 py-2 rounded-xl border border-green-100">
                                                {a.score} <span className="text-sm text-green-400 font-bold ml-1">/ {a.totalQuestions}</span>
                                            </span>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default PerformanceOverview;
