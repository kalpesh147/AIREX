import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';
import { toast } from 'sonner';
import { useAuth } from '../context/AuthContext';
import { useTheme } from 'next-themes';
import ReactMarkdown from 'react-markdown';
import {
  FileText,
  Send,
  Plus,
  Search,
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
  Sparkles
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { ScrollArea } from '../components/ui/scroll-area';
import { Separator } from '../components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from '../components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const Dashboard = () => {
  const { user, logout, token } = useAuth();
  const { theme, setTheme } = useTheme();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [chats, setChats] = useState([]);
  const [currentChat, setCurrentChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [agentType, setAgentType] = useState('research_qa');
  const [loading, setLoading] = useState(false);
  const [papers, setPapers] = useState([]);
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [fetchDialogOpen, setFetchDialogOpen] = useState(false);
  const [fetchDomain, setFetchDomain] = useState('');
  const [fetchCount, setFetchCount] = useState('10');
  const [uploading, setUploading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    loadChats();
    loadPapers();
  }, []);

  useEffect(() => {
    if (currentChat) {
      loadMessages(currentChat.id);
    }
  }, [currentChat]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const axiosConfig = {
    headers: { Authorization: `Bearer ${token}` }
  };

  const loadChats = async () => {
    try {
      const response = await axios.get(`${API}/chats`, axiosConfig);
      setChats(response.data);
      if (response.data.length > 0 && !currentChat) {
        setCurrentChat(response.data[0]);
      }
    } catch (error) {
      console.error('Error loading chats:', error);
    }
  };

  const loadMessages = async (chatId) => {
    try {
      const response = await axios.get(`${API}/chats/${chatId}/messages`, axiosConfig);
      setMessages(response.data);
    } catch (error) {
      console.error('Error loading messages:', error);
    }
  };

  const loadPapers = async () => {
    try {
      const response = await axios.get(`${API}/papers`, axiosConfig);
      setPapers(response.data);
    } catch (error) {
      console.error('Error loading papers:', error);
    }
  };

  const createNewChat = async () => {
    try {
      const response = await axios.post(
        `${API}/chats`,
        { title: 'New Research Chat' },
        axiosConfig
      );
      setChats([response.data, ...chats]);
      setCurrentChat(response.data);
      setMessages([]);
      toast.success('New chat created');
    } catch (error) {
      toast.error('Failed to create chat');
    }
  };

  const renameChat = async (chatId, newTitle) => {
    try {
      await axios.patch(`${API}/chats/${chatId}`, { title: newTitle }, axiosConfig);
      setChats(chats.map(c => (c.id === chatId ? { ...c, title: newTitle } : c)));
      if (currentChat?.id === chatId) {
        setCurrentChat({ ...currentChat, title: newTitle });
      }
      toast.success('Chat renamed');
    } catch (error) {
      toast.error('Failed to rename chat');
    }
  };

  const deleteChat = async (chatId) => {
    try {
      await axios.delete(`${API}/chats/${chatId}`, axiosConfig);
      setChats(chats.filter(c => c.id !== chatId));
      if (currentChat?.id === chatId) {
        setCurrentChat(chats[0] || null);
        setMessages([]);
      }
      toast.success('Chat deleted');
    } catch (error) {
      toast.error('Failed to delete chat');
    }
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!inputMessage.trim() || !currentChat) return;

    const userMessage = inputMessage;
    setInputMessage('');
    setLoading(true);

    // Add user message to UI immediately
    const tempUserMsg = {
      id: Date.now().toString(),
      role: 'user',
      content: userMessage,
      timestamp: new Date()
    };
    setMessages([...messages, tempUserMsg]);

    try {
      const response = await axios.post(
        `${API}/chat/message`,
        {
          chat_id: currentChat.id,
          content: userMessage,
          agent_type: agentType
        },
        axiosConfig
      );

      // Reload messages to get the assistant response
      await loadMessages(currentChat.id);
    } catch (error) {
      toast.error('Failed to send message');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith('.pdf')) {
      toast.error('Only PDF files are supported');
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      await axios.post(`${API}/papers/upload`, formData, {
        headers: {
          ...axiosConfig.headers,
          'Content-Type': 'multipart/form-data'
        }
      });
      toast.success('Paper uploaded successfully');
      setUploadDialogOpen(false);
      loadPapers();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to upload paper');
    } finally {
      setUploading(false);
    }
  };

  const handleFetchPapers = async () => {
    setFetching(true);
    try {
      const payload = {
        count: parseInt(fetchCount),
        domain: fetchDomain || null
      };
      const response = await axios.post(`${API}/papers/fetch`, payload, axiosConfig);
      toast.success(`Fetched ${response.data.count} papers`);
      setFetchDialogOpen(false);
      setFetchDomain('');
      loadPapers();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to fetch papers');
    } finally {
      setFetching(false);
    }
  };

  const agentConfig = {
    research_qa: {
      name: 'Research Q&A',
      icon: Brain,
      color: 'from-purple-500 to-pink-500',
      description: 'Ask questions about your research papers'
    },
    idea_agent: {
      name: 'Idea Generator',
      icon: Lightbulb,
      color: 'from-yellow-500 to-orange-500',
      description: 'Discover research gaps and innovative ideas'
    },
    coding_agent: {
      name: 'Code Assistant',
      icon: Code,
      color: 'from-green-500 to-teal-500',
      description: 'Get implementation code for your ideas'
    }
  };

  return (
    <div className="h-screen flex bg-gradient-to-br from-slate-100 via-purple-50/30 to-slate-100 dark:from-slate-950 dark:via-purple-950/20 dark:to-slate-950 overflow-hidden relative">
      {/* Gradient overlays */}
      <div className="gradient-overlay gradient-1" />
      <div className="gradient-overlay gradient-2" />

      {/* Sidebar */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.aside
            initial={{ x: -300 }}
            animate={{ x: 0 }}
            exit={{ x: -300 }}
            className="w-80 glass border-r border-white/10 flex flex-col relative z-10"
          >
            {/* Sidebar Header */}
            <div className="p-4 border-b border-white/10">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-blue-500 rounded-lg flex items-center justify-center">
                    <Sparkles className="w-4 h-4 text-white" />
                  </div>
                  <span className="font-bold text-lg dark:text-white">Research AI</span>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  data-testid="close-sidebar-btn"
                  onClick={() => setSidebarOpen(false)}
                  className="hover:bg-white/10"
                >
                  <X className="w-5 h-5 dark:text-white" />
                </Button>
              </div>
              <Button
                onClick={createNewChat}
                data-testid="new-chat-btn"
                className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white"
              >
                <Plus className="w-4 h-4 mr-2" />
                New Chat
              </Button>
            </div>

            {/* Chat History */}
            <ScrollArea className="flex-1 p-4">
              <div className="space-y-2">
                {chats.map((chat) => (
                  <motion.div
                    key={chat.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`group p-3 rounded-xl cursor-pointer transition-all ${
                      currentChat?.id === chat.id
                        ? 'bg-purple-500/20 border border-purple-500/30'
                        : 'hover:bg-white/5 dark:hover:bg-white/5'
                    }`}
                    onClick={() => setCurrentChat(chat)}
                    data-testid={`chat-item-${chat.id}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2 flex-1 min-w-0">
                        <MessageSquare className="w-4 h-4 mt-1 flex-shrink-0 dark:text-gray-400" />
                        <span className="text-sm dark:text-gray-200 truncate">{chat.title}</span>
                      </div>
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6"
                          data-testid={`rename-chat-${chat.id}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            const newTitle = prompt('Enter new title:', chat.title);
                            if (newTitle) renameChat(chat.id, newTitle);
                          }}
                        >
                          <Edit2 className="w-3 h-3" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6 text-red-500 hover:text-red-600"
                          data-testid={`delete-chat-${chat.id}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (window.confirm('Delete this chat?')) deleteChat(chat.id);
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

            {/* User Menu */}
            <div className="p-4 border-t border-white/10">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-blue-500 rounded-full flex items-center justify-center text-white text-sm font-medium">
                    {user?.name?.charAt(0).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium dark:text-white truncate">{user?.name}</p>
                    <p className="text-xs dark:text-gray-400 truncate">{user?.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    data-testid="theme-toggle-btn"
                    onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                  >
                    {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    data-testid="logout-btn"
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
        {/* Top Bar */}
        <header className="glass border-b border-white/10 p-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            {!sidebarOpen && (
              <Button
                variant="ghost"
                size="icon"
                data-testid="open-sidebar-btn"
                onClick={() => setSidebarOpen(true)}
              >
                <Menu className="w-5 h-5" />
              </Button>
            )}
            <h1 className="text-xl font-bold dark:text-white">
              {currentChat ? currentChat.title : 'Select or create a chat'}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            {/* Upload Dialog */}
            <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
              <DialogTrigger asChild>
                <Button
                  variant="outline"
                  data-testid="upload-paper-btn"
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
                      data-testid="file-upload-input"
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
                  data-testid="fetch-papers-btn"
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
                    Fetch latest research papers from arXiv by domain or all recent papers
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 pt-4">
                  <div>
                    <Label>Domain (optional)</Label>
                    <Input
                      value={fetchDomain}
                      onChange={(e) => setFetchDomain(e.target.value)}
                      data-testid="fetch-domain-input"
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
                      <SelectTrigger data-testid="fetch-count-select" className="mt-2">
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
                    data-testid="fetch-papers-submit-btn"
                    className="w-full bg-gradient-to-r from-blue-600 to-purple-600"
                  >
                    {fetching ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Fetching...
                      </>
                    ) : (
                      'Fetch Papers'
                    )}
                  </Button>
                </div>
              </DialogContent>
            </Dialog>

            {/* Papers Count */}
            <div className="px-3 py-1 rounded-lg bg-purple-500/10 border border-purple-500/30">
              <span className="text-sm font-medium dark:text-purple-300">
                <FileText className="w-4 h-4 inline mr-1" />
                {papers.length} Papers
              </span>
            </div>
          </div>
        </header>

        {/* Messages Area */}
        <ScrollArea className="flex-1 p-6">
          {!currentChat ? (
            <div className="h-full flex items-center justify-center">
              <div className="text-center">
                <div className="w-20 h-20 bg-gradient-to-br from-purple-500 to-blue-500 rounded-3xl mx-auto mb-4 flex items-center justify-center">
                  <Sparkles className="w-10 h-10 text-white" />
                </div>
                <h2 className="text-2xl font-bold dark:text-white mb-2">Welcome to Research AI</h2>
                <p className="dark:text-gray-400 mb-6">Upload papers, fetch from arXiv, and start chatting with AI agents</p>
                <Button onClick={createNewChat} data-testid="welcome-new-chat-btn" className="bg-gradient-to-r from-purple-600 to-blue-600">
                  <Plus className="w-4 h-4 mr-2" />
                  Start New Chat
                </Button>
              </div>
            </div>
          ) : (
            <div className="max-w-4xl mx-auto space-y-6">
              {messages.map((msg, idx) => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  data-testid={`message-${msg.id}`}
                >
                  <div
                    className={`message-bubble ${
                      msg.role === 'user'
                        ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white'
                        : 'glass dark:text-white'
                    }`}
                  >
                    {msg.role === 'assistant' && msg.agent_type && (
                      <div className="flex items-center gap-2 mb-2 text-xs opacity-70">
                        {React.createElement(agentConfig[msg.agent_type]?.icon || Brain, {
                          className: 'w-3 h-3'
                        })}
                        <span>{agentConfig[msg.agent_type]?.name || 'Agent'}</span>
                      </div>
                    )}
                    <div className="prose prose-sm dark:prose-invert max-w-none">
                      <ReactMarkdown>{msg.content}</ReactMarkdown>
                    </div>
                  </div>
                </motion.div>
              ))}
              {loading && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex justify-start"
                >
                  <div className="glass message-bubble dark:text-white">
                    <Loader2 className="w-5 h-5 animate-spin" />
                  </div>
                </motion.div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </ScrollArea>

        {/* Input Area */}
        {currentChat && (
          <div className="p-4 glass border-t border-white/10">
            <div className="max-w-4xl mx-auto">
              {/* Agent Selector */}
              <div className="flex gap-2 mb-4 flex-wrap">
                {Object.entries(agentConfig).map(([key, config]) => (
                  <button
                    key={key}
                    onClick={() => setAgentType(key)}
                    data-testid={`agent-${key}-btn`}
                    className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                      agentType === key
                        ? `bg-gradient-to-r ${config.color} text-white shadow-lg`
                        : 'glass hover:bg-white/10'
                    }`}
                  >
                    {React.createElement(config.icon, { className: 'w-4 h-4 inline mr-2' })}
                    {config.name}
                  </button>
                ))}
              </div>

              {/* Message Input */}
              <form onSubmit={sendMessage} className="flex gap-2">
                <Input
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  data-testid="message-input"
                  placeholder={`Ask ${agentConfig[agentType]?.name}...`}
                  disabled={loading}
                  className="flex-1 bg-white/5 dark:bg-white/5 border-white/10 dark:text-white placeholder:text-gray-500"
                />
                <Button
                  type="submit"
                  disabled={loading || !inputMessage.trim()}
                  data-testid="send-message-btn"
                  className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 px-6"
                >
                  {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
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