import { useState, useRef, useEffect, FormEvent, FC } from "react";
import { auth, db } from "../firebase";
import { collection, query, orderBy, limit, addDoc, serverTimestamp, onSnapshot } from "firebase/firestore";
import { useAuthState } from "react-firebase-hooks/auth";
import { format } from "date-fns";
import { motion, AnimatePresence } from "motion/react";
import { Send, LogOut, User } from "lucide-react";

interface Message {
  id: string;
  text: string;
  createdAt: any;
  uid: string;
  photoURL: string;
  displayName: string;
}

export default function ChatRoom() {
  const dummy = useRef<HTMLDivElement>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [formValue, setFormValue] = useState("");
  const [user] = useAuthState(auth);

  useEffect(() => {
    const q = query(collection(db, "messages"), orderBy("createdAt"), limit(50));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs: Message[] = [];
      snapshot.forEach((doc) => {
        msgs.push({ ...doc.data(), id: doc.id } as Message);
      });
      setMessages(msgs);
      setTimeout(() => dummy.current?.scrollIntoView({ behavior: "smooth" }), 100);
    });

    return () => unsubscribe();
  }, []);

  const sendMessage = async (e: FormEvent) => {
    e.preventDefault();
    if (!formValue.trim() || !user) return;

    const { uid, photoURL, displayName } = user;

    await addDoc(collection(db, "messages"), {
      text: formValue,
      createdAt: serverTimestamp(),
      uid,
      photoURL,
      displayName
    });

    setFormValue("");
    dummy.current?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="flex flex-col h-screen bg-slate-900 relative overflow-hidden">
      {/* Background blobs */}
      <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] bg-indigo-600/20 rounded-full mix-blend-screen filter blur-[100px] opacity-30 animate-pulse"></div>
      <div className="absolute bottom-[-20%] right-[-10%] w-[500px] h-[500px] bg-purple-600/20 rounded-full mix-blend-screen filter blur-[100px] opacity-30 animate-pulse animation-delay-2000"></div>

      {/* Header */}
      <header className="relative z-10 flex items-center justify-between px-6 py-4 bg-white/5 backdrop-blur-md border-b border-white/10 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="w-3 h-3 rounded-full bg-green-400 shadow-[0_0_10px_rgba(74,222,128,0.5)]"></div>
          <h1 className="text-xl font-semibold text-white tracking-tight">Global Glass Chat</h1>
        </div>
        <button 
          onClick={() => auth.signOut()} 
          className="p-2 text-white/70 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
          title="Sign Out"
        >
          <LogOut className="w-5 h-5" />
        </button>
      </header>

      {/* Messages */}
      <main className="flex-1 overflow-y-auto p-4 relative z-10 scroll-smooth">
        <div className="max-w-3xl mx-auto space-y-6 pb-4">
          <AnimatePresence initial={false}>
            {messages.map((msg) => (
              <ChatMessage key={msg.id} message={msg} isOwn={msg.uid === user?.uid} />
            ))}
          </AnimatePresence>
          <div ref={dummy}></div>
        </div>
      </main>

      {/* Input */}
      <form onSubmit={sendMessage} className="relative z-10 p-4 bg-white/5 backdrop-blur-md border-t border-white/10">
        <div className="max-w-3xl mx-auto flex gap-3">
          <input
            value={formValue}
            onChange={(e) => setFormValue(e.target.value)}
            placeholder="Type a message..."
            className="flex-1 bg-white/5 border border-white/10 text-white placeholder-white/40 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-transparent transition-all"
          />
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            type="submit"
            disabled={!formValue.trim()}
            className="bg-indigo-600 hover:bg-indigo-500 text-white p-3 rounded-xl shadow-lg shadow-indigo-500/30 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <Send className="w-5 h-5" />
          </motion.button>
        </div>
      </form>
    </div>
  );
}

const ChatMessage: FC<{ message: Message; isOwn: boolean }> = ({ message, isOwn }) => {
  const { text, uid, photoURL, displayName, createdAt } = message;
  
  // Handle timestamp formatting safely
  let timeString = "";
  if (createdAt?.seconds) {
    timeString = format(new Date(createdAt.seconds * 1000), "h:mm a");
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      layout
      className={`flex gap-3 ${isOwn ? "flex-row-reverse" : "flex-row"}`}
    >
      <div className="flex-shrink-0 mt-1">
        {photoURL ? (
          <img src={photoURL} alt="Avatar" className="w-8 h-8 rounded-full border border-white/10 shadow-sm" referrerPolicy="no-referrer" />
        ) : (
          <div className="w-8 h-8 rounded-full bg-indigo-500/20 flex items-center justify-center border border-white/10">
            <User className="w-4 h-4 text-indigo-300" />
          </div>
        )}
      </div>
      
      <div className={`flex flex-col max-w-[75%] ${isOwn ? "items-end" : "items-start"}`}>
        <div className={`flex items-baseline gap-2 mb-1 px-1 ${isOwn ? "flex-row-reverse" : "flex-row"}`}>
          <span className="text-xs font-medium text-white/70">{displayName || "Anonymous"}</span>
          <span className="text-[10px] text-white/30">{timeString}</span>
        </div>
        
        <div
          className={`px-4 py-2.5 rounded-2xl shadow-sm backdrop-blur-sm border ${
            isOwn
              ? "bg-indigo-600/80 border-indigo-500/50 text-white rounded-tr-sm"
              : "bg-white/10 border-white/10 text-gray-100 rounded-tl-sm"
          }`}
        >
          <p className="leading-relaxed break-words">{text}</p>
        </div>
      </div>
    </motion.div>
  );
}
