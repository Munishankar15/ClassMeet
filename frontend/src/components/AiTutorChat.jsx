import React, { useState, useRef, useEffect } from 'react';
import api from '../services/api';
import { Send, X, Sparkles, Loader2, Bot, User, MessageSquare } from 'lucide-react';
import toast from 'react-hot-toast';

const AiTutorChat = ({ fileName, onClose }) => {
    const [messages, setMessages] = useState([
        {
            role: 'assistant',
            content: `Hello! I'm your AI Study Buddy. Ask me anything about **${fileName}**. You can ask for a summary, practice questions, or clarifications on any topic!`
        }
    ]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const messagesEndRef = useRef(null);

    const suggestions = [
        "Summarize key concepts",
        "Generate 3 practice questions",
        "Explain the main terms",
        "Explain like I'm 5"
    ];

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, loading]);

    const handleSend = async (textToSend) => {
        const messageText = textToSend || input;
        if (!messageText.trim()) return;

        if (!textToSend) {
            setInput('');
        }

        const newMessages = [...messages, { role: 'user', content: messageText }];
        setMessages(newMessages);
        setLoading(true);

        try {
            // Format history for the backend: list of { role: 'user' | 'assistant', content: '...' }
            const history = newMessages
                .slice(1, -1) // Exclude initial welcome and current message
                .map(m => ({ role: m.role, content: m.content }));

            const response = await api.post(`/materials/chat/${encodeURIComponent(fileName)}`, {
                message: messageText,
                history: history
            });

            setMessages(prev => [...prev, { role: 'assistant', content: response.data.response }]);
        } catch (err) {
            console.error("Chat failure", err);
            toast.error("Failed to get response from AI Tutor.");
            setMessages(prev => [...prev, { role: 'assistant', content: "Sorry, I encountered an error while processing your request. Please try again." }]);
        } finally {
            setLoading(false);
        }
    };

    const parseMarkdown = (text) => {
        if (!text) return '';
        // Escape HTML to prevent injection
        let escaped = text
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;");
        
        // Parse code blocks
        escaped = escaped.replace(/```([\s\S]*?)```/g, '<pre class="bg-gray-100 dark:bg-gray-800 p-3 rounded-xl font-mono text-xs overflow-x-auto my-2 text-gray-800 dark:text-gray-200">$1</pre>');
        
        // Parse inline code
        escaped = escaped.replace(/`([^`]+)`/g, '<code class="bg-gray-100 dark:bg-gray-800 px-1.5 py-0.5 rounded font-mono text-xs text-red-500">$1</code>');

        // Parse bold
        escaped = escaped.replace(/\*\*([\s\S]*?)\*\*/g, '<strong>$1</strong>');

        // Parse bullet points
        const lines = escaped.split('\n');
        const processedLines = lines.map(line => {
            const trimmed = line.trim();
            if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
                return `<li class="ml-4 list-disc my-1 text-gray-700 dark:text-gray-300">${trimmed.substring(2)}</li>`;
            }
            return line;
        });
        
        return processedLines.join('\n').replace(/\n/g, '<br/>');
    };

    return (
        <div className="fixed inset-y-0 right-0 z-50 w-full sm:w-[480px] bg-white dark:bg-gray-900 shadow-2xl border-l border-gray-100 dark:border-gray-800 flex flex-col animate-in slide-in-from-right duration-300">
            {/* Header */}
            <div className="px-6 py-5 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between bg-white dark:bg-gray-900">
                <div className="flex items-center space-x-3">
                    <div className="bg-primary-50 dark:bg-primary-900/20 p-2.5 rounded-xl">
                        <Bot className="w-6 h-6 text-primary-600 dark:text-primary-400" />
                    </div>
                    <div>
                        <h3 className="text-base font-black text-gray-900 dark:text-gray-50 flex items-center">
                            AI Study Buddy <Sparkles className="w-4 h-4 ml-1.5 text-primary-500 animate-pulse" />
                        </h3>
                        <p className="text-xs text-gray-400 dark:text-gray-500 font-bold truncate max-w-[280px]" title={fileName}>
                            {fileName}
                        </p>
                    </div>
                </div>
                <button
                    onClick={onClose}
                    className="p-2 text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-xl transition-all"
                >
                    <X className="w-5 h-5" />
                </button>
            </div>

            {/* Conversation Stream */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar bg-gray-50 dark:bg-gray-900/30">
                {messages.map((msg, index) => (
                    <div
                        key={index}
                        className={`flex items-start gap-3.5 ${
                            msg.role === 'user' ? 'flex-row-reverse' : ''
                        }`}
                    >
                        <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm border ${
                                msg.role === 'user'
                                    ? 'bg-primary-600 text-white border-primary-700'
                                    : 'bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400 border-gray-100 dark:border-gray-850'
                            }`}
                        >
                            {msg.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                        </div>

                        <div className={`flex flex-col max-w-[75%] ${msg.role === 'user' ? 'items-end' : ''}`}>
                            <div
                                className={`px-4.5 py-3 rounded-2xl text-sm leading-relaxed ${
                                    msg.role === 'user'
                                        ? 'bg-primary-600 text-white rounded-tr-none shadow-md shadow-primary-500/10'
                                        : 'bg-white dark:bg-gray-800 text-gray-850 dark:text-gray-100 border border-gray-100 dark:border-gray-800/80 rounded-tl-none shadow-sm'
                                }`}
                                dangerouslySetInnerHTML={{ __html: parseMarkdown(msg.content) }}
                            />
                        </div>
                    </div>
                ))}

                {loading && (
                    <div className="flex items-start gap-3.5">
                        <div className="w-9 h-9 rounded-xl bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400 border border-gray-100 dark:border-gray-850 flex items-center justify-center flex-shrink-0 shadow-sm animate-pulse">
                            <Bot className="w-4 h-4" />
                        </div>
                        <div className="bg-white dark:bg-gray-800 border border-gray-100 dark:border-gray-800/80 px-4.5 py-3 rounded-2xl rounded-tl-none shadow-sm flex items-center space-x-2">
                            <Loader2 className="w-4 h-4 text-primary-500 animate-spin" />
                            <span className="text-xs font-bold text-gray-400 dark:text-gray-500 animate-pulse uppercase tracking-wider">Buddy is thinking...</span>
                        </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* Suggestions & Input Area */}
            <div className="p-4 border-t border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 space-y-4">
                {/* Prompt templates */}
                {messages.length === 1 && !loading && (
                    <div className="space-y-2">
                        <p className="text-[10px] font-black text-gray-400 dark:text-gray-500 uppercase tracking-widest px-1">Quick prompts</p>
                        <div className="grid grid-cols-2 gap-2">
                            {suggestions.map((s, i) => (
                                <button
                                    key={i}
                                    onClick={() => handleSend(s)}
                                    className="p-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-gray-800 hover:bg-primary-50 dark:hover:bg-primary-950/20 hover:text-primary-600 dark:hover:text-primary-400 rounded-xl border border-gray-100 dark:border-gray-800 transition-all text-ellipsis overflow-hidden"
                                >
                                    {s}
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {/* Input Form */}
                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        handleSend();
                    }}
                    className="flex items-center space-x-2"
                >
                    <input
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        disabled={loading}
                        placeholder="Ask your Study Buddy..."
                        className="flex-1 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-4.5 py-3.5 text-sm font-bold text-gray-900 dark:text-gray-50 focus:outline-none focus:ring-2 focus:ring-primary-500 transition-all placeholder-gray-400 disabled:opacity-50"
                    />
                    <button
                        type="submit"
                        disabled={loading || !input.trim()}
                        className="bg-primary-600 hover:bg-primary-700 disabled:bg-gray-100 dark:disabled:bg-gray-800 text-white disabled:text-gray-400 p-3.5 rounded-xl transition-all shadow-md shadow-primary-500/10 active:scale-95 flex-shrink-0"
                    >
                        <Send className="w-5 h-5" />
                    </button>
                </form>
            </div>
        </div>
    );
};

export default AiTutorChat;
