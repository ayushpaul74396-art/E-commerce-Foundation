import { useState, useEffect, useRef } from "react";
import { MessageCircle, X, Send, Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { useGetChatHistory } from "@workspace/api-client-react";
import { Link } from "wouter";

export function AiChat() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  // Use a local ref for session ID, initialize from localStorage
  const sessionIdRef = useRef<string | null>(localStorage.getItem('stepstyle_chat_session'));

  const { data: history } = useGetChatHistory({ 
    query: { 
      enabled: !!sessionIdRef.current && isOpen,
      queryKey: ["getChatHistory"],
    } 
  });

  useEffect(() => {
    if (Array.isArray(history) && history.length > 0) {
      setMessages(history as any[]);
    }
  }, [history]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen]);

  const sendMessage = async (text: string) => {
    if (!text.trim()) return;

    // Generate a session ID on first message
    if (!sessionIdRef.current) {
      const newId = `session_${Date.now()}_${Math.random().toString(36).slice(2)}`;
      sessionIdRef.current = newId;
      localStorage.setItem('stepstyle_chat_session', newId);
    }

    const newMsg = { role: "user", content: text, id: Date.now() };
    setMessages(prev => [...prev, newMsg]);
    setInput("");
    setIsLoading(true);

    try {
      const response = await fetch('/api/chat/message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          message: text,
          sessionId: sessionIdRef.current
        })
      });

      if (!response.ok) throw new Error('Network response was not ok');
      
      const sessionId = response.headers.get('x-session-id');
      if (sessionId) {
        sessionIdRef.current = sessionId;
        localStorage.setItem('stepstyle_chat_session', sessionId);
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      
      if (!reader) return;

      let aiResponseText = "";
      setMessages(prev => [...prev, { role: "assistant", content: "", id: Date.now() + 1 }]);

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        
        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n\n');
        
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const dataStr = line.slice(6);
            if (dataStr === '[DONE]') continue;
            
            try {
              const data = JSON.parse(dataStr);
              if (data.content) {
                aiResponseText += data.content;
                setMessages(prev => {
                  const newMsgs = [...prev];
                  newMsgs[newMsgs.length - 1].content = aiResponseText;
                  if (data.products) {
                    newMsgs[newMsgs.length - 1].products = data.products;
                  }
                  return newMsgs;
                });
              }
            } catch (e) {
              console.error('Error parsing SSE data', e);
            }
          }
        }
      }
    } catch (error) {
      console.error("Chat error:", error);
      setMessages(prev => [...prev, { role: "assistant", content: "Sorry, I'm having trouble connecting right now. Please try again later.", id: Date.now() + 1 }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickReply = (text: string) => {
    sendMessage(text);
  };

  return (
    <>
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-50 h-14 w-14 rounded-full bg-primary text-white shadow-lg shadow-primary/30 flex items-center justify-center hover:scale-105 transition-transform active:scale-95 animate-in fade-in zoom-in duration-300"
        >
          <div className="absolute inset-0 rounded-full bg-primary animate-ping opacity-20"></div>
          <Sparkles className="h-6 w-6" />
        </button>
      )}

      {isOpen && (
        <Card className="fixed bottom-0 md:bottom-6 right-0 md:right-6 z-50 w-full md:w-[400px] h-[80dvh] md:h-[600px] max-h-screen flex flex-col shadow-2xl border-gray-200 overflow-hidden rounded-t-2xl md:rounded-2xl animate-in slide-in-from-bottom-10 md:slide-in-from-bottom-0 fade-in duration-300">
          <div className="h-14 bg-gradient-to-r from-primary to-[#ff6b8b] px-4 flex items-center justify-between text-white shrink-0">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-full bg-white/20 flex items-center justify-center">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <h3 className="font-bold text-sm">StepStyle Assistant</h3>
                <p className="text-[10px] text-white/80">Always here to help</p>
              </div>
            </div>
            <Button variant="ghost" size="icon" onClick={() => setIsOpen(false)} className="text-white hover:bg-white/20 rounded-full h-8 w-8">
              <X className="h-5 w-5" />
            </Button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 bg-gray-50 flex flex-col gap-4">
            {messages.length === 0 && (
              <div className="flex flex-col items-center justify-center h-full text-center space-y-4 opacity-70">
                <MessageCircle className="h-12 w-12 text-primary mb-2" />
                <p className="text-sm font-medium text-gray-600 max-w-[250px]">
                  Hi! I'm your StepStyle shopping assistant. How can I help you find the perfect pair of shoes today?
                </p>
                <div className="flex flex-wrap gap-2 justify-center mt-4">
                  <Badge onClick={() => handleQuickReply("Find running shoes")} className="cursor-pointer bg-white text-gray-700 border-gray-200 hover:bg-gray-100 hover:text-primary">Find running shoes</Badge>
                  <Badge onClick={() => handleQuickReply("Track my order")} className="cursor-pointer bg-white text-gray-700 border-gray-200 hover:bg-gray-100 hover:text-primary">Track my order</Badge>
                  <Badge onClick={() => handleQuickReply("Return policy")} className="cursor-pointer bg-white text-gray-700 border-gray-200 hover:bg-gray-100 hover:text-primary">Return policy</Badge>
                </div>
              </div>
            )}
            
            {messages.map((msg, i) => (
              <div key={i} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm ${msg.role === 'user' ? 'bg-gray-900 text-white rounded-tr-sm' : 'bg-white text-gray-800 border border-gray-100 shadow-sm rounded-tl-sm'}`}>
                  {msg.content}
                </div>
                {msg.products && msg.products.length > 0 && (
                  <div className="flex overflow-x-auto gap-2 w-full mt-2 pb-2 snap-x">
                    {msg.products.map((product: any) => (
                      <Link key={product.id} href={`/product/${product.id}`} className="shrink-0 w-[140px] bg-white rounded-lg border border-gray-100 shadow-sm overflow-hidden snap-start group block">
                        <div className="aspect-square bg-gray-100 relative">
                          <img src={product.images[0]} alt={product.title} className="w-full h-full object-cover mix-blend-multiply" />
                        </div>
                        <div className="p-2">
                          <h4 className="font-bold text-xs text-gray-900 truncate">{product.brand}</h4>
                          <p className="text-[10px] text-gray-500 truncate">{product.title}</p>
                          <div className="font-bold text-xs mt-1">₹{product.finalPrice}</div>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {isLoading && (
              <div className="flex items-start">
                <div className="bg-white border border-gray-100 shadow-sm rounded-2xl rounded-tl-sm px-4 py-3 flex gap-1 items-center">
                  <div className="w-1.5 h-1.5 bg-primary/60 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <div className="w-1.5 h-1.5 bg-primary/60 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <div className="w-1.5 h-1.5 bg-primary/60 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="p-3 bg-white border-t border-gray-100">
            <form 
              onSubmit={(e) => { e.preventDefault(); sendMessage(input); }}
              className="flex gap-2 items-center bg-gray-50 rounded-full pr-1 pl-4 py-1 border border-gray-200 focus-within:border-primary focus-within:ring-1 focus-within:ring-primary/20 transition-all"
            >
              <input
                type="text"
                placeholder="Ask me anything..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                className="flex-1 bg-transparent border-none outline-none text-sm placeholder:text-gray-400 py-2"
              />
              <Button type="submit" size="icon" disabled={!input.trim() || isLoading} className="h-8 w-8 rounded-full bg-primary hover:bg-primary/90 shrink-0">
                <Send className="h-4 w-4" />
              </Button>
            </form>
          </div>
        </Card>
      )}
    </>
  );
}

function Badge({ children, onClick, className }: any) {
  return (
    <span onClick={onClick} className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors ${className}`}>
      {children}
    </span>
  );
}
