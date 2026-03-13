'use client';

import { useState, useRef, useEffect } from 'react';

interface Message {
  id: string;
  role: 'user' | 'ai';
  content: string;
  timestamp: Date;
}

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showMemoir, setShowMemoir] = useState(false);
  const [memoir, setMemoir] = useState('');
  const [loading, setLoading] = useState(false);
  const [transcript, setTranscript] = useState('');
  
  const recognitionRef = useRef<any>(null);
  const chatAreaRef = useRef<HTMLDivElement>(null);

  // 加载历史记录
  useEffect(() => {
    const saved = localStorage.getItem('memory-messages');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setMessages(parsed.map((m: any) => ({
          ...m,
          timestamp: new Date(m.timestamp)
        })));
      } catch {}
    }
    
    // 初始化语音识别
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.lang = 'zh-CN';
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = true;
      
      recognitionRef.current.onresult = (event: any) => {
        let finalTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          if (result.isFinal) {
            finalTranscript += result[0].transcript;
          }
        }
        if (finalTranscript) {
          setTranscript(finalTranscript);
        }
      };
      
      recognitionRef.current.onend = () => {
        if (transcript) {
          handleSendMessage(transcript);
        }
        setIsRecording(false);
      };
      
      recognitionRef.current.onerror = (event: any) => {
        console.error('语音识别错误:', event.error);
        setIsRecording(false);
      };
    }
  }, []);

  // 保存消息到本地
  const saveMessages = (msgs: Message[]) => {
    localStorage.setItem('memory-messages', JSON.stringify(msgs));
  };

  // 开始/停止录音
  const toggleRecording = () => {
    if (isRecording) {
      recognitionRef.current?.stop();
    } else {
      setTranscript('');
      setIsRecording(true);
      recognitionRef.current?.start();
    }
  };

  // 发送消息
  const handleSendMessage = async (text: string) => {
    if (!text.trim() || isProcessing) return;
    
    setIsProcessing(true);
    
    // 添加用户消息
    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: text,
      timestamp: new Date()
    };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    saveMessages(newMessages);

    try {
      // 调用 AI 对话
      const chatRes = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: newMessages })
      });
      
      const chatData = await chatRes.json();
      const aiText = chatData.response;

      // 添加 AI 消息
      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'ai',
        content: aiText,
        timestamp: new Date()
      };
      
      const finalMessages = [...newMessages, aiMessage];
      setMessages(finalMessages);
      saveMessages(finalMessages);

      // 语音播放 AI 回复
      playTTS(aiText);

    } catch (error) {
      console.error('处理失败:', error);
      alert('处理失败，请重试');
    } finally {
      setIsProcessing(false);
      setTranscript('');
    }
  };

  // TTS 播放
  const playTTS = (text: string) => {
    // 优先用浏览器自带语音
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'zh-CN';
      utterance.rate = 0.85;
      window.speechSynthesis.speak(utterance);
    }
  };

  // 生成回忆录
  const generateMemoir = async () => {
    setLoading(true);
    try {
      const conversation = messages.map(m => 
        `${m.role === 'user' ? '用户' : 'AI助手'}: ${m.content}`
      ).join('\n\n');

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          messages: [
            { role: 'system', content: '你是一个专业的回忆录作家。请根据对话内容，写一篇流畅、感人的回忆录。' },
            { role: 'user', content: `请根据以下对话内容，帮我写一篇回忆录：\n\n${conversation}` }
          ]
        })
      });
      
      const data = await res.json();
      setMemoir(data.response);
      setShowMemoir(true);
    } catch (error) {
      alert('生成回忆录失败');
    } finally {
      setLoading(false);
    }
  };

  // 下载回忆录
  const downloadMemoir = () => {
    const blob = new Blob([memoir], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `回忆录_${new Date().toLocaleDateString('zh-CN')}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // 清除对话
  const clearChat = () => {
    if (confirm('确定要清除所有对话吗？')) {
      setMessages([]);
      localStorage.removeItem('memory-messages');
    }
  };

  return (
    <div className="container">
      <header>
        <h1>🎙️ 回忆录助手</h1>
        <p className="subtitle">和AI一起回忆往昔</p>
      </header>

      {/* 对话区域 */}
      <div className="chat-area" ref={chatAreaRef}>
        {messages.length === 0 ? (
          <div className="empty-hint">
            <p>点击下方录音按钮，开始讲述你的故事</p>
            <p className="hint-small">支持语音输入，AI会自动回复</p>
          </div>
        ) : (
          messages.map((msg) => (
            <div key={msg.id} className={`message ${msg.role}`}>
              <div className="message-label">
                {msg.role === 'user' ? '👤 你' : '🤖 AI助手'}
              </div>
              <div className="message-content">{msg.content}</div>
            </div>
          ))
        )}
        
        {isProcessing && (
          <div className="message ai">
            <div className="message-label">🤖 AI助手</div>
            <div className="message-content processing">
              <span className="dot">●</span>
              <span className="dot">●</span>
              <span className="dot">●</span>
            </div>
          </div>
        )}
        
        {transcript && (
          <div className="transcript">
            识别到: {transcript}
          </div>
        )}
      </div>

      {/* 录音控制 */}
      <div className="controls">
        <button 
          className={`record-btn ${isRecording ? 'recording' : ''}`}
          onClick={toggleRecording}
          disabled={isProcessing}
        >
          {isRecording ? '⏹️ 录音中...' : '🎤 录音'}
        </button>
      </div>

      {/* 操作按钮 */}
      <div className="actions">
        <button 
          className="action-btn" 
          onClick={generateMemoir}
          disabled={loading || messages.length === 0}
        >
          {loading ? '生成中...' : '📝 生成回忆录'}
        </button>
        <button className="action-btn secondary" onClick={clearChat}>
          🗑️ 清除
        </button>
      </div>

      {/* 回忆录弹窗 */}
      {showMemoir && (
        <div className="modal-overlay" onClick={() => setShowMemoir(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>📖 回忆录</h2>
            <div className="memoir-content">{memoir}</div>
            <div className="modal-actions">
              <button onClick={downloadMemoir}>💾 下载</button>
              <button onClick={() => setShowMemoir(false)}>关闭</button>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        .container { max-width: 600px; margin: 0 auto; padding: 20px; min-height: 100vh; background: #f5f7fa; }
        header { text-align: center; padding: 20px 0; }
        h1 { color: #4A90D9; margin-bottom: 8px; }
        .subtitle { color: #666; }
        .chat-area { background: white; border-radius: 16px; padding: 20px; min-height: 300px; max-height: 50vh; overflow-y: auto; margin-bottom: 20px; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
        .empty-hint { text-align: center; color: #999; padding: 40px; }
        .hint-small { font-size: 12px; margin-top: 8px; }
        .transcript { background: #fff7e6; padding: 8px 12px; border-radius: 8px; font-size: 14px; color: #666; margin-top: 8px; }
        .message { margin-bottom: 16px; }
        .message.user { text-align: right; }
        .message-label { font-size: 12px; color: #999; margin-bottom: 4px; }
        .message-content { display: inline-block; background: #f0f0f0; padding: 12px 16px; border-radius: 12px; text-align: left; max-width: 80%; line-height: 1.6; }
        .message.ai .message-content { background: #e8f4ff; }
        .processing { display: flex; gap: 4px; }
        .processing .dot { animation: blink 1s infinite; color: #999; }
        @keyframes blink { 50% { opacity: 0.3; } }
        .controls { text-align: center; margin-bottom: 20px; }
        .record-btn { width: 120px; height: 120px; border-radius: 50%; border: none; background: #FF4D4F; color: white; font-size: 18px; font-weight: bold; cursor: pointer; box-shadow: 0 4px 20px rgba(255,77,79,0.4); transition: all 0.2s; }
        .record-btn:active, .record-btn.recording { transform: scale(1.1); background: #ff7875; }
        .record-btn:disabled { opacity: 0.5; }
        .actions { display: flex; gap: 12px; justify-content: center; }
        .action-btn { padding: 12px 24px; border: none; border-radius: 8px; background: #4A90D9; color: white; font-size: 14px; cursor: pointer; }
        .action-btn.secondary { background: #999; }
        .action-btn:disabled { opacity: 0.5; }
        .modal-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center; z-index: 100; }
        .modal { background: white; border-radius: 16px; padding: 24px; max-width: 90%; max-height: 80vh; overflow-y: auto; }
        .modal h2 { margin-bottom: 16px; color: #4A90D9; }
        .memoir-content { white-space: pre-wrap; line-height: 1.8; margin-bottom: 20px; }
        .modal-actions { display: flex; gap: 12px; justify-content: center; }
        .modal-actions button { padding: 10px 24px; border: none; border-radius: 8px; background: #4A90D9; color: white; cursor: pointer; }
        .modal-actions button:last-child { background: #999; }
      `}</style>
    </div>
  );
}
