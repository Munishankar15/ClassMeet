import { useState } from 'react';
import { Upload, X, FileText, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import api from '../services/api';

const FileUpload = ({ onUploadSuccess, classroomId }) => {
    const [file, setFile] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [isDragging, setIsDragging] = useState(false);

    const handleFileChange = (e) => {
        const selectedFile = e.target.files[0];
        if (selectedFile) {
            setFile(selectedFile);
            setError('');
            setSuccess('');
        }
    };

    const handleDragOver = (e) => {
        e.preventDefault();
        setIsDragging(true);
    };

    const handleDragLeave = (e) => {
        e.preventDefault();
        setIsDragging(false);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setIsDragging(false);
        const droppedFile = e.dataTransfer.files[0];
        if (droppedFile) {
            setFile(droppedFile);
            setError('');
            setSuccess('');
        }
    };

    const handleUpload = async () => {
        if (!file) return;

        setUploading(true);
        setError('');

        const formData = new FormData();
        formData.append('file', file);

        try {
            const url = classroomId ? `/materials/upload?classroomId=${classroomId}` : '/materials/upload';
            const response = await api.post(url, formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
            });
            setSuccess('File uploaded successfully!');
            setFile(null);
            if (onUploadSuccess) {
                onUploadSuccess(response.data);
            }
        } catch (err) {
            console.error(err);
            setError('Upload failed. Please try again.');
        } finally {
            setUploading(false);
        }
    };

    return (
        <div className="bg-white dark:bg-gray-900 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-800 mb-6 transition-all hover:shadow-md">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-50 mb-4 flex items-center">
                <Upload className="w-5 h-5 mr-2 text-primary-600" />
                Upload Study Material
            </h3>

            <div 
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center transition-all duration-200 ${
                    isDragging 
                    ? 'border-indigo-500 bg-indigo-50 scale-[1.02]' 
                    : file 
                        ? 'border-green-500 bg-green-50' 
                        : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800/50'
                }`}
            >
                {!file ? (
                    <>
                        <div className={`p-4 rounded-full mb-3 transition-colors ${isDragging ? 'bg-indigo-100 text-indigo-600' : 'bg-white dark:bg-gray-900 text-gray-400 dark:text-gray-500'}`}>
                            <Upload className={`w-8 h-8 ${isDragging ? 'animate-bounce' : ''}`} />
                        </div>
                        <label className="cursor-pointer text-center">
                            <span className="text-sm font-bold text-gray-900 dark:text-gray-50">
                                {isDragging ? 'Drop it here!' : 'Click to upload or drag & drop'}
                            </span>
                            <input
                                type="file"
                                className="hidden"
                                onChange={handleFileChange}
                                accept=".txt,.pdf,.md,.png,.jpg,.jpeg,.webp,.gif,.bmp"
                            />
                        </label>
                        <p className="mt-2 text-xs text-gray-500 dark:text-gray-400 font-medium">TXT, PDF, MD, PNG, JPG, JPEG, WEBP, GIF up to 10MB</p>
                    </>
                ) : (
                    <div className="flex items-center w-full max-w-sm bg-white dark:bg-gray-900 p-4 rounded-xl shadow-sm border border-green-100">
                        <div className="p-2 bg-green-50 rounded-lg mr-3">
                            <FileText className="w-6 h-6 text-green-600" />
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold text-gray-900 dark:text-gray-50 truncate">
                                {file.name}
                            </p>
                            <p className="text-xs text-gray-400 dark:text-gray-500 font-medium">
                                {(file.size / 1024).toFixed(2)} KB
                            </p>
                        </div>
                        <button
                            onClick={() => setFile(null)}
                            className="p-1 text-gray-400 dark:text-gray-500 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                )}
            </div>

            {error && (
                <div className="flex items-center text-xs font-bold text-red-600 mt-4 bg-red-50 p-3 rounded-lg border border-red-100">
                    <AlertCircle className="w-4 h-4 mr-2" />
                    {error}
                </div>
            )}

            {success && (
                <div className="flex items-center text-xs font-bold text-green-600 mt-4 bg-green-50 p-3 rounded-lg border border-green-100">
                    <CheckCircle className="w-4 h-4 mr-2" />
                    {success}
                </div>
            )}

            {file && (
                <button
                    onClick={handleUpload}
                    disabled={uploading}
                    className="mt-4 w-full flex items-center justify-center py-2.5 px-4 border border-transparent rounded-xl shadow-sm text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none transition-all disabled:opacity-50 active:scale-[0.98]"
                >
                    {uploading ? (
                        <>
                            <Loader2 className="animate-spin -ml-1 mr-2 h-4 w-4" />
                            Uploading...
                        </>
                    ) : (
                        'Store in Classroom'
                    )}
                </button>
            )}
        </div>
    );
};

export default FileUpload;
