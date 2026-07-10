import { useState, useEffect } from 'react';
import { Trophy, Medal, Award, Loader2, X, Download } from 'lucide-react';
import api from '../services/api';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import toast from 'react-hot-toast';

const Leaderboard = ({ examId, examTitle, onClose }) => {
    const [leaderboard, setLeaderboard] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchLeaderboard();
    }, [examId]);

    const fetchLeaderboard = async () => {
        try {
            const res = await api.get(`/exams/${examId}/leaderboard`);
            setLeaderboard(res.data);
        } catch (err) {
            console.error("Failed to fetch leaderboard", err);
        } finally {
            setLoading(false);
        }
    };

    const generatePDF = () => {
        if (leaderboard.length === 0) {
            toast.error("No leaderboard data to export!");
            return;
        }

        const doc = new jsPDF();
        const pageWidth = doc.internal.pageSize.width || doc.internal.pageSize.getWidth();

        const primaryColor = [16, 185, 129]; // emerald-600
        const secondaryColor = [31, 41, 55]; // Gray-800

        // Header Banner
        doc.setFillColor(...secondaryColor);
        doc.rect(0, 0, pageWidth, 48, 'F');

        // AI CLASSROOM branding
        doc.setTextColor(16, 185, 129);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(18);
        doc.text("AI CLASSROOM", 15, 16);

        // Report title
        doc.setTextColor(255, 255, 255);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(22);
        doc.text("EXAM LEADERBOARD REPORT", 15, 33);

        // Thin accent line under header
        doc.setFillColor(...primaryColor);
        doc.rect(0, 48, pageWidth, 2, 'F');

        // Metadata details
        doc.setTextColor(...secondaryColor);
        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");

        const yMetaStart = 60;
        doc.text(`Exam Title: ${examTitle}`, 15, yMetaStart);
        doc.text(`Generated Date: ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}`, pageWidth - 100, yMetaStart);

        // Calculate statistics
        const totalAttempts = leaderboard.length;
        const totalQuestions = leaderboard[0]?.totalQuestions || 0;
        const avgScorePercent = totalAttempts > 0 
            ? (leaderboard.reduce((sum, attempt) => sum + (attempt.score / attempt.totalQuestions), 0) / totalAttempts * 100).toFixed(1) 
            : 0;
        const topScore = totalAttempts > 0 
            ? `${leaderboard[0].score} / ${leaderboard[0].totalQuestions}` 
            : '0 / 0';

        // Statistics bar
        doc.setFillColor(243, 244, 246);
        doc.rect(15, 68, pageWidth - 30, 20, 'F');

        doc.setTextColor(55, 65, 81);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9);
        doc.text("TOTAL TAKERS", 22, 76);
        doc.text("TOTAL QUESTIONS", 72, 76);
        doc.text("AVERAGE SCORE", 122, 76);
        doc.text("TOP SCORE", 172, 76);

        doc.setTextColor(...primaryColor);
        doc.setFontSize(12);
        doc.text(String(totalAttempts), 22, 84);
        doc.text(String(totalQuestions), 72, 84);
        doc.text(`${avgScorePercent}%`, 122, 84);
        doc.text(topScore, 172, 84);

        // Leaderboard Table
        const headers = [['Rank', 'Student Name', 'Student Email', 'Score', 'Percentage', 'Submission Date']];
        const rows = leaderboard.map((row, index) => [
            index + 1,
            row.studentName || 'Unknown Student',
            row.studentEmail || 'N/A',
            `${row.score} / ${row.totalQuestions}`,
            `${((row.score / row.totalQuestions) * 100).toFixed(0)}%`,
            row.submittedAt ? new Date(row.submittedAt).toLocaleString() : 'N/A'
        ]);

        autoTable(doc, {
            head: headers,
            body: rows,
            startY: 98,
            theme: 'striped',
            headStyles: {
                fillColor: primaryColor,
                textColor: [255, 255, 255],
                fontStyle: 'bold'
            },
            alternateRowStyles: {
                fillColor: [249, 250, 251]
            },
            styles: {
                font: "helvetica",
                fontSize: 9,
                cellPadding: 4
            },
            didDrawPage: (data) => {
                doc.setFontSize(8);
                doc.setTextColor(156, 163, 175);
                doc.setFont("helvetica", "italic");
                doc.text("AI Classroom — Exam & Learning Management System", 15, doc.internal.pageSize.height - 10);

                const pageStr = `Page ${doc.internal.getCurrentPageInfo().pageNumber}`;
                doc.text(pageStr, pageWidth - 25, doc.internal.pageSize.height - 10);
            }
        });

        const safeTitle = examTitle.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');
        doc.save(`leaderboard_${safeTitle}.pdf`);
        toast.success("Leaderboard report downloaded successfully!");
    };

    const getRankIcon = (index) => {
        switch (index) {
            case 0: return <Trophy className="w-6 h-6 text-yellow-500" />;
            case 1: return <Medal className="w-6 h-6 text-gray-400 dark:text-gray-500" />;
            case 2: return <Award className="w-6 h-6 text-amber-600" />;
            default: return <span className="font-bold text-gray-400 dark:text-gray-500">{index + 1}</span>;
        }
    };

    return (
        <div className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white dark:bg-gray-900 rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
                {/* Header */}
                <div className="bg-primary-600 p-6 flex justify-between items-center text-white">
                    <div>
                        <h2 className="text-2xl font-bold">Leaderboard</h2>
                        <p className="text-primary-100 opacity-90">{examTitle}</p>
                    </div>
                    <button
                        onClick={onClose}
                        className="p-2 hover:bg-white dark:bg-gray-900/20 rounded-full transition-colors"
                    >
                        <X className="w-6 h-6" />
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-6">
                    {loading ? (
                        <div className="flex flex-col items-center justify-center py-20">
                            <Loader2 className="w-10 h-10 animate-spin text-primary-600" />
                            <p className="mt-4 text-gray-500 dark:text-gray-400 dark:text-gray-500 font-medium">Crunching the numbers...</p>
                        </div>
                    ) : leaderboard.length === 0 ? (
                        <div className="text-center py-20 bg-gray-50 dark:bg-gray-800 rounded-2xl border-2 border-dashed border-gray-200 dark:border-gray-700">
                            <p className="text-gray-400 dark:text-gray-500 text-lg">No one has taken this exam yet. Be the first!</p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {leaderboard.map((attempt, index) => (
                                <div
                                    key={attempt.id}
                                    className={`flex items-center p-4 rounded-2xl border transition-all hover:scale-[1.01]
                                        ${index === 0 ? 'bg-yellow-50 border-yellow-200' : 'bg-white dark:bg-gray-900 border-gray-100 dark:border-gray-800 shadow-sm'}`}
                                >
                                    <div className="w-12 flex justify-center">
                                        {getRankIcon(index)}
                                    </div>
                                    <div className="flex-1 ml-4 overflow-hidden">
                                        <p className="font-bold text-gray-900 dark:text-gray-50 truncate">
                                            {attempt.studentName || 'Unknown Student'}
                                        </p>
                                        <p className="text-xs text-gray-500 dark:text-gray-400 dark:text-gray-500 uppercase tracking-tighter">
                                            {index === 0 ? 'Champion' : index === 1 ? 'Runner Up' : index === 2 ? 'Third Place' : 'Participant'}
                                        </p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-xl font-black text-primary-600">
                                            {attempt.score} <span className="text-sm text-gray-400 dark:text-gray-500 font-normal">/ {attempt.totalQuestions}</span>
                                        </p>
                                        <p className="text-xs font-bold text-gray-400 dark:text-gray-500">
                                            {((attempt.score / attempt.totalQuestions) * 100).toFixed(0)}%
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="p-6 bg-gray-50 dark:bg-gray-800 border-t border-gray-100 dark:border-gray-800 flex justify-center gap-4">
                    <button
                        onClick={generatePDF}
                        disabled={leaderboard.length === 0}
                        className="px-8 py-3 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-600/50 disabled:cursor-not-allowed text-white rounded-xl font-bold transition-colors shadow-sm flex items-center gap-2"
                    >
                        <Download className="w-5 h-5" />
                        Download Report
                    </button>
                    <button
                        onClick={onClose}
                        className="px-8 py-3 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl font-bold text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:bg-gray-800 transition-colors shadow-sm"
                    >
                        Close
                    </button>
                </div>
            </div>
        </div>
    );
};

export default Leaderboard;
