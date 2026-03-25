

// import React, { useState, useEffect, useRef } from 'react';
// import { motion, AnimatePresence } from 'framer-motion';
// import axios from 'axios';
// import { toast } from 'sonner';
// import { useAuth } from '../context/AuthContext';
// import { useTheme } from 'next-themes';
// import ReactMarkdown from 'react-markdown';
// import FormattedMessage from '../components/ui/FormattedMessage';
// import {
//   FileText,
//   Send,
//   Plus,
//   Moon,
//   Sun,
//   LogOut,
//   Upload,
//   Download,
//   Brain,
//   Lightbulb,
//   Code,
//   Loader2,
//   Menu,
//   X,
//   Edit2,
//   Trash2,
//   MessageSquare,
//   Sparkles,
//   BookOpen,
//   Users,
//   Calendar,
//   Search,
//   FileDown,
//   Wand2,
//   GitCompare,
//   Check
// } from 'lucide-react';
// import { Button } from '../components/ui/button';
// import { Input } from '../components/ui/input';
// import { Label } from '../components/ui/label';
// import { ScrollArea } from '../components/ui/scroll-area';
// import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from '../components/ui/dialog';
// import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';

// const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

// const Dashboard = () => {
//   const { user, logout, token } = useAuth();
//   const { theme, setTheme } = useTheme();
//   const [sidebarOpen, setSidebarOpen] = useState(true);
//   const [chats, setChats] = useState([]);
//   const [currentChat, setCurrentChat] = useState(null);
//   const [messages, setMessages] = useState([]);
//   const [inputMessage, setInputMessage] = useState('');
//   const [agentType, setAgentType] = useState('research_qa');
//   const [loading, setLoading] = useState(false);
//   const [papers, setPapers] = useState([]);
//   const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
//   const [fetchDialogOpen, setFetchDialogOpen] = useState(false);
//   const [papersDialogOpen, setPapersDialogOpen] = useState(false);
//   const [fetchDomain, setFetchDomain] = useState('');
//   const [fetchCount, setFetchCount] = useState('10');
//   const [uploading, setUploading] = useState(false);
//   const [fetching, setFetching] = useState(false);
//   const [paperSearch, setPaperSearch] = useState('');
//   const [summarizingPaper, setSummarizingPaper] = useState(null);
//   const [paperSummaries, setPaperSummaries] = useState({});
//   const [compareMode, setCompareMode] = useState(false);
//   const [selectedPapers, setSelectedPapers] = useState([]);
//   const [comparing, setComparing] = useState(false);
//   const [comparisonResult, setComparisonResult] = useState(null);
//   const [selectedPapersForChat, setSelectedPapersForChat] = useState([]);
//   const [showPaperSelector, setShowPaperSelector] = useState(false);
//   const messagesEndRef = useRef(null);
//   const fileInputRef = useRef(null);

//   // Filtered papers based on search
//   const filteredPapers = papers.filter(paper => {
//     if (!paperSearch) return true;
//     const search = paperSearch.toLowerCase();
//     return (
//       paper.title.toLowerCase().includes(search) ||
//       paper.authors.some(author => author.toLowerCase().includes(search)) ||
//       (paper.abstract && paper.abstract.toLowerCase().includes(search))
//     );
//   });

//   useEffect(() => {
//     loadChats();
//     loadPapers();
//   }, []);

//   useEffect(() => {
//     if (currentChat) {
//       loadMessages(currentChat.id);
//     }
//   }, [currentChat]);

//   useEffect(() => {
//     scrollToBottom();
//   }, [messages]);

//   const scrollToBottom = () => {
//     messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
//   };

//   const axiosConfig = {
//     headers: { Authorization: `Bearer ${token}` }
//   };

//   const loadChats = async () => {
//     try {
//       const response = await axios.get(`${API}/chats`, axiosConfig);
//       setChats(response.data);
//       if (response.data.length > 0 && !currentChat) {
//         setCurrentChat(response.data[0]);
//       }
//     } catch (error) {
//       console.error('Error loading chats:', error);
//     }
//   };

//   const loadMessages = async (chatId) => {
//     try {
//       const response = await axios.get(`${API}/chats/${chatId}/messages`, axiosConfig);
//       setMessages(response.data);
//     } catch (error) {
//       console.error('Error loading messages:', error);
//     }
//   };

//   const loadPapers = async () => {
//     try {
//       const response = await axios.get(`${API}/papers`, axiosConfig);
//       setPapers(response.data);
//     } catch (error) {
//       console.error('Error loading papers:', error);
//     }
//   };

//   const createNewChat = async () => {
//     try {
//       const response = await axios.post(
//         `${API}/chats`,
//         { title: 'New Research Chat' },
//         axiosConfig
//       );
//       setChats([response.data, ...chats]);
//       setCurrentChat(response.data);
//       setMessages([]);
//       toast.success('New chat created');
//     } catch (error) {
//       toast.error('Failed to create chat');
//     }
//   };

//   const renameChat = async (chatId, newTitle) => {
//     try {
//       await axios.patch(`${API}/chats/${chatId}`, { title: newTitle }, axiosConfig);
//       setChats(chats.map(c => (c.id === chatId ? { ...c, title: newTitle } : c)));
//       if (currentChat?.id === chatId) {
//         setCurrentChat({ ...currentChat, title: newTitle });
//       }
//       toast.success('Chat renamed');
//     } catch (error) {
//       toast.error('Failed to rename chat');
//     }
//   };

//   const deleteChat = async (chatId) => {
//     try {
//       await axios.delete(`${API}/chats/${chatId}`, axiosConfig);
//       setChats(chats.filter(c => c.id !== chatId));
//       if (currentChat?.id === chatId) {
//         setCurrentChat(chats[0] || null);
//         setMessages([]);
//       }
//       toast.success('Chat deleted');
//     } catch (error) {
//       toast.error('Failed to delete chat');
//     }
//   };

//   const sendMessage = async (e) => {
//     e.preventDefault();
//     if (!inputMessage.trim() || !currentChat) return;

//     const userMessage = inputMessage;
//     setInputMessage('');
//     setLoading(true);

//     const tempUserMsg = {
//       id: Date.now().toString(),
//       role: 'user',
//       content: userMessage,
//       timestamp: new Date()
//     };
//     setMessages([...messages, tempUserMsg]);

//     try {
//       let messageContent = userMessage;
//       if (selectedPapersForChat.length > 0) {
//         const paperTitles = selectedPapersForChat
//           .map(id => papers.find(p => p.id === id)?.title)
//           .filter(Boolean)
//           .join(', ');
//         messageContent = `[Focusing on papers: ${paperTitles}]\n\n${userMessage}`;
//       }

//       const response = await axios.post(
//         `${API}/chat/message`,
//         {
//           chat_id: currentChat.id,
//           content: messageContent,
//           agent_type: agentType
//         },
//         axiosConfig
//       );

//       await loadMessages(currentChat.id);
//     } catch (error) {
//       toast.error('Failed to send message');
//       console.error(error);
//     } finally {
//       setLoading(false);
//     }
//   };

//   const togglePaperForChat = (paperId) => {
//     if (selectedPapersForChat.includes(paperId)) {
//       setSelectedPapersForChat(selectedPapersForChat.filter(id => id !== paperId));
//     } else {
//       setSelectedPapersForChat([...selectedPapersForChat, paperId]);
//     }
//   };

//   const handleUpload = async (e) => {
//     const file = e.target.files?.[0];
//     if (!file) return;

//     if (!file.name.endsWith('.pdf')) {
//       toast.error('Only PDF files are supported');
//       return;
//     }

//     setUploading(true);
//     const formData = new FormData();
//     formData.append('file', file);

//     try {
//       await axios.post(`${API}/papers/upload`, formData, {
//         headers: {
//           ...axiosConfig.headers,
//           'Content-Type': 'multipart/form-data'
//         }
//       });
//       toast.success('Paper uploaded successfully');
//       setUploadDialogOpen(false);
//       loadPapers();
//     } catch (error) {
//       toast.error(error.response?.data?.detail || 'Failed to upload paper');
//     } finally {
//       setUploading(false);
//     }
//   };

//   const handleFetchPapers = async () => {
//     setFetching(true);
//     try {
//       const payload = {
//         count: parseInt(fetchCount),
//         domain: fetchDomain || null
//       };
//       const response = await axios.post(`${API}/papers/fetch`, payload, axiosConfig);
//       toast.success(`Fetched ${response.data.count} papers`);
//       setFetchDialogOpen(false);
//       setFetchDomain('');
//       loadPapers();
//     } catch (error) {
//       toast.error(error.response?.data?.detail || 'Failed to fetch papers');
//     } finally {
//       setFetching(false);
//     }
//   };

//   const deletePaper = async (paperId) => {
//     if (!window.confirm('Are you sure you want to delete this paper?')) return;
    
//     try {
//       await axios.delete(`${API}/papers/${paperId}`, axiosConfig);
//       setPapers(papers.filter(p => p.id !== paperId));
//       toast.success('Paper deleted successfully');
//     } catch (error) {
//       toast.error('Failed to delete paper');
//     }
//   };

//   const exportChat = () => {
//     if (!currentChat || messages.length === 0) {
//       toast.error('No messages to export');
//       return;
//     }

//     const chatData = {
//       title: currentChat.title,
//       created_at: currentChat.created_at,
//       messages: messages.map(msg => ({
//         role: msg.role,
//         content: msg.content,
//         agent_type: msg.agent_type,
//         timestamp: msg.timestamp
//       }))
//     };

//     const blob = new Blob([JSON.stringify(chatData, null, 2)], { type: 'application/json' });
//     const url = URL.createObjectURL(blob);
//     const a = document.createElement('a');
//     a.href = url;
//     a.download = `${currentChat.title.replace(/[^a-z0-9]/gi, '_')}_${Date.now()}.json`;
//     document.body.appendChild(a);
//     a.click();
//     document.body.removeChild(a);
//     URL.revokeObjectURL(url);
    
//     toast.success('Chat exported successfully');
//   };

//   const summarizePaper = async (paperId) => {
//     setSummarizingPaper(paperId);
//     try {
//       const response = await axios.post(`${API}/papers/${paperId}/summarize`, {}, axiosConfig);
//       setPaperSummaries({ ...paperSummaries, [paperId]: response.data.summary });
//       toast.success('Paper summarized successfully');
//     } catch (error) {
//       toast.error(error.response?.data?.detail || 'Failed to summarize paper');
//     } finally {
//       setSummarizingPaper(null);
//     }
//   };

//   const togglePaperSelection = (paperId) => {
//     if (selectedPapers.includes(paperId)) {
//       setSelectedPapers(selectedPapers.filter(id => id !== paperId));
//     } else {
//       if (selectedPapers.length >= 2) {
//         toast.error('You can only compare 2 papers at a time');
//         return;
//       }
//       setSelectedPapers([...selectedPapers, paperId]);
//     }
//   };

//   const comparePapers = async () => {
//     if (selectedPapers.length !== 2) {
//       toast.error('Please select exactly 2 papers to compare');
//       return;
//     }

//     setComparing(true);
//     try {
//       const response = await axios.post(`${API}/papers/compare`, {
//         paper_ids: selectedPapers
//       }, axiosConfig);
//       setComparisonResult(response.data.comparison);
//       toast.success('Papers compared successfully');
//     } catch (error) {
//       toast.error(error.response?.data?.detail || 'Failed to compare papers');
//     } finally {
//       setComparing(false);
//     }
//   };

//   const resetComparison = () => {
//     setCompareMode(false);
//     setSelectedPapers([]);
//     setComparisonResult(null);
//   };

//   const agentConfig = {
//     research_qa: {
//       name: 'Research Q&A',
//       icon: Brain,
//       color: 'from-purple-500 to-pink-500',
//       description: 'Ask questions about your research papers'
//     },
//     idea_agent: {
//       name: 'Idea Generator',
//       icon: Lightbulb,
//       color: 'from-yellow-500 to-orange-500',
//       description: 'Discover research gaps and innovative ideas'
//     },
//     coding_agent: {
//       name: 'Code Assistant',
//       icon: Code,
//       color: 'from-green-500 to-teal-500',
//       description: 'Get implementation code for your ideas'
//     }
//   };

//   return (
//     <div className="h-screen flex bg-gradient-to-br from-slate-100 via-purple-50/30 to-slate-100 dark:from-slate-950 dark:via-purple-950/20 dark:to-slate-950 overflow-hidden relative">
//       <div className="gradient-overlay gradient-1" />
//       <div className="gradient-overlay gradient-2" />

//       {/* Sidebar */}
//       <AnimatePresence>
//         {sidebarOpen && (
//           <motion.aside
//             initial={{ x: -300 }}
//             animate={{ x: 0 }}
//             exit={{ x: -300 }}
//             className="w-80 glass border-r border-white/10 flex flex-col relative z-10"
//           >
//             <div className="p-4 border-b border-white/10">
//               <div className="flex items-center justify-between mb-4">
//                 <div className="flex items-center gap-2">
//                   <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-blue-500 rounded-lg flex items-center justify-center">
//                     <Sparkles className="w-4 h-4 text-white" />
//                   </div>
//                   <span className="font-bold text-lg dark:text-white">Research AI</span>
//                 </div>
//                 <Button
//                   variant="ghost"
//                   size="icon"
//                   onClick={() => setSidebarOpen(false)}
//                   className="hover:bg-white/10"
//                 >
//                   <X className="w-5 h-5 dark:text-white" />
//                 </Button>
//               </div>
//               <Button
//                 onClick={createNewChat}
//                 className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white"
//               >
//                 <Plus className="w-4 h-4 mr-2" />
//                 New Chat
//               </Button>
//             </div>

//             <ScrollArea className="flex-1 p-4">
//               <div className="space-y-2">
//                 {chats.map((chat) => (
//                   <motion.div
//                     key={chat.id}
//                     initial={{ opacity: 0, y: 10 }}
//                     animate={{ opacity: 1, y: 0 }}
//                     className={`group p-3 rounded-xl cursor-pointer transition-all ${
//                       currentChat?.id === chat.id
//                         ? 'bg-purple-500/20 border border-purple-500/30'
//                         : 'hover:bg-white/5 dark:hover:bg-white/5'
//                     }`}
//                     onClick={() => setCurrentChat(chat)}
//                   >
//                     <div className="flex items-start justify-between gap-2">
//                       <div className="flex items-start gap-2 flex-1 min-w-0">
//                         <MessageSquare className="w-4 h-4 mt-1 flex-shrink-0 dark:text-gray-400" />
//                         <span className="text-sm dark:text-gray-200 truncate">{chat.title}</span>
//                       </div>
//                       <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
//                         <Button
//                           variant="ghost"
//                           size="icon"
//                           className="h-6 w-6"
//                           onClick={(e) => {
//                             e.stopPropagation();
//                             const newTitle = prompt('Enter new title:', chat.title);
//                             if (newTitle) renameChat(chat.id, newTitle);
//                           }}
//                         >
//                           <Edit2 className="w-3 h-3" />
//                         </Button>
//                         <Button
//                           variant="ghost"
//                           size="icon"
//                           className="h-6 w-6 text-red-500 hover:text-red-600"
//                           onClick={(e) => {
//                             e.stopPropagation();
//                             if (window.confirm('Delete this chat?')) deleteChat(chat.id);
//                           }}
//                         >
//                           <Trash2 className="w-3 h-3" />
//                         </Button>
//                       </div>
//                     </div>
//                   </motion.div>
//                 ))}
//               </div>
//             </ScrollArea>

//             <div className="p-4 border-t border-white/10">
//               <div className="flex items-center justify-between">
//                 <div className="flex items-center gap-2">
//                   <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-blue-500 rounded-full flex items-center justify-center text-white text-sm font-medium">
//                     {user?.name?.charAt(0).toUpperCase()}
//                   </div>
//                   <div className="flex-1 min-w-0">
//                     <p className="text-sm font-medium dark:text-white truncate">{user?.name}</p>
//                     <p className="text-xs dark:text-gray-400 truncate">{user?.email}</p>
//                   </div>
//                 </div>
//                 <div className="flex items-center gap-1">
//                   <Button
//                     variant="ghost"
//                     size="icon"
//                     onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
//                   >
//                     {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
//                   </Button>
//                   <Button
//                     variant="ghost"
//                     size="icon"
//                     onClick={logout}
//                     className="text-red-500 hover:text-red-600"
//                   >
//                     <LogOut className="w-4 h-4" />
//                   </Button>
//                 </div>
//               </div>
//             </div>
//           </motion.aside>
//         )}
//       </AnimatePresence>

//       {/* Main Content */}
//       <div className="flex-1 flex flex-col relative z-10">
//         <header className="glass border-b border-white/10 p-4 flex items-center justify-between">
//           <div className="flex items-center gap-4">
//             {!sidebarOpen && (
//               <Button
//                 variant="ghost"
//                 size="icon"
//                 onClick={() => setSidebarOpen(true)}
//               >
//                 <Menu className="w-5 h-5" />
//               </Button>
//             )}
//             <h1 className="text-xl font-bold dark:text-white">
//               {currentChat ? currentChat.title : 'Select or create a chat'}
//             </h1>
//             {currentChat && messages.length > 0 && (
//               <Button
//                 variant="ghost"
//                 size="sm"
//                 onClick={exportChat}
//                 className="text-xs"
//                 title="Export chat history"
//               >
//                 <FileDown className="w-4 h-4 mr-1" />
//                 Export
//               </Button>
//             )}
//           </div>

//           <div className="flex items-center gap-2">
//             {/* Upload Dialog */}
//             <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
//               <DialogTrigger asChild>
//                 <Button
//                   variant="outline"
//                   className="border-purple-500/30 hover:bg-purple-500/10"
//                 >
//                   <Upload className="w-4 h-4 mr-2" />
//                   Upload Paper
//                 </Button>
//               </DialogTrigger>
//               <DialogContent className="sm:max-w-md">
//                 <DialogHeader>
//                   <DialogTitle>Upload Research Paper</DialogTitle>
//                   <DialogDescription>
//                     Select a PDF file to upload and process for AI analysis
//                   </DialogDescription>
//                 </DialogHeader>
//                 <div className="space-y-4 pt-4">
//                   <div>
//                     <Label>Select PDF file</Label>
//                     <Input
//                       ref={fileInputRef}
//                       type="file"
//                       accept=".pdf"
//                       onChange={handleUpload}
//                       className="mt-2"
//                     />
//                   </div>
//                   {uploading && (
//                     <div className="flex items-center justify-center py-4">
//                       <Loader2 className="w-6 h-6 animate-spin text-purple-500" />
//                       <span className="ml-2">Uploading and processing...</span>
//                     </div>
//                   )}
//                 </div>
//               </DialogContent>
//             </Dialog>

//             {/* Fetch Papers Dialog */}
//             <Dialog open={fetchDialogOpen} onOpenChange={setFetchDialogOpen}>
//               <DialogTrigger asChild>
//                 <Button
//                   variant="outline"
//                   className="border-blue-500/30 hover:bg-blue-500/10"
//                 >
//                   <Download className="w-4 h-4 mr-2" />
//                   Fetch Papers
//                 </Button>
//               </DialogTrigger>
//               <DialogContent className="sm:max-w-md">
//                 <DialogHeader>
//                   <DialogTitle>Fetch Papers from arXiv</DialogTitle>
//                   <DialogDescription>
//                     Fetch latest research papers from arXiv by domain or all recent papers
//                   </DialogDescription>
//                 </DialogHeader>
//                 <div className="space-y-4 pt-4">
//                   <div>
//                     <Label>Domain (optional)</Label>
//                     <Input
//                       value={fetchDomain}
//                       onChange={(e) => setFetchDomain(e.target.value)}
//                       placeholder="e.g., machine learning, computer vision"
//                       className="mt-2"
//                     />
//                     <p className="text-xs text-gray-500 mt-1">
//                       Leave empty to fetch latest papers from all domains
//                     </p>
//                   </div>
//                   <div>
//                     <Label>Number of papers</Label>
//                     <Select value={fetchCount} onValueChange={setFetchCount}>
//                       <SelectTrigger className="mt-2">
//                         <SelectValue />
//                       </SelectTrigger>
//                       <SelectContent>
//                         <SelectItem value="5">5 papers</SelectItem>
//                         <SelectItem value="10">10 papers</SelectItem>
//                         <SelectItem value="15">15 papers</SelectItem>
//                         <SelectItem value="20">20 papers</SelectItem>
//                       </SelectContent>
//                     </Select>
//                   </div>
//                   <Button
//                     onClick={handleFetchPapers}
//                     disabled={fetching}
//                     className="w-full bg-gradient-to-r from-blue-600 to-purple-600"
//                   >
//                     {fetching ? (
//                       <>
//                         <Loader2 className="w-4 h-4 mr-2 animate-spin" />
//                         Fetching...
//                       </>
//                     ) : (
//                       'Fetch Papers'
//                     )}
//                   </Button>
//                 </div>
//               </DialogContent>
//             </Dialog>

//             {/* View Papers Dialog */}
//             <Dialog open={papersDialogOpen} onOpenChange={setPapersDialogOpen}>
//               <DialogTrigger asChild>
//                 <Button
//                   variant="outline"
//                   className="border-green-500/30 hover:bg-green-500/10"
//                 >
//                   <BookOpen className="w-4 h-4 mr-2" />
//                   {papers.length} Papers
//                 </Button>
//               </DialogTrigger>
//               <DialogContent className="sm:max-w-4xl max-h-[85vh]">
//                 <DialogHeader>
//                   <DialogTitle>Your Research Papers ({papers.length})</DialogTitle>
//                   <DialogDescription>
//                     Papers uploaded or fetched from arXiv
//                   </DialogDescription>
//                 </DialogHeader>
                
//                 {/* Compare Mode Banner */}
//                 {compareMode && (
//                   <div className="p-3 rounded-lg bg-blue-500/10 border border-blue-500/30 flex items-center justify-between">
//                     <div className="flex items-center gap-2">
//                       <GitCompare className="w-4 h-4 text-blue-400" />
//                       <span className="text-sm text-blue-400">
//                         Compare Mode: Select 2 papers ({selectedPapers.length}/2)
//                       </span>
//                     </div>
//                     <div className="flex items-center gap-2">
//                       {selectedPapers.length === 2 && (
//                         <Button
//                           size="sm"
//                           onClick={comparePapers}
//                           disabled={comparing}
//                           className="bg-blue-600 hover:bg-blue-700"
//                         >
//                           {comparing ? (
//                             <><Loader2 className="w-3 h-3 mr-1 animate-spin" /> Comparing...</>
//                           ) : (
//                             'Compare Papers'
//                           )}
//                         </Button>
//                       )}
//                       <Button
//                         size="sm"
//                         variant="outline"
//                         onClick={resetComparison}
//                       >
//                         Cancel
//                       </Button>
//                     </div>
//                   </div>
//                 )}

//                 {/* Comparison Result */}
//                 {comparisonResult && (
//                   <div className="p-4 rounded-lg bg-gradient-to-r from-purple-500/10 to-blue-500/10 border border-purple-500/30">
//                     <div className="flex items-center justify-between mb-3">
//                       <div className="flex items-center gap-2">
//                         <Sparkles className="w-4 h-4 text-purple-400" />
//                         <span className="font-semibold text-purple-400">AI Comparison</span>
//                       </div>
//                       <Button
//                         size="sm"
//                         variant="ghost"
//                         onClick={() => setComparisonResult(null)}
//                       >
//                         <X className="w-4 h-4" />
//                       </Button>
//                     </div>
//                     <div className="text-sm dark:text-gray-200 whitespace-pre-line max-h-60 overflow-y-auto">
//                       {comparisonResult}
//                     </div>
//                   </div>
//                 )}
                
//                 {/* Action Buttons */}
//                 <div className="flex items-center gap-2">
//                   <div className="relative flex-1">
//                     <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
//                     <Input
//                       placeholder="Search papers by title or author..."
//                       value={paperSearch}
//                       onChange={(e) => setPaperSearch(e.target.value)}
//                       className="pl-10 bg-white/5 border-white/10"
//                     />
//                   </div>
//                   <Button
//                     variant="outline"
//                     size="sm"
//                     onClick={() => setCompareMode(!compareMode)}
//                     className={compareMode ? 'bg-blue-500/20 border-blue-500/50' : ''}
//                   >
//                     <GitCompare className="w-4 h-4 mr-1" />
//                     Compare
//                   </Button>
//                 </div>

//                 <ScrollArea className="h-[55vh] pr-4">
//                   <div className="space-y-3">
//                     {filteredPapers.map((paper) => (
//                       <motion.div
//                         key={paper.id}
//                         initial={{ opacity: 0, y: 10 }}
//                         animate={{ opacity: 1, y: 0 }}
//                         onClick={() => compareMode && togglePaperSelection(paper.id)}
//                         className={`group p-4 rounded-lg border transition-all ${
//                           compareMode 
//                             ? selectedPapers.includes(paper.id)
//                               ? 'border-blue-500 bg-blue-500/10 cursor-pointer'
//                               : 'border-white/10 bg-white/5 hover:bg-white/10 cursor-pointer'
//                             : 'border-white/10 bg-white/5 hover:bg-white/10'
//                         }`}
//                       >
//                         <div className="flex items-start justify-between gap-3">
//                           <div className="flex items-start gap-3 flex-1 min-w-0">
//                             {/* Selection Checkbox */}
//                             {compareMode && (
//                               <div className={`flex-shrink-0 w-5 h-5 rounded border-2 flex items-center justify-center mt-1 ${
//                                 selectedPapers.includes(paper.id)
//                                   ? 'bg-blue-500 border-blue-500'
//                                   : 'border-gray-400'
//                               }`}>
//                                 {selectedPapers.includes(paper.id) && (
//                                   <Check className="w-3 h-3 text-white" />
//                                 )}
//                               </div>
//                             )}
                            
//                             <div className="flex-1 min-w-0">
//                               <h3 className="font-semibold text-base dark:text-white mb-2 leading-tight">
//                                 {paper.title}
//                               </h3>
//                               {paper.authors && paper.authors.length > 0 && (
//                                 <div className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-400 mb-2">
//                                   <Users className="w-3 h-3 flex-shrink-0" />
//                                   <span className="truncate">
//                                     {paper.authors.slice(0, 3).join(', ')}
//                                     {paper.authors.length > 3 && ` +${paper.authors.length - 3} more`}
//                                   </span>
//                                 </div>
//                               )}
//                               {paper.arxiv_id && (
//                                 <a
//                                   href={`https://arxiv.org/abs/${paper.arxiv_id}`}
//                                   target="_blank"
//                                   rel="noopener noreferrer"
//                                   className="text-xs text-blue-500 hover:text-blue-400 mb-2 inline-block"
//                                   onClick={(e) => e.stopPropagation()}
//                                 >
//                                   arXiv: {paper.arxiv_id} ↗
//                                 </a>
//                               )}
//                               <p className="text-xs dark:text-gray-300 line-clamp-2 mt-2">
//                                 {paper.abstract}
//                               </p>
                              
//                               {/* Summary Section */}
//                               {paperSummaries[paper.id] && !compareMode && (
//                                 <div className="mt-3 p-3 rounded-lg bg-purple-500/10 border border-purple-500/20">
//                                   <div className="flex items-center gap-2 mb-2">
//                                     <Sparkles className="w-3 h-3 text-purple-400" />
//                                     <span className="text-xs font-semibold text-purple-400">AI Summary</span>
//                                   </div>
//                                   <div className="text-xs dark:text-gray-300 whitespace-pre-line">
//                                     {paperSummaries[paper.id]}
//                                   </div>
//                                 </div>
//                               )}
                              
//                               <div className="flex items-center gap-2 mt-2 text-xs text-gray-500">
//                                 <Calendar className="w-3 h-3" />
//                                 <span>
//                                   {new Date(paper.uploaded_at).toLocaleDateString()}
//                                 </span>
//                               </div>
//                             </div>
//                           </div>
                          
//                           {/* Action Buttons */}
//                           {!compareMode && (
//                             <div className="flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
//                               <Button
//                                 variant="ghost"
//                                 size="icon"
//                                 className="h-8 w-8 text-purple-500 hover:text-purple-600 hover:bg-purple-500/10"
//                                 onClick={(e) => {
//                                   e.stopPropagation();
//                                   summarizePaper(paper.id);
//                                 }}
//                                 disabled={summarizingPaper === paper.id}
//                                 title="Generate AI summary"
//                               >
//                                 {summarizingPaper === paper.id ? (
//                                   <Loader2 className="w-4 h-4 animate-spin" />
//                                 ) : (
//                                   <Wand2 className="w-4 h-4" />
//                                 )}
//                               </Button>
//                               <Button
//                                 variant="ghost"
//                                 size="icon"
//                                 className="h-8 w-8 text-red-500 hover:text-red-600 hover:bg-red-500/10"
//                                 onClick={(e) => {
//                                   e.stopPropagation();
//                                   deletePaper(paper.id);
//                                 }}
//                                 title="Delete paper"
//                               >
//                                 <Trash2 className="w-4 h-4" />
//                               </Button>
//                             </div>
//                           )}
//                         </div>
//                       </motion.div>
//                     ))}
//                     {filteredPapers.length === 0 && papers.length > 0 && (
//                       <div className="text-center py-8 text-gray-500">
//                         No papers found matching "{paperSearch}"
//                       </div>
//                     )}
//                     {papers.length === 0 && (
//                       <div className="text-center py-8 text-gray-500">
//                         No papers yet. Upload or fetch some papers to get started!
//                       </div>
//                     )}
//                   </div>
//                 </ScrollArea>
//               </DialogContent>
//             </Dialog>
//           </div>
//         </header>

//         {/* Messages Area */}
//         <ScrollArea className="flex-1 p-6">
//           {!currentChat ? (
//             <div className="h-full flex items-center justify-center">
//               <div className="text-center">
//                 <div className="w-20 h-20 bg-gradient-to-br from-purple-500 to-blue-500 rounded-3xl mx-auto mb-4 flex items-center justify-center">
//                   <Sparkles className="w-10 h-10 text-white" />
//                 </div>
//                 <h2 className="text-2xl font-bold dark:text-white mb-2">Welcome to Research AI</h2>
//                 <p className="dark:text-gray-400 mb-6">Upload papers, fetch from arXiv, and start chatting with AI agents</p>
//                 <Button onClick={createNewChat} className="bg-gradient-to-r from-purple-600 to-blue-600">
//                   <Plus className="w-4 h-4 mr-2" />
//                   Start New Chat
//                 </Button>
//               </div>
//             </div>
//           ) : (
//             <div className="max-w-4xl mx-auto space-y-6">
//               {messages.map((msg, idx) => (
//                 <motion.div
//                   key={msg.id}
//                   initial={{ opacity: 0, y: 10 }}
//                   animate={{ opacity: 1, y: 0 }}
//                   transition={{ delay: idx * 0.05 }}
//                   className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
//                 >
//                   <div
//                     className={`message-bubble ${
//                       msg.role === 'user'
//                         ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white'
//                         : 'glass dark:text-white'
//                     }`}
//                   >
//                     {msg.role === 'assistant' && msg.agent_type && (
//                       <div className="flex items-center gap-2 mb-2 text-xs opacity-70">
//                         {React.createElement(agentConfig[msg.agent_type]?.icon || Brain, {
//                           className: 'w-3 h-3'
//                         })}
//                         <span>{agentConfig[msg.agent_type]?.name || 'Agent'}</span>
//                       </div>
//                     )}
//                     <div className="prose prose-sm dark:prose-invert max-w-none">
//                       <ReactMarkdown>{msg.content}</ReactMarkdown>
//                     </div>
//                   </div>
//                 </motion.div>
//               ))}
//               {loading && (
//                 <motion.div
//                   initial={{ opacity: 0 }}
//                   animate={{ opacity: 1 }}
//                   className="flex justify-start"
//                 >
//                   <div className="glass message-bubble dark:text-white">
//                     <Loader2 className="w-5 h-5 animate-spin" />
//                   </div>
//                 </motion.div>
//               )}
//               <div ref={messagesEndRef} />
//             </div>
//           )}
//         </ScrollArea>

//         {/* Input Area */}
//         {currentChat && (
//           <div className="p-4 glass border-t border-white/10">
//             <div className="max-w-4xl mx-auto">
//               {/* Selected Papers for Chat */}
//               {selectedPapersForChat.length > 0 && (
//                 <div className="mb-3 p-2 rounded-lg bg-green-500/10 border border-green-500/30">
//                   <div className="flex items-center justify-between">
//                     <div className="flex items-center gap-2 flex-1">
//                       <BookOpen className="w-4 h-4 text-green-400" />
//                       <span className="text-xs text-green-400">
//                         Chatting with {selectedPapersForChat.length} selected paper{selectedPapersForChat.length > 1 ? 's' : ''}
//                       </span>
//                     </div>
//                     <Button
//                       size="sm"
//                       variant="ghost"
//                       className="h-6 text-xs"
//                       onClick={() => setSelectedPapersForChat([])}
//                     >
//                       Clear
//                     </Button>
//                   </div>
//                   <div className="mt-2 flex flex-wrap gap-1">
//                     {selectedPapersForChat.map(paperId => {
//                       const paper = papers.find(p => p.id === paperId);
//                       return paper ? (
//                         <span key={paperId} className="text-xs bg-green-500/20 px-2 py-1 rounded">
//                           {paper.title.slice(0, 40)}...
//                         </span>
//                       ) : null;
//                     })}
//                   </div>
//                 </div>
//               )}

//               {/* Agent Selector */}
//               <div className="flex gap-2 mb-4 flex-wrap">
//                 {Object.entries(agentConfig).map(([key, config]) => (
//                   <button
//                     key={key}
//                     onClick={() => setAgentType(key)}
//                     className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
//                       agentType === key
//                         ? `bg-gradient-to-r ${config.color} text-white shadow-lg`
//                         : 'glass hover:bg-white/10'
//                     }`}
//                   >
//                     {React.createElement(config.icon, { className: 'w-4 h-4 inline mr-2' })}
//                     {config.name}
//                   </button>
//                 ))}
                
//                 {/* Paper Selector Button */}
//                 <Dialog open={showPaperSelector} onOpenChange={setShowPaperSelector}>
//                   <DialogTrigger asChild>
//                     <button className="px-4 py-2 rounded-xl text-sm font-medium glass hover:bg-white/10 transition-all">
//                       <BookOpen className="w-4 h-4 inline mr-2" />
//                       Select Papers ({selectedPapersForChat.length})
//                     </button>
//                   </DialogTrigger>
//                   <DialogContent className="sm:max-w-2xl max-h-[70vh]">
//                     <DialogHeader>
//                       <DialogTitle>Select Papers to Focus On</DialogTitle>
//                       <DialogDescription>
//                         Choose specific papers for the AI to focus on in this conversation
//                       </DialogDescription>
//                     </DialogHeader>
//                     <ScrollArea className="h-[50vh] pr-4">
//                       <div className="space-y-2">
//                         {papers.map(paper => (
//                           <div
//                             key={paper.id}
//                             onClick={() => togglePaperForChat(paper.id)}
//                             className={`p-3 rounded-lg border cursor-pointer transition-all ${
//                               selectedPapersForChat.includes(paper.id)
//                                 ? 'border-green-500 bg-green-500/10'
//                                 : 'border-white/10 bg-white/5 hover:bg-white/10'
//                             }`}
//                           >
//                             <div className="flex items-start gap-3">
//                               <div className={`flex-shrink-0 w-5 h-5 rounded border-2 flex items-center justify-center mt-1 ${
//                                 selectedPapersForChat.includes(paper.id)
//                                   ? 'bg-green-500 border-green-500'
//                                   : 'border-gray-400'
//                               }`}>
//                                 {selectedPapersForChat.includes(paper.id) && (
//                                   <Check className="w-3 h-3 text-white" />
//                                 )}
//                               </div>
//                               <div className="flex-1">
//                                 <h4 className="text-sm font-semibold dark:text-white">
//                                   {paper.title}
//                                 </h4>
//                                 {paper.authors && paper.authors.length > 0 && (
//                                   <p className="text-xs text-gray-500 mt-1">
//                                     {paper.authors.slice(0, 2).join(', ')}
//                                   </p>
//                                 )}
//                               </div>
//                             </div>
//                           </div>
//                         ))}
//                       </div>
//                     </ScrollArea>
//                     <div className="flex justify-end gap-2 pt-4">
//                       <Button
//                         variant="outline"
//                         onClick={() => setSelectedPapersForChat([])}
//                       >
//                         Clear All
//                       </Button>
//                       <Button
//                         onClick={() => setShowPaperSelector(false)}
//                         className="bg-gradient-to-r from-green-600 to-blue-600"
//                       >
//                         Done ({selectedPapersForChat.length} selected)
//                       </Button>
//                     </div>
//                   </DialogContent>
//                 </Dialog>
//               </div>

//               <form onSubmit={sendMessage} className="flex gap-2">
//                 <Input
//                   value={inputMessage}
//                   onChange={(e) => setInputMessage(e.target.value)}
//                   placeholder={`Ask ${agentConfig[agentType]?.name}...`}
//                   disabled={loading}
//                   className="flex-1 bg-white/5 dark:bg-white/5 border-white/10 dark:text-white placeholder:text-gray-500"
//                 />
//                 <Button
//                   type="submit"
//                   disabled={loading || !inputMessage.trim()}
//                   className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 px-6"
//                 >
//                   {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
//                 </Button>
//               </form>
//             </div>
//           </div>
//         )}
//       </div>
//     </div>
//   );
// };

// export default Dashboard;

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import axios from "axios";
import { toast } from "sonner";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "next-themes";
import FormattedMessage from "../components/ui/FormattedMessage";
import CitationGraph from '../components/ui/CitationGraph';
import {
  FileText,
  Send,
  Plus,
  Moon,
  Sun,
  LogOut,
  Upload,
  Download,
  Brain,
  Lightbulb,
  Code,
  Loader2,
  Menu,
  X,
  Edit2,
  Trash2,
  MessageSquare,
  Sparkles,
  BookOpen,
  Users,
  Calendar,
  Search,
  FileDown,
  Wand2,
  GitCompare,
  Check,
} from "lucide-react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { ScrollArea } from "../components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from "../components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const Dashboard = () => {
  const { user, logout, token } = useAuth();
  const { theme, setTheme } = useTheme();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [chats, setChats] = useState([]);
  const [currentChat, setCurrentChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState("");
  const [agentType, setAgentType] = useState("research_qa");
  const [loading, setLoading] = useState(false);
  const [papers, setPapers] = useState([]);
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [fetchDialogOpen, setFetchDialogOpen] = useState(false);
  const [papersDialogOpen, setPapersDialogOpen] = useState(false);
  const [fetchDomain, setFetchDomain] = useState("");
  const [fetchCount, setFetchCount] = useState("10");
  const [uploading, setUploading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [extractingMetrics, setExtractingMetrics] = useState(null);
  const [benchmarkComparison, setBenchmarkComparison] = useState(null);
  const [comparingBenchmarks, setComparingBenchmarks] = useState(false);
  const [selectedBenchmarkPapers, setSelectedBenchmarkPapers] = useState([]);
  const [showBenchmarkDialog, setShowBenchmarkDialog] = useState(false);
  const [paperSearch, setPaperSearch] = useState("");
  const [summarizingPaper, setSummarizingPaper] = useState(null);
  const [paperSummaries, setPaperSummaries] = useState({});
  const [compareMode, setCompareMode] = useState(false);
  const [selectedPapers, setSelectedPapers] = useState([]);
  const [comparing, setComparing] = useState(false);
  const [comparisonResult, setComparisonResult] = useState(null);
  const [selectedPapersForChat, setSelectedPapersForChat] = useState([]);
  const [showPaperSelector, setShowPaperSelector] = useState(false);
  const [viewingMetrics, setViewingMetrics] = useState(null);
  const [metricsDialogOpen, setMetricsDialogOpen] = useState(false);
  const [chartData, setChartData] = useState(null);
  const [showLatexDialog, setShowLatexDialog] = useState(false);
  const [latexReview, setLatexReview] = useState(null);
  const [generatingLatex, setGeneratingLatex] = useState(false);
  const [selectedLatexPapers, setSelectedLatexPapers] = useState([]);
  const [reviewType, setReviewType] = useState("comprehensive");
  const [citationGraphData, setCitationGraphData] = useState(null);
  const [showCitationGraph, setShowCitationGraph] = useState(false);
  const [generatingGraph, setGeneratingGraph] = useState(false);
  const [showChartDialog, setShowChartDialog] = useState(false);
  const [generatingChart, setGeneratingChart] = useState(false);
  const [resultsDialogOpen, setResultsDialogOpen] = useState(false);
  const [modeChats, setModeChats] = useState({
    research_qa: { messages: [], loaded: false },
    idea_agent: { messages: [], loaded: false },
    coding_agent: { messages: [], loaded: false },
    benchmarking_agent: { messages: [], loaded: false }
  });
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  

  // Filtered papers based on search
  const filteredPapers = papers.filter((paper) => {
    if (!paperSearch) return true;
    const search = paperSearch.toLowerCase();
    return (
      paper.title.toLowerCase().includes(search) ||
      paper.authors.some((author) => author.toLowerCase().includes(search)) ||
      (paper.abstract && paper.abstract.toLowerCase().includes(search))
    );
  });

  useEffect(() => {
    loadChats();
    loadPapers();
  }, []);

  useEffect(() => {
  if (currentChat) {
    // Reset all mode states for new chat
    setModeChats({
      research_qa: { messages: [], loaded: false },
      idea_agent: { messages: [], loaded: false },
      coding_agent: { messages: [], loaded: false },
      benchmarking_agent: { messages: [], loaded: false }
    });
    
    // Load messages for current mode
    loadMessages(currentChat.id, agentType);
  }
}, [currentChat]);

// 🆕 ADD this new useEffect to handle mode switching
useEffect(() => {
  if (currentChat && !modeChats[agentType].loaded) {
    loadMessages(currentChat.id, agentType);
  } else if (currentChat) {
    setMessages(modeChats[agentType].messages);
  }
}, [agentType]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);





   // ✅ ADD THIS ENTIRE FUNCTION HERE (after all useState, before other functions)
  const switchAgentMode = async (newMode) => {
    // Save current mode's messages
    setModeChats(prev => ({
      ...prev,
      [agentType]: {
        ...prev[agentType],
        messages: messages
      }
    }));
    
    // Switch to new mode
    setAgentType(newMode);
    
    // Load messages for new mode
    if (currentChat) {
      if (!modeChats[newMode].loaded) {
        await loadMessages(currentChat.id, newMode);
      } else {
        setMessages(modeChats[newMode].messages);
      }
    }
    
    // Clear input
    setInputMessage('');
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const axiosConfig = {
    headers: { Authorization: `Bearer ${token}` },
  };

  const loadChats = async () => {
    try {
      const response = await axios.get(`${API}/chats`, axiosConfig);
      setChats(response.data);
      if (response.data.length > 0 && !currentChat) {
        setCurrentChat(response.data[0]);
      }
    } catch (error) {
      console.error("Error loading chats:", error);
    }
  };

 // REPLACE this function (around line 150-160)
const loadMessages = async (chatId, mode = agentType) => {
  try {
    // 🆕 Add mode parameter to API call
    const response = await axios.get(
      `${API}/chats/${chatId}/messages?mode=${mode}`, 
      axiosConfig
    );
    
    // 🆕 Update mode-specific messages
    setModeChats(prev => ({
      ...prev,
      [mode]: {
        messages: response.data,
        loaded: true
      }
    }));
    
    // Update messages state only if viewing current mode
    if (mode === agentType) {
      setMessages(response.data);
    }
  } catch (error) {
    console.error('Error loading messages:', error);
  }
};

  const loadPapers = async () => {
    try {
      const response = await axios.get(`${API}/papers`, axiosConfig);
      setPapers(response.data);
    } catch (error) {
      console.error("Error loading papers:", error);
    }
  };

  const createNewChat = async () => {
    try {
      const response = await axios.post(
        `${API}/chats`,
        { title: "New Research Chat" },
        axiosConfig
      );
      setChats([response.data, ...chats]);
      setCurrentChat(response.data);
      setMessages([]);
      toast.success("New chat created");
    } catch (error) {
      toast.error("Failed to create chat");
    }
  };

  const renameChat = async (chatId, newTitle) => {
    try {
      await axios.patch(
        `${API}/chats/${chatId}`,
        { title: newTitle },
        axiosConfig
      );
      setChats(
        chats.map((c) => (c.id === chatId ? { ...c, title: newTitle } : c))
      );
      if (currentChat?.id === chatId) {
        setCurrentChat({ ...currentChat, title: newTitle });
      }
      toast.success("Chat renamed");
    } catch (error) {
      toast.error("Failed to rename chat");
    }
  };

  const deleteChat = async (chatId) => {
    try {
      await axios.delete(`${API}/chats/${chatId}`, axiosConfig);
      setChats(chats.filter((c) => c.id !== chatId));
      if (currentChat?.id === chatId) {
        setCurrentChat(chats[0] || null);
        setMessages([]);
      }
      toast.success("Chat deleted");
    } catch (error) {
      toast.error("Failed to delete chat");
    }
  };

  const sendMessage = async (e) => {
  e.preventDefault();
  if (!inputMessage.trim() || !currentChat) return;

  const userMessage = inputMessage;
  setInputMessage("");
  setLoading(true);

  // Add user message
  const tempUserMsg = {
    id: Date.now().toString(),
    role: "user",
    content: userMessage,
    timestamp: new Date(),
    agent_type: agentType,
  };
  setMessages([...messages, tempUserMsg]);

  // Add single streaming message
  const tempAssistantId = `temp-${Date.now()}`;
  const tempAssistantMsg = {
    id: tempAssistantId,
    role: "assistant",
    content: "",
    agent_type: agentType,
    timestamp: new Date(),
    streaming: true,
  };
  
  setMessages(prev => [...prev, tempAssistantMsg]);

  try {
    let messageContent = userMessage;
    if (selectedPapersForChat.length > 0) {
      const paperTitles = selectedPapersForChat
        .map((id) => papers.find((p) => p.id === id)?.title)
        .filter(Boolean)
        .join(", ");
      messageContent = `[Focusing on papers: ${paperTitles}]\n\n${userMessage}`;
    }

    const response = await fetch(`${API}/chat/message-stream`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify({
        chat_id: currentChat.id,
        content: messageContent,
        agent_type: agentType,
      }),
    });

    if (!response.ok) {
      throw new Error('Streaming failed');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let accumulatedContent = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value);
      const lines = chunk.split('\n');

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          try {
            const data = JSON.parse(line.slice(6));
            
            if (data.type === 'content') {
              accumulatedContent += data.content;
              
              setMessages(prev => 
                prev.map(msg => 
                  msg.id === tempAssistantId 
                    ? { ...msg, content: accumulatedContent, streaming: true }
                    : msg
                )
              );
            } else if (data.type === 'done') {
              setMessages(prev => 
                prev.map(msg => 
                  msg.id === tempAssistantId 
                    ? { ...msg, streaming: false, id: data.message_id }
                    : msg
                )
              );
              
              // ✅ FIXED: Use prevModes instead of prev
              setModeChats(prevModes => ({
                ...prevModes,
                [agentType]: {
                  messages: [...prevModes[agentType].messages, tempUserMsg, { 
                    ...tempAssistantMsg, 
                    content: accumulatedContent,
                    streaming: false,
                    id: data.message_id 
                  }],
                  loaded: true
                }
              }));
              
            } else if (data.type === 'error') {
              toast.error(data.error);
              setMessages(prev => prev.filter(msg => msg.id !== tempAssistantId));
            }
          } catch (parseError) {
            console.error("Failed to parse SSE data:", parseError);
          }
        }
      }
    }

  } catch (error) {
    toast.error("Failed to send message");
    console.error(error);
    setMessages(prev => prev.filter(msg => msg.id !== tempAssistantId));
  } finally {
    setLoading(false);
  }
};

  const togglePaperForChat = (paperId) => {
    if (selectedPapersForChat.includes(paperId)) {
      setSelectedPapersForChat(
        selectedPapersForChat.filter((id) => id !== paperId)
      );
    } else {
      setSelectedPapersForChat([...selectedPapersForChat, paperId]);
    }
  };

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith(".pdf")) {
      toast.error("Only PDF files are supported");
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      await axios.post(`${API}/papers/upload`, formData, {
        headers: {
          ...axiosConfig.headers,
          "Content-Type": "multipart/form-data",
        },
      });
      toast.success("Paper uploaded successfully");
      setUploadDialogOpen(false);
      loadPapers();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to upload paper");
    } finally {
      setUploading(false);
    }
  };

  const handleFetchPapers = async () => {
    setFetching(true);
    try {
      const payload = {
        count: parseInt(fetchCount),
        domain: fetchDomain || null,
      };
      const response = await axios.post(
        `${API}/papers/fetch`,
        payload,
        axiosConfig
      );
      toast.success(`Fetched ${response.data.count} papers`);
      setFetchDialogOpen(false);
      setFetchDomain("");
      loadPapers();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to fetch papers");
    } finally {
      setFetching(false);
    }
  };

  const deletePaper = async (paperId) => {
    if (!window.confirm("Are you sure you want to delete this paper?")) return;

    try {
      await axios.delete(`${API}/papers/${paperId}`, axiosConfig);
      setPapers(papers.filter((p) => p.id !== paperId));
      toast.success("Paper deleted successfully");
    } catch (error) {
      toast.error("Failed to delete paper");
    }
  };

  const exportChat = () => {
    if (!currentChat || messages.length === 0) {
      toast.error("No messages to export");
      return;
    }

    const chatData = {
      title: currentChat.title,
      created_at: currentChat.created_at,
      messages: messages.map((msg) => ({
        role: msg.role,
        content: msg.content,
        agent_type: msg.agent_type,
        timestamp: msg.timestamp,
      })),
    };

    const blob = new Blob([JSON.stringify(chatData, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${currentChat.title.replace(
      /[^a-z0-9]/gi,
      "_"
    )}_${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    toast.success("Chat exported successfully");
  };

  const summarizePaper = async (paperId) => {
    setSummarizingPaper(paperId);
    try {
      const response = await axios.post(
        `${API}/papers/${paperId}/summarize`,
        {},
        axiosConfig
      );
      setPaperSummaries({
        ...paperSummaries,
        [paperId]: response.data.summary,
      });
      toast.success("Paper summarized successfully");
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to summarize paper");
    } finally {
      setSummarizingPaper(null);
    }
  };

  const togglePaperSelection = (paperId) => {
    if (selectedPapers.includes(paperId)) {
      setSelectedPapers(selectedPapers.filter((id) => id !== paperId));
    } else {
      if (selectedPapers.length >= 2) {
        toast.error("You can only compare 2 papers at a time");
        return;
      }
      setSelectedPapers([...selectedPapers, paperId]);
    }
  };

  const comparePapers = async () => {
    if (selectedPapers.length !== 2) {
      toast.error("Please select exactly 2 papers to compare");
      return;
    }

    setComparing(true);
    try {
      const response = await axios.post(
        `${API}/papers/compare`,
        {
          paper_ids: selectedPapers,
        },
        axiosConfig
      );
      setComparisonResult(response.data.comparison);
      toast.success("Papers compared successfully");
    } catch (error) {
      toast.error(error.response?.data?.detail || "Failed to compare papers");
    } finally {
      setComparing(false);
    }
  };

  const resetComparison = () => {
    setCompareMode(false);
    setSelectedPapers([]);
    setComparisonResult(null);
  };

  const extractMetrics = async (paperId) => {
  setExtractingMetrics(paperId);
  try {
    const response = await axios.post(
      `${API}/papers/${paperId}/extract-metrics`,
      {},
      axiosConfig
    );
    toast.success("Metrics extracted successfully");
    
    // Show metrics in a dialog or update state
    const paper = papers.find(p => p.id === paperId);
    if (paper) {
      toast.info(`Metrics extracted for: ${paper.title.slice(0, 50)}...`);
    }
    
    loadPapers(); // Reload to get updated metrics
  } catch (error) {
    toast.error(error.response?.data?.detail || "Failed to extract metrics");
  } finally {
    setExtractingMetrics(null);
  }
};

const compareBenchmarks = async () => {
  if (selectedBenchmarkPapers.length < 2) {
    toast.error("Please select at least 2 papers to compare benchmarks");
    return;
  }

  setComparingBenchmarks(true);
  
  try {
    const response = await axios.post(
      `${API}/papers/compare-benchmarks`,
      {
        paper_ids: selectedBenchmarkPapers,
        metric_focus: null,
      },
      axiosConfig
    );
    
    // Set data
    setBenchmarkComparison(response.data.comparison);
    
    // Close selection, open results
    setShowBenchmarkDialog(false);
    setResultsDialogOpen(true);
    
    toast.success("Benchmarks compared successfully");
    
  } catch (error) {
    console.error("Comparison error:", error);
    toast.error(
      error.response?.data?.detail || "Failed to compare benchmarks"
    );
    setBenchmarkComparison(null);
    setResultsDialogOpen(false);
  } finally {
    setComparingBenchmarks(false);
  }
};

const generateBenchmarkChart = async () => {
  if (selectedBenchmarkPapers.length < 2) {
    toast.error("Please select at least 2 papers to generate chart");
    return;
  }

  setGeneratingChart(true);
  try {
    const response = await axios.post(
      `${API}/papers/benchmark-chart-data`,
      {
        paper_ids: selectedBenchmarkPapers,
        metric_focus: null,
      },
      axiosConfig
    );
    setChartData(response.data);
    setShowChartDialog(true);
    toast.success("Chart generated successfully!");
  } catch (error) {
    toast.error(
      error.response?.data?.detail || "Failed to generate chart"
    );
  } finally {
    setGeneratingChart(false);
  }
};

const generateCitationGraph = async () => {
  setGeneratingGraph(true);
  try {
    const response = await axios.post(
      `${API}/papers/citation-graph`,
      {
        paper_ids: null, // null = all papers
      },
      axiosConfig
    );
    setCitationGraphData(response.data);
    setShowCitationGraph(true);
    toast.success("Citation graph generated!");
  } catch (error) {
    toast.error(
      error.response?.data?.detail || "Failed to generate citation graph"
    );
  } finally {
    setGeneratingGraph(false);
  }
};

const handleNodeClick = (node) => {
  toast.info(`Selected: ${node.title.slice(0, 50)}...`);
  // You can add more actions here, like opening paper details
};
const toggleBenchmarkSelection = (paperId) => {
  if (selectedBenchmarkPapers.includes(paperId)) {
    setSelectedBenchmarkPapers(
      selectedBenchmarkPapers.filter((id) => id !== paperId)
    );
  } else {
    setSelectedBenchmarkPapers([...selectedBenchmarkPapers, paperId]);
  }
};

const viewMetrics = (paper) => {
  setViewingMetrics(paper);
  setMetricsDialogOpen(true);
};

const resetBenchmarkComparison = () => {
  setSelectedBenchmarkPapers([]);
  setBenchmarkComparison(null);
  setShowBenchmarkDialog(false);
};

const generateLatexReview = async () => {
  if (selectedLatexPapers.length === 0) {
    toast.error("Please select at least one paper");
    return;
  }

  setGeneratingLatex(true);
  try {
    const response = await axios.post(
      `${API}/papers/generate-latex-review`,
      {
        paper_ids: selectedLatexPapers,
        review_type: reviewType,
        include_sections: ["introduction", "related_work", "methodology", "conclusion"]
      },
      axiosConfig
    );
    setLatexReview(response.data);
    toast.success("LaTeX review generated!");
  } catch (error) {
    toast.error(error.response?.data?.detail || "Failed to generate LaTeX review");
  } finally {
    setGeneratingLatex(false);
  }
};

const toggleLatexPaperSelection = (paperId) => {
  if (selectedLatexPapers.includes(paperId)) {
    setSelectedLatexPapers(selectedLatexPapers.filter(id => id !== paperId));
  } else {
    setSelectedLatexPapers([...selectedLatexPapers, paperId]);
  }
};

const copyLatexToClipboard = () => {
  if (latexReview) {
    const fullLatex = latexReview.latex_code + "\n\n% Bibliography\n" + latexReview.bibliography;
    navigator.clipboard.writeText(fullLatex);
    toast.success("LaTeX code copied to clipboard!");
  }
};

const downloadLatexFile = () => {
  if (latexReview) {
    const fullLatex = latexReview.latex_code + "\n\n% Bibliography\n" + latexReview.bibliography;
    const blob = new Blob([fullLatex], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `literature_review_${Date.now()}.tex`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success("LaTeX file downloaded!");
  }
};

  const agentConfig = {
  research_qa: {
    name: "Research Q&A",
    icon: Brain,
    color: "from-purple-500 to-pink-500",
    description: "Ask questions about your research papers",
    placeholder: "Ask anything about your research papers..." // 🆕 ADD
  },
  idea_agent: {
    name: "Idea Generator",
    icon: Lightbulb,
    color: "from-yellow-500 to-orange-500",
    description: "Discover research gaps and innovative ideas",
    placeholder: "What kind of research ideas are you looking for?" // 🆕 ADD
  },
  coding_agent: {
    name: "Code Assistant",
    icon: Code,
    color: "from-green-500 to-teal-500",
    description: "Get implementation code for your ideas",
    placeholder: "Describe the code or implementation you need..." // 🆕 ADD
  },
  benchmarking_agent: {
    name: "Benchmarking",
    icon: GitCompare,
    color: "from-blue-500 to-cyan-500",
    description: "Extract metrics and compare benchmark results",
    placeholder: "Ask about metrics, performance, or comparisons..." // 🆕 ADD
  }
};

  return (
    <div className="h-screen flex bg-gradient-to-br from-slate-100 via-purple-50/30 to-slate-100 dark:from-slate-950 dark:via-purple-950/20 dark:to-slate-950 overflow-hidden relative">
      <div className="gradient-overlay gradient-1" />
      <div className="gradient-overlay gradient-2" />

      {/* Sidebar - FIXED: Now shows CHAT LIST */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.aside
            initial={{ x: -300 }}
            animate={{ x: 0 }}
            exit={{ x: -300 }}
            className="w-80 glass border-r border-white/10 flex flex-col relative z-10"
          >
            <div className="p-4 border-b border-white/10">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-blue-500 rounded-lg flex items-center justify-center">
                    <Sparkles className="w-4 h-4 text-white" />
                  </div>
                  <span className="font-bold text-lg dark:text-white">
                    Research AI
                  </span>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setSidebarOpen(false)}
                  className="hover:bg-white/10"
                >
                  <X className="w-5 h-5 dark:text-white" />
                </Button>
              </div>
              <Button
                onClick={createNewChat}
                className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white"
              >
                <Plus className="w-4 h-4 mr-2" />
                New Chat
              </Button>
            </div>

            {/* FIXED: Chat List in Sidebar */}
            <ScrollArea className="flex-1 p-4">
              <div className="space-y-2">
                {chats.map((chat) => (
                  <motion.div
                    key={chat.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`group p-3 rounded-xl cursor-pointer transition-all ${
                      currentChat?.id === chat.id
                        ? "bg-purple-500/20 border border-purple-500/30"
                        : "hover:bg-white/5 dark:hover:bg-white/5"
                    }`}
                    onClick={() => setCurrentChat(chat)}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2 flex-1 min-w-0">
                        <MessageSquare className="w-4 h-4 mt-1 flex-shrink-0 dark:text-gray-400" />
                        <span className="text-sm dark:text-gray-200 truncate">
                          {chat.title}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6"
                          onClick={(e) => {
                            e.stopPropagation();
                            const newTitle = prompt("Enter new title:", chat.title);
                            if (newTitle) renameChat(chat.id, newTitle);
                          }}
                        >
                          <Edit2 className="w-3 h-3" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6 text-red-500 hover:text-red-600"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (window.confirm("Delete this chat?")) deleteChat(chat.id);
                          }}
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </ScrollArea>

            <div className="p-4 border-t border-white/10">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-blue-500 rounded-full flex items-center justify-center text-white text-sm font-medium">
                    {user?.name?.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium dark:text-white truncate">
                      {user?.name}
                    </p>
                    <p className="text-xs dark:text-gray-400 truncate">
                      {user?.email}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() =>
                      setTheme(theme === "dark" ? "light" : "dark")
                    }
                  >
                    {theme === "dark" ? (
                      <Sun className="w-4 h-4" />
                    ) : (
                      <Moon className="w-4 h-4" />
                    )}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={logout}
                    className="text-red-500 hover:text-red-600"
                  >
                    <LogOut className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex-1 flex flex-col relative z-10">
        <header className="glass border-b border-white/10 p-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            {!sidebarOpen && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setSidebarOpen(true)}
              >
                <Menu className="w-5 h-5" />
              </Button>
            )}
            <h1 className="text-xl font-bold dark:text-white">
              {currentChat ? currentChat.title : "Select or create a chat"}
            </h1>
            {currentChat && messages.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={exportChat}
                className="text-xs"
                title="Export chat history"
              >
                <FileDown className="w-4 h-4 mr-1" />
                Export
              </Button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Upload Dialog */}
            <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
              <DialogTrigger asChild>
                <Button
                  variant="outline"
                  className="border-purple-500/30 hover:bg-purple-500/10"
                >
                  <Upload className="w-4 h-4 mr-2" />
                  Upload Paper
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>Upload Research Paper</DialogTitle>
                  <DialogDescription>
                    Select a PDF file to upload and process for AI analysis
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 pt-4">
                  <div>
                    <Label>Select PDF file</Label>
                    <Input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf"
                      onChange={handleUpload}
                      className="mt-2"
                    />
                  </div>
                  {uploading && (
                    <div className="flex items-center justify-center py-4">
                      <Loader2 className="w-6 h-6 animate-spin text-purple-500" />
                      <span className="ml-2">Uploading and processing...</span>
                    </div>
                  )}
                </div>
              </DialogContent>
            </Dialog>

            {/* Fetch Papers Dialog */}
            <Dialog open={fetchDialogOpen} onOpenChange={setFetchDialogOpen}>
              <DialogTrigger asChild>
                <Button
                  variant="outline"
                  className="border-blue-500/30 hover:bg-blue-500/10"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Fetch Papers
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>Fetch Papers from arXiv</DialogTitle>
                  <DialogDescription>
                    Fetch latest research papers from arXiv by domain or all
                    recent papers
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 pt-4">
                  <div>
                    <Label>Domain (optional)</Label>
                    <Input
                      value={fetchDomain}
                      onChange={(e) => setFetchDomain(e.target.value)}
                      placeholder="e.g., machine learning, computer vision"
                      className="mt-2"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Leave empty to fetch latest papers from all domains
                    </p>
                  </div>
                  <div>
                    <Label>Number of papers</Label>
                    <Select value={fetchCount} onValueChange={setFetchCount}>
                      <SelectTrigger className="mt-2">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="5">5 papers</SelectItem>
                        <SelectItem value="10">10 papers</SelectItem>
                        <SelectItem value="15">15 papers</SelectItem>
                        <SelectItem value="20">20 papers</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <Button
                    onClick={handleFetchPapers}
                    disabled={fetching}
                    className="w-full bg-gradient-to-r from-blue-600 to-purple-600"
                  >
                    {fetching ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Fetching...
                      </>
                    ) : (
                      "Fetch Papers"
                    )}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>

{/* View Papers Dialog */}
<Dialog open={papersDialogOpen} onOpenChange={setPapersDialogOpen}>
  <DialogTrigger asChild>
    <Button
      variant="outline"
      className="border-green-500/30 hover:bg-green-500/10"
    >
      <BookOpen className="w-4 h-4 mr-2" />
      {papers.length} Papers
    </Button>
  </DialogTrigger>
  <DialogContent className="sm:max-w-4xl max-h-[85vh]">
    <DialogHeader>
      <DialogTitle>
        Your Research Papers ({papers.length})
      </DialogTitle>
      <DialogDescription>
        Papers uploaded or fetched from arXiv
      </DialogDescription>
    </DialogHeader>

    {/* Compare Mode Banner */}
    {compareMode && (
      <div className="p-3 rounded-lg bg-blue-500/10 border border-blue-500/30 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <GitCompare className="w-4 h-4 text-blue-400" />
          <span className="text-sm text-blue-400">
            Compare Mode: Select 2 papers ({selectedPapers.length}/2)
          </span>
        </div>
        <div className="flex items-center gap-2">
          {selectedPapers.length === 2 && (
            <Button
              size="sm"
              onClick={comparePapers}
              disabled={comparing}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {comparing ? (
                <>
                  <Loader2 className="w-3 h-3 mr-1 animate-spin" />{" "}
                  Comparing...
                </>
              ) : (
                "Compare Papers"
              )}
            </Button>
          )}
          <Button
            size="sm"
            variant="outline"
            onClick={resetComparison}
          >
            Cancel
          </Button>
        </div>
      </div>
    )}

    {/* Comparison Result */}
    {comparisonResult && (
      <div className="p-4 rounded-lg bg-gradient-to-r from-purple-500/10 to-blue-500/10 border border-purple-500/30">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-purple-400" />
            <span className="font-semibold text-purple-400">
              AI Comparison
            </span>
          </div>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setComparisonResult(null)}
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
        <div className="text-sm dark:text-gray-200 whitespace-pre-line max-h-60 overflow-y-auto">
          {comparisonResult}
        </div>
      </div>
    )}

    {/* Action Buttons */}
    <div className="flex items-center gap-2">
      <div className="relative flex-1">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
        <Input
          placeholder="Search papers by title or author..."
          value={paperSearch}
          onChange={(e) => setPaperSearch(e.target.value)}
          className="pl-10 bg-white/5 border-white/10"
        />
      </div>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setCompareMode(!compareMode)}
        className={
          compareMode ? "bg-blue-500/20 border-blue-500/50" : ""
        }
      >
        <GitCompare className="w-4 h-4 mr-1" />
        Compare
      </Button>
    </div>

    <ScrollArea className="h-[55vh] pr-4">
      <div className="space-y-3">
        {filteredPapers.map((paper) => (
          <motion.div
            key={paper.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            onClick={() =>
              compareMode && togglePaperSelection(paper.id)
            }
            className={`group p-4 rounded-lg border transition-all ${
              compareMode
                ? selectedPapers.includes(paper.id)
                  ? "border-blue-500 bg-blue-500/10 cursor-pointer"
                  : "border-white/10 bg-white/5 hover:bg-white/10 cursor-pointer"
                : "border-white/10 bg-white/5 hover:bg-white/10"
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 flex-1 min-w-0">
                {compareMode && (
                  <div
                    className={`flex-shrink-0 w-5 h-5 rounded border-2 flex items-center justify-center mt-1 ${
                      selectedPapers.includes(paper.id)
                        ? "bg-blue-500 border-blue-500"
                        : "border-gray-400"
                    }`}
                  >
                    {selectedPapers.includes(paper.id) && (
                      <Check className="w-3 h-3 text-white" />
                    )}
                  </div>
                )}

                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-base dark:text-white mb-2 leading-tight">
                    {paper.title}
                  </h3>
                  {paper.authors && paper.authors.length > 0 && (
                    <div className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-400 mb-2">
                      <Users className="w-3 h-3 flex-shrink-0" />
                      <span className="truncate">
                        {paper.authors.slice(0, 3).join(", ")}
                        {paper.authors.length > 3 &&
                          ` +${paper.authors.length - 3} more`}
                      </span>
                    </div>
                  )}
                  {paper.arxiv_id && (
                    <a
                      href={`https://arxiv.org/abs/${paper.arxiv_id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-blue-500 hover:text-blue-400 mb-2 inline-block"
                      onClick={(e) => e.stopPropagation()}
                    >
                      arXiv: {paper.arxiv_id} ↗
                    </a>
                  )}
                  <p className="text-xs dark:text-gray-300 line-clamp-2 mt-2">
                    {paper.abstract}
                  </p>

                  {/* 🆕 Show if metrics are extracted */}
                  {paper.extracted_metrics && !compareMode && (
                    <div className="mt-2 inline-flex items-center gap-1 px-2 py-1 rounded-md bg-blue-500/10 border border-blue-500/30">
                      <GitCompare className="w-3 h-3 text-blue-400" />
                      <span className="text-xs text-blue-400 font-medium">
                        Metrics Extracted
                      </span>
                    </div>
                  )}

                  {paperSummaries[paper.id] && !compareMode && (
                    <div className="mt-3 p-3 rounded-lg bg-purple-500/10 border border-purple-500/20">
                      <div className="flex items-center gap-2 mb-2">
                        <Sparkles className="w-3 h-3 text-purple-400" />
                        <span className="text-xs font-semibold text-purple-400">
                          AI Summary
                        </span>
                      </div>
                      <div className="text-xs dark:text-gray-300 whitespace-pre-line">
                        {paperSummaries[paper.id]}
                      </div>
                    </div>
                  )}

                  <div className="flex items-center gap-2 mt-2 text-xs text-gray-500">
                    <Calendar className="w-3 h-3" />
                    <span>
                      {new Date(
                        paper.uploaded_at
                      ).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </div>

              {/* 🆕 UPDATED ACTION BUTTONS WITH BENCHMARK BUTTON */}
              {!compareMode && (
                <div className="flex flex-col gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  {/* 🆕 VIEW METRICS BUTTON (only show if metrics exist) */}
    {paper.extracted_metrics && (
      <Button
        variant="ghost"
        size="icon"
        className="h-8 w-8 text-cyan-500 hover:text-cyan-600 hover:bg-cyan-500/10"
        onClick={(e) => {
          e.stopPropagation();
          viewMetrics(paper);
        }}
        title="View extracted metrics"
      >
        <FileText className="w-4 h-4" />
      </Button>
    )}
                  {/* 🆕 BENCHMARK BUTTON (NEW!) */}
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-blue-500 hover:text-blue-600 hover:bg-blue-500/10"
                    onClick={(e) => {
                      e.stopPropagation();
                      extractMetrics(paper.id);
                    }}
                    disabled={extractingMetrics === paper.id}
                    title="Extract benchmark metrics"
                  >
                    {extractingMetrics === paper.id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <GitCompare className="w-4 h-4" />
                    )}
                  </Button>

                  {/* Citation Graph Button */}
{papers.length >= 2 && (
  <Button
    variant="outline"
    className="border-pink-500/30 hover:bg-pink-500/10"
    onClick={generateCitationGraph}
    disabled={generatingGraph}
  >
    {generatingGraph ? (
      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
    ) : (
      <Sparkles className="w-4 h-4 mr-2" />
    )}
    Citation Graph
  </Button>
)}

{/* LaTeX Generator Button */}
{papers.length >= 1 && (
  <Button
    variant="outline"
    className="border-orange-500/30 hover:bg-orange-500/10"
    onClick={() => setShowLatexDialog(true)}
  >
    <FileText className="w-4 h-4 mr-2" />
    LaTeX Review
  </Button>
)}
                  
                  {/* EXISTING SUMMARIZE BUTTON */}
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-purple-500 hover:text-purple-600 hover:bg-purple-500/10"
                    onClick={(e) => {
                      e.stopPropagation();
                      summarizePaper(paper.id);
                    }}
                    disabled={summarizingPaper === paper.id}
                    title="Generate AI summary"
                  >
                    {summarizingPaper === paper.id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Wand2 className="w-4 h-4" />
                    )}
                  </Button>
                  
                  {/* EXISTING DELETE BUTTON */}
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-red-500 hover:text-red-600 hover:bg-red-500/10"
                    onClick={(e) => {
                      e.stopPropagation();
                      deletePaper(paper.id);
                    }}
                    title="Delete paper"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              )}
            </div>
          </motion.div>
        ))}
        {filteredPapers.length === 0 && papers.length > 0 && (
          <div className="text-center py-8 text-gray-500">
            No papers found matching "{paperSearch}"
          </div>
        )}
        {papers.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            No papers yet. Upload or fetch some papers to get
            started!
          </div>
        )}
      </div>
    </ScrollArea>
  </DialogContent>
</Dialog>
          </div>
        </header>

{/* 🆕 Benchmark Comparison Dialog */}
<Dialog open={showBenchmarkDialog} onOpenChange={setShowBenchmarkDialog}>
  <DialogTrigger asChild>
    
  </DialogTrigger>
  <DialogContent className="sm:max-w-4xl max-h-[80vh]">
    <DialogHeader>
      <DialogTitle>Benchmark Comparison</DialogTitle>
      <DialogDescription>
        Select papers to compare their benchmark results and metrics
      </DialogDescription>
    </DialogHeader>

    {/* Selection Area */}
    <ScrollArea className="pr-4" style={{ maxHeight: "40vh" }}>
      <div className="space-y-2">
        {papers.map((paper) => (
          <div
            key={paper.id}
            onClick={() => toggleBenchmarkSelection(paper.id)}
            className={`p-3 rounded-lg border cursor-pointer transition-all ${
              selectedBenchmarkPapers.includes(paper.id)
                ? "border-blue-500 bg-blue-500/10"
                : "border-white/10 bg-white/5 hover:bg-white/10"
            }`}
          >
            <div className="flex items-start gap-3">
              <div
                className={`flex-shrink-0 w-5 h-5 rounded border-2 flex items-center justify-center mt-1 ${
                  selectedBenchmarkPapers.includes(paper.id)
                    ? "bg-blue-500 border-blue-500"
                    : "border-gray-400"
                }`}
              >
                {selectedBenchmarkPapers.includes(paper.id) && (
                  <Check className="w-3 h-3 text-white" />
                )}
              </div>
              <div className="flex-1">
                <h4 className="text-sm font-semibold dark:text-white">
                  {paper.title}
                </h4>
                {paper.extracted_metrics && (
                  <span className="text-xs text-green-400 mt-1 inline-block">
                    ✓ Metrics extracted
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </ScrollArea>




    {/* Comparison Result
    {benchmarkComparison && (
      <div className="mt-4 p-4 rounded-lg bg-gradient-to-r from-blue-500/10 to-cyan-500/10 border border-blue-500/30 max-h-[30vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <GitCompare className="w-4 h-4 text-blue-400" />
            <span className="font-semibold text-blue-400">
              Benchmark Comparison Results
            </span>
          </div>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setBenchmarkComparison(null)}
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
        <ScrollArea className="pr-4" style={{ maxHeight: "25vh" }}>
  <div className="text-sm dark:text-gray-200 whitespace-pre-line">
    <FormattedMessage 
      message={{ content: benchmarkComparison }} 
    />
  </div>
</ScrollArea>
      </div>
    )} */}

    {/* Action Buttons */}
<div className="flex justify-end gap-2 pt-4">
  <Button variant="outline" onClick={resetBenchmarkComparison}>
    Clear Selection
  </Button>
  <Button
    onClick={generateBenchmarkChart}
    disabled={generatingChart || selectedBenchmarkPapers.length < 2}
    className="bg-gradient-to-r from-purple-600 to-pink-600"
  >
    {generatingChart ? (
      <>
        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
        Generating...
      </>
    ) : (
      <>
        <Sparkles className="w-4 h-4 mr-2" />
        Generate Chart
      </>
    )}
  </Button>
  <Button
    onClick={compareBenchmarks}
    disabled={comparingBenchmarks || selectedBenchmarkPapers.length < 2}
    className="bg-gradient-to-r from-blue-600 to-cyan-600"
  >
    {comparingBenchmarks ? (
      <>
        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
        Comparing...
      </>
    ) : (
      <>
        <GitCompare className="w-4 h-4 mr-2" />
        Compare ({selectedBenchmarkPapers.length} selected)
      </>
    )}
  </Button>
</div>
  </DialogContent>
</Dialog>

 <Dialog open={resultsDialogOpen} onOpenChange={setResultsDialogOpen}>
  <DialogContent className="sm:max-w-6xl max-h-[90vh]">
    <DialogHeader>
      <DialogTitle className="flex items-center gap-2">
        <Sparkles className="w-5 h-5 text-purple-500" />
        Benchmark Comparison Results
      </DialogTitle>
      <DialogDescription>
        Detailed analysis and comparison of benchmark metrics
      </DialogDescription>
    </DialogHeader>

    {benchmarkComparison ? (
      <div className="space-y-4">
        {/* Results Content */}
        <ScrollArea className="h-[65vh] pr-4">
          <div className="p-6 rounded-lg bg-gradient-to-r from-blue-500/10 to-cyan-500/10 border border-blue-500/30">
            <div className="prose prose-sm dark:prose-invert max-w-none">
              <FormattedMessage 
                message={{ content: benchmarkComparison }} 
              />
            </div>
          </div>
        </ScrollArea>
        {/* ... rest of your dialog content ... */}
      </div>
    ) : (
      <div className="text-center py-12">
        <Loader2 className="w-12 h-12 animate-spin mx-auto text-blue-500 mb-4" />
        <p className="text-gray-400">Loading comparison results...</p>
      </div>
    )}
  </DialogContent>
</Dialog>

{/* 🆕 View Metrics Dialog - STANDALONE */}
<Dialog open={metricsDialogOpen} onOpenChange={setMetricsDialogOpen}>
  <DialogContent className="sm:max-w-4xl max-h-[85vh]">
    <DialogHeader>
      <DialogTitle className="flex items-center gap-2">
        <GitCompare className="w-5 h-5 text-blue-500" />
        Extracted Metrics
      </DialogTitle>
      <DialogDescription>
        {viewingMetrics?.title}
      </DialogDescription>
    </DialogHeader>

    <ScrollArea className="h-[65vh] pr-4">
      {viewingMetrics?.extracted_metrics ? (
        <div className="space-y-4">
          {/* Metadata */}
          <div className="p-4 rounded-lg bg-gradient-to-r from-blue-500/10 to-cyan-500/10 border border-blue-500/30">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <span className="text-gray-400">Paper:</span>
                <p className="font-semibold dark:text-white mt-1">
                  {viewingMetrics.title}
                </p>
              </div>
              <div>
                <span className="text-gray-400">Authors:</span>
                <p className="dark:text-white mt-1">
                  {viewingMetrics.authors?.slice(0, 3).join(", ")}
                  {viewingMetrics.authors?.length > 3 && ` +${viewingMetrics.authors.length - 3} more`}
                </p>
              </div>
              {viewingMetrics.arxiv_id && (
                <div>
                  <span className="text-gray-400">arXiv ID:</span>
                  <p className="dark:text-white mt-1">
                    <a
                      href={`https://arxiv.org/abs/${viewingMetrics.arxiv_id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-500 hover:text-blue-400"
                    >
                      {viewingMetrics.arxiv_id} ↗
                    </a>
                  </p>
                </div>
              )}
              <div>
                <span className="text-gray-400">Extracted:</span>
                <p className="dark:text-white mt-1">
                  {viewingMetrics.metrics_extracted_at 
                    ? new Date(viewingMetrics.metrics_extracted_at).toLocaleString()
                    : "Recently"}
                </p>
              </div>
            </div>
          </div>

          {/* Metrics Content */}
          <div className="p-6 rounded-lg bg-white/5 border border-white/10">
            <div className="flex items-center gap-2 mb-4">
              <Sparkles className="w-4 h-4 text-blue-400" />
              <h3 className="font-semibold text-blue-400">Benchmark Metrics</h3>
            </div>
            <div className="prose prose-sm dark:prose-invert max-w-none">
              <FormattedMessage 
                message={{ content: viewingMetrics.extracted_metrics }} 
              />
            </div>
          </div>

          {/* Quick Actions */}
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                navigator.clipboard.writeText(viewingMetrics.extracted_metrics);
                toast.success("Metrics copied to clipboard!");
              }}
              className="flex-1"
            >
              <FileText className="w-4 h-4 mr-2" />
              Copy Metrics
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                const blob = new Blob([viewingMetrics.extracted_metrics], { type: 'text/plain' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `metrics_${viewingMetrics.title.replace(/[^a-z0-9]/gi, '_')}.txt`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
                toast.success("Metrics exported!");
              }}
              className="flex-1"
            >
              <FileDown className="w-4 h-4 mr-2" />
              Export Metrics
            </Button>
          </div>
        </div>
      ) : (
        <div className="text-center py-12 text-gray-500">
          <GitCompare className="w-12 h-12 mx-auto mb-4 opacity-50" />
          <p>No metrics extracted yet</p>
          <Button
            onClick={() => {
              setMetricsDialogOpen(false);
              extractMetrics(viewingMetrics?.id);
            }}
            className="mt-4 bg-gradient-to-r from-blue-600 to-cyan-600"
          >
            Extract Metrics Now
          </Button>
        </div>
      )}
    </ScrollArea>

    <div className="flex justify-end pt-4">
      <Button
        variant="outline"
        onClick={() => setMetricsDialogOpen(false)}
      >
        Close
      </Button>
    </div>
  </DialogContent>
</Dialog>

{/* 🎨 Chart Visualization Dialog */}
<Dialog open={showChartDialog} onOpenChange={setShowChartDialog}>
  <DialogContent className="sm:max-w-6xl max-h-[90vh]">
    <DialogHeader>
      <DialogTitle className="flex items-center gap-2">
        <GitCompare className="w-5 h-5 text-blue-500" />
        {chartData?.chart_title || "Benchmark Visualization"}
      </DialogTitle>
      <DialogDescription>
        Visual comparison of performance metrics across papers
      </DialogDescription>
    </DialogHeader>

    <ScrollArea className="h-[70vh] pr-4">
      {chartData && chartData.datasets ? (
        <div className="space-y-6">
          {/* Bar Chart */}
          <div className="p-6 rounded-lg bg-gradient-to-r from-blue-500/10 to-purple-500/10 border border-blue-500/30">
            <h3 className="text-lg font-semibold dark:text-white mb-4 flex items-center gap-2">
              📊 Bar Chart Comparison
            </h3>
            <div className="bg-white dark:bg-slate-900 p-4 rounded-lg">
              <div className="space-y-4">
                {chartData.datasets.map((dataset, idx) => (
                  <div key={idx} className="space-y-2">
                    <h4 className="text-sm font-semibold dark:text-white truncate">
                      {dataset.paper_title}
                    </h4>
                    {dataset.metrics.map((metric, mIdx) => (
                      <div key={mIdx} className="flex items-center gap-3">
                        <span className="text-xs dark:text-gray-400 w-24 truncate">
                          {metric.name}
                        </span>
                        <div className="flex-1 bg-gray-200 dark:bg-gray-700 rounded-full h-6 relative overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 flex items-center justify-end pr-2 ${
                              idx === 0 ? 'bg-gradient-to-r from-blue-500 to-blue-600' :
                              idx === 1 ? 'bg-gradient-to-r from-purple-500 to-purple-600' :
                              idx === 2 ? 'bg-gradient-to-r from-green-500 to-green-600' :
                              'bg-gradient-to-r from-orange-500 to-orange-600'
                            }`}
                            style={{ width: `${Math.min(metric.value, 100)}%` }}
                          >
                            <span className="text-xs font-semibold text-white">
                              {metric.value}%
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Data Table */}
          <div className="p-6 rounded-lg bg-gradient-to-r from-purple-500/10 to-pink-500/10 border border-purple-500/30">
            <h3 className="text-lg font-semibold dark:text-white mb-4 flex items-center gap-2">
              📋 Detailed Metrics Table
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-white/10">
                    <th className="text-left p-3 dark:text-white font-semibold">Paper</th>
                    {chartData.datasets[0]?.metrics.map((metric, idx) => (
                      <th key={idx} className="text-left p-3 dark:text-white font-semibold">
                        {metric.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {chartData.datasets.map((dataset, idx) => (
                    <tr key={idx} className="border-b border-white/5 hover:bg-white/5">
                      <td className="p-3 dark:text-gray-300 font-medium max-w-xs truncate">
                        {dataset.paper_title}
                      </td>
                      {dataset.metrics.map((metric, mIdx) => (
                        <td key={mIdx} className="p-3">
                          <span className={`px-2 py-1 rounded text-xs font-semibold ${
                            metric.value >= 90 ? 'bg-green-500/20 text-green-400' :
                            metric.value >= 80 ? 'bg-blue-500/20 text-blue-400' :
                            metric.value >= 70 ? 'bg-yellow-500/20 text-yellow-400' :
                            'bg-red-500/20 text-red-400'
                          }`}>
                            {metric.value}%
                          </span>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Winner Analysis */}
          <div className="p-6 rounded-lg bg-gradient-to-r from-green-500/10 to-teal-500/10 border border-green-500/30">
            <h3 className="text-lg font-semibold dark:text-white mb-4 flex items-center gap-2">
              🏆 Best Performing Papers
            </h3>
            <div className="space-y-3">
              {chartData.datasets
                .map((dataset, idx) => ({
                  ...dataset,
                  avgScore: dataset.metrics.reduce((sum, m) => sum + m.value, 0) / dataset.metrics.length,
                  originalIdx: idx
                }))
                .sort((a, b) => b.avgScore - a.avgScore)
                .slice(0, 3)
                .map((dataset, rank) => (
                  <div key={dataset.originalIdx} className="flex items-center gap-3 p-3 rounded-lg bg-white/5">
                    <span className={`text-2xl ${
                      rank === 0 ? 'text-yellow-400' :
                      rank === 1 ? 'text-gray-400' :
                      'text-orange-400'
                    }`}>
                      {rank === 0 ? '🥇' : rank === 1 ? '🥈' : '🥉'}
                    </span>
                    <div className="flex-1">
                      <p className="text-sm font-semibold dark:text-white truncate">
                        {dataset.paper_title}
                      </p>
                      <p className="text-xs text-gray-400">
                        Average Score: {dataset.avgScore.toFixed(2)}%
                      </p>
                    </div>
                  </div>
                ))}
            </div>
          </div>

          {chartData.note && (
            <div className="p-4 rounded-lg bg-yellow-500/10 border border-yellow-500/30">
              <p className="text-sm text-yellow-400">{chartData.note}</p>
            </div>
          )}
        </div>
      ) : (
        <div className="text-center py-12 text-gray-500">
          <GitCompare className="w-12 h-12 mx-auto mb-4 opacity-50" />
          <p>No chart data available</p>
        </div>
      )}
    </ScrollArea>

    <div className="flex justify-end gap-2 pt-4">
      <Button
        variant="outline"
        onClick={() => setShowChartDialog(false)}
      >
        Close
      </Button>
      <Button
        onClick={() => {
          toast.info("Export feature coming soon!");
        }}
        className="bg-gradient-to-r from-blue-600 to-purple-600"
      >
        <FileDown className="w-4 h-4 mr-2" />
        Export Chart
      </Button>
    </div>
  </DialogContent>
</Dialog>

{/* 🕸️ Citation Graph Dialog */}
<Dialog open={showCitationGraph} onOpenChange={setShowCitationGraph}>
  <DialogContent className="sm:max-w-7xl max-h-[95vh]">
    <DialogHeader>
      <DialogTitle className="flex items-center gap-2">
        <Sparkles className="w-5 h-5 text-pink-500" />
        Citation Network Visualization
      </DialogTitle>
      <DialogDescription>
        Interactive graph showing relationships between your research papers
      </DialogDescription>
    </DialogHeader>

    <div className="h-[75vh] w-full bg-gradient-to-br from-slate-950 via-purple-950/20 to-slate-950 rounded-lg border border-purple-500/30 overflow-hidden">
      {citationGraphData ? (
        <CitationGraph 
          data={citationGraphData} 
          onNodeClick={handleNodeClick}
        />
      ) : (
        <div className="flex items-center justify-center h-full">
          <Loader2 className="w-8 h-8 animate-spin text-purple-500" />
        </div>
      )}
    </div>

    {citationGraphData?.note && (
      <div className="p-3 rounded-lg bg-yellow-500/10 border border-yellow-500/30">
        <p className="text-sm text-yellow-400">{citationGraphData.note}</p>
      </div>
    )}

    <div className="flex justify-between items-center pt-4">
      <div className="text-sm text-gray-400">
        {citationGraphData?.nodes?.length || 0} papers • {citationGraphData?.edges?.length || 0} connections
      </div>
      <div className="flex gap-2">
        <Button
          variant="outline"
          onClick={() => setShowCitationGraph(false)}
        >
          Close
        </Button>
      </div>
    </div>
  </DialogContent>
</Dialog>

{/* 📄 LaTeX Literature Review Generator Dialog */}
<Dialog open={showLatexDialog} onOpenChange={setShowLatexDialog}>
  <DialogContent className="sm:max-w-6xl max-h-[95vh]">
    <DialogHeader>
      <DialogTitle className="flex items-center gap-2">
        <FileText className="w-5 h-5 text-orange-500" />
        LaTeX Literature Review Generator
      </DialogTitle>
      <DialogDescription>
        Generate publication-ready LaTeX code for your literature review
      </DialogDescription>
    </DialogHeader>

    {/* FIXED: Added outer ScrollArea wrapper */}
    <ScrollArea className="max-h-[70vh] pr-4">
      <div className="space-y-4">
        {/* Review Type Selection */}
        {!latexReview && (
          <div className="p-4 rounded-lg bg-gradient-to-r from-orange-500/10 to-yellow-500/10 border border-orange-500/30">
            <Label className="text-sm font-semibold dark:text-white mb-3 block">
              Review Type
            </Label>
            <div className="grid grid-cols-3 gap-3">
              <button
                onClick={() => setReviewType("comprehensive")}
                className={`p-3 rounded-lg border-2 transition-all ${
                  reviewType === "comprehensive"
                    ? "border-orange-500 bg-orange-500/20"
                    : "border-white/10 hover:border-orange-500/50"
                }`}
              >
                <div className="text-center">
                  <BookOpen className="w-6 h-6 mx-auto mb-2 text-orange-400" />
                  <p className="text-sm font-semibold dark:text-white">Comprehensive</p>
                  <p className="text-xs text-gray-400 mt-1">Full overview</p>
                </div>
              </button>
              <button
                onClick={() => setReviewType("methodological")}
                className={`p-3 rounded-lg border-2 transition-all ${
                  reviewType === "methodological"
                    ? "border-orange-500 bg-orange-500/20"
                    : "border-white/10 hover:border-orange-500/50"
                }`}
              >
                <div className="text-center">
                  <Code className="w-6 h-6 mx-auto mb-2 text-blue-400" />
                  <p className="text-sm font-semibold dark:text-white">Methodological</p>
                  <p className="text-xs text-gray-400 mt-1">Focus on methods</p>
                </div>
              </button>
              <button
                onClick={() => setReviewType("thematic")}
                className={`p-3 rounded-lg border-2 transition-all ${
                  reviewType === "thematic"
                    ? "border-orange-500 bg-orange-500/20"
                    : "border-white/10 hover:border-orange-500/50"
                }`}
              >
                <div className="text-center">
                  <Sparkles className="w-6 h-6 mx-auto mb-2 text-purple-400" />
                  <p className="text-sm font-semibold dark:text-white">Thematic</p>
                  <p className="text-xs text-gray-400 mt-1">By topics</p>
                </div>
              </button>
            </div>
          </div>
        )}

        {/* Paper Selection */}
        {!latexReview && (
          <div>
            <Label className="text-sm font-semibold dark:text-white mb-3 block">
              Select Papers for Review ({selectedLatexPapers.length} selected)
            </Label>
            <div className="max-h-[40vh] overflow-y-auto pr-2 space-y-2">
              {papers.map((paper) => (
                <div
                  key={paper.id}
                  onClick={() => toggleLatexPaperSelection(paper.id)}
                  className={`p-3 rounded-lg border cursor-pointer transition-all ${
                    selectedLatexPapers.includes(paper.id)
                      ? "border-orange-500 bg-orange-500/10"
                      : "border-white/10 bg-white/5 hover:bg-white/10"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`flex-shrink-0 w-5 h-5 rounded border-2 flex items-center justify-center mt-1 ${
                        selectedLatexPapers.includes(paper.id)
                          ? "bg-orange-500 border-orange-500"
                          : "border-gray-400"
                      }`}
                    >
                      {selectedLatexPapers.includes(paper.id) && (
                        <Check className="w-3 h-3 text-white" />
                      )}
                    </div>
                    <div className="flex-1">
                      <h4 className="text-sm font-semibold dark:text-white">
                        {paper.title}
                      </h4>
                      {paper.authors && paper.authors.length > 0 && (
                        <p className="text-xs text-gray-400 mt-1">
                          {paper.authors.slice(0, 3).join(", ")}
                          {paper.authors.length > 3 && ` +${paper.authors.length - 3} more`}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Generated LaTeX Code */}
        {latexReview && (
          <div className="space-y-4">
            {/* Success Message */}
            <div className="p-4 rounded-lg bg-gradient-to-r from-green-500/10 to-teal-500/10 border border-green-500/30">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center">
                  <Check className="w-6 h-6 text-green-400" />
                </div>
                <div>
                  <h4 className="font-semibold text-green-400">
                    LaTeX Review Generated Successfully!
                  </h4>
                  <p className="text-sm text-gray-400">
                    {latexReview.papers_count} papers • {reviewType} review
                  </p>
                </div>
              </div>
            </div>

            {/* LaTeX Code Preview */}
            <div className="p-4 rounded-lg bg-slate-900 border border-orange-500/30">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-sm font-semibold text-orange-400 flex items-center gap-2">
                  <FileText className="w-4 h-4" />
                  LaTeX Code Preview
                </h4>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={copyLatexToClipboard}
                    className="text-xs"
                  >
                    <FileText className="w-3 h-3 mr-1" />
                    Copy All
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={downloadLatexFile}
                    className="text-xs"
                  >
                    <FileDown className="w-3 h-3 mr-1" />
                    Download .tex
                  </Button>
                </div>
              </div>
              {/* FIXED: Direct overflow instead of ScrollArea */}
              <div className="max-h-[40vh] overflow-y-auto bg-slate-950 rounded p-3">
                <pre className="text-xs text-gray-300 font-mono whitespace-pre-wrap">
                  {latexReview.latex_code}
                </pre>
              </div>
            </div>

            {/* Bibliography Preview */}
            <div className="p-4 rounded-lg bg-slate-900 border border-purple-500/30">
              <h4 className="text-sm font-semibold text-purple-400 flex items-center gap-2 mb-3">
                <BookOpen className="w-4 h-4" />
                BibTeX Bibliography
              </h4>
              {/* FIXED: Direct overflow instead of ScrollArea */}
              <div className="max-h-[25vh] overflow-y-auto bg-slate-950 rounded p-3">
                <pre className="text-xs text-gray-300 font-mono whitespace-pre-wrap">
                  {latexReview.bibliography}
                </pre>
              </div>
            </div>

            {/* Papers Included */}
            <div className="p-4 rounded-lg bg-gradient-to-r from-blue-500/10 to-purple-500/10 border border-blue-500/30">
              <h4 className="text-sm font-semibold dark:text-white mb-3">
                Papers Included in Review
              </h4>
              <div className="space-y-2 max-h-[20vh] overflow-y-auto">
                {latexReview.papers.map((paper, idx) => (
                  <div key={idx} className="flex items-start gap-3 text-sm">
                    <span className="text-blue-400 font-mono">[{idx + 1}]</span>
                    <div>
                      <p className="dark:text-white font-medium">{paper.title}</p>
                      <p className="text-xs text-gray-400">
                        {paper.authors.join(", ")} • arXiv:{paper.arxiv_id || "N/A"}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Usage Instructions */}
            <div className="p-4 rounded-lg bg-yellow-500/10 border border-yellow-500/30">
              <h4 className="text-sm font-semibold text-yellow-400 mb-2 flex items-center gap-2">
                <Sparkles className="w-4 h-4" />
                How to Use This LaTeX Code
              </h4>
              <ol className="text-xs text-gray-300 space-y-1 list-decimal list-inside">
                <li>Click "Copy All" or "Download .tex" above</li>
                <li>Open Overleaf.com or your local LaTeX editor</li>
                <li>Create a new project and paste the LaTeX code</li>
                <li>Create a "references.bib" file and paste the BibTeX bibliography</li>
                <li>Compile with pdflatex (or xelatex)</li>
                <li>Customize and edit as needed for your paper!</li>
              </ol>
            </div>
          </div>
        )}
      </div>
    </ScrollArea>

    {/* Action Buttons */}
    <div className="flex justify-between items-center pt-4 border-t border-white/10">
      <div className="text-sm text-gray-400">
        {latexReview ? (
          <span>✓ Review ready to use</span>
        ) : (
          <span>{selectedLatexPapers.length} papers selected</span>
        )}
      </div>
      <div className="flex gap-2">
        {latexReview ? (
          <>
            <Button
              variant="outline"
              onClick={() => {
                setLatexReview(null);
                setSelectedLatexPapers([]);
              }}
            >
              Generate New
            </Button>
            <Button
              variant="outline"
              onClick={() => setShowLatexDialog(false)}
            >
              Close
            </Button>
          </>
        ) : (
          <>
            <Button
              variant="outline"
              onClick={() => {
                setShowLatexDialog(false);
                setSelectedLatexPapers([]);
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={generateLatexReview}
              disabled={generatingLatex || selectedLatexPapers.length === 0}
              className="bg-gradient-to-r from-orange-600 to-yellow-600"
            >
              {generatingLatex ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  Generate LaTeX ({selectedLatexPapers.length})
                </>
              )}
            </Button>
          </>
        )}
      </div>
    </div>
  </DialogContent>
</Dialog>

        {/* Messages Area - FIXED: Now uses FormattedMessage */}
        <ScrollArea className="flex-1 p-6">
          {!currentChat ? (
            <div className="h-full flex items-center justify-center">
              <div className="text-center">
                <div className="w-20 h-20 bg-gradient-to-br from-purple-500 to-blue-500 rounded-3xl mx-auto mb-4 flex items-center justify-center">
                  <Sparkles className="w-10 h-10 text-white" />
                </div>
                <h2 className="text-2xl font-bold dark:text-white mb-2">
                  Welcome to Research AI
                </h2>
                <p className="dark:text-gray-400 mb-6">
                  Upload papers, fetch from arXiv, and start chatting with AI
                  agents
                </p>
                <Button
                  onClick={createNewChat}
                  className="bg-gradient-to-r from-purple-600 to-blue-600"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Start New Chat
                </Button>
              </div>
            </div>
          ) : (
            <div className="max-w-4xl mx-auto space-y-6">
              {messages.map((msg, idx) => (
                <FormattedMessage 
                  key={msg.id} 
                  message={msg} 
                  index={idx}
                />
              ))}
              <div ref={messagesEndRef} />
            </div>
          )}
        </ScrollArea>

        {/* Input Area */}
        {currentChat && (
          <div className="p-4 glass border-t border-white/10">
            <div className="max-w-4xl mx-auto">
              {selectedPapersForChat.length > 0 && (
                <div className="mb-3 p-2 rounded-lg bg-green-500/10 border border-green-500/30">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 flex-1">
                      <BookOpen className="w-4 h-4 text-green-400" />
                      <span className="text-xs text-green-400">
                        Chatting with {selectedPapersForChat.length} selected
                        paper{selectedPapersForChat.length > 1 ? "s" : ""}
                      </span>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-6 text-xs"
                      onClick={() => setSelectedPapersForChat([])}
                    >
                      Clear
                    </Button>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {selectedPapersForChat.map((paperId) => {
                      const paper = papers.find((p) => p.id === paperId);
                      return paper ? (
                        <span
                          key={paperId}
                          className="text-xs bg-green-500/20 px-2 py-1 rounded"
                        >
                          {paper.title.slice(0, 40)}...
                        </span>
                      ) : null;
                    })}
                  </div>
                </div>
              )}

              <div className="flex gap-2 mb-4 flex-wrap">
                {Object.entries(agentConfig).map(([key, config]) => (
                  <button
                    key={key}
                    onClick={() => switchAgentMode(key)}
                    className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                      agentType === key
                        ? `bg-gradient-to-r ${config.color} text-white shadow-lg`
                        : "glass hover:bg-white/10"
                    }`}
                  >
                    {React.createElement(config.icon, {
                      className: "w-4 h-4 inline mr-2",
                    })}
                    {config.name}
                  </button>
                ))}

                {/* ✅ ADD THIS SECTION HERE - START */}
  {agentType === "benchmarking_agent" && (
    <Button
      onClick={() => setShowBenchmarkDialog(true)}
      className="bg-gradient-to-r from-blue-600 to-cyan-600"
    >
      <GitCompare className="w-4 h-4 mr-2" />
      Compare Benchmarks
    </Button>
  )}

                <Dialog
                  open={showPaperSelector}
                  onOpenChange={setShowPaperSelector}
                >
                  <DialogTrigger asChild>
                    <button className="px-4 py-2 rounded-xl text-sm font-medium glass hover:bg-white/10 transition-all">
                      <BookOpen className="w-4 h-4 inline mr-2" />
                      Select Papers ({selectedPapersForChat.length})
                    </button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-2xl max-h-[70vh]">
                    <DialogHeader>
                      <DialogTitle>Select Papers to Focus On</DialogTitle>
                      <DialogDescription>
                        Choose specific papers for the AI to focus on in this
                        conversation
                      </DialogDescription>
                    </DialogHeader>
                    <ScrollArea className="h-[50vh] pr-4">
                      <div className="space-y-2">
                        {papers.map((paper) => (
                          <div
                            key={paper.id}
                            onClick={() => togglePaperForChat(paper.id)}
                            className={`p-3 rounded-lg border cursor-pointer transition-all ${
                              selectedPapersForChat.includes(paper.id)
                                ? "border-green-500 bg-green-500/10"
                                : "border-white/10 bg-white/5 hover:bg-white/10"
                            }`}
                          >
                            <div className="flex items-start gap-3">
                              <div
                                className={`flex-shrink-0 w-5 h-5 rounded border-2 flex items-center justify-center mt-1 ${
                                  selectedPapersForChat.includes(paper.id)
                                    ? "bg-green-500 border-green-500"
                                    : "border-gray-400"
                                }`}
                              >
                                {selectedPapersForChat.includes(paper.id) && (
                                  <Check className="w-3 h-3 text-white" />
                                )}
                              </div>
                              <div className="flex-1">
                                <h4 className="text-sm font-semibold dark:text-white">
                                  {paper.title}
                                </h4>
                                {paper.authors && paper.authors.length > 0 && (
                                  <p className="text-xs text-gray-500 mt-1">
                                    {paper.authors.slice(0, 2).join(", ")}
                                  </p>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </ScrollArea>
                    <div className="flex justify-end gap-2 pt-4">
                      <Button
                        variant="outline"
                        onClick={() => setSelectedPapersForChat([])}
                      >
                        Clear All
                      </Button>
                      <Button
                        onClick={() => setShowPaperSelector(false)}
                        className="bg-gradient-to-r from-green-600 to-blue-600"
                      >
                        Done ({selectedPapersForChat.length} selected)
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>

              <form onSubmit={sendMessage} className="flex gap-2">
                <Input
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  placeholder={agentConfig[agentType]?.placeholder}
                  disabled={loading}
                  className="flex-1 bg-white/5 dark:bg-white/5 border-white/10 dark:text-white placeholder:text-gray-500"
                />
                <Button
                  type="submit"
                  disabled={loading || !inputMessage.trim()}
                  className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 px-6"
                >
                  {loading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Send className="w-5 h-5" />
                  )}
                </Button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;