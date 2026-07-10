import { useState, useEffect } from 'react';
import { User, Camera, Loader2, CheckCircle } from 'lucide-react';
import api from '../services/api';

const StudentProfile = ({ user, onProfileUpdated }) => {
    const [isEditing, setIsEditing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [formData, setFormData] = useState({
        name: user?.name || '',
        batch: user?.batch || '',
        year: user?.year || ''
    });
    const [successMsg, setSuccessMsg] = useState('');

    useEffect(() => {
        if (user) {
            setFormData({
                name: user.name || '',
                batch: user.batch || '',
                year: user.year || ''
            });
        }
    }, [user]);

    const handleSave = async (e) => {
        e.preventDefault();
        setSaving(true);
        setSuccessMsg('');
        try {
            await api.post('/student/complete-profile', formData);
            setSuccessMsg('Profile updated successfully!');
            setIsEditing(false);
            if(onProfileUpdated) onProfileUpdated();
            setTimeout(() => setSuccessMsg(''), 3000);
        } catch (err) {
            console.error('Failed to update profile', err);
        } finally {
            setSaving(false);
        }
    };

    if (!user) return <div className="p-8 text-center"><Loader2 className="w-8 h-8 animate-spin mx-auto text-primary-600"/></div>;

    return (
        <div className="bg-white dark:bg-gray-900 rounded-3xl p-8 border border-gray-100 dark:border-gray-800 shadow-sm max-w-3xl">
            <div className="flex justify-between items-start mb-8 border-b border-gray-100 dark:border-gray-800 pb-8">
                <div className="flex items-center space-x-6">
                    <div className="relative">
                        <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-primary-100 to-indigo-100 flex items-center justify-center text-primary-600 ring-4 ring-primary-50">
                            <User className="w-10 h-10" />
                        </div>
                        {user.profileCompleted && (
                            <div className="absolute -bottom-2 -right-2 bg-green-500 text-white p-1 rounded-full border-2 border-white shadow-sm" title="Profile Completed">
                                <CheckCircle className="w-4 h-4" />
                            </div>
                        )}
                    </div>
                    <div>
                        <h2 className="text-3xl font-black text-gray-900 dark:text-gray-50">{user.name || 'Set your name'}</h2>
                        <span className="inline-block mt-2 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 px-3 py-1 rounded-lg text-xs font-bold uppercase tracking-widest">{user.role?.replace('ROLE_', '')}</span>
                    </div>
                </div>
                {!isEditing && (
                    <button 
                        onClick={() => setIsEditing(true)}
                        className="px-6 py-2.5 bg-primary-50 text-primary-600 hover:bg-primary-100 rounded-xl text-sm font-bold transition-colors"
                    >
                        Edit Profile
                    </button>
                )}
            </div>

            {successMsg && (
                <div className="mb-6 bg-green-50 text-green-700 px-4 py-3 rounded-xl text-sm font-medium flex items-center">
                    <CheckCircle className="w-5 h-5 mr-2" />
                    {successMsg}
                </div>
            )}

            <form onSubmit={handleSave} className="space-y-6">
                <div>
                    <label className="block text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-2">Email Address</label>
                    <input 
                        type="email" 
                        value={user.email || ''} 
                        disabled 
                        className="w-full px-4 py-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl text-gray-500 dark:text-gray-400 dark:text-gray-500 font-medium cursor-not-allowed"
                    />
                    <p className="mt-1 text-xs text-gray-400 dark:text-gray-500">Email is mapped to your authentication and cannot be changed.</p>
                </div>
                
                <div>
                    <label className="block text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-2">Full Name</label>
                    <input 
                        type="text" 
                        value={formData.name} 
                        onChange={(e) => setFormData({...formData, name: e.target.value})}
                        disabled={!isEditing}
                        required
                        className={`w-full px-4 py-3 border rounded-xl font-medium transition-all ${isEditing ? 'border-primary-200 focus:ring-2 focus:ring-primary-500 bg-white dark:bg-gray-900' : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300'}`}
                    />
                </div>

                <div className="grid grid-cols-2 gap-6">
                    <div>
                        <label className="block text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-2">Batch</label>
                        <input 
                            type="text" 
                            value={formData.batch} 
                            onChange={(e) => setFormData({...formData, batch: e.target.value})}
                            disabled={!isEditing}
                            required
                            placeholder="e.g. 2023-2027"
                            className={`w-full px-4 py-3 border rounded-xl font-medium uppercase transition-all ${isEditing ? 'border-primary-200 focus:ring-2 focus:ring-primary-500 bg-white dark:bg-gray-900' : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300'}`}
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-2">Year</label>
                        <select
                            value={formData.year} 
                            onChange={(e) => setFormData({...formData, year: e.target.value})}
                            disabled={!isEditing}
                            required
                            className={`w-full px-4 py-3 border rounded-xl font-medium transition-all ${isEditing ? 'border-primary-200 focus:ring-2 focus:ring-primary-500 bg-white dark:bg-gray-900' : 'border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300'}`}
                        >
                            <option value="">Select Year</option>
                            <option value="1">1st Year</option>
                            <option value="2">2nd Year</option>
                            <option value="3">3rd Year</option>
                            <option value="4">4th Year</option>
                        </select>
                    </div>
                </div>

                {isEditing && (
                    <div className="flex justify-end space-x-3 pt-6 border-t border-gray-100 dark:border-gray-800 mt-6">
                        <button 
                            type="button"
                            onClick={() => {
                                setIsEditing(false);
                                setFormData({ name: user.name, batch: user.batch, year: user.year });
                            }}
                            className="px-6 py-3 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:bg-gray-800 rounded-xl font-bold transition-colors"
                        >
                            Cancel
                        </button>
                        <button 
                            type="submit"
                            disabled={saving}
                            className="px-8 py-3 bg-primary-600 text-white hover:bg-primary-700 rounded-xl font-bold shadow-lg shadow-primary-200 transition-all disabled:opacity-50"
                        >
                            {saving ? 'Saving...' : 'Save Changes'}
                        </button>
                    </div>
                )}
            </form>
        </div>
    );
};

export default StudentProfile;
