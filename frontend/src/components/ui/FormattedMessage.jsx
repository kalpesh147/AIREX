import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { motion } from 'framer-motion';
import { Brain, Lightbulb, Code, Loader2 } from 'lucide-react'; // ✅ ADDED Loader2
import CodeViewer from './CodeViewer';

const FormattedMessage = ({ message, index }) => {
  const isStreaming = message.streaming; // ✅ ADDED THIS
  
  const agentConfig = {
    research_qa: {
      name: 'Research Q&A',
      icon: Brain,
      color: 'from-purple-500 to-pink-500',
      bgColor: 'from-purple-500/10 to-pink-500/10'
    },
    idea_agent: {
      name: 'Idea Generator',
      icon: Lightbulb,
      color: 'from-yellow-500 to-orange-500',
      bgColor: 'from-yellow-500/10 to-orange-500/10'
    },
    coding_agent: {
      name: 'Code Assistant',
      icon: Code,
      color: 'from-green-500 to-teal-500',
      bgColor: 'from-green-500/10 to-teal-500/10'
    }
  };

  const isUser = message.role === 'user';
  const agent = agentConfig[message.agent_type] || agentConfig.research_qa;

  // Extract code blocks and replace with placeholders
  const codeBlockRegex = /```(\w+)?\n([\s\S]*?)```/g;
  const codeBlocks = [];
  let match;
  let processedContent = message.content;

  while ((match = codeBlockRegex.exec(message.content)) !== null) {
    const language = match[1] || 'text';
    const code = match[2].trim();
    const placeholder = `<<<CODE_BLOCK_${codeBlocks.length}>>>`;
    codeBlocks.push({ language, code });
    processedContent = processedContent.replace(match[0], placeholder);
  }

  // Custom renderer for markdown
  const MarkdownComponents = {
    // Headers with icons
    h2: ({ children }) => (
      <h2 className="text-xl font-bold mt-6 mb-4 pb-3 border-b-2 border-purple-500/30 flex items-center gap-3">
        <span className="text-2xl text-purple-400">§</span>
        <span className="bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">
          {children}
        </span>
      </h2>
    ),
    h3: ({ children }) => (
      <h3 className="text-lg font-bold mt-5 mb-3 flex items-center gap-2 text-blue-300">
        <span className="text-blue-400">●</span>
        {children}
      </h3>
    ),
    
    // Lists with custom bullets
    ul: ({ children }) => (
      <ul className="space-y-3 my-4 ml-2">{children}</ul>
    ),
    li: ({ children }) => (
      <li className="flex items-start gap-3 text-sm leading-relaxed">
        <span className="text-purple-400 mt-1.5 text-lg font-bold">▸</span>
        <span className="flex-1 text-gray-200">{children}</span>
      </li>
    ),
    
    // Ordered lists
    ol: ({ children }) => (
      <ol className="space-y-2 my-3 ml-6 list-decimal">{children}</ol>
    ),
    
    // Tables with styling
    table: ({ children }) => (
      <div className="my-4 overflow-x-auto">
        <table className="min-w-full border-collapse border border-white/10 rounded-lg overflow-hidden">
          {children}
        </table>
      </div>
    ),
    thead: ({ children }) => (
      <thead className="bg-gradient-to-r from-purple-600/20 to-blue-600/20">
        {children}
      </thead>
    ),
    th: ({ children }) => (
      <th className="px-4 py-2 text-left text-sm font-semibold border border-white/10">
        {children}
      </th>
    ),
    td: ({ children }) => (
      <td className="px-4 py-2 text-sm border border-white/10">{children}</td>
    ),
    
    // Blockquotes
    blockquote: ({ children }) => (
      <blockquote className="border-l-4 border-purple-500 bg-purple-500/10 pl-4 py-2 my-3 italic rounded-r">
        {children}
      </blockquote>
    ),
    
    // Strong text
    strong: ({ children }) => (
      <strong className="font-semibold text-purple-300">{children}</strong>
    ),
    
    // Links
    a: ({ href, children }) => (
        <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="text-blue-400 hover:text-blue-300 underline decoration-dotted"
      >
        {children}
      </a>
    ),
    
    // Paragraphs
    p: ({ children }) => (
      <p className="my-3 leading-relaxed text-base text-gray-200">{children}</p>
    ),
    
    // Inline code
    code: ({ inline, children }) => {
      if (inline) {
        return (
          <code className="px-1.5 py-0.5 bg-purple-500/20 text-purple-300 rounded text-xs font-mono">
            {children}
          </code>
        );
      }
      return <code>{children}</code>;
    }
  };

  // Split content by code block placeholders
  const contentParts = processedContent.split(/(<<<CODE_BLOCK_\d+>>>)/g);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
    >
      <div
        className={`max-w-[85%] rounded-2xl shadow-lg ${
          isUser
            ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white px-4 py-3'
            : `glass border border-white/10 p-5`
        }`}
      >
        {/* Agent Badge for Assistant */}
        {!isUser && message.agent_type && (
          <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-gradient-to-r ${agent.bgColor} border border-white/10 mb-4`}>
            {React.createElement(agent.icon, {
              className: 'w-4 h-4'
            })}
            <span className="text-xs font-semibold">{agent.name}</span>
          </div>
        )}

        {/* ✅ STREAMING INDICATOR */}
        {isStreaming && !isUser && (
          <div className="flex items-center gap-2 mb-3 text-xs">
            <Loader2 className="w-3 h-3 animate-spin text-purple-400" />
            <span className="text-purple-400">AI is typing...</span>
          </div>
        )}

        {/* Message Content */}
        {isUser ? (
          <div className="text-sm leading-relaxed">{message.content}</div>
        ) : (
          <div className="prose prose-sm dark:prose-invert max-w-none">
            {contentParts.map((part, idx) => {
              const codeBlockMatch = part.match(/<<<CODE_BLOCK_(\d+)>>>/);
              if (codeBlockMatch) {
                const blockIndex = parseInt(codeBlockMatch[1]);
                const { language, code } = codeBlocks[blockIndex];
                
                const prevPart = contentParts[idx - 1] || '';
                const filenameMatch = prevPart.match(/`([^`]+\.\w+)`/);
                const filename = filenameMatch ? filenameMatch[1] : `code.${language}`;
                
                return (
                  <CodeViewer
                    key={idx}
                    code={code}
                    language={language}
                    filename={filename}
                  />
                );
              }
              
              return (
                <ReactMarkdown
                  key={idx}
                  remarkPlugins={[remarkGfm]}
                  components={MarkdownComponents}
                >
                  {part}
                </ReactMarkdown>
              );
            })}
          </div>
        )}

        {/* ✅ BLINKING CURSOR */}
        {isStreaming && !isUser && (
          <motion.span
            animate={{ opacity: [1, 0, 1] }}
            transition={{ duration: 0.8, repeat: Infinity }}
            className="inline-block w-0.5 h-4 bg-purple-400 ml-1"
          />
        )}

        {/* Timestamp */}
        <div className={`text-xs mt-2 ${isUser ? 'text-white/70' : 'text-gray-400'}`}>
          {new Date(message.timestamp).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit'
          })}
        </div>
      </div>
    </motion.div>
  );
};

export default FormattedMessage;