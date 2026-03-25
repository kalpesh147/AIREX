import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Copy, Check, Download, FileCode } from 'lucide-react';
import { Button } from './button';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus, vs } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { useTheme } from 'next-themes';

const CodeViewer = ({ code, language = 'python', filename = 'code.py' }) => {
  const [copied, setCopied] = useState(false);
  const { theme } = useTheme();

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([code], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const getLanguageIcon = (lang) => {
    const icons = {
      python: '🐍',
      javascript: '📜',
      typescript: '💙',
      java: '☕',
      cpp: '⚡',
      c: '🔧',
      ruby: '💎',
      go: '🔷',
      rust: '🦀',
      swift: '🍎',
      kotlin: '🔶',
      php: '🐘',
      html: '🌐',
      css: '🎨',
      sql: '🗄️',
      bash: '💻',
      shell: '🐚'
    };
    return icons[lang.toLowerCase()] || '📄';
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="my-4 rounded-xl overflow-hidden border border-white/10 bg-gradient-to-br from-slate-900/50 to-slate-800/50 dark:from-slate-900 dark:to-slate-800"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-purple-600/20 to-blue-600/20 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center">
            <span className="text-lg">{getLanguageIcon(language)}</span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <FileCode className="w-4 h-4 text-purple-400" />
              <span className="text-sm font-mono font-semibold text-white">
                {filename}
              </span>
            </div>
            <span className="text-xs text-gray-400 capitalize">{language}</span>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleCopy}
            className="hover:bg-white/10 text-white"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 mr-2 text-green-400" />
                <span className="text-green-400">Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 mr-2" />
                Copy
              </>
            )}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleDownload}
            className="hover:bg-white/10 text-white"
          >
            <Download className="w-4 h-4 mr-2" />
            Download
          </Button>
        </div>
      </div>

      {/* Code Content */}
      <div className="relative max-h-[500px] overflow-auto">
        <SyntaxHighlighter
          language={language}
          style={theme === 'dark' ? vscDarkPlus : vs}
          showLineNumbers={true}
          wrapLines={true}
          customStyle={{
            margin: 0,
            padding: '1.5rem',
            background: 'transparent',
            fontSize: '0.875rem',
            lineHeight: '1.5'
          }}
          lineNumberStyle={{
            minWidth: '3em',
            paddingRight: '1em',
            color: '#6b7280',
            userSelect: 'none'
          }}
        >
          {code}
        </SyntaxHighlighter>
      </div>

      {/* Footer with stats */}
      <div className="px-4 py-2 bg-slate-900/30 border-t border-white/5 flex items-center justify-between text-xs text-gray-400">
        <span>{code.split('\n').length} lines</span>
        <span>{code.length} characters</span>
      </div>
    </motion.div>
  );
};

export default CodeViewer;