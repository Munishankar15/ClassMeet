import React, { useState, useEffect } from 'react';
import { Video, Calendar, Clock, Plus, Download, Play, Trophy, Users, CheckCircle, Trash2, Loader2, FileText, Link, ExternalLink } from 'lucide-react';
import api from '../services/api';
import toast from 'react-hot-toast';

export default function ClassMeetTab({ classroomId, role, onJoinMeet }) {
    const isStaff = role === 'ROLE_STAFF';
    const [meetings, setMeetings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showScheduleForm, setShowScheduleForm] = useState(false);
    
    // Form fields
    const [meetingName, setMeetingName] = useState('');
    const [description, setDescription] = useState('');
    const [meetingDate, setMeetingDate] = useState('');
    const [duration, setDuration] = useState(60);
    const [meetingType, setMeetingType] = useState('LECTURE'); // LECTURE, LAB, Q_A
    const [submitting, setSubmitting] = useState(false);

    // Attendance stats overlay states
    const [viewingReportId, setViewingReportId] = useState(null);
    const [reportData, setReportData] = useState(null);
    const [loadingReport, setLoadingReport] = useState(false);

    useEffect(() => {
        fetchMeetings();
    }, [classroomId]);

    const fetchMeetings = async () => {
        try {
            setLoading(true);
            const res = await api.get(`/meetings/classroom/${classroomId}`);
            // Sort meetings: Live first, then Scheduled by date, then Ended by date desc
            const sorted = res.data.sort((a, b) => {
                if (a.status === 'LIVE' && b.status !== 'LIVE') return -1;
                if (a.status !== 'LIVE' && b.status === 'LIVE') return 1;
                return new Date(b.meetingDate) - new Date(a.meetingDate);
            });
            setMeetings(sorted);
        } catch (err) {
            console.error(err);
            toast.error("Failed to load meetings list.");
        } finally {
            setLoading(false);
        }
    };

    const handleSchedule = async (e) => {
        e.preventDefault();
        if (!meetingName.trim() || !meetingDate) {
            toast.error("Please fill in the meeting name and date/time.");
            return;
        }

        try {
            setSubmitting(true);
            const payload = {
                meetingName,
                description,
                classroomId,
                meetingDate: new Date(meetingDate).toISOString(),
                duration: parseInt(duration),
                meetingType
            };
            const res = await api.post('/meetings/create', payload);
            toast.success("Meeting scheduled successfully!");
            setShowScheduleForm(false);
            setMeetingName('');
            setDescription('');
            setMeetingDate('');
            fetchMeetings();
        } catch (err) {
            console.error(err);
            toast.error(err.response?.data || "Failed to schedule meeting.");
        } finally {
            setSubmitting(false);
        }
    };

    const handleStartMeeting = async (meetingId) => {
        try {
            const res = await api.post(`/meetings/start/${meetingId}`);
            toast.success("Meeting started!");
            onJoinMeet(res.data);
        } catch (err) {
            console.error(err);
            toast.error("Failed to start meeting.");
        }
    };

    const handleJoinMeeting = (meeting) => {
        onJoinMeet(meeting);
    };

    const fetchAttendanceReport = async (meetingId) => {
        try {
            setLoadingReport(true);
            setViewingReportId(meetingId);
            const res = await api.get(`/attendance/report/${meetingId}`);
            setReportData(res.data);
        } catch (err) {
            console.error(err);
            toast.error("Failed to load attendance report.");
            setViewingReportId(null);
        } finally {
            setLoadingReport(false);
        }
    };

    const handleDownloadReport = async (meetingId, format) => {
        try {
            const res = await api.get(`/attendance/export/${format}/${meetingId}`, {
                responseType: 'blob'
            });
            const blob = new Blob([res.data], {
                type: format === 'pdf' ? 'application/pdf' :
                       format === 'excel' ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' :
                       'text/csv'
            });
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `attendance_report_${meetingId}.${format === 'excel' ? 'xlsx' : format}`);
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
            toast.success(`Downloaded ${format.toUpperCase()} Report!`);
        } catch (err) {
            console.error(err);
            toast.error("Failed to export report.");
        }
    };

    if (loading) {
        return (
            <div className="h-64 flex flex-col items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-emerald-600 mb-2" />
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Loading Class Meet Sessions</p>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="text-lg font-black text-gray-900 dark:text-gray-100 flex items-center gap-2">
                        <Video className="w-5 h-5 text-emerald-600" /> Class Meet Sessions
                    </h3>
                    <p className="text-xs text-gray-400">Attend live classes, ask doubts, and view recordings inside the platform</p>
                </div>
                {isStaff && (
                    <button
                        onClick={() => setShowScheduleForm(!showScheduleForm)}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-2xl text-xs font-bold shadow-md flex items-center gap-2 transition-all"
                    >
                        <Plus className="w-4 h-4" />
                        {showScheduleForm ? 'Cancel' : 'Schedule Meet'}
                    </button>
                )}
            </div>

            {/* Schedule Form */}
            {showScheduleForm && isStaff && (
                <div className="bg-white dark:bg-gray-900 p-6 rounded-3xl border border-gray-150 dark:border-gray-800 shadow-sm animate-in slide-in-from-top-4 duration-200">
                    <form onSubmit={handleSchedule} className="space-y-4">
                        <h4 className="text-sm font-black text-gray-900 dark:text-white uppercase tracking-wider">Schedule Class Meet</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">Meeting Name</label>
                                <input
                                    type="text"
                                    required
                                    className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border rounded-xl text-sm font-semibold text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                                    placeholder="e.g., Week 3 Lecture: Advanced OOP"
                                    value={meetingName}
                                    onChange={e => setMeetingName(e.target.value)}
                                />
                            </div>
                            <div>
                                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">Meeting Type</label>
                                <select
                                    className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border rounded-xl text-sm font-bold text-gray-700 dark:text-gray-250 focus:ring-2 focus:ring-emerald-500 outline-none"
                                    value={meetingType}
                                    onChange={e => setMeetingType(e.target.value)}
                                >
                                    <option value="LECTURE">Lecture</option>
                                    <option value="LAB">Lab Session</option>
                                    <option value="Q_A">Q&A Doubt Clearing</option>
                                </select>
                            </div>
                        </div>
                        <div>
                            <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">Description</label>
                            <textarea
                                className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border rounded-xl text-sm font-semibold text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none h-20"
                                placeholder="Explain what the class is about..."
                                value={description}
                                onChange={e => setDescription(e.target.value)}
                            />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">Date & Start Time</label>
                                <input
                                    type="datetime-local"
                                    required
                                    className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border rounded-xl text-sm font-semibold text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                                    value={meetingDate}
                                    onChange={e => setMeetingDate(e.target.value)}
                                />
                            </div>
                            <div>
                                <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1.5">Duration (minutes)</label>
                                <input
                                    type="number"
                                    required
                                    min="5"
                                    max="300"
                                    className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-800 border rounded-xl text-sm font-semibold text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500 outline-none"
                                    value={duration}
                                    onChange={e => setDuration(e.target.value)}
                                />
                            </div>
                        </div>
                        <div className="flex justify-end gap-2 pt-2">
                            <button
                                type="button"
                                onClick={() => setShowScheduleForm(false)}
                                className="px-4 py-2 bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-300 rounded-xl text-xs font-bold border border-gray-250 dark:border-gray-700 hover:bg-gray-50"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={submitting}
                                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-md flex items-center gap-1.5"
                            >
                                {submitting && <Loader2 className="w-3 h-3 animate-spin" />}
                                Schedule Session
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Meetings Grid */}
            {meetings.length === 0 ? (
                <div className="bg-white dark:bg-gray-900 p-16 text-center border rounded-3xl">
                    <Video className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">No Class Meet Sessions scheduled</p>
                    {isStaff && <p className="text-xs text-gray-400 mt-1">Click the "Schedule Meet" button to create one!</p>}
                </div>
            ) : (
                <div className="space-y-6">
                    {/* Featured Live Meetings Hero */}
                    {meetings.filter(m => m.status === 'LIVE').map((meeting) => (
                        <div key={meeting.id} className="relative overflow-hidden bg-gradient-to-br from-red-500/10 via-rose-500/5 to-transparent border border-red-500/35 p-8 rounded-[2rem] shadow-xl shadow-red-500/5 dark:shadow-red-950/20 flex flex-col md:flex-row items-center justify-between gap-6 ring-1 ring-red-500/10 animate-pulse-subtle">
                            {/* Glowing light source blur circle */}
                            <div className="absolute -right-12 -top-12 w-48 h-48 bg-red-500/15 rounded-full blur-3xl pointer-events-none" />
                            <div className="absolute -left-12 -bottom-12 w-48 h-48 bg-rose-500/15 rounded-full blur-3xl pointer-events-none" />
                            
                            <div className="space-y-3 relative z-10 max-w-xl">
                                <div className="inline-flex items-center gap-2 px-3.5 py-1 bg-red-500/20 text-red-500 rounded-full border border-red-500/30 text-[10px] font-black uppercase tracking-wider">
                                    <span className="w-1.5 h-1.5 bg-red-500 rounded-full animate-ping" />
                                    Active Live Class Meet
                                </div>
                                <h3 className="text-xl md:text-2xl font-black text-gray-900 dark:text-white leading-tight">
                                    {meeting.meetingName}
                                </h3>
                                <p className="text-xs text-gray-500 dark:text-gray-400">
                                    {meeting.description || 'Join the live class session to participate in discussions, clear doubts with the AI assistant, and mark your attendance.'}
                                </p>
                                <div className="flex items-center gap-3 text-[10px] font-bold text-gray-400 dark:text-gray-500 mt-2 uppercase tracking-wider">
                                    <span>Educator: {meeting.teacherName || 'Instructor'}</span>
                                    <span>•</span>
                                    <span>Duration: {meeting.duration} Mins</span>
                                </div>
                            </div>
                            
                            <button
                                onClick={() => handleJoinMeeting(meeting)}
                                className="relative z-10 flex-shrink-0 px-8 py-4 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white rounded-2xl text-xs font-black uppercase tracking-widest shadow-lg shadow-red-500/20 transition-all hover:scale-105 active:scale-95 flex items-center gap-2 border border-red-500/25"
                            >
                                <Play className="w-4 h-4 fill-white" /> Join Live Classroom
                            </button>
                        </div>
                    ))}

                    {/* Rest of scheduled or ended meetings */}
                    {meetings.filter(m => m.status !== 'LIVE').length > 0 && (
                        <div className="space-y-4">
                            <h4 className="text-[10px] font-black uppercase tracking-wider text-gray-405 dark:text-gray-500">Upcoming & Past Sessions</h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {meetings.filter(m => m.status !== 'LIVE').map((meeting) => {
                                    const dateStr = new Date(meeting.meetingDate).toLocaleString();
                                    const isEnded = meeting.status === 'ENDED';
                                    const isScheduled = meeting.status === 'SCHEDULED';

                                    return (
                                        <div key={meeting.id} className="bg-white dark:bg-gray-900 border border-gray-150 dark:border-gray-800 rounded-3xl p-6 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow relative overflow-hidden">
                                            <div>
                                                <div className="flex items-center justify-between mb-3">
                                                    <span className={`text-[8px] font-black px-2 py-0.5 rounded-lg uppercase tracking-widest border ${
                                                        meeting.meetingType === 'LECTURE' 
                                                        ? 'bg-blue-50 dark:bg-blue-950/20 text-blue-600 border-blue-100/30' 
                                                        : meeting.meetingType === 'LAB' 
                                                            ? 'bg-purple-50 dark:bg-purple-950/20 text-purple-600 border-purple-100/30' 
                                                            : 'bg-amber-50 dark:bg-amber-950/20 text-amber-600 border-amber-100/30'
                                                    }`}>
                                                        {meeting.meetingType}
                                                    </span>
                                                    <span className="text-[10px] text-gray-400 font-bold">{meeting.duration} Mins</span>
                                                </div>

                                                <h4 className="text-base font-black text-gray-900 dark:text-gray-50 line-clamp-1">{meeting.meetingName}</h4>
                                                <p className="text-xs text-gray-400 dark:text-gray-450 mt-1 line-clamp-2">{meeting.description || 'No description provided.'}</p>
                                                
                                                <div className="space-y-1.5 mt-4 text-xs font-semibold text-gray-400 dark:text-gray-550 pt-3 border-t border-gray-100/50 dark:border-gray-800">
                                                    <div className="flex items-center gap-1.5">
                                                        <Calendar className="w-3.5 h-3.5" />
                                                        <span>Starts: {dateStr}</span>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="mt-6 pt-4 border-t border-gray-100/50 dark:border-gray-800 flex flex-wrap gap-2 justify-between items-center">
                                                {isScheduled ? (
                                                    isStaff ? (
                                                        <button
                                                            onClick={() => handleStartMeeting(meeting.id)}
                                                            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold py-2 px-4 rounded-xl shadow-md transition-colors flex items-center gap-1.5"
                                                        >
                                                            <Play className="w-3.5 h-3.5" /> Start Meeting
                                                        </button>
                                                    ) : (
                                                        <span className="text-xs font-bold text-gray-400 uppercase tracking-widest bg-gray-55 dark:bg-gray-800 px-3 py-1.5 rounded-lg border border-transparent">
                                                            Scheduled
                                                        </span>
                                                    )
                                                ) : (
                                                    /* Ended Meeting Controls */
                                                    <div className="flex w-full justify-between items-center">
                                                        <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Ended</span>
                                                        {isStaff && (
                                                            <div className="flex gap-1.5">
                                                                <button
                                                                    onClick={() => fetchAttendanceReport(meeting.id)}
                                                                    className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[10px] font-bold px-2.5 py-1.5 rounded-lg border border-emerald-100/30 flex items-center gap-1"
                                                                >
                                                                    <Users className="w-3.5 h-3.5" /> Report
                                                                </button>
                                                                <button
                                                                    onClick={() => handleDownloadReport(meeting.id, 'pdf')}
                                                                    className="bg-gray-50 hover:bg-gray-100 dark:bg-gray-850 dark:hover:bg-gray-800 border p-1.5 rounded-lg text-gray-500"
                                                                    title="PDF Report"
                                                                >
                                                                    <FileText className="w-3.5 h-3.5" />
                                                                </button>
                                                                <button
                                                                    onClick={() => handleDownloadReport(meeting.id, 'excel')}
                                                                    className="bg-gray-50 hover:bg-gray-100 dark:bg-gray-850 dark:hover:bg-gray-800 border p-1.5 rounded-lg text-gray-500"
                                                                    title="Excel Report"
                                                                >
                                                                    <Download className="w-3.5 h-3.5" />
                                                                </button>
                                                            </div>
                                                        )}
                                                    </div>
                                                )}

                                                {/* Replay Recording link if present */}
                                                {meeting.recordingUrl && (
                                                    <a
                                                        href={meeting.recordingUrl}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
                                                    >
                                                        <ExternalLink className="w-3.5 h-3.5" /> Play Recording
                                                    </a>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Attendance Report Modal Overlay */}
            {viewingReportId && reportData && (
                <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
                    <div className="bg-white dark:bg-gray-900 rounded-3xl border shadow-2xl max-w-2xl w-full overflow-hidden animate-in zoom-in-95 duration-200">
                        <div className="p-6 border-b border-gray-150 dark:border-gray-800 flex justify-between items-center">
                            <div>
                                <h3 className="text-lg font-black text-gray-900 dark:text-white">Attendance Report</h3>
                                <p className="text-xs text-gray-400">{reportData.meeting?.meetingName}</p>
                            </div>
                            <button
                                onClick={() => { setViewingReportId(null); setReportData(null); }}
                                className="text-gray-400 hover:text-gray-600 text-sm font-bold"
                            >
                                Close
                            </button>
                        </div>
                        <div className="p-6 max-h-[400px] overflow-y-auto space-y-6">
                            {/* Summary stats */}
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                {[
                                    { label: 'Total Students', value: reportData.statistics?.totalStudents, color: 'text-gray-900' },
                                    { label: 'Present', value: reportData.statistics?.presentStudents, color: 'text-emerald-600' },
                                    { label: 'Absent', value: reportData.statistics?.absentStudents, color: 'text-red-500' },
                                    { label: 'Attendance %', value: `${reportData.statistics?.attendancePercentage}%`, color: 'text-indigo-600' }
                                ].map((stat, idx) => (
                                    <div key={idx} className="bg-gray-55 dark:bg-gray-850 p-4 rounded-2xl border text-center">
                                        <span className="text-[9px] font-bold text-gray-400 uppercase tracking-widest">{stat.label}</span>
                                        <p className={`text-xl font-black mt-1 ${stat.color}`}>{stat.value}</p>
                                    </div>
                                ))}
                            </div>

                            {/* Participant list table */}
                            <div className="border border-gray-150 dark:border-gray-800 rounded-2xl overflow-hidden">
                                <table className="w-full text-left text-xs border-collapse">
                                    <thead>
                                        <tr className="bg-gray-50/70 dark:bg-gray-800/60 font-bold text-gray-400 uppercase border-b">
                                            <th className="p-3">Student Name</th>
                                            <th className="p-3">Email</th>
                                            <th className="p-3">Status</th>
                                            <th className="p-3">Join Time</th>
                                            <th className="p-3 text-right">Duration</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y">
                                        {reportData.attendanceTable?.map((row, idx) => (
                                            <tr key={idx} className="hover:bg-gray-50/30">
                                                <td className="p-3 font-bold">{row.studentName}</td>
                                                <td className="p-3 text-gray-400">{row.email}</td>
                                                <td className="p-3 font-bold">
                                                    <span className={`px-2 py-0.5 rounded text-[10px] ${
                                                        row.status === 'Present' ? 'bg-emerald-50 text-emerald-600' :
                                                        row.status === 'Late' ? 'bg-amber-50 text-amber-600' :
                                                        'bg-red-50 text-red-500'
                                                    }`}>
                                                        {row.status}
                                                    </span>
                                                </td>
                                                <td className="p-3 text-gray-400">
                                                    {row.attendanceTime ? new Date(row.attendanceTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}
                                                </td>
                                                <td className="p-3 text-right font-semibold">{row.duration ? `${row.duration}m` : '0m'}</td>
                                            </tr>
                                        ))}
                                        {reportData.attendanceTable?.length === 0 && (
                                            <tr>
                                                <td colSpan="5" className="p-6 text-center text-gray-400 font-bold uppercase tracking-wider">No participant records</td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
