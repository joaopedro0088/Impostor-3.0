/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Trophy, 
  Settings, 
  Play, 
  History, 
  User, 
  X, 
  Plus, 
  Camera, 
  Clock, 
  ShieldCheck, 
  Briefcase,
  Zap,
  ChevronLeft,
  Search,
  Sparkles,
  Eye,
  EyeOff,
  Medal,
  Activity,
  Trash2,
  Edit2,
  Share2,
  Volume2,
  Vibrate,
  List,
  Shield,
  Check,
  Crown,
  Skull,
  Target,
  Mic,
  SkipForward,
  Hash,
  Lock,
  CheckCircle,
  Fingerprint,
  FastForward,
  Palette,
  Instagram,
  Medal as MedalIcon
} from 'lucide-react';
import { Player, GameState, GameWord, Role, GameMode, Achievement, League, RandomEvent } from './types';
import { INITIAL_CATEGORIES, DEFAULT_WORDS, TITLES, ACHIEVEMENTS, UPDATE_LOGS } from './constants';
import { generateAIWords } from './services/aiService';

// --- UTILS ---
const playSound = (type: 'beep' | 'reveal' | 'win' | 'loss' | 'tension' | 'vote') => {
  try {
    const context = new (window.AudioContext || (window as any).webkitAudioContext)();
    const osc = context.createOscillator();
    const gain = context.createGain();
    
    osc.connect(gain);
    gain.connect(context.destination);
    
    const startTime = context.currentTime;
    
    if (type === 'beep') {
      osc.frequency.setValueAtTime(880, startTime);
      gain.gain.setValueAtTime(0.1, startTime);
      gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.1);
      osc.start(startTime);
      osc.stop(startTime + 0.1);
    } else if (type === 'vote') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(660, startTime);
      osc.frequency.exponentialRampToValueAtTime(440, startTime + 0.2);
      gain.gain.setValueAtTime(0.1, startTime);
      gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.2);
      osc.start(startTime);
      osc.stop(startTime + 0.2);
    } else if (type === 'reveal') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(220, startTime);
      osc.frequency.exponentialRampToValueAtTime(880, startTime + 0.5);
      gain.gain.setValueAtTime(0.2, startTime);
      gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.5);
      osc.start(startTime);
      osc.stop(startTime + 0.5);
    } else if (type === 'win') {
      // Celebratory Major Chord Arpeggio
      [523.25, 659.25, 783.99, 1046.50, 1318.51].forEach((freq, i) => {
        const o = context.createOscillator();
        const g = context.createGain();
        o.connect(g);
        g.connect(context.destination);
        o.type = 'triangle';
        o.frequency.setValueAtTime(freq, startTime + i * 0.15);
        g.gain.setValueAtTime(0.1, startTime + i * 0.15);
        g.gain.exponentialRampToValueAtTime(0.01, startTime + i * 0.15 + 0.4);
        o.start(startTime + i * 0.15);
        o.stop(startTime + i * 0.15 + 0.4);
      });
      // Bass resonance
      const boomy = context.createOscillator();
      const boomyGain = context.createGain();
      boomy.connect(boomyGain);
      boomyGain.connect(context.destination);
      boomy.frequency.setValueAtTime(130.81, startTime);
      boomyGain.gain.setValueAtTime(0.1, startTime);
      boomyGain.gain.exponentialRampToValueAtTime(0.01, startTime + 1);
      boomy.start(startTime);
      boomy.stop(startTime + 1);
    } else if (type === 'loss') {
      osc.frequency.setValueAtTime(200, startTime);
      osc.frequency.linearRampToValueAtTime(100, startTime + 0.5);
      gain.gain.setValueAtTime(0.2, startTime);
      gain.gain.linearRampToValueAtTime(0.01, startTime + 0.5);
      osc.start(startTime);
      osc.stop(startTime + 0.5);
    } else if (type === 'tension') {
      osc.frequency.setValueAtTime(440, startTime);
      gain.gain.setValueAtTime(0.05, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.1);
      osc.start(startTime);
      osc.stop(startTime + 0.1);
    }
  } catch (e) {
    console.warn("Audio Context not supported or allowed", e);
  }
};

const vibrate = (ms: number = 100) => {
  if (navigator.vibrate) navigator.vibrate(ms);
};

// --- COMPONENTS ---
const LeagueBadge = ({ league }: { league: League }) => {
  const configs = {
    'Bronze': { color: 'text-[#cd7f32]', icon: '🟤', bg: 'bg-[#cd7f32]/10' },
    'Prata': { color: 'text-[#c0c0c0]', icon: '⚪', bg: 'bg-[#c0c0c0]/10' },
    'Ouro': { color: 'text-[#ffd700]', icon: '🟡', bg: 'bg-[#ffd700]/10' },
    'Platina': { color: 'text-[#e5e4e2]', icon: '🔵', bg: 'bg-[#e5e4e2]/10' },
    'Diamante': { color: 'text-[#b9f2ff]', icon: '💎', bg: 'bg-[#b9f2ff]/20 shadow-[0_0_15px_rgba(185,242,255,0.3)]' }
  };
  const config = configs[league];
  return (
    <div className={`px-3 py-1 rounded-full ${config.bg} flex items-center gap-1.5 border border-white/5`}>
      <span className="text-xs">{config.icon}</span>
      <span className={`text-[10px] font-black uppercase tracking-widest ${config.color}`}>{league}</span>
    </div>
  );
};

const Confetti = () => (
  <div className="absolute inset-0 pointer-events-none overflow-hidden z-20">
    {[...Array(60)].map((_, i) => {
      const size = Math.random() * 8 + 4;
      const left = Math.random() * 100;
      const delay = Math.random() * 2;
      const duration = Math.random() * 2 + 3;
      return (
        <motion.div
          key={i}
          initial={{ top: -20, left: `${left}%`, opacity: 1, rotate: 0 }}
          animate={{ 
            top: '120%', 
            left: `${left + (Math.random() * 20 - 10)}%`, 
            rotate: Math.random() * 1080,
            opacity: [1, 1, 0] 
          }}
          transition={{ 
            duration: duration, 
            repeat: Infinity, 
            ease: 'circIn', 
            delay: delay 
          }}
          className={`absolute ${['bg-orange-500', 'bg-yellow-400', 'bg-white', 'bg-green-400', 'bg-blue-400', 'bg-pink-500'][i % 6]} rounded-sm`}
          style={{ width: size, height: size * 0.6 }}
        />
      );
    })}
  </div>
);

const SinisterGlow = () => (
  <div className="absolute inset-0 pointer-events-none overflow-hidden -z-10">
    <motion.div 
      animate={{ opacity: [0.1, 0.5, 0.1], scale: [1, 1.3, 1] }}
      transition={{ duration: 3, repeat: Infinity }}
      className="absolute inset-0 bg-red-900/40 blur-[130px]"
    />
    <motion.div 
      animate={{ 
        opacity: [0, 0.3, 0], 
        x: [-20, 20, -20],
        filter: ['hue-rotate(0deg)', 'hue-rotate(20deg)', 'hue-rotate(0deg)']
      }}
      transition={{ duration: 0.15, repeat: Infinity }}
      className="absolute inset-0 bg-red-600/10"
    />
  </div>
);

const HighTechBackground = () => (
  <div className="fixed inset-0 pointer-events-none overflow-hidden -z-20">
    {/* Atmospheric Gradients */}
    <div className="absolute inset-0 opacity-40">
      <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-orange-900/20 blur-[120px] rounded-full" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] bg-blue-900/10 blur-[150px] rounded-full" />
    </div>
    
    {/* HUD Grid */}
    <div 
      className="absolute inset-0 opacity-[0.03]" 
      style={{ 
        backgroundImage: `linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)`,
        backgroundSize: '40px 40px'
      }} 
    />

    {/* Scanning Line */}
    <div className="scanline" />

    {/* Floating HUD Elements */}
    <div className="absolute inset-0 pointer-events-none">
       <div className="absolute top-12 left-12 w-32 h-px bg-white/10" />
       <div className="absolute top-12 left-12 w-px h-32 bg-white/10" />
       <div className="absolute bottom-12 right-12 w-32 h-px bg-white/10" />
       <div className="absolute bottom-12 right-12 w-px h-32 bg-white/10" />
       
       <div className="absolute top-1/2 left-10 -translate-y-1/2 flex flex-col gap-8 opacity-10">
          {[...Array(5)].map((_, i) => (
             <div key={i} className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-white" />
                <div className="w-12 h-px bg-white" />
             </div>
          ))}
       </div>
    </div>
  </div>
);

export default function App() {
  // --- STATE ---
  const [players, setPlayers] = useState<Player[]>(() => {
    const saved = localStorage.getItem('fox_players');
    if (saved) {
      const parsed = JSON.parse(saved);
      // Migrate old players to V2
      return parsed.map((p: any) => ({
        ...p,
        losses: p.losses || 0,
        league: p.league || 'Bronze',
        streak: p.streak || 0,
        currentTitle: p.currentTitle || p.titles?.[0] || 'Novato',
        customization: p.customization || { nameColor: '#ffffff', frameColor: 'transparent', avatarUrl: null },
        stats: {
          ...p.stats,
          gamesPlayed: p.stats?.gamesPlayed || 0,
          impostorWins: p.stats?.impostorWins || 0,
          civilWins: p.stats?.civilWins || 0,
          correctVotes: p.stats?.correctVotes || 0,
          wordGuesses: p.stats?.wordGuesses || 0,
          zeroVotesWins: p.stats?.zeroVotesWins || 0,
          timesEliminatedBy: p.stats?.timesEliminatedBy || {},
          categoryWins: p.stats?.categoryWins || {}
        },
        achievements: p.achievements || ACHIEVEMENTS.map(a => ({ ...a, unlocked: false }))
      }));
    }
    return [
      { id: '1', name: 'Raposa 1', photo: null, customization: { nameColor: '#ffffff', frameColor: 'transparent', avatarUrl: null }, xp: 0, level: 1, league: 'Bronze', wins: 0, losses: 0, streak: 0, titles: ['Novato'], currentTitle: 'Novato', history: [], stats: { gamesPlayed: 0, impostorWins: 0, civilWins: 0, correctVotes: 0, wordGuesses: 0, zeroVotesWins: 0, timesEliminatedBy: {}, categoryWins: {} }, achievements: ACHIEVEMENTS.map(a => ({ ...a, unlocked: false })) },
      { id: '2', name: 'Raposa 2', photo: null, customization: { nameColor: '#ffffff', frameColor: 'transparent', avatarUrl: null }, xp: 0, level: 1, league: 'Bronze', wins: 0, losses: 0, streak: 0, titles: ['Novato'], currentTitle: 'Novato', history: [], stats: { gamesPlayed: 0, impostorWins: 0, civilWins: 0, correctVotes: 0, wordGuesses: 0, zeroVotesWins: 0, timesEliminatedBy: {}, categoryWins: {} }, achievements: ACHIEVEMENTS.map(a => ({ ...a, unlocked: false })) },
      { id: '3', name: 'Raposa 3', photo: null, customization: { nameColor: '#ffffff', frameColor: 'transparent', avatarUrl: null }, xp: 0, level: 1, league: 'Bronze', wins: 0, losses: 0, streak: 0, titles: ['Novato'], currentTitle: 'Novato', history: [], stats: { gamesPlayed: 0, impostorWins: 0, civilWins: 0, correctVotes: 0, wordGuesses: 0, zeroVotesWins: 0, timesEliminatedBy: {}, categoryWins: {} }, achievements: ACHIEVEMENTS.map(a => ({ ...a, unlocked: false })) }
    ];
  });

  const [screen, setScreen] = useState<'home' | 'setup' | 'match-config' | 'reveal' | 'playing' | 'voting' | 'guessing' | 'result' | 'leaderboard' | 'history' | 'ai-lab' | 'avatar-editor' | 'profile' | 'achievements' | 'update-logs' | 'admin-dashboard' | 'admin-login' | 'voting-results' | 'credits' | 'camera'>('home');
  const [cameraPlayerId, setCameraPlayerId] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);
  const [passNext, setPassNext] = useState(false);
  const [customizingPlayerId, setCustomizingPlayerId] = useState<string | null>(null);
  const [comparingWithPlayerId, setComparingWithPlayerId] = useState<string | null>(null);
  const [rankTab, setRankTab] = useState<'geral' | 'impostor' | 'civil' | 'tema'>('geral');
  const [rankTheme, setRankTheme] = useState(INITIAL_CATEGORIES[0]);
  const [searchTerm, setSearchTerm] = useState('');
  const [gameState, setGameState] = useState<Partial<GameState>>({
    mode: 'classico',
    randomEvent: null,
    votes: {},
    lastWords: [],
    blacklist: [],
    config: {
      discussionTime: 120,
      impostorCount: 1,
      hasDetective: false,
      categories: ['Objetos 📦'],
      showVotes: true,
      secretVoting: false,
      impostorSeesCategory: true,
      impostorSeesHint: true,
      eventsEnabled: true
    }
  });

  const [showTutorial, setShowTutorial] = useState(false);
  const [tutorialStep, setTutorialStep] = useState(0);

  const tutorialSteps = [
    {
      title: "Boas-vindas!",
      content: "O Fox Impostor é um jogo social de dedução. Seu objetivo? Descobrir quem é a raposa infiltrada na sua alcatéia antes que seja tarde demais!",
      icon: <Sparkles className="text-orange-500" size={48} />
    },
    {
      title: "Papéis do Jogo",
      content: "Os Civis recebem uma palavra secreta. O Impostor não recebe nada (ou apenas uma dica), e deve fingir que sabe do que todos estão falando!",
      icon: <ShieldCheck className="text-green-500" size={48} />
    },
    {
      title: "Configuração IA",
      content: "Você pode usar temas prontos ou criar seus próprios usando a Inteligência Artificial Gemini no Laboratório AI!",
      icon: <Zap className="text-yellow-500" size={48} />
    },
    {
      title: "Fase de Discussão",
      content: "Todos discutem a palavra por um tempo determinado. Dê pistas sutis! Se for óbvio demais, o Impostor adivinha. Se for vago demais, seus amigos podem suspeitar de você.",
      icon: <Mic className="text-blue-500" size={48} />
    },
    {
      title: "Votação Crítica",
      content: "Chegou a hora da verdade! Todos votam em quem acham ser o Impostor. Se a maioria votar no culpado, ele é revelado!",
      icon: <Target className="text-red-500" size={48} />
    },
    {
      title: "A Última Chance",
      content: "Se o Impostor for descoberto, ele ainda tem uma chance: adivinhar a palavra secreta. Se ele acertar, ele escapa e vence!",
      icon: <Skull className="text-gray-400" size={48} />
    },
    {
      title: "Progressão e Estilo",
      content: "Ganhe partidas para subir de liga, desbloquear títulos e personalizar seu avatar. Boa sorte, Raposa!",
      icon: <Trophy className="text-yellow-400" size={48} />
    }
  ];

  const nextTutorial = () => {
    if (tutorialStep < tutorialSteps.length - 1) {
      setTutorialStep(tutorialStep + 1);
    } else {
      setShowTutorial(false);
      setTutorialStep(0);
    }
    vibrate(50);
  };

  const prevTutorial = () => {
    if (tutorialStep > 0) {
      setTutorialStep(tutorialStep - 1);
    }
    vibrate(50);
  };

  const TutorialOverlay = () => (
    <AnimatePresence>
      {showTutorial && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/90 backdrop-blur-md"
        >
          <motion.div
            initial={{ scale: 0.9, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            className="w-full max-w-sm bg-[#18181b] rounded-[40px] border border-white/10 p-8 relative overflow-hidden shadow-2xl"
          >
            {/* Progress Bar */}
            <div className="absolute top-0 left-0 w-full h-1 flex gap-1 px-1 mt-0">
              {tutorialSteps.map((_, i) => (
                <div 
                  key={i} 
                  className={`flex-1 h-full rounded-full transition-all duration-300 ${i <= tutorialStep ? 'bg-orange-500' : 'bg-white/10'}`}
                />
              ))}
            </div>

            <button 
              onClick={() => setShowTutorial(false)}
              className="absolute top-6 right-6 p-2 text-gray-500 hover:text-white transition-colors"
            >
              <X size={20} />
            </button>

            <div className="flex flex-col items-center text-center space-y-6 py-4">
              <motion.div 
                key={tutorialStep}
                initial={{ scale: 0.5, rotate: -10, opacity: 0 }}
                animate={{ scale: 1, rotate: 0, opacity: 1 }}
                className="w-24 h-24 bg-white/5 rounded-3xl flex items-center justify-center shadow-inner"
              >
                {tutorialSteps[tutorialStep].icon}
              </motion.div>

              <div className="space-y-3">
                <h3 className="text-2xl font-black italic tracking-tighter text-white">
                  {tutorialSteps[tutorialStep].title}
                </h3>
                <p className="text-gray-400 text-sm leading-relaxed font-medium">
                  {tutorialSteps[tutorialStep].content}
                </p>
              </div>

              <div className="flex gap-3 w-full pt-4">
                {tutorialStep > 0 && (
                  <button 
                    onClick={prevTutorial}
                    className="flex-1 py-4 bg-white/5 border border-white/5 text-gray-400 font-bold rounded-2xl hover:bg-white/10 transition-all"
                  >
                    Voltar
                  </button>
                )}
                <button 
                  onClick={nextTutorial}
                  className="flex-[2] py-4 bg-orange-500 text-black font-black rounded-2xl shadow-lg active:scale-95 transition-all uppercase text-xs tracking-widest"
                >
                  {tutorialStep === tutorialSteps.length - 1 ? 'Entendido!' : 'Próximo'}
                </button>
              </div>
            </div>
            
            <div className="text-[10px] font-black text-gray-600 uppercase tracking-widest mt-4">
              Passo {tutorialStep + 1} de {tutorialSteps.length}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
  const [currentTurn, setCurrentTurn] = useState(0);
  const [timeLeft, setTimeLeft] = useState(120);
  const [revealMode, setRevealMode] = useState(false);
  const [protectionUp, setProtectionUp] = useState(false);
  const [aiGenerating, setAiGenerating] = useState(false);
  const [customWordPool, setCustomWordPool] = useState<Record<string, GameWord[]>>(() => {
    const saved = localStorage.getItem('fox_word_pool');
    return saved ? JSON.parse(saved) : DEFAULT_WORDS;
  });

  // --- REFS ---
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // --- PERSISTENCE ---
  useEffect(() => {
    localStorage.setItem('fox_players', JSON.stringify(players));
  }, [players]);

  useEffect(() => {
    localStorage.setItem('fox_word_pool', JSON.stringify(customWordPool));
  }, [customWordPool]);

  // --- DATA MANAGEMENT ---
  const exportData = () => {
    const data = {
      players,
      customWordPool,
      gameState: { config: gameState.config }
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fox-app-data-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importData = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const json = JSON.parse(e.target.result as string);
        if (json.players) setPlayers(json.players);
        if (json.customWordPool) setCustomWordPool(json.customWordPool);
        if (json.gameState?.config) setGameState(prev => ({ ...prev, config: { ...prev.config, ...json.gameState.config } }));
        alert("SISTEMA RESTAURADO: Dados importados com sucesso!");
      } catch (err) {
        alert("Erro ao importar arquivo. Certifique-se de que é um JSON válido.");
      }
    };
    reader.readAsText(file);
  };

  const resetGame = () => {
    setGameState(prev => ({
      ...prev,
      status: 'idle',
      currentWord: undefined,
      impostors: [],
      detective: undefined,
      votes: {},
      eliminated: [],
      currentPlayerIdx: 0,
      hint: '',
    }));
  };
  const resetRanking = () => {
    if (confirm("Deseja resetar todo o ranking e progresso dos jogadores?")) {
      setPlayers(prev => prev.map(p => ({
        ...p,
        xp: 0,
        level: 1,
        wins: 0,
        losses: 0,
        history: [],
        stats: { gamesPlayed: 0, impostorWins: 0, civilWins: 0, correctVotes: 0, wordGuesses: 0, zeroVotesWins: 0 },
        titles: ['Novato'],
        currentTitle: 'Novato',
        achievements: ACHIEVEMENTS.map(a => ({ ...a, unlocked: false }))
      })));
    }
  };

  const resetWordPool = () => {
    if (confirm("Resetar biblioteca de palavras para o padrão? Isso apagará temas personalizados.")) {
      setCustomWordPool(DEFAULT_WORDS);
    }
  };

  // --- UTILS ---
  const addPlayer = () => {
    const newCount = players.length + 1;
    setPlayers([...players, { 
      id: Math.random().toString(36), 
      name: `Raposa ${newCount}`, 
      photo: null, 
      customization: { nameColor: '#ffffff', frameColor: 'transparent', avatarUrl: null },
      xp: 0, 
      level: 1, 
      league: 'Bronze',
      wins: 0, 
      losses: 0,
      streak: 0,
      currentTitle: 'Novato',
      stats: { gamesPlayed: 0, impostorWins: 0, civilWins: 0, correctVotes: 0, wordGuesses: 0, zeroVotesWins: 0, timesEliminatedBy: {} },
      achievements: ACHIEVEMENTS.map(a => ({ ...a, unlocked: false })),
      titles: ['Novato'], 
      history: [] 
    }]);
  };

  const updatePlayerName = (id: string, name: string) => {
    setPlayers(players.map(p => p.id === id ? { ...p, name: name.slice(0, 15) } : p));
  };

  const startCamera = async (playerId: string) => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { 
          facingMode: 'user',
          width: { ideal: 720 },
          height: { ideal: 720 }
        } 
      });
      setCameraStream(stream);
      setCameraPlayerId(playerId);
      setScreen('camera');
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      alert("⚠️ ERRO DE ACESSO: Não foi possível acessar a câmera. Verifique as permissões do seu navegador.");
      console.error(err);
    }
  };

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      setCameraStream(null);
    }
    setCameraPlayerId(null);
    setCountdown(null);
    setIsCapturing(false);
  };

  const capturePhoto = () => {
    if (!videoRef.current || isCapturing) return;
    
    setIsCapturing(true);
    setCountdown(3);
    
    let count = 3;
    const interval = setInterval(() => {
      count--;
      setCountdown(count);
      vibrate(50);
      if (count === 0) {
        clearInterval(interval);
        
        // Final capture
        const canvas = document.createElement('canvas');
        const video = videoRef.current!;
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          // Flip horizontally for user camera
          ctx.translate(canvas.width, 0);
          ctx.scale(-1, 1);
          ctx.drawImage(video, 0, 0);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
          
          setPlayers(prev => prev.map(p => p.id === cameraPlayerId ? { ...p, photo: dataUrl } : p));
          vibrate(200);
          setTimeout(() => {
            stopCamera();
            setScreen('setup');
          }, 500);
        }
      }
    }, 1000);
  };
  const handlePhotoUpload = (playerId: string) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = (e: any) => {
      const file = e.target.files[0];
      if (file) {
        if (file.size > 2 * 1024 * 1024) {
          alert("📸 AVISO: A imagem é muito pesada!\nO limite para o sistema é de 2MB para garantir performance.");
          return;
        }
        const reader = new FileReader();
        reader.onload = (readerEvent) => {
          const content = readerEvent.target?.result as string;
          setPlayers(prev => prev.map(x => x.id === playerId ? { ...x, photo: content } : x));
          vibrate(50);
        };
        reader.readAsDataURL(file);
      }
    };
    input.click();
  };

  const removePlayer = (id: string) => {
    if (players.length > 3) setPlayers(players.filter(p => p.id !== id));
  };

  const toggleCategory = (cat: string) => {
    const current = gameState.config?.categories || [];
    const next = current.includes(cat) 
      ? (current.length > 1 ? current.filter(c => c !== cat) : current)
      : [...current, cat];
    setGameState({ ...gameState, config: { ...gameState.config!, categories: next } });
  };

  const getAvatarUrl = (player: Player) => {
    if (player.photo) return player.photo;
    const config = player.avatarConfig || { seed: player.id };
    const params = new URLSearchParams({
      seed: config.seed,
      ...Object.fromEntries(Object.entries(config).filter(([k, v]) => k !== 'seed' && v))
    });
    return `https://api.dicebear.com/7.x/avataaars/svg?${params.toString()}`;
  };

  const getTier = (xp: number) => {
    if (xp >= 2001) return { name: 'ELITE', color: 'text-purple-500', bg: 'bg-purple-500/10', border: 'border-purple-500/30' };
    if (xp >= 1001) return { name: 'DIAMANTE', color: 'text-blue-400', bg: 'bg-blue-400/10', border: 'border-blue-400/30' };
    if (xp >= 601) return { name: 'PLATINA', color: 'text-cyan-400', bg: 'bg-cyan-400/10', border: 'border-cyan-400/30' };
    if (xp >= 301) return { name: 'OURO', color: 'text-yellow-500', bg: 'bg-yellow-500/10', border: 'border-yellow-500/30' };
    if (xp >= 101) return { name: 'PRATA', color: 'text-gray-400', bg: 'bg-gray-400/10', border: 'border-gray-400/30' };
    return { name: 'BRONZE', color: 'text-orange-900', bg: 'bg-orange-900/10', border: 'border-orange-900/30' };
  };

  const TierBadge = ({ xp, className = "" }: { xp: number, className?: string }) => {
    const tier = getTier(xp);
    return (
      <div className={`px-2 py-0.5 rounded-lg border ${tier.bg} ${tier.border} ${className}`}>
        <span className={`text-[7px] font-black uppercase tracking-widest ${tier.color}`}>{tier.name}</span>
      </div>
    );
  };

  const AVATAR_OPTIONS = {
    topType: ['NoHair', 'Hat', 'WinterHat1', 'LongHairBigHair', 'LongHairBob', 'ShortHairTheCaesar', 'ShortHairDreads01'],
    accessoriesType: ['Blank', 'Kurt', 'Round', 'Sunglasses', 'Wayfarers'],
    clotheType: ['BlazerShirt', 'GraphicShirt', 'Hoodie', 'ShirtCrewNeck'],
    eyeType: ['Default', 'Hearts', 'Side', 'Squint', 'Wink'],
    mouthType: ['Default', 'Smile', 'Tongue', 'Twinkle'],
    skinColor: ['Pale', 'Light', 'Tanned', 'Brown', 'DarkBrown', 'Black']
  };

  const updateAvatarConfig = (playerId: string, key: string, value: string) => {
    setPlayers(prev => prev.map(p => {
      if (p.id === playerId) {
        return {
          ...p,
          avatarConfig: {
            seed: p.id,
            ...(p.avatarConfig || {}),
            [key]: value
          }
        };
      }
      return p;
    }));
  };

  const handleGenerateAI = async (theme: string) => {
    setAiGenerating(true);
    try {
      const words = await generateAIWords(theme);
      if (words.length > 0) {
        setCustomWordPool(prev => ({ ...prev, [theme]: words }));
        alert(`TEMA "${theme.toUpperCase()}" CRIADO!\n${words.length} palavras adicionadas à biblioteca.`);
      }
    } catch (error) {
      alert("Falha na conexão com Gemini. Verifique sua chave API.");
    } finally {
      setAiGenerating(false);
    }
  };

  // --- GAME LOGIC ---
  const startGame = () => {
    const cats = gameState.config?.categories || [];
    let pool: GameWord[] = [];
    cats.forEach(c => {
      if (customWordPool[c]) pool = [...pool, ...customWordPool[c]];
    });

    if (pool.length === 0) return alert("Nenhuma palavra encontrada nessas categorias!");

    // Anti-repetition logic
    let availableWords = pool.filter(w => !gameState.lastWords?.includes(w.word) && !gameState.blacklist?.includes(w.word));
    if (availableWords.length === 0) {
      availableWords = pool.filter(w => !gameState.blacklist?.includes(w.word)); // Try without lastWords if all were used
      if (availableWords.length === 0) return alert("Pânico! Todas as palavras dessa categoria estão na Blacklist!");
      setGameState(prev => ({ ...prev, lastWords: [] }));
    }

    const word = availableWords[Math.floor(Math.random() * availableWords.length)];
    const shuffed = [...players].sort(() => 0.5 - Math.random());
    
    // Game Modes Logic
    let impCount = gameState.config?.impostorCount || 1;
    let discTime = gameState.config?.discussionTime || 120;
    
    if (gameState.mode === 'rapido') discTime = 30;
    if (gameState.mode === 'duplo') impCount = 2;
    if (gameState.mode === 'caos') {
      impCount = Math.random() > 0.5 ? 1 : 2;
      discTime = Math.floor(Math.random() * 90) + 30;
    }

    // Random Events (15% chance in classic, 30% in chaos)
    const eventChance = gameState.mode === 'caos' ? 0.3 : 0.15;
    let event: RandomEvent = null;
    if (gameState.config?.eventsEnabled && Math.random() < eventChance) {
      const events: RandomEvent[] = ['silêncio', 'confusão'];
      event = events[Math.floor(Math.random() * events.length)];
    }

    const impIds = shuffed.slice(0, impCount).map(p => p.id);
    const detId = gameState.config?.hasDetective ? shuffed.find(p => !impIds.includes(p.id))?.id : null;

    setGameState(prev => ({
      ...prev,
      status: 'reveal',
      currentWord: word,
      impostors: impIds,
      detective: detId || undefined,
      currentPlayerIdx: 0,
      timer: discTime,
      randomEvent: event,
      votes: {},
      lastWords: Array.from(new Set([...(prev.lastWords || []), word.word])).slice(-15)
    }));
    setCurrentTurn(0);
    setVotingTurn(0);
    setSelectedVote(null);
    setProtectionUp(true);
    setScreen('reveal');
  };

  const handleRevealNext = () => {
    if (revealMode) return;
    if (currentTurn < players.length - 1) {
      setCurrentTurn(currentTurn + 1);
      setProtectionUp(true);
      setPassNext(true); // Large next player announcement
      playSound('reveal');
    } else {
      setCurrentTurn(0);
      setTimeLeft(gameState.timer || 120);
      setScreen('game-summary'); // Go to summary before playing
    }
  };

  const startTimer = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 10) {
          playSound('tension');
          if (prev <= 5) vibrate(200);
        }
        if (prev <= 1) {
          clearInterval(timerRef.current!);
          setVotingTurn(0);
          setSelectedVote(null);
          setScreen('voting');
          playSound('beep');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const [votingTurn, setVotingTurn] = useState(0);
  const [selectedVote, setSelectedVote] = useState<string | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);

  const handleVoteSelection = (votedId: string) => {
    setSelectedVote(votedId);
    vibrate(50);
  };

  const confirmVote = () => {
    if (!selectedVote || isConfirming) return;
    setIsConfirming(true);
    playSound('vote');
    vibrate(100);

    setTimeout(() => {
      const voter = players[votingTurn];
      setGameState(prev => ({
        ...prev,
        votes: { ...(prev.votes || {}), [voter.id]: selectedVote }
      }));
      
      setIsConfirming(false);
      if (votingTurn < players.length - 1) {
        setVotingTurn(votingTurn + 1);
        setSelectedVote(null);
        setProtectionUp(true);
      } else {
        processVotes();
      }
    }, 800);
  };

  const processVotes = () => {
    setScreen('voting-results');
  };

  const skipToVoting = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setVotingTurn(0);
    setGameState(prev => ({ ...prev, votes: {} }));
    setScreen('voting');
  };

  const handleRevealElimination = () => {
    const counts: Record<string, number> = {};
    Object.values(gameState.votes || {}).forEach(vid => {
      const id = vid as string;
      counts[id] = (counts[id] || 0) + 1;
    });
    const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    const winnerId = sorted[0]?.[0];

    if (!winnerId) return;

    const isImpostor = gameState.impostors?.includes(winnerId);
    if (isImpostor) {
      setPlayers(prev => prev.map(p => {
        if (!gameState.impostors?.includes(p.id)) {
          return { ...p, stats: { ...p.stats, correctVotes: (p.stats.correctVotes || 0) + 1 } };
        }
        return p;
      }));
      playSound('reveal');
      setScreen('guessing');
    } else {
      playSound('loss');
      endGame('impostor', "O civil foi eliminado! O Impostor venceu!");
    }
  };

  const handleGuess = (word: string) => {
    const correct = word.toLowerCase().trim() === gameState.currentWord?.word.toLowerCase().trim();
    endGame(correct ? 'impostor' : 'civil', correct ? "O Impostor adivinhou a palavra!" : "O Impostor errou a palavra!", correct);
  };

  const endGame = (winner: 'impostor' | 'civil', message: string, isCorrectGuess: boolean = false) => {
    setGameState({ ...gameState, status: 'result' });
    setScreen('result');
    if (winner === 'impostor') playSound('loss'); else playSound('win');

    setPlayers(prev => prev.map(p => {
      const isImp = gameState.impostors?.includes(p.id);
      const win = (winner === 'impostor' && isImp) || (winner === 'civil' && !isImp);
      
      const xpGain = win ? 300 : -150;
      const newXp = Math.max(0, p.xp + xpGain);
      
      // League calculation
      let newLeague: 'Bronze' | 'Prata' | 'Ouro' | 'Platina' | 'Diamante' = 'Bronze';
      if (newXp > 15000) newLeague = 'Diamante';
      else if (newXp > 7000) newLeague = 'Platina';
      else if (newXp > 3000) newLeague = 'Ouro';
      else if (newXp > 1000) newLeague = 'Prata';

      const newLevel = Math.floor(newXp / 500) + 1;
      const history = [...p.history, win ? 'W' as const : 'L' as const].slice(-10);
      
      // Streak Calculation
      let newStreak = win ? (p.streak > 0 ? p.streak + 1 : 1) : (p.streak < 0 ? p.streak - 1 : -1);

      const newStats = {
        ...p.stats,
        gamesPlayed: (p.stats.gamesPlayed || 0) + 1,
        impostorWins: (p.stats.impostorWins || 0) + (isImp && win ? 1 : 0),
        civilWins: (p.stats.civilWins || 0) + (!isImp && win ? 1 : 0),
        wordGuesses: (p.stats.wordGuesses || 0) + (isImp && isCorrectGuess ? 1 : 0)
      };

      // Rival Calculation (who eliminated this player this game)
      const counts: Record<string, number> = {};
      Object.values(gameState.votes || {}).forEach(vid => {
        const id = vid as string;
        counts[id] = (counts[id] || 0) + 1;
      });
      const sortedEliminated = Object.entries(counts).sort((a, b) => b[1] - a[1]);
      const eliminatedId = sortedEliminated[0]?.[0];
      
      const updatedTimesEliminatedBy: Record<string, number> = { ...p.stats.timesEliminatedBy };
      if (eliminatedId === p.id) {
        // Find everyone who voted for p
        Object.entries(gameState.votes || {}).forEach(([voterId, votedId]) => {
          if (votedId === p.id) {
            updatedTimesEliminatedBy[voterId] = (updatedTimesEliminatedBy[voterId] || 0) + 1;
          }
        });
      }

      // New stats with rivals and category wins
      const currentCategory = gameState.currentWord?.category || 'Geral';
      const updatedCategoryWins = { ...p.stats.categoryWins };
      if (win) {
        updatedCategoryWins[currentCategory] = (updatedCategoryWins[currentCategory] || 0) + 1;
      }
      
      const finalStats = { ...newStats, timesEliminatedBy: updatedTimesEliminatedBy, categoryWins: updatedCategoryWins };

      // Identify Rival
      let newRivalId = p.rivalId;
      const rivalEntries = Object.entries(updatedTimesEliminatedBy).sort((a, b) => b[1] - a[1]);
      if (rivalEntries.length > 0 && rivalEntries[0][1] >= 2) {
        newRivalId = rivalEntries[0][0];
      }

      const newAchievements = p.achievements.map(a => {
        if (a.unlocked) return a;
        if (a.id === '10_imp_hits' && finalStats.correctVotes >= 10) return { ...a, unlocked: true };
        if (a.id === '5_imp_wins' && finalStats.impostorWins >= 5) return { ...a, unlocked: true };
        if (a.id === '20_games' && finalStats.gamesPlayed >= 20) return { ...a, unlocked: true };
        if (a.id === 'guess_word' && finalStats.wordGuesses >= 1) return { ...a, unlocked: true };
        return a;
      });

      return {
        ...p,
        xp: newXp,
        level: newLevel,
        league: newLeague,
        wins: win ? p.wins + 1 : p.wins,
        losses: !win ? p.losses + 1 : p.losses,
        streak: newStreak,
        history,
        stats: finalStats,
        rivalId: newRivalId,
        achievements: newAchievements,
        titles: Array.from(new Set([...p.titles, TITLES[Math.min(newLevel - 1, TITLES.length - 1)]]))
      };
    }));
  };

  // --- AI FEATURES ---
  useEffect(() => {
    if (screen === 'camera' && cameraStream && videoRef.current) {
      videoRef.current.srcObject = cameraStream;
    }
  }, [screen, cameraStream]);

  const shareResult = () => {
    const msg = `Fulano era o impostor 🦊. A palavra era: ${gameState.currentWord?.word}. Jogue Fox Impostor também!`;
    const url = `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank');
  };

  const addWordToCategory = (cat: string, word: string, hint: string) => {
    setCustomWordPool(prev => ({
      ...prev,
      [cat]: [...(prev[cat] || []), { word, hint, category: cat, difficulty: 'facil' }]
    }));
  };

  const removeWordFromCategory = (cat: string, wordStr: string) => {
    setCustomWordPool(prev => ({
      ...prev,
      [cat]: prev[cat].filter(w => w.word !== wordStr)
    }));
  };

  return (
    <div className="min-h-screen bg-[#09090b] text-[#fafafa] font-sans selection:bg-orange-500/30 overflow-x-hidden relative">
      {/* Dynamic Background */}
      <div className="fixed inset-0 pointer-events-none opacity-20">
        <div className="absolute top-[-10%] right-[-10%] w-[500px] h-[500px] bg-orange-600 rounded-full blur-[120px] animate-pulse" />
        <div className="absolute bottom-[-10%] left-[-10%] w-[400px] h-[400px] bg-amber-800 rounded-full blur-[100px]" />
      </div>

      <main className="container mx-auto max-w-lg px-6 py-12 relative z-10 min-h-screen flex flex-col">
        <HighTechBackground />
        <TutorialOverlay />
        {/* Global Navigation - Home Only */}
        {screen === 'home' && (
          <>
            <div className="absolute top-0 left-0 p-6">
              <a 
                href="https://instagram.com/jaoxx_99" 
                target="_blank" 
                rel="noreferrer"
                className="p-3 bg-[#2d1a04] border border-white/5 rounded-2xl text-gray-400 hover:text-pink-500 hover:border-pink-500/30 transition-all flex items-center gap-2 group"
              >
                <Instagram size={20} />
                <span className="text-[10px] font-black uppercase tracking-widest hidden group-hover:block transition-all">Criador</span>
              </a>
            </div>
            <div className="absolute top-0 right-0 p-6 flex gap-3">
             <button 
              onClick={() => setScreen('match-config')}
              className="p-3 bg-[#18181b] border border-white/5 rounded-2xl text-gray-400 hover:text-orange-500 hover:border-orange-500/30 transition-all"
            >
              <Settings size={20} />
            </button>
            <button 
              onClick={() => setScreen('admin-login')}
              className="p-3 bg-[#18181b] border border-white/5 rounded-2xl text-gray-400 hover:text-orange-500 hover:border-orange-500/30 transition-all"
            >
              <Shield size={20} />
            </button>
          </div>
          </>
        )}

        <AnimatePresence mode="wait">
          
          {/* HOME SCREEN */}
          {screen === 'home' && (
            <motion.div 
              key="home"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="flex flex-col items-center text-center space-y-12 py-12"
            >
               <div className="space-y-1 relative group">
                <motion.h1 
                  animate={{ 
                    textShadow: [
                      "0 0 0px rgba(255,255,255,0)",
                      "2px 2px 0px rgba(255,0,0,0.5), -2px -2px 0px rgba(0,255,255,0.5)",
                      "0 0 0px rgba(255,255,255,0)"
                    ]
                  }}
                  transition={{ duration: 0.2, repeat: Infinity, repeatDelay: 5 }}
                  className="text-6xl font-black italic tracking-tighter text-white drop-shadow-[0_0_15px_rgba(255,255,255,0.2)]"
                >
                  FOX IMPOSTOR
                </motion.h1>
                <p className="text-[10px] font-black text-orange-500 uppercase tracking-[0.6em] opacity-80 scan-text">Infiltração Sistêmica V3.0</p>
               </div>
              
              {/* Status Bar */}
              <div className="flex gap-2 w-full justify-center">
                 <div className="px-5 py-2.5 hud-glass rounded-2xl flex items-center gap-3">
                    <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">SISTEMA ONLINE</span>
                    <div className="w-px h-3 bg-white/10" />
                    {players[0]?.history?.length > 0 ? (
                      <span className={`text-[10px] font-black uppercase tracking-widest ${players[0].history[players[0].history.length - 1] === 'W' ? 'text-green-500' : 'text-red-500'}`}>
                        {players[0].history[players[0].history.length - 1] === 'W' ? 'Vitória +' : 'Derrota -'}
                      </span>
                    ) : (
                      <span className="text-[10px] font-black text-gray-600 uppercase tracking-widest">Novo Usuário</span>
                    )}
                 </div>
              </div>

              <div className="w-full space-y-4 pt-4">
                <button 
                  onClick={() => setScreen('setup')}
                  className="w-full py-6 bg-orange-500 hover:bg-orange-400 text-black font-black rounded-[2rem] shadow-[0_20px_50px_-12px_rgba(249,115,22,0.5)] transition-all active:scale-95 flex flex-col items-center justify-center leading-none overflow-hidden group relative"
                >
                  <div className="absolute inset-0 bg-white/10 translate-y-full group-hover:translate-y-0 transition-transform duration-500" />
                  <span className="text-[10px] uppercase tracking-[0.3em] mb-1 opacity-60">Protocólo de</span>
                  <span className="text-2xl italic tracking-tighter flex items-center gap-2">
                    <Play size={20} fill="currentColor" /> INICIAR CAÇADA
                  </span>
                </button>
                <div className="grid grid-cols-2 gap-3">
                  <button 
                    onClick={() => {
                        vibrate(50);
                        setCustomizingPlayerId(players[0].id);
                        setScreen('avatar-editor');
                    }}
                    className="py-4 bg-[#2d1a04] border border-white/5 hover:border-blue-500/50 rounded-3xl flex items-center justify-center gap-2 transition-all group"
                  >
                    <User size={18} className="text-blue-500 group-hover:scale-110 transition-transform" />
                    <span className="text-[10px] font-black uppercase tracking-widest">Avatar</span>
                  </button>
                  <button 
                    onClick={() => setScreen('ai-lab')}
                    className="py-4 bg-[#2d1a04] border border-white/5 hover:border-orange-500/50 rounded-3xl flex items-center justify-center gap-2 transition-all group"
                  >
                    <Zap size={18} className="text-orange-500 group-hover:scale-110 transition-transform" />
                    <span className="text-[10px] font-black uppercase tracking-widest">Lab AI</span>
                  </button>
                  <button 
                    onClick={() => {
                        vibrate(50);
                        setScreen('match-config');
                    }}
                    className="py-4 bg-[#2d1a04] border border-white/5 hover:border-orange-500/50 rounded-3xl flex items-center justify-center gap-2 transition-all group"
                  >
                    <Settings size={18} className="text-orange-500 group-hover:rotate-45 transition-transform" />
                    <span className="text-[10px] font-black uppercase tracking-widest">Opções</span>
                  </button>
                  <button 
                    onClick={() => {
                        vibrate(50);
                        setShowTutorial(true);
                    }}
                    className="py-4 bg-[#2d1a04] border border-white/5 hover:border-yellow-500/50 rounded-3xl flex items-center justify-center gap-2 transition-all group"
                  >
                    <Sparkles size={18} className="text-yellow-500 group-hover:scale-110 transition-transform" />
                    <span className="text-[10px] font-black uppercase tracking-widest">Ajuda</span>
                  </button>
                </div>
              </div>

              {/* Ranking on Home Screen */}
              <div className="w-full space-y-4 pb-12">
                <div className="flex items-center justify-between px-4">
                  <h3 className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] flex items-center gap-2">
                    <div className="w-4 h-[1px] bg-orange-500/50" />
                    FOX ELITE UNIDADE
                  </h3>
                  <button onClick={() => setScreen('leaderboard')} className="text-[10px] font-black text-white/40 uppercase tracking-widest hover:text-orange-500 transition-colors">Relatório Completo</button>
                </div>
                
                <div className="hud-glass rounded-[2.5rem] overflow-hidden p-2">
                  <div className="space-y-1">
                    {players
                      .sort((a, b) => (b.xp || 0) - (a.xp || 0))
                      .slice(0, 3)
                      .map((p, i) => (
                        <motion.div 
                          key={p.id} 
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: i * 0.1 }}
                          className="p-4 flex items-center gap-4 group hover:bg-white/5 rounded-[2rem] transition-all"
                        >
                          <div className={`w-10 h-10 rounded-[1.25rem] flex items-center justify-center font-black text-sm relative ${
                            i === 0 ? 'bg-orange-500 text-black' : 
                            i === 1 ? 'bg-zinc-700 text-white' : 
                            'bg-zinc-800 text-gray-400'
                          }`}>
                            {i + 1}
                            {i === 0 && <Crown size={12} className="absolute -top-1 -right-1 text-white stroke-[3]" />}
                          </div>
                          
                          <div className="w-12 h-12 rounded-[1.25rem] bg-black overflow-hidden border border-white/10 p-0.5">
                             <div className="w-full h-full rounded-[1rem] overflow-hidden">
                                <img src={getAvatarUrl(p)} className="w-full h-full object-cover" alt={p.name} />
                             </div>
                          </div>
                          
                          <div className="flex-1 text-left">
                            <p className="text-sm font-black text-white group-hover:text-orange-500 transition-colors" style={{ color: p.customization?.nameColor }}>{p.name.toUpperCase()}</p>
                            <div className="flex items-center gap-2 opacity-60">
                               <p className="text-[9px] font-black uppercase tracking-widest leading-none">{p.currentTitle}</p>
                               <div className="w-1 h-1 rounded-full bg-white/20" />
                               <span className="text-[9px] font-black text-orange-500">{p.league}</span>
                            </div>
                          </div>
                          
                          <div className="text-right">
                             <p className="text-xs font-black text-white italic">{p.xp} <span className="text-[8px] text-gray-500 not-italic uppercase tracking-tighter">XP</span></p>
                             {p.streak !== 0 && (
                               <p className={`text-[8px] font-bold ${p.streak > 0 ? 'text-orange-500' : 'text-red-500'} italic`}>
                                 {p.streak > 0 ? `${p.streak} Vitórias 🔥` : `${Math.abs(p.streak)} Derrotas 💀`}
                               </p>
                             )}
                          </div>
                        </motion.div>
                    ))}
                  </div>
                </div>
              </div>

              <footer className="pt-8 flex flex-col items-center gap-4 opacity-30">
                 <button onClick={() => setScreen('credits')} className="text-[8px] font-black uppercase tracking-[0.4em] hover:text-orange-500 transition-colors">Créditos de Produção</button>
                 <span className="flex items-center gap-1 text-[8px] font-black uppercase tracking-[0.2em]"><ShieldCheck size={10} /> Fox System Secure V2</span>
              </footer>
            </motion.div>
          )}

          {/* SETUP SCREEN */}
          {screen === 'camera' && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[110] bg-black flex flex-col items-center justify-between p-6"
            >
              {/* Background HUD Layer */}
              <div className="absolute inset-0 pointer-events-none">
                <div className="absolute top-0 left-0 w-full h-[15%] bg-gradient-to-b from-orange-500/10 to-transparent" />
                <div className="absolute bottom-0 left-0 w-full h-[15%] bg-gradient-to-t from-orange-500/10 to-transparent" />
                
                {/* Corners */}
                <div className="absolute top-24 left-10 w-12 h-12 border-t-2 border-l-2 border-orange-500/50" />
                <div className="absolute top-24 right-10 w-12 h-12 border-t-2 border-r-2 border-orange-500/50" />
                <div className="absolute bottom-40 left-10 w-12 h-12 border-b-2 border-l-2 border-orange-500/50" />
                <div className="absolute bottom-40 right-10 w-12 h-12 border-b-2 border-r-2 border-orange-500/50" />

                {/* Scanline */}
                <motion.div 
                   animate={{ top: ['15%', '85%', '15%'] }}
                   transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
                   className="absolute left-0 right-0 h-px bg-orange-500/30 shadow-[0_0_15px_rgba(249,115,22,0.5)] z-10"
                />
              </div>

              {/* Status Header */}
              <div className="w-full flex items-center justify-between relative z-20">
                <button 
                  onClick={() => { stopCamera(); setScreen('setup'); }} 
                  className="p-4 hud-glass rounded-2xl text-gray-400 border border-white/5"
                >
                  <X size={24} />
                </button>
                <div className="text-center">
                  <div className="flex items-center justify-center gap-2 mb-1">
                    <div className="w-2 h-2 rounded-full bg-red-600 animate-pulse" />
                    <span className="text-[10px] font-black tracking-[0.3rem] text-red-500 uppercase">REC // SENSOR</span>
                  </div>
                  <h2 className="text-xl font-black tracking-tighter italic uppercase">Captura de Bio-ID</h2>
                </div>
                <div className="w-14 h-14" />
              </div>

              {/* Viewfinder */}
              <div className="relative w-full aspect-square max-w-sm rounded-[3rem] overflow-hidden border-2 border-white/10 shadow-[0_0_50px_rgba(0,0,0,0.5)] bg-zinc-900 mx-auto my-auto">
                <video 
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover scale-x-[-1]"
                />
                
                {/* Countdown Overlay */}
                <AnimatePresence>
                  {countdown !== null && countdown > 0 && (
                    <motion.div 
                      key={countdown}
                      initial={{ scale: 2, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.5, opacity: 0 }}
                      className="absolute inset-0 flex items-center justify-center pointer-events-none z-50"
                    >
                      <span className="text-[120px] font-black italic italic text-white drop-shadow-[0_0_20px_rgba(0,0,0,0.8)]">
                        {countdown}
                      </span>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Shutter Effect */}
                <AnimatePresence>
                  {countdown === 0 && (
                    <motion.div 
                      initial={{ opacity: 1 }}
                      animate={{ opacity: 0 }}
                      className="absolute inset-0 bg-white z-[60]"
                    />
                  )}
                </AnimatePresence>
                
                {/* HUD Viewfinder Elements */}
                <div className="absolute inset-0 border-[40px] border-black/40 pointer-events-none" />
                <div className="absolute top-1/2 left-0 w-full h-px bg-white/5" />
                <div className="absolute left-1/2 top-0 w-px h-full bg-white/5" />
                <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 flex justify-center">
                   <div className="w-12 h-12 rounded-full border border-orange-500/20" />
                </div>
              </div>

              {/* Controls */}
              <div className="w-full pb-8 flex flex-col items-center gap-6 relative z-20">
                <div className="space-y-1 text-center">
                  <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Enquadre seu rosto</p>
                  <p className="text-xs font-medium text-gray-600">A Raposa precisa de um ID real!</p>
                </div>
                
                <button 
                  onClick={capturePhoto}
                  disabled={isCapturing}
                  className={`w-20 h-20 rounded-full border-4 flex items-center justify-center transition-all ${
                    isCapturing 
                    ? 'border-gray-800 scale-90' 
                    : 'border-white bg-white/10 hover:bg-white/20 active:scale-90 shadow-[0_0_30px_rgba(255,255,255,0.2)]'
                  }`}
                >
                  <div className={`w-14 h-14 rounded-full transition-all ${
                    isCapturing ? 'bg-gray-800 scale-50' : 'bg-white'
                  }`} />
                </button>
              </div>
            </motion.div>
          )}

          {screen === 'setup' && (
            <motion.div 
              key="setup"
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -50 }}
              className="space-y-10 pb-24"
            >
              <div className="flex items-center justify-between">
                <button onClick={() => setScreen('home')} className="p-4 hud-glass rounded-3xl text-gray-400 hover:text-white transition-all">
                  <ChevronLeft size={24} />
                </button>
                <div className="text-center group cursor-pointer" onClick={() => setScreen('home')}>
                   <p className="text-[9px] font-black tracking-[4px] text-orange-500 uppercase opacity-50 mb-1">Configuração de</p>
                   <h2 className="text-3xl font-black italic tracking-tighter">ALCATÉIA</h2>
                </div>
                <button 
                  onClick={() => setScreen('match-config')}
                  className="p-4 bg-fox-orange/10 border border-fox-orange/20 rounded-3xl text-fox-orange hover:bg-fox-orange/20 transition-all shadow-[0_0_20px_rgba(249,115,22,0.1)]"
                >
                  <Settings size={20} className="animate-[spin_4s_linear_infinite]" />
                </button>
              </div>

              {/* Players Section */}
              <div className="space-y-5">
                <div className="flex items-center justify-between px-2">
                  <div className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] flex items-center gap-2">
                    <div className="w-4 h-[1px] bg-white/20" />
                    INTEGRANTES DETECTADOS
                  </div>
                  <div className="hud-glass px-4 py-1.5 rounded-full border-orange-500/20">
                     <span className="text-[10px] text-orange-500 font-black uppercase tracking-widest">{players.length} ATIVOS</span>
                  </div>
                </div>
                
                <div className="grid gap-3">
                  <AnimatePresence mode="popLayout">
                    {players.map((p, idx) => (
                      <motion.div 
                        key={p.id} 
                        layout
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        className="group flex items-center gap-4 hud-glass p-1.5 pr-6 rounded-[2rem] transition-all hover:bg-white/5 active:scale-[0.98]"
                      >
                        <div 
                          onClick={() => {
                            const choice = prompt(
                              "📸 CUSTOMIZAR AVATAR:\n\n" +
                              "1. Selecionar MEMOJI (Avatar Animado)\n" +
                              "2. Tirar FOTO (Câmera)\n" +
                              "3. Carregar da GALERIA\n" +
                              "4. Usar Link de IMAGEM (URL)\n" +
                              "0. Remover Foto Atual\n\n" +
                              "Digite o número desejado:"
                            );

                            if (choice === '1') {
                              setCustomizingPlayerId(p.id);
                              setScreen('avatar-editor');
                            } else if (choice === '2') {
                              startCamera(p.id);
                            } else if (choice === '3') {
                              handlePhotoUpload(p.id);
                            } else if (choice === '4') {
                              const url = prompt("📸 Mudar Foto:\n\nCole o link de uma imagem da internet para usar:");
                              if(url !== null) {
                                setPlayers(prev => prev.map(x => x.id === p.id ? { ...x, photo: url || null } : x));
                              }
                            } else if (choice === '0') {
                               setPlayers(prev => prev.map(x => x.id === p.id ? { ...x, photo: null } : x));
                            }
                          }}
                          className="w-14 h-14 rounded-[1.4rem] bg-zinc-900 flex items-center justify-center text-orange-500 relative overflow-hidden cursor-pointer group/avatar shadow-inner border border-white/5"
                        >
                          <img src={getAvatarUrl(p)} className="w-full h-full object-cover transition-transform duration-500 group-hover/avatar:scale-125" />
                          <div className="absolute inset-0 bg-black/60 opacity-0 group-hover/avatar:opacity-100 flex items-center justify-center transition-opacity">
                            <Camera size={18} className="text-white" />
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                           <p className="text-[10px] font-black text-white/30 uppercase tracking-widest mb-1">Identificação {idx + 1}</p>
                           <input 
                              type="text" 
                              value={p.name}
                              onChange={(e) => updatePlayerName(p.id, e.target.value)}
                              className="bg-transparent border-none outline-none font-black text-lg focus:text-orange-400 transition-colors w-full uppercase"
                            />
                        </div>
                        <button onClick={() => removePlayer(p.id)} className="p-3 text-gray-700 hover:text-red-500 hover:bg-red-500/10 rounded-xl transition-all">
                          <X size={20} />
                        </button>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                  
                  <button 
                    onClick={addPlayer}
                    className="w-full py-6 border-2 border-dashed border-white/10 hover:border-orange-500/30 hover:bg-orange-500/5 rounded-[2rem] text-gray-500 font-black text-xs uppercase tracking-[0.2em] transition-all flex items-center justify-center gap-2"
                  >
                    <Plus size={16} /> ADICIONAR RAPOSA
                  </button>
                </div>
              </div>

              {/* Modos de Jogo Section */}
              <div className="space-y-4">
                <div className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] flex items-center gap-2">
                  <div className="w-4 h-[1px] bg-white/20" />
                  MÉTODOS DE OPERAÇÃO
                </div>
                <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
                  {[
                    { id: 'classico', name: 'Clássico', desc: 'SISTEMA PADRÃO' },
                    { id: 'rapido', name: 'Rápido', desc: '30S DEBATE' },
                    { id: 'hardcore', name: 'Hardcore', desc: 'SEM DICAS' },
                    { id: 'duplo', name: 'Duplo', desc: '2 IMPOSTORES' },
                    { id: 'caos', name: 'Caos', desc: 'RANDOM' }
                  ].map(m => (
                    <button 
                      key={m.id}
                      onClick={() => setGameState({ ...gameState, mode: m.id as GameMode })}
                      className={`flex-shrink-0 px-6 py-5 rounded-[1.5rem] border transition-all text-left ${
                        gameState.mode === m.id 
                          ? 'bg-orange-500 text-black border-orange-500 shadow-[0_0_20px_rgba(249,115,22,0.3)]' 
                          : 'hud-glass text-gray-500'
                      }`}
                    >
                      <p className="text-[10px] font-black uppercase tracking-[0.2em] mb-1">{m.name}</p>
                      <p className={`text-[9px] font-black opacity-60`}>{m.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Categories Section */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                   <div className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] flex items-center gap-2">
                    <div className="w-4 h-[1px] bg-white/20" />
                    ACERVO DE TEMAS
                  </div>
                  <button 
                    onClick={() => {
                      const theme = prompt("✨ IA GEMINI - GERAR TEMA:\n\nDigite um tema (Ex: Marcas de luxo, Harry Potter, Frutas tropicais):");
                      if(theme) handleGenerateAI(theme);
                    }}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-600/10 border border-blue-500/20 text-blue-400 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-blue-600/20 transition-all group"
                  >
                    <Sparkles size={12} className="group-hover:scale-125 transition-transform" />
                    Gerar com IA
                  </button>
                </div>

                <div className="relative group">
                   <div className="absolute inset-y-0 left-4 flex items-center text-gray-500 pointer-events-none">
                     <Search size={14} />
                   </div>
                   <input 
                    type="text" 
                    placeholder="PESQUISAR TEMAS..."
                    className="w-full bg-[#18181b] border border-white/5 p-4 pl-10 rounded-2xl text-xs font-bold outline-none focus:border-orange-500/30 transition-all uppercase tracking-widest"
                    onChange={(e) => setSearchTerm(e.target.value)}
                   />
                </div>

                <div className="grid grid-cols-2 gap-3 max-h-[300px] overflow-y-auto no-scrollbar pr-1">
                  {Object.keys(customWordPool)
                    .filter(cat => cat.toLowerCase().includes(searchTerm.toLowerCase()))
                    .map(cat => (
                    <button 
                      key={cat}
                      onClick={() => toggleCategory(cat)}
                      className={`p-4 rounded-2xl border transition-all text-xs font-black flex items-center justify-between uppercase tracking-tighter ${
                        gameState.config?.categories.includes(cat) 
                          ? 'bg-orange-500/10 border-orange-500 text-orange-500 shadow-[0_0_15px_rgba(249,115,22,0.15)]' 
                          : 'bg-zinc-900/50 border-white/5 text-gray-500 hover:border-white/20'
                      }`}
                    >
                      <span className="truncate pr-2">{cat}</span>
                      {gameState.config?.categories.includes(cat) && <Check size={14} strokeWidth={4} />}
                    </button>
                  ))}
                </div>
              </div>

              {/* Settings Section */}
              <div className="bg-[#2d1a04] p-6 rounded-3xl border border-white/5 space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-black">Tempo de Discussão</p>
                    <p className="text-xs text-gray-500 font-medium">Cronômetro de debates</p>
                  </div>
                  <select 
                    value={gameState.config?.discussionTime}
                    onChange={(e) => setGameState({...gameState, config: { ...gameState.config!, discussionTime: parseInt(e.target.value)}})}
                    className="bg-[#09090b] border border-white/10 rounded-xl px-3 py-2 text-xs font-bold outline-none ring-orange-500 focus:ring-1"
                  >
                    <option value={30}>30 Seg</option>
                    <option value={60}>1 Min</option>
                    <option value={120}>2 Min</option>
                    <option value={300}>5 Min</option>
                  </select>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-black">Revelar Votos</p>
                    <p className="text-xs text-gray-500 font-medium">Mostra quem votou em quem</p>
                  </div>
                  <button 
                    onClick={() => setGameState(prev => ({ ...prev, config: { ...prev.config!, showVotes: !prev.config?.showVotes } }))}
                    className={`w-12 h-6 rounded-full transition-all relative ${gameState.config?.showVotes ? 'bg-orange-500' : 'bg-gray-800'}`}
                  >
                    <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${gameState.config?.showVotes ? 'right-1' : 'left-1'}`} />
                  </button>
                </div>

                {/* New Impostor Settings */}
                <div className="pt-4 border-t border-white/5 space-y-4">
                  <h4 className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Ajustes do Impostor</h4>
                  
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-gray-400 uppercase">Impostor vê categoria</p>
                    <button 
                      onClick={() => setGameState(prev => ({ ...prev, config: { ...prev.config!, impostorSeesCategory: !prev.config?.impostorSeesCategory } }))}
                      className={`w-10 h-5 rounded-full relative transition-all ${gameState.config?.impostorSeesCategory ? 'bg-blue-500' : 'bg-gray-800'}`}
                    >
                      <div className={`absolute top-1 w-3 h-3 rounded-full bg-white transition-all ${gameState.config?.impostorSeesCategory ? 'right-1' : 'left-1'}`} />
                    </button>
                  </div>

                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-gray-400 uppercase">Impostor vê dica</p>
                    <button 
                      onClick={() => setGameState(prev => ({ ...prev, config: { ...prev.config!, impostorSeesHint: !prev.config?.impostorSeesHint } }))}
                      className={`w-10 h-5 rounded-full relative transition-all ${gameState.config?.impostorSeesHint ? 'bg-blue-500' : 'bg-gray-800'}`}
                    >
                      <div className={`absolute top-1 w-3 h-3 rounded-full bg-white transition-all ${gameState.config?.impostorSeesHint ? 'right-1' : 'left-1'}`} />
                    </button>
                  </div>

                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-gray-400 uppercase">Dica Falsa Automática</p>
                    <button 
                      onClick={() => setGameState(prev => ({ ...prev, config: { ...prev.config!, impostorReceivesFalseHint: !prev.config?.impostorReceivesFalseHint } }))}
                      className={`w-10 h-5 rounded-full relative transition-all ${gameState.config?.impostorReceivesFalseHint ? 'bg-blue-500' : 'bg-gray-800'}`}
                    >
                      <div className={`absolute top-1 w-3 h-3 rounded-full bg-white transition-all ${gameState.config?.impostorReceivesFalseHint ? 'right-1' : 'left-1'}`} />
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-black">Modo Detetive</p>
                    <p className="text-xs text-gray-500 font-medium">Um civil sabe quem é o aliado</p>
                  </div>
                  <button 
                    onClick={() => setGameState({...gameState, config: { ...gameState.config!, hasDetective: !gameState.config?.hasDetective}})}
                    className={`w-12 h-6 rounded-full transition-all relative ${gameState.config?.hasDetective ? 'bg-orange-500' : 'bg-gray-800'}`}
                  >
                    <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${gameState.config?.hasDetective ? 'right-1' : 'left-1'}`} />
                  </button>
                </div>
              </div>

              <button 
                onClick={startGame}
                className="w-full py-5 bg-white text-black font-black rounded-3xl transition-all active:scale-95 shadow-xl"
              >
                COMEÇAR JOGO
              </button>
            </motion.div>
          )}

          {/* REVEAL SCREEN */}
          {screen === 'reveal' && (
            <motion.div 
              key="reveal"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center justify-center min-h-[80vh] px-6"
            >
              {passNext ? (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="fixed inset-0 bg-black z-[100] flex flex-col items-center justify-center p-12 text-center"
                  >
                    <div className="space-y-8">
                       <motion.div 
                        animate={{ rotate: [0, 10, -10, 0] }}
                        transition={{ repeat: Infinity, duration: 2 }}
                        className="w-24 h-24 bg-orange-500 rounded-[30px] mx-auto flex items-center justify-center shadow-2xl"
                       >
                         <img 
                           src={getAvatarUrl(players[currentTurn])} 
                           alt={players[currentTurn]?.name}
                           className="w-16 h-16 rounded-2xl"
                         />
                       </motion.div>
                       <div className="space-y-2">
                        <p className="text-orange-500 font-black text-xs tracking-[10px] uppercase">Passe o Celular</p>
                        <h2 className="text-5xl font-black tracking-tighter uppercase whitespace-pre-wrap">
                          {players[currentTurn]?.name}
                        </h2>
                       </div>
                       <button 
                        onClick={() => {
                            vibrate(100);
                            setPassNext(false);
                        }}
                        className="px-12 py-6 bg-white text-black font-black rounded-full text-sm uppercase tracking-widest active:scale-95 transition-all shadow-2xl shadow-white/10"
                       >
                         ESTOU COM O CELULAR
                       </button>
                    </div>
                  </motion.div>
              ) : protectionUp ? (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="w-full text-center space-y-8"
                >
                  <div className="w-40 h-40 bg-orange-500 rounded-full mx-auto flex items-center justify-center shadow-[0_0_80px_rgba(249,115,22,0.3)]">
                    <ShieldCheck size={80} className="text-black" />
                  </div>
                  <div className="space-y-4">
                    <h2 className="text-3xl font-black tracking-tight" style={{ color: players[currentTurn].customization?.nameColor }}>{players[currentTurn].name}</h2>
                    <p className="text-gray-500 font-bold text-sm px-8">Identidade Protegida. Desbloqueie para ver sua palavra secreta.</p>
                  </div>
                  <button 
                    onClick={() => setProtectionUp(false)}
                    className="px-12 py-5 bg-[#18181b] border border-white/10 rounded-full font-black text-xs uppercase tracking-[3px] hover:border-orange-500 transition-all"
                  >
                    IDENTIFICAR AGENTE
                  </button>
                </motion.div>
              ) : (
                <div className="w-full space-y-10">
                   <div className="relative w-full h-[400px] bg-[#000] border-2 border-orange-500/50 rounded-[40px] overflow-hidden group">
                      <div className="absolute inset-0 bg-gradient-to-b from-orange-500/10 to-transparent" />
                      
                      {/* Scan Line Animation */}
                      <motion.div 
                        animate={{ top: ['0%', '100%', '0%'] }}
                        transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                        className="absolute left-0 right-0 h-1 bg-orange-500 shadow-[0_0_15px_#f97316] z-10"
                      />

                      <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center">
                        {!revealMode ? (
                          <div className="space-y-6">
                            <EyeOff size={60} className="mx-auto text-gray-700" />
                            <h3 className="text-2xl font-black uppercase tracking-widest text-[#222]">Confidencial</h3>
                            <p className="text-xs font-bold text-[#333]">SEGURE O BOTÃO ABAIXO PARA REVELAR</p>
                          </div>
                        ) : (
                          <motion.div 
                            initial={{ opacity: 0, filter: 'blur(10px)' }}
                            animate={{ opacity: 1, filter: 'blur(0px)' }}
                            className="space-y-4"
                          >
                            <h4 className="text-orange-500 text-xs font-black tracking-[4px] uppercase">
                              {gameState.impostors?.includes(players[currentTurn].id) ? '☢️ ALVO DETECTADO' : '🛡️ AGENTE CIVIL'}
                            </h4>
                            <h2 className="text-6xl font-black tracking-tighter">
                              {gameState.impostors?.includes(players[currentTurn].id) ? 'IMPOSTOR' : 'CIVIL'}
                            </h2>
                            {gameState.impostors?.includes(players[currentTurn].id) ? (
                              <div className="pt-8 space-y-4">
                                {gameState.config?.impostorSeesCategory && (
                                  <div>
                                    <p className="text-gray-400 text-[10px] font-black uppercase mb-1">CATEGORIA OBSERVADA:</p>
                                    <p className="text-lg font-bold">{gameState.currentWord?.category}</p>
                                  </div>
                                )}
                                <div>
                                  <p className="text-gray-400 text-[10px] font-black uppercase mb-2">DICA FARO:</p>
                                  <div className="bg-red-500/10 border border-red-500/20 p-4 rounded-2xl">
                                    <p className="text-xl font-bold italic text-white">
                                      {gameState.mode === 'hardcore' ? '??? (Misterioso)' : 
                                       (!gameState.config?.impostorSeesHint ? 'BLOQUEADO PELA ALCATÉIA' : 
                                        `"${gameState.currentWord?.hint}"`)
                                      }
                                    </p>
                                    {gameState.config?.impostorReceivesFalseHint && (
                                      <p className="text-[10px] font-black text-red-500 mt-2 uppercase tracking-widest">Cuidado: Pode ser falsa</p>
                                    )}
                                  </div>
                                </div>
                              </div>
                            ) : (
                              <div className="pt-8 space-y-4">
                                <div>
                                  <p className="text-gray-400 text-[10px] font-black tracking-[2px] uppercase mb-1">CATEGORIA:</p>
                                  <p className="text-lg font-bold">{gameState.randomEvent === 'confusão' ? 'SISTEMA EM COLAPSO' : gameState.currentWord?.category}</p>
                                </div>
                                <div className="bg-white text-black p-6 rounded-3xl translate-y-4 scale-110 shadow-2xl">
                                  <p className="text-[10px] font-black tracking-[2px] opacity-40 mb-1">PALAVRA-CHAVE</p>
                                  <p className="text-3xl font-black">{gameState.currentWord?.word.toUpperCase()}</p>
                                </div>
                              </div>
                            )}
                          </motion.div>
                        )}
                      </div>
                   </div>

                   <div className="flex flex-col gap-4">
                      <button 
                         onMouseDown={() => { vibrate(20); setRevealMode(true); }}
                         onMouseUp={() => setRevealMode(false)}
                         onTouchStart={() => { vibrate(20); setRevealMode(true); }}
                         onTouchEnd={() => setRevealMode(false)}
                         className="w-full py-8 bg-[#18181b] border-2 border-white/5 active:border-orange-500 rounded-3xl flex flex-col items-center justify-center gap-2 transition-all active:bg-orange-500/5 select-none"
                      >
                        <Eye size={24} className={revealMode ? 'text-orange-500' : 'text-gray-500'} />
                        <span className="text-[10px] font-black uppercase tracking-[3px]">Manter para Revelar</span>
                      </button>

                      <button 
                        onClick={handleRevealNext}
                        className="w-full py-5 bg-white text-black font-black rounded-3xl shadow-xl transition-all active:scale-95"
                      >
                        CONFIRMAR E PASSAR
                      </button>
                   </div>
                </div>
              )}
            </motion.div>
          )}

          {/* GAME SUMMARY SCREEN */}
          {screen === 'game-summary' && (
            <motion.div 
              key="game-summary"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-10 py-10"
            >
              <div className="text-center space-y-2">
                <p className="text-xs font-black text-orange-500 tracking-[5px] uppercase italic">Briefing de Missão</p>
                <h2 className="text-4xl font-black">RESUMO DA CAÇA</h2>
              </div>

              <div className="bg-[#2d1a04] p-8 rounded-[40px] border border-white/5 space-y-6 shadow-2xl relative overflow-hidden">
                <div className="absolute top-0 right-0 p-4">
                   <ShieldCheck className="text-white/5 w-24 h-24 rotate-12" />
                </div>
                
                <div className="space-y-4 relative z-10">
                   <div className="flex items-center justify-between border-b border-white/5 pb-4">
                      <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Total de Jogadores</p>
                      <p className="text-xl font-black">{players.length}</p>
                   </div>
                   <div className="flex items-center justify-between border-b border-white/5 pb-4">
                      <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest text-red-500">Invasores Detectados</p>
                      <p className="text-xl font-black text-red-500">{gameState.config?.impostorCount}</p>
                   </div>
                   <div className="flex items-center justify-between border-b border-white/5 pb-4">
                      <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Tempo de Debate</p>
                      <p className="text-xl font-black">{gameState.config?.discussionTime}s</p>
                   </div>
                   <div className="flex items-center justify-between">
                      <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Evento de Campo</p>
                      <p className="text-sm font-black italic">{gameState.randomEvent ? gameState.randomEvent.toUpperCase() : 'NENHUM'}</p>
                   </div>
                </div>
              </div>

              <div className="space-y-3">
                 <p className="text-[9px] font-black text-center text-gray-600 uppercase tracking-[4px]">A alcatéia está pronta?</p>
                 <button 
                  onClick={() => {
                    setScreen('playing');
                    startTimer();
                  }}
                  className="w-full py-6 bg-white text-black font-black rounded-3xl shadow-[0_15px_40px_rgba(255,255,255,0.1)] active:scale-95 transition-all text-sm tracking-[5px] uppercase"
                 >
                  INICIAR DEBATE
                </button>
              </div>
            </motion.div>
          )}

          {/* PLAYING SCREEN */}
          {screen === 'playing' && (
            <motion.div 
              key="playing"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center justify-center space-y-8 py-6 pb-24"
            >
              {/* Visual Timer Bar */}
              <div className="w-full h-3 bg-white/5 rounded-full overflow-hidden border border-white/5 p-0.5 relative">
                <motion.div 
                  className={`h-full rounded-full ${timeLeft <= 10 ? 'bg-red-500' : 'bg-gradient-to-r from-orange-600 to-orange-400'} relative z-10`}
                  initial={{ width: '100%' }}
                  animate={{ width: `${(timeLeft / (gameState.timer || 120)) * 100}%` }}
                  transition={{ duration: 1, ease: "linear" }}
                />
                <div className="absolute inset-0 bg-white/5 opacity-50 blur-[2px]" />
              </div>

              <div className="text-center space-y-2">
                <div className="flex items-center justify-center gap-3">
                   <div className="w-8 h-[1px] bg-orange-500/30" />
                   <p className={`text-[10px] font-black tracking-[8px] uppercase transition-all duration-300 ${timeLeft <= 10 ? 'text-red-500 animate-pulse scale-110' : 'text-orange-500 opacity-60'}`}>
                      {timeLeft <= 10 ? 'FECHAMENTO IMINENTE' : 'DEBATE ATIVO'}
                   </p>
                   <div className="w-8 h-[1px] bg-orange-500/30" />
                </div>
                <h2 className="text-4xl font-black italic tracking-tighter leading-none">QUEM É A FRAUDE?</h2>
              </div>

              {/* Speaker Highlight */}
              <div className="w-full hud-glass p-4 rounded-[2.5rem] flex items-center justify-between group relative overflow-hidden">
                <div className="absolute top-0 left-0 w-1 h-full bg-orange-500" />
                <div className="flex items-center gap-4 relative z-10">
                   <div className="relative">
                      <motion.div 
                        animate={{ boxShadow: ["0 0 0px var(--color-fox-orange)", "0 0 20px var(--color-fox-orange)", "0 0 0px var(--color-fox-orange)"] }}
                        transition={{ repeat: Infinity, duration: 2 }}
                        className="w-16 h-16 rounded-[1.4rem] bg-zinc-900 overflow-hidden border-2 border-orange-500 shadow-xl"
                      >
                         <img src={getAvatarUrl(players[gameState.currentPlayerIdx || 0])} className="w-full h-full object-cover" />
                      </motion.div>
                      <div className="absolute -bottom-1 -right-1 bg-orange-500 text-black p-1.5 rounded-xl shadow-lg border-2 border-zinc-900">
                         <Mic size={14} className="animate-pulse" />
                      </div>
                   </div>
                   <div>
                      <p className="text-[9px] font-black text-gray-500 uppercase tracking-widest mb-0.5">SINAL DE TRANSMISSÃO</p>
                      <p className="text-xl font-black italic tracking-tight">{players[gameState.currentPlayerIdx || 0]?.name.toUpperCase()}</p>
                   </div>
                </div>
                <button 
                  onClick={() => {
                    vibrate(10);
                    setGameState(prev => ({ ...prev, currentPlayerIdx: ((prev.currentPlayerIdx || 0) + 1) % players.length }));
                  }}
                  className="p-5 bg-white/5 rounded-[1.5rem] text-gray-400 active:bg-orange-500 active:text-black hover:bg-white/10 transition-all border border-white/5"
                >
                  <SkipForward size={22} />
                </button>
              </div>

              <div className="relative py-4">
                <svg className="w-56 h-56 -rotate-90">
                  <defs>
                    <linearGradient id="timerGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#f97316" />
                      <stop offset="100%" stopColor="#ea580c" />
                    </linearGradient>
                  </defs>
                  <circle cx="112" cy="112" r="100" stroke="currentColor" strokeWidth="8" fill="transparent" className="text-white/5" />
                  <motion.circle 
                    cx="112" cy="112" r="100" stroke="url(#timerGradient)" strokeWidth="8" fill="transparent" 
                    strokeDasharray="628"
                    animate={{ 
                      strokeDashoffset: 628 - (628 * (timeLeft / (gameState.timer || 120))),
                      stroke: timeLeft <= 10 ? '#ef4444' : 'url(#timerGradient)'
                    }}
                    className="transition-all duration-300"
                    strokeLinecap="round"
                  />
                </svg>
                <motion.div 
                  animate={timeLeft <= 10 ? { scale: [1, 1.05, 1], rotate: [0, 1, -1, 0] } : {}}
                  transition={{ repeat: Infinity, duration: 0.5 }}
                  className="absolute inset-0 flex flex-col items-center justify-center pt-2"
                >
                  <span className={`text-7xl font-black italic tracking-tighter leading-none transition-colors ${timeLeft <= 10 ? 'text-red-500' : 'text-white'}`}>
                    {timeLeft}
                  </span>
                  <span className="text-[10px] font-black text-gray-600 uppercase tracking-[0.4em] mt-1">Segundos</span>
                </motion.div>
              </div>

              <button 
                onClick={skipToVoting}
                className="w-full py-5 bg-[#18181b] border border-white/10 text-gray-500 font-black rounded-3xl active:bg-red-500 active:text-black active:border-red-500 transition-all text-xs uppercase tracking-widest"
              >
                PULAR PARA VOTAÇÃO
              </button>
            </motion.div>
          )}

          {/* VOTING SCREEN */}
          {screen === 'voting' && (
            <motion.div 
              key="voting"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-8"
            >
              <div className="flex items-center justify-between px-2">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-orange-500 rounded-2xl flex items-center justify-center text-black font-black text-xl">
                    {votingTurn + 1}
                  </div>
                  <div>
                    <h2 className="text-2xl font-black">TURNO DE {players[votingTurn]?.name.toUpperCase()}</h2>
                    <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Escolha o seu suspeito</p>
                  </div>
                </div>
              </div>

              {protectionUp ? (
                <div className="bg-[#18181b] p-12 rounded-[40px] border border-white/5 text-center space-y-6">
                  <motion.div 
                    animate={{ rotate: [0, 10, -10, 0] }}
                    transition={{ repeat: Infinity, duration: 2 }}
                    className="w-24 h-24 bg-orange-500 rounded-[30px] mx-auto flex items-center justify-center shadow-2xl"
                  >
                    <img 
                      src={getAvatarUrl(players[votingTurn])} 
                      alt={players[votingTurn]?.name}
                      className="w-16 h-16 rounded-2xl"
                    />
                  </motion.div>
                  <h3 className="text-xl font-black italic">PASSE O CELULAR PARA {players[votingTurn]?.name}</h3>
                  <button 
                    onClick={() => setProtectionUp(false)}
                    className="w-full py-5 bg-white text-black font-black rounded-3xl"
                  >
                    ESTOU PRONTO
                  </button>
                </div>
              ) : (
                <div className="grid gap-3">
                  <AnimatePresence mode="popLayout">
                    {players.filter(p => p.id !== players[votingTurn].id).map(p => (
                      <motion.button 
                        layout
                        key={p.id}
                        onClick={() => handleVoteSelection(p.id)}
                        className={`group p-4 pr-6 rounded-[2.5rem] border transition-all flex items-center justify-between text-left ${
                          selectedVote === p.id 
                            ? 'bg-orange-500 border-orange-500 shadow-[0_0_20px_rgba(249,115,22,0.3)] scale-[1.02]' 
                            : 'hud-glass border-white/5 hover:border-white/20 active:scale-95'
                        }`}
                      >
                        <div className="flex items-center gap-4">
                          <div className={`w-14 h-14 rounded-[1.4rem] overflow-hidden border-2 p-0.5 ${selectedVote === p.id ? 'border-black/20 bg-black/10' : 'border-white/5 bg-zinc-900 group-hover:border-orange-500/50'}`}>
                            <img src={getAvatarUrl(p)} className="w-full h-full object-cover rounded-[1.2rem]" />
                          </div>
                          <div>
                            <p className={`font-black text-lg italic tracking-tight uppercase leading-none mb-1 ${selectedVote === p.id ? 'text-black' : 'text-white'}`}>{p.name}</p>
                            <p className={`text-[10px] font-black uppercase tracking-[0.2em] ${selectedVote === p.id ? 'text-black/50' : 'text-gray-600'}`}>{p.currentTitle}</p>
                          </div>
                        </div>
                        {selectedVote === p.id && <span className="text-black"><Check size={28} strokeWidth={3} /></span>}
                      </motion.button>
                    ))}
                  </AnimatePresence>

                  <button 
                    disabled={!selectedVote || isConfirming}
                    onClick={confirmVote}
                    className={`mt-4 w-full py-6 font-black rounded-3xl transition-all shadow-2xl flex items-center justify-center gap-2 text-sm tracking-[5px] uppercase ${
                      isConfirming 
                        ? 'bg-green-600 text-white translate-y-0 opacity-100 italic'
                        : selectedVote 
                          ? 'bg-white text-black translate-y-0 opacity-100 hover:shadow-white/10 active:scale-95' 
                          : 'bg-white/5 text-white/20 translate-y-4 opacity-50 cursor-not-allowed border border-white/5'
                    }`}
                  >
                    {isConfirming ? (
                      <motion.div 
                        initial={{ scale: 0.8, opacity: 0 }} 
                        animate={{ scale: 1, opacity: 1 }} 
                        className="flex items-center gap-3"
                      >
                        <CheckCircle size={22} className="animate-pulse" /> REGISTRADO
                      </motion.div>
                    ) : 'ENVIAR VOTO'}
                  </button>
                </div>
              )}
            </motion.div>
          )}

          {/* VOTING RESULTS SCREEN (Lie Detected) */}
          {screen === 'voting-results' && (
            <motion.div key="vote-results" className="space-y-10 pb-24">
               <div className="text-center space-y-2">
                  <div className="flex items-center justify-center gap-3">
                     <div className="w-12 h-[1px] bg-red-500/30" />
                     <p className="text-[10px] font-black text-red-500 uppercase tracking-[10px]">ESCANEANDO VOTOS</p>
                     <div className="w-12 h-[1px] bg-red-500/30" />
                  </div>
                  <h2 className="text-4xl font-black italic tracking-tighter">MENTIRA DETECTADA?</h2>
               </div>

               <div className="space-y-4">
                  {(() => {
                    const counts: Record<string, number> = {};
                    Object.values(gameState.votes || {}).forEach(vid => {
                      const id = vid as string;
                      counts[id] = (counts[id] || 0) + 1;
                    });
                    const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
                    const winnerId = sorted[0]?.[0];
                    const runnerUpId = sorted[1]?.[0];
                    
                    return (
                      <div className="space-y-4">
                        {players.map(p => {
                          const voteCount = counts[p.id] || 0;
                          const voters = Object.entries(gameState.votes || {})
                            .filter(([_, votedId]) => votedId === p.id)
                            .map(([voterId]) => players.find(v => v.id === voterId)?.name);

                          return (
                            <div 
                              key={p.id}
                              className={`p-1.5 pr-8 rounded-[2.5rem] border-2 transition-all relative overflow-hidden flex items-center justify-between ${
                                p.id === winnerId ? 'bg-red-500/10 border-red-600 shadow-[0_0_40px_rgba(239,68,68,0.3)] scale-[1.05] z-10' : 
                                p.id === runnerUpId ? 'hud-glass border-orange-500/40 opacity-80' : 
                                'hud-glass border-white/5 opacity-40 grayscale'
                              }`}
                            >
                               <div className="flex items-center gap-4">
                                  <div className={`w-16 h-16 rounded-[2.1rem] overflow-hidden border-2 ${p.id === winnerId ? 'border-red-500 shadow-[0_0_20px_rgba(239,68,68,0.5)]' : 'border-white/10'}`}>
                                     <img src={getAvatarUrl(p)} className="w-full h-full object-cover" />
                                  </div>
                                  <div>
                                     <p className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] mb-0.5 leading-none">
                                       {p.id === winnerId ? 'ALVO DE ELIMINAÇÃO' : p.id === runnerUpId ? 'EM SUSPEIÇÃO' : 'FORA DE RISCO'}
                                     </p>
                                     <p className="font-black text-xl italic tracking-tight uppercase leading-none">{p.name}</p>
                                  </div>
                               </div>
                               <div className="text-right">
                                  <p className={`text-3xl font-black italic tracking-tighter leading-none ${p.id === winnerId ? 'text-red-500' : 'text-white'}`}>{voteCount}</p>
                                  <p className="text-[8px] font-black text-gray-500 uppercase tracking-widest mt-1">VOTOS</p>
                               </div>

                               {gameState.config?.showVotes && !gameState.config?.secretVoting && voters.length > 0 && (
                                 <div className="absolute bottom-0 right-0 p-1 opacity-20">
                                    <Fingerprint size={32} className={p.id === winnerId ? 'text-red-500' : 'text-white'} />
                                 </div>
                               )}
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}
               </div>

               <button 
                onClick={handleRevealElimination}
                className="w-full py-6 bg-red-600 text-white font-black rounded-3xl shadow-[0_15px_40px_rgba(239,68,68,0.2)] flex items-center justify-center gap-4 active:scale-95 transition-all text-sm tracking-[5px] uppercase"
               >
                 <FastForward size={24} /> FINALIZAR APURAÇÃO
               </button>
            </motion.div>
          )}

          {/* GUESSING SCREEN */}
          {screen === 'guessing' && (
            <motion.div 
              key="guessing"
              className="space-y-12 py-20 text-center"
            >
               <div className="space-y-4">
                <div className="relative inline-block">
                  <motion.div 
                    animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.6, 0.3] }}
                    transition={{ repeat: Infinity, duration: 2 }}
                    className="absolute inset-0 bg-orange-500 blur-3xl rounded-full"
                  />
                  <Zap size={80} className="mx-auto text-orange-500 relative z-10 drop-shadow-[0_0_20px_rgba(249,115,22,0.8)]" />
                </div>
                <h2 className="text-5xl font-black italic tracking-tighter uppercase underline decoration-orange-500/30">CONTRA-ATAQUE!</h2>
                <p className="text-gray-400 font-bold px-8 uppercase text-[10px] tracking-widest leading-relaxed">
                  O IMPOSTOR FOI DESCOBERTO, MAS O SISTEMA PERMITE UMA TENTATIVA DE RECUPERAÇÃO.<br/>
                  <span className="text-orange-500">QUAL ERA O CÓDIGO FONTE (PALAVRA SECRETA)?</span>
                </p>
              </div>

              <div className="space-y-6 max-w-sm mx-auto w-full">
                <div className="relative group">
                  <div className="absolute -inset-0.5 bg-gradient-to-r from-orange-500 to-red-600 rounded-3xl blur opacity-20 group-hover:opacity-40 transition duration-1000"></div>
                  <input 
                    id="guessInput"
                    type="text" 
                    placeholder="INSERIR CÓDIGO..."
                    className="relative w-full bg-black/60 border-2 border-white/10 p-6 rounded-3xl outline-none text-center text-2xl font-black focus:border-orange-500 transition-all placeholder:text-gray-800 uppercase italic tracking-tighter"
                  />
                </div>
                <button 
                  onClick={() => {
                    const input = (document.getElementById('guessInput') as HTMLInputElement).value;
                    handleGuess(input);
                  }}
                  className="w-full py-6 bg-white text-black font-black rounded-3xl shadow-[0_20px_50px_rgba(255,255,255,0.1)] active:scale-95 transition-all text-sm tracking-[5px] uppercase"
                >
                  TENTAR RECUPERAÇÃO
                </button>
              </div>
            </motion.div>
          )}

          {/* RESULT SCREEN */}
          {screen === 'result' && (() => {
            const impostorWin = players.some(p => gameState.impostors?.includes(p.id) && p.history[p.history.length-1] === 'W');
            return (
              <motion.div 
                key="result"
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="space-y-6 text-center pb-12 relative"
              >
                {!impostorWin ? <Confetti /> : <SinisterGlow />}
                
                <div className="space-y-4 relative z-10">
                  <motion.div 
                    initial={{ rotate: -20, scale: 0 }}
                    animate={!impostorWin 
                      ? { rotate: [0, 5, -5, 0], scale: [1, 1.1, 1] } 
                      : { rotate: 0, scale: 1, x: [0, -2, 2, -2, 2, 0] }
                    }
                    whileInView={!impostorWin 
                      ? { shadow: ["0 0 20px rgba(34,197,94,0.3)", "0 0 60px rgba(34,197,94,0.6)", "0 0 20px rgba(34,197,94,0.3)"] }
                      : { shadow: ["0 0 20px rgba(239,68,68,0.3)", "0 0 60px rgba(239,68,68,0.6)", "0 0 20px rgba(239,68,68,0.3)"] }
                    }
                    transition={!impostorWin 
                      ? { repeat: Infinity, duration: 1.5 } 
                      : { repeat: Infinity, duration: 0.5 }
                    }
                    className={`w-32 h-32 rounded-full mx-auto flex items-center justify-center border-4 border-white/10 ${
                      impostorWin ? 'bg-red-600 text-white' : 'bg-green-500 text-white'
                    }`}
                  >
                    {!impostorWin ? <Trophy size={60} /> : <Skull size={60} />}
                  </motion.div>
                  <div className="space-y-2">
                     <h2 className="text-6xl font-black italic tracking-tighter leading-none mb-2">
                       {impostorWin ? 'FALHA' : 'SUCESSO'}
                     </h2>
                     <p className={`font-black text-[10px] tracking-[10px] uppercase ${impostorWin ? 'text-red-500 animate-pulse' : 'text-green-500'}`}>
                       {impostorWin ? 'INFILTRADO ESCAPOU' : 'A ALCATÉIA VENCEU'}
                     </p>
                  </div>

                <div className="hud-glass p-8 rounded-[2.5rem] border-white/10 space-y-6 relative overflow-hidden">
                   <div className="absolute top-0 right-0 p-4 opacity-5">
                      <Fingerprint size={100} className="text-white" />
                   </div>
                   <div className="flex justify-center -space-x-4">
                      {gameState.impostors?.map(id => {
                        const p = players.find(x => x.id === id);
                        return (
                          <motion.div 
                            key={id} 
                            initial={{ x: -20, opacity: 0 }}
                            animate={{ x: 0, opacity: 1 }}
                            className="w-20 h-20 rounded-[1.8rem] border-4 border-zinc-900 overflow-hidden bg-gray-800 shadow-2xl z-10 relative"
                          >
                             <img src={getAvatarUrl(p!)} alt={p?.name} className="w-full h-full object-cover" />
                             <div className="absolute top-0 right-0 p-1.5 bg-red-600">
                                <Skull size={12} className="text-white" />
                             </div>
                          </motion.div>
                        );
                      })}
                   </div>
                   <div>
                     <div className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em] mb-2 flex items-center justify-center gap-2">
                        <div className="w-4 h-[1px] bg-white/10" />
                        IDENTIFICADO COMO
                        <div className="w-4 h-[1px] bg-white/10" />
                     </div>
                     <p className="text-2xl font-black italic tracking-tight">{gameState.impostors?.map(id => players.find(x => x.id === id)?.name.toUpperCase()).join(' & ')}</p>
                     
                     <div className="mt-6 grid grid-cols-2 gap-3">
                        <div className="bg-black/40 p-4 rounded-[1.5rem] border border-white/5">
                           <p className="text-[8px] font-black text-gray-500 uppercase tracking-widest mb-1">Palavra</p>
                           <p className="text-sm font-black text-white">{gameState.currentWord?.word.toUpperCase()}</p>
                        </div>
                        <div className="bg-black/40 p-4 rounded-[1.5rem] border border-white/5">
                           <p className="text-[8px] font-black text-gray-500 uppercase tracking-widest mb-1">Categoria</p>
                           <p className="text-sm font-black text-white">{gameState.currentWord?.category}</p>
                        </div>
                     </div>
                   </div>
                </div>
              </div>

              {/* Game Stats Summary */}
              <div className="hud-glass p-8 rounded-[2.5rem] border-white/10 space-y-6">
                 <div className="flex items-center justify-between">
                   <h3 className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em]">RESUMO DE OPERAÇÃO</h3>
                   <div className="px-3 py-1 bg-white/5 rounded-full border border-white/5">
                      <span className="text-[9px] font-black text-orange-500 uppercase">Fator de Risco: Alto</span>
                   </div>
                 </div>
                 <div className="space-y-3">
                    {players.map(p => {
                      const isImp = gameState.impostors?.includes(p.id);
                      const wins = players.some(x => gameState.impostors?.includes(x.id) && x.history[x.history.length-1] === 'W');
                      const won = (isImp && wins) || (!isImp && !wins);
                      return (
                        <div key={p.id} className="flex items-center justify-between bg-black/40 p-3 pr-6 rounded-[1.5rem] border border-white/5">
                           <div className="flex items-center gap-4">
                              <img src={getAvatarUrl(p)} className="w-10 h-10 rounded-xl" />
                              <p className="font-black italic text-sm tracking-tight">{p.name.toUpperCase()}</p>
                           </div>
                           <div className="flex flex-col items-end">
                              <p className={`text-[9px] font-black uppercase ${won ? 'text-green-500' : 'text-red-500'}`}>
                                 {won ? 'Missão Cumprida' : 'Falha Relevante'}
                              </p>
                              <p className={`text-xs font-black ${won ? 'text-green-400' : 'text-red-400'}`}>
                                 {won ? '+300 XP' : '-150 XP'}
                              </p>
                           </div>
                        </div>
                      )
                    })}
                 </div>
              </div>

              <div className="grid gap-3 relative z-10 pt-6">
                <button 
                  onClick={() => {
                    vibrate(50);
                    startGame();
                  }}
                  className="w-full py-6 bg-white text-black font-black rounded-3xl shadow-[0_20px_50px_rgba(255,255,255,0.1)] active:scale-95 transition-all uppercase text-sm tracking-[5px]"
                >
                  REINICIAR CÉLULA
                </button>
                <div className="grid grid-cols-2 gap-3">
                  <button 
                    onClick={shareResult}
                    className="w-full py-5 hud-glass border-[#25D366]/20 text-[#25D366] font-black rounded-3xl flex items-center justify-center gap-2 transition-transform active:scale-95 text-[10px] tracking-widest uppercase"
                  >
                    <Share2 size={16} /> WHATSAPP
                  </button>
                  <button 
                    onClick={() => {
                      vibrate(20);
                      resetGame();
                      setScreen('home');
                    }}
                    className="w-full py-5 bg-white/5 border border-white/10 text-gray-500 font-bold rounded-3xl active:scale-95 transition-all text-[10px] uppercase tracking-widest"
                  >
                    RETORNAR AO HUB
                  </button>
                </div>
              </div>
            </motion.div>
          )
        })()}

          {/* CREDITS SCREEN */}
          {screen === 'credits' && (
            <motion.div key="credits" className="space-y-8 py-12">
               <div className="flex items-center justify-between">
                <button onClick={() => setScreen('home')} className="p-3 bg-[#18181b] rounded-full text-gray-400"><ChevronLeft size={24} /></button>
                <h2 className="text-2xl font-black uppercase tracking-tighter">Sobre o Projeto</h2>
                <div className="w-10 h-10" />
              </div>

               <div className="bg-[#18181b] p-8 rounded-[40px] border border-white/5 space-y-8 text-center">
                  <div className="space-y-4">
                    <div className="w-24 h-24 bg-gradient-to-br from-orange-500 to-red-500 rounded-3xl mx-auto flex items-center justify-center shadow-xl rotate-6">
                       <Zap size={48} className="text-white" />
                    </div>
                    <div>
                      <h3 className="text-2xl font-black">FOX IMPOSTOR</h3>
                      <p className="text-xs font-bold text-gray-500 uppercase tracking-widest">Versão Experience 2.0</p>
                    </div>
                  </div>

                  <div className="space-y-2 pt-4 border-t border-white/5">
                    <p className="text-[10px] font-black text-gray-600 uppercase tracking-widest">Desenvolvido por</p>
                    <p className="text-xl font-black text-orange-500 underline decoration-2 underline-offset-4">jaoxx99</p>
                  </div>

                  <div className="grid gap-3">
                    <a 
                      href="https://www.instagram.com/jaoxx99" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="w-full py-5 bg-white text-black font-black rounded-3xl flex items-center justify-center gap-3 active:scale-95 transition-all shadow-xl"
                    >
                      <Camera size={20} /> SEGUIR NO INSTAGRAM
                    </a>
                  </div>

                  <p className="text-[10px] text-gray-500 font-medium leading-relaxed italic">
                    "Obrigado por jogar! Este app foi criado para elevar a experiência de jogos sociais mobile. Divirta-se com moderação e não deixe o impostor escapar."
                  </p>
               </div>
            </motion.div>
          )}
          {screen === 'leaderboard' && (() => {
                const sortedPlayers = [...players].sort((a, b) => {
                  if (rankTab === 'geral') return (b.xp || 0) - (a.xp || 0);
                  if (rankTab === 'impostor') return (b.stats?.impostorWins || 0) - (a.stats?.impostorWins || 0);
                  if (rankTab === 'civil') return (b.stats?.civilWins || 0) - (a.stats?.civilWins || 0);
                  return (b.stats?.categoryWins?.[rankTheme] || 0) - (a.stats?.categoryWins?.[rankTheme] || 0);
                });

                const currentPlayerRank = sortedPlayers.findIndex(p => p.id === players[0]?.id) + 1;

                const mvps = {
                  king: [...players].sort((a, b) => (b.xp || 0) - (a.xp || 0))[0],
                  imp: [...players].sort((a, b) => (b.stats?.impostorWins || 0) - (a.stats?.impostorWins || 0))[0],
                  sniper: [...players].sort((a, b) => (b.stats?.correctVotes || 0) - (a.stats?.correctVotes || 0))[0]
                };

                return (
                  <motion.div key="leaderboard" className="space-y-6">
                    <div className="flex items-center justify-between px-2">
                      <button onClick={() => { vibrate(20); setScreen('home'); }} className="p-4 hud-glass rounded-[1.8rem] text-gray-400 active:scale-90 transition-all border border-white/5">
                        <ChevronLeft size={24} />
                      </button>
                      <div className="text-center">
                        <div className="flex items-center justify-center gap-2 mb-1">
                          <div className="w-1.5 h-1.5 rounded-full bg-orange-500 animate-pulse" />
                          <p className="text-[10px] font-black text-gray-500 uppercase tracking-[0.3em]">FOX-SYSTEM // RECON</p>
                        </div>
                        <h2 className="text-3xl font-black italic tracking-tighter leading-none">RANKING ELITE</h2>
                      </div>
                      <div className="w-14 h-14" />
                    </div>

                    {/* Current Player Rank Indicator */}
                    <div className="relative group overflow-hidden">
                      <div className="absolute inset-0 bg-gradient-to-r from-orange-500 to-red-600 opacity-20 blur-2xl rounded-full -translate-y-1/2" />
                      <div className="relative hud-glass p-5 rounded-[2.5rem] flex flex-col gap-4 border-orange-500/30 overflow-hidden shadow-[0_20px_40px_rgba(249,115,22,0.1)]">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4">
                             <div className="w-14 h-14 rounded-2xl bg-orange-500 text-black flex flex-col items-center justify-center shadow-[0_0_20px_rgba(249,115,22,0.4)]">
                               <p className="text-[8px] font-black leading-none opacity-60">RANK</p>
                               <p className="text-2xl font-black italic italic leading-none">#{currentPlayerRank}</p>
                             </div>
                             <div>
                               <p className="text-[10px] font-black text-white/40 uppercase tracking-widest mb-0.5">STATUS DA CÉLULA</p>
                               <div className="flex items-center gap-2">
                                 <p className="text-lg font-black text-white uppercase italic tracking-tight">{players[0]?.name}</p>
                                 <TierBadge xp={players[0]?.xp || 0} />
                               </div>
                             </div>
                          </div>
                          <div className="text-right">
                             <p className="text-xl font-black italic tracking-tighter text-orange-500">{players[0]?.xp} XP</p>
                             <p className="text-[8px] font-black text-white/30 uppercase tracking-widest">NÍVEL DE ACESSO</p>
                          </div>
                        </div>
                        
                        {/* XP Progress Bar */}
                        {(() => {
                          const xp = players[0]?.xp || 0;
                          let nextXp = 101;
                          if (xp >= 2001) nextXp = 5000;
                          else if (xp >= 1001) nextXp = 2001;
                          else if (xp >= 601) nextXp = 1001;
                          else if (xp >= 301) nextXp = 601;
                          else if (xp >= 101) nextXp = 301;
                          
                          const progress = Math.min(100, (xp / nextXp) * 100);
                          
                          return (
                            <div className="space-y-1">
                              <div className="flex items-center justify-between text-[7px] font-black tracking-widest text-gray-500">
                                <span>PROGRESSO DE PATENTE</span>
                                <span>{Math.floor(progress)}%</span>
                              </div>
                              <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden border border-white/5">
                                <motion.div 
                                  initial={{ width: 0 }}
                                  animate={{ width: `${progress}%` }}
                                  className="h-full bg-gradient-to-r from-orange-500 to-yellow-500"
                                />
                              </div>
                            </div>
                          );
                        })()}
                      </div>
                    </div>

                    <div className="flex gap-2 p-1.5 hud-glass rounded-[2rem] border-white/5 mx-2 bg-white/5">
                      {[
                        { id: 'geral', label: 'GERAL', icon: <Trophy size={14} /> },
                        { id: 'impostor', label: 'IMPOSTOR', icon: <Skull size={14} /> },
                        { id: 'civil', label: 'CIVIL', icon: <Shield size={14} /> },
                        { id: 'tema', label: 'TEMAS', icon: <Briefcase size={14} /> }
                      ].map((t) => (
                        <button 
                          key={t.id}
                          onClick={() => { vibrate(20); setRankTab(t.id as any); }}
                          className={`flex-1 flex flex-col items-center justify-center py-4 rounded-[1.5rem] transition-all relative overflow-hidden ${
                            rankTab === t.id 
                              ? 'bg-orange-500 text-black shadow-[0_10px_20px_rgba(249,115,22,0.3)] scale-105 z-10' 
                              : 'text-gray-500 hover:text-white hover:bg-white/5'
                          }`}
                        >
                          <div className={rankTab === t.id ? 'text-black' : 'opacity-40'}>{t.icon}</div>
                          <span className="text-[8px] font-black uppercase mt-1 tracking-widest leading-none">{t.label}</span>
                        </button>
                      ))}
                    </div>

                    {rankTab === 'tema' && (
                      <div className="px-2 space-y-3">
                         <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                            {INITIAL_CATEGORIES.map(cat => (
                              <button 
                                key={cat}
                                onClick={() => { vibrate(20); setRankTheme(cat); }}
                                className={`px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all flex-shrink-0 border-2 ${
                                  rankTheme === cat ? 'bg-orange-500 text-black border-orange-500 shadow-lg' : 'bg-[#18181b] border-white/5 text-gray-500'
                                }`}
                              >
                                {cat}
                              </button>
                            ))}
                         </div>
                         <div className="p-3 bg-orange-500/10 border border-orange-500/20 rounded-2xl">
                           <p className="text-[8px] font-black text-orange-500 uppercase tracking-widest mb-1">RANKING ESPECIALIZADO</p>
                           <p className="text-xs font-black text-white uppercase italic">Melhores Agentes em: {rankTheme}</p>
                         </div>
                      </div>
                    )}

                    {rankTab === 'geral' && (
                      <div className="grid grid-cols-3 gap-3 px-1">
                        {[
                          { title: 'SOBERANO', player: mvps.king, icon: <Crown size={18} />, color: 'yellow' },
                          { title: 'CEIFADOR', player: mvps.imp, icon: <Skull size={18} />, color: 'red' },
                          { title: 'SENTINELA', player: mvps.sniper, icon: <Fingerprint size={18} />, color: 'blue' }
                        ].map((m) => (
                          <div key={m.title} className={`hud-glass p-3 rounded-[1.8rem] border-${m.color}-500/20 text-center space-y-2 relative overflow-hidden group`}>
                             <div className={`absolute top-0 left-0 right-0 h-1 bg-${m.color}-500 opacity-50`} />
                             <div className={`text-${m.color}-500 mx-auto w-10 h-10 rounded-xl bg-${m.color}-500/10 flex items-center justify-center`}>
                               {m.icon}
                             </div>
                             <div className="min-w-0">
                               <p className="text-[7px] font-black text-gray-500 uppercase tracking-widest leading-none mb-1">{m.title}</p>
                               <p className="text-[10px] font-black truncate text-white uppercase italic leading-none">{m.player?.name || '---'}</p>
                             </div>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="space-y-3 pb-24">
                      {sortedPlayers.map((p, idx) => (
                         <motion.div 
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: idx * 0.05 }}
                          key={p.id} 
                          onClick={() => {
                            vibrate(20);
                            setCustomizingPlayerId(p.id);
                            setScreen('profile');
                          }}
                          className={`relative hud-glass p-1.5 pr-8 rounded-[2.5rem] border-2 transition-all flex items-center justify-between group overflow-hidden cursor-pointer active:scale-[0.98] ${
                            idx === 0 ? 'border-yellow-500/30 bg-yellow-500/5' : 
                            idx === 1 ? 'border-white/20' : 
                            idx === 2 ? 'border-orange-900/30' : 'border-white/5 opacity-80'
                          }`}
                         >
                            <div className="flex items-center gap-4">
                              <div className="relative">
                                <div className={`w-16 h-16 rounded-[2.1rem] overflow-hidden border-2 ${
                                  idx === 0 ? 'border-yellow-500' : 
                                  idx === 1 ? 'border-gray-400' : 
                                  idx === 2 ? 'border-orange-900' : 'border-white/10'
                                }`}>
                                  <img src={getAvatarUrl(p)} className="w-full h-full object-cover" />
                                </div>
                                <div className={`absolute -top-1 -right-1 w-8 h-8 rounded-xl flex items-center justify-center font-black italic text-sm border-2 ${
                                  idx === 0 ? 'bg-yellow-500 text-black border-zinc-900' : 
                                  idx === 1 ? 'bg-gray-400 text-black border-zinc-900' : 
                                  idx === 2 ? 'bg-orange-900 text-white border-zinc-900' : 
                                  'bg-zinc-800 text-white/40 border-zinc-900'
                                }`}>
                                  {idx + 1}
                                </div>
                              </div>
                              
                              <div>
                                <div className="flex items-center gap-2 mb-0.5">
                                  <p className="text-[8px] font-black text-gray-500 uppercase tracking-widest leading-none">
                                    {p.currentTitle || 'AGENTE EM TREINO'}
                                  </p>
                                  <TierBadge xp={p.xp || 0} />
                                </div>
                                <p className="font-black text-xl italic tracking-tight uppercase leading-none group-hover:text-orange-500 transition-colors">
                                  {p.name}
                                </p>
                              </div>
                            </div>

                            <div className="text-right">
                               <p className="text-2xl font-black italic tracking-tighter leading-none text-white">
                                 {rankTab === 'geral' ? p.xp : 
                                  rankTab === 'impostor' ? p.stats?.impostorWins : 
                                  rankTab === 'civil' ? p.stats?.civilWins : 
                                  p.stats?.categoryWins?.[rankTheme] || 0}
                               </p>
                               <p className="text-[8px] font-black text-gray-500 uppercase tracking-widest mt-1">
                                 {rankTab === 'geral' ? 'XP TOTAL' : 'VITÓRIAS'}
                               </p>
                            </div>
                         </motion.div>
                      ))}
                    </div>
                  </motion.div>
                );
              })()}

          {/* AVATAR EDITOR SCREEN */}
          {screen === 'avatar-editor' && customizingPlayerId && (
            <motion.div key="avatar-editor" className="space-y-8 pb-24">
              <div className="flex items-center justify-between">
                <button onClick={() => setScreen('setup')} className="p-3 bg-[#18181b] rounded-full text-gray-400">
                  <ChevronLeft size={24} />
                </button>
                <h2 className="text-2xl font-black">ESTILO DA RAPOSA</h2>
                <div className="w-10 h-10" />
              </div>

              <div className="flex flex-col items-center gap-6">
                <div className="w-56 h-56 bg-gradient-to-br from-orange-400/20 to-orange-600/10 rounded-[40px] p-8 border border-white/10 relative">
                  <img src={getAvatarUrl(players.find(p => p.id === customizingPlayerId)!)} className="w-full h-full object-contain" />
                  <div className="absolute -bottom-4 right-4 bg-orange-500 text-black px-4 py-2 rounded-2xl font-black text-xs shadow-xl">ELITE v3.0</div>
                </div>
                <h3 className="text-xl font-black">{players.find(p => p.id === customizingPlayerId)?.name}</h3>
              </div>

              <div className="space-y-8">
                {Object.entries(AVATAR_OPTIONS).map(([key, options]) => (
                  <div key={key} className="space-y-3">
                    <h4 className="text-[10px] font-black text-gray-500 uppercase tracking-[3px] ml-1">{key}</h4>
                    <div className="flex gap-2 overflow-x-auto pb-4 no-scrollbar">
                      {options.map(opt => (
                        <button 
                          key={opt}
                          onClick={() => updateAvatarConfig(customizingPlayerId, key, opt)}
                          className={`flex-shrink-0 px-4 py-3 rounded-2xl border text-xs font-bold transition-all ${
                            (players.find(p => p.id === customizingPlayerId)?.avatarConfig as any)?.[key] === opt
                              ? 'bg-orange-500 text-black border-orange-500'
                              : 'bg-[#18181b] border-white/5 text-gray-400 hover:border-white/20'
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <button 
                onClick={() => setScreen('setup')}
                className="w-full py-5 bg-white text-black font-black rounded-3xl transition-all shadow-xl fixed bottom-8 left-6 right-6 max-w-sm mx-auto z-50"
              >
                SALVAR ESTILO
              </button>
            </motion.div>
          )}

          {/* UPDATE LOGS */}
          {screen === 'update-logs' && (
            <motion.div key="logs" className="space-y-8">
              <div className="flex items-center justify-between">
                <button onClick={() => setScreen('home')} className="p-3 bg-[#18181b] rounded-full text-gray-400"><ChevronLeft size={24} /></button>
                <h2 className="text-2xl font-black italic tracking-tighter">HISTÓRICO FOX</h2>
                <div className="w-10 h-10" />
              </div>
              <div className="space-y-6">
                {UPDATE_LOGS.map(log => (
                  <div key={log.version} className="bg-[#18181b] p-6 rounded-3xl border border-white/5 relative">
                    <div className={`absolute top-6 right-6 px-2 py-1 rounded text-[8px] font-black uppercase ${log.version === '3.0' ? 'bg-orange-500 text-black shadow-[0_0_10px_rgba(249,115,22,0.4)]' : 'bg-gray-800 text-gray-400'}`}>v{log.version}</div>
                    <h3 className="text-lg font-black">{log.version === '3.0' ? 'The Elite Revolution' : log.version === '2.0' ? 'The Big Evolution' : log.version === '1.6' ? 'Ranked Update' : 'Genesis'}</h3>
                    <p className="text-[10px] text-gray-600 font-bold mb-4">{log.date}</p>
                    <ul className="space-y-2">
                       {log.changes.map((change, i) => (
                         <li key={i} className="text-xs text-gray-400 flex items-center gap-2">
                            <div className="w-1 h-1 bg-orange-500 rounded-full" /> {change}
                         </li>
                       ))}
                    </ul>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
          {/* PROFILE SCREEN */}
          {screen === 'profile' && customizingPlayerId && (
            <motion.div key="profile" className="space-y-6 pb-20 px-2 md:px-0">
               <div className="flex items-center justify-between">
                <button onClick={() => { setScreen('leaderboard'); setComparingWithPlayerId(null); }} className="p-3 bg-[#18181b] rounded-full text-gray-400"><ChevronLeft size={24} /></button>
                <div className="text-center">
                  <h2 className="text-2xl font-black italic tracking-tighter leading-none text-white">CENTRAL DO AGENTE</h2>
                  <p className="text-[8px] font-black text-orange-500 uppercase tracking-widest mt-1">Dossiê Confidencial</p>
                </div>
                <div className="w-10 h-10" />
              </div>

              {(() => {
                const p = players.find(x => x.id === customizingPlayerId);
                if (!p) return null;
                return (
                  <div className="space-y-6">
                    {/* Header Card */}
                    <div className="bg-[#18181b] p-8 rounded-[40px] border border-white/5 relative overflow-hidden text-center">
                       <div className="relative inline-block mb-4">
                          <div 
                            className="w-32 h-32 rounded-[32px] overflow-hidden border-4 shadow-2xl relative z-10 bg-gray-900"
                            style={{ borderColor: p.customization?.frameColor || 'transparent' }}
                          >
                            <img src={getAvatarUrl(p)} className="w-full h-full object-cover" />
                          </div>
                          <div className="absolute -bottom-2 -right-2 bg-orange-500 text-black px-3 py-1 rounded-xl font-black text-xs z-20 shadow-lg">
                            LV. {p.level}
                          </div>
                       </div>
                       
                       <div className="space-y-1">
                          <h3 className="text-2xl font-black italic tracking-tighter" style={{ color: p.customization?.nameColor || '#fff' }}>{p.name}</h3>
                          <div className="flex items-center justify-center gap-2">
                             <p className="text-[10px] font-bold text-gray-500 uppercase tracking-[0.2em]">{p.currentTitle}</p>
                             <LeagueBadge league={p.league} />
                          </div>
                       </div>

                       <div className="mt-6 space-y-2">
                          <div className="flex justify-between text-[8px] font-black text-gray-600 uppercase tracking-widest mb-1 px-1">
                             <span>XP PROGRESSO</span>
                             <span>{p.xp % 500} / 500</span>
                          </div>
                          <div className="w-full h-2 bg-black/40 rounded-full border border-white/5 overflow-hidden">
                             <motion.div 
                              initial={{ width: 0 }}
                              animate={{ width: `${((p.xp % 500) / 500) * 100}%` }}
                              className="h-full bg-orange-500 shadow-[0_0_10px_#f97316]"
                             />
                          </div>
                       </div>
                    </div>

                    <div className="bg-[#18181b] p-6 rounded-[32px] border border-white/5 space-y-6">
                      <h4 className="text-xs font-black text-white/40 uppercase tracking-widest flex items-center gap-2"><Sparkles size={14} /> Personalização</h4>
                      
                      <div className="space-y-3">
                        <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-1">Cor do Nome</p>
                        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2">
                          {['#ffffff', '#f97316', '#3b82f6', '#22c55e', '#a855f7', '#fb7185', '#fbbf24'].map(color => (
                            <button 
                              key={color}
                              onClick={() => setPlayers(prev => prev.map(x => x.id === p.id ? { ...x, customization: { ...x.customization!, nameColor: color } } : x))}
                              className={`w-10 h-10 rounded-xl border-2 transition-all flex-shrink-0 ${p.customization?.nameColor === color ? 'border-white scale-110' : 'border-transparent'}`}
                              style={{ backgroundColor: color }}
                            />
                          ))}
                        </div>
                      </div>

                      <div className="space-y-3">
                        <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-1">Moldura Épica</p>
                        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2">
                           <button 
                            onClick={() => setPlayers(prev => prev.map(x => x.id === p.id ? { ...x, customization: { ...x.customization!, frameColor: 'transparent' } } : x))}
                            className={`w-12 h-12 rounded-xl bg-black border-2 flex items-center justify-center flex-shrink-0 ${p.customization?.frameColor === 'transparent' ? 'border-orange-500' : 'border-white/5'}`}
                           >
                             <EyeOff size={16} className="text-gray-600" />
                           </button>
                           {['#f97316', '#3b82f6', '#22c55e', '#fbbf24', '#ffffff'].map(color => (
                            <button 
                              key={color}
                              onClick={() => setPlayers(prev => prev.map(x => x.id === p.id ? { ...x, customization: { ...x.customization!, frameColor: color } } : x))}
                              className={`w-12 h-12 rounded-xl border-4 transition-all flex-shrink-0 ${p.customization?.frameColor === color ? 'border-white scale-110 shadow-[0_0_20px_rgba(255,255,255,0.2)]' : 'border-white/5'}`}
                              style={{ borderColor: color }}
                            >
                               <div className="w-full h-full bg-gray-900 rounded-sm" />
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Stats Grid */}
                    <div className="grid grid-cols-2 gap-4">
                       <div className="bg-[#18181b] p-4 rounded-3xl border border-white/5 text-center">
                          <p className="text-[8px] font-black text-gray-500 uppercase tracking-widest mb-1">Partidas</p>
                          <p className="text-xl font-black">{p.stats?.gamesPlayed || 0}</p>
                       </div>
                       <div className="bg-[#18181b] p-4 rounded-3xl border border-white/5 text-center text-orange-500">
                          <p className="text-[8px] font-black text-gray-500 uppercase tracking-widest mb-1">Taxa Vitória</p>
                          <p className="text-xl font-black">
                             {p.stats?.gamesPlayed ? Math.round(((p.stats.impostorWins + p.stats.civilWins) / p.stats.gamesPlayed) * 100) : 0}%
                          </p>
                       </div>
                       <div className="bg-[#18181b] p-4 rounded-3xl border border-white/5 text-center flex flex-col items-center justify-center">
                          <Skull size={14} className="text-red-500 mb-1" />
                          <p className="text-[8px] font-black text-gray-500 uppercase tracking-widest mb-1">Vitórias Impostor</p>
                          <p className="text-xl font-black">{p.stats?.impostorWins || 0}</p>
                       </div>
                       <div className="bg-[#18181b] p-4 rounded-3xl border border-white/5 text-center flex flex-col items-center justify-center">
                          <Shield size={14} className="text-blue-500 mb-1" />
                          <p className="text-[8px] font-black text-gray-500 uppercase tracking-widest mb-1">Vitórias Civil</p>
                          <p className="text-xl font-black">{p.stats?.civilWins || 0}</p>
                       </div>
                    </div>

                    <div className="bg-[#18181b] p-6 rounded-[32px] border border-white/5 space-y-6">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-black text-white/40 uppercase tracking-widest flex items-center gap-2">🕹️ Análise Tática</h4>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4">
                         <div className="space-y-1 bg-black/20 p-3 rounded-2xl">
                           <p className="text-[7px] font-black text-gray-500 uppercase tracking-widest flex items-center gap-1"><Target size={10} className="text-orange-500" /> Precisão de Voto</p>
                           <p className="text-lg font-black">{p.stats.correctVotes} <span className="text-[10px] text-gray-500 font-bold">ALVOS</span></p>
                         </div>
                         <div className="space-y-1 bg-black/20 p-3 rounded-2xl">
                           <p className="text-[7px] font-black text-gray-500 uppercase tracking-widest flex items-center gap-1"><Hash size={10} className="text-emerald-500" /> Decifrações</p>
                           <p className="text-lg font-black">{p.stats.wordGuesses} <span className="text-[10px] text-gray-500 font-bold">PALAVRAS</span></p>
                         </div>
                      </div>

                      {/* Best Category */}
                      {p.stats.categoryWins && Object.keys(p.stats.categoryWins).length > 0 && (
                        <div className="space-y-2">
                           <p className="text-[8px] font-black text-gray-500 uppercase tracking-widest ml-1 flex items-center gap-2">
                             <Sparkles size={10} className="text-yellow-500" /> Especialidade
                           </p>
                           <div className="flex flex-wrap gap-2">
                             {Object.entries(p.stats.categoryWins || {})
                               .sort((a, b) => (b[1] as number) - (a[1] as number))
                               .slice(0, 3)
                               .map(([cat, wins]) => (
                                 <div key={cat} className="px-3 py-2 bg-zinc-900 rounded-xl border border-white/5 flex items-center gap-2">
                                   <span className="text-[10px] font-black text-white">{cat}</span>
                                   <span className="text-[10px] font-black text-orange-500">{wins}W</span>
                                 </div>
                               ))}
                           </div>
                        </div>
                      )}

                      {/* Nemesis */}
                      {p.rivalId && (
                        <div className="p-4 bg-red-950/20 border border-red-500/20 rounded-2xl flex items-center justify-between">
                           <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-xl bg-red-500/20 flex items-center justify-center">
                                 <Skull size={20} className="text-red-500" />
                              </div>
                              <div>
                                 <p className="text-[7px] font-black text-red-500 uppercase tracking-widest">NÊMESIS RECONHECIDO</p>
                                 <p className="text-sm font-black text-white italic truncate max-w-[100px]">
                                   {players.find(x => x.id === p.rivalId)?.name || "AGENTE X"}
                                 </p>
                              </div>
                           </div>
                           <div className="text-right">
                              <p className="text-[10px] font-black text-white">{p.stats.timesEliminatedBy[p.rivalId]}x</p>
                              <p className="text-[7px] font-black text-gray-500 uppercase">Eliminações</p>
                           </div>
                        </div>
                      )}

                      <div className="pt-4 border-t border-white/5">
                        <p className="text-[8px] font-black text-gray-500 uppercase mb-2">Histórico Operacional</p>
                        <div className="flex gap-1.5 flex-wrap">
                          {p.history.slice(-10).map((res, i) => (
                             <div 
                              key={i} 
                              className={`w-6 h-6 rounded-lg flex items-center justify-center text-[10px] font-black transition-all hover:scale-110 ${
                                res === 'W' ? 'bg-orange-500 text-black shadow-[0_0_10px_#f97316]' : 'bg-red-500/20 text-red-500 border border-red-500/20'
                              }`}
                             >
                               {res}
                             </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Comparison Widget */}
                    <div className="bg-[#18181b] p-6 rounded-[32px] border border-white/5 space-y-6">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-black text-white/40 uppercase tracking-widest flex items-center gap-2">📊 Comparar Agentes</h4>
                        <button 
                          onClick={() => setComparingWithPlayerId(comparingWithPlayerId ? null : (players.find(x => x.id !== p.id)?.id || null))}
                          className="px-3 py-1 bg-orange-500 text-black rounded-lg text-[8px] font-black uppercase transition-all shadow-[0_5px_15px_-5px_rgba(249,115,22,0.4)]"
                        >
                          {comparingWithPlayerId ? 'Fechar' : '⚖️ Comparar'}
                        </button>
                      </div>

                      {comparingWithPlayerId && (
                        <div className="bg-black/20 rounded-2xl p-4 space-y-4 shadow-inner">
                           {(() => {
                              const p2 = players.find(x => x.id === comparingWithPlayerId);
                              if (!p2) return null;
                              return (
                                <div className="space-y-4">
                                   <div className="flex items-center justify-between">
                                      <div className="flex items-center gap-2">
                                         <img src={getAvatarUrl(p)} className="w-10 h-10 rounded-lg shadow-lg" />
                                         <span className="text-[10px] font-black text-white uppercase">{p.name}</span>
                                      </div>
                                      <span className="text-xs font-black text-orange-500 italic">VS</span>
                                      <div className="flex items-center gap-2 text-right">
                                         <span className="text-[10px] font-black text-white uppercase">{p2.name}</span>
                                         <img src={getAvatarUrl(p2)} className="w-10 h-10 rounded-lg shadow-lg" />
                                      </div>
                                   </div>
                                   <div className="space-y-2">
                                      {[
                                         { label: 'XP TOTAL', v1: p.xp, v2: p2.xp },
                                         { label: 'VITÓRIAS', v1: p.wins, v2: p2.wins },
                                         { label: 'ACERTOS', v1: p.stats.correctVotes, v2: p2.stats.correctVotes }
                                      ].map(row => (
                                        <div key={row.label} className="space-y-1">
                                           <div className="flex justify-between text-[7px] font-black text-gray-500 uppercase tracking-widest px-1">
                                              <span>{row.v1}</span>
                                              <span>{row.label}</span>
                                              <span>{row.v2}</span>
                                           </div>
                                           <div className="h-1 bg-white/5 rounded-full overflow-hidden flex">
                                              <div style={{ width: `${((row.v1 as number) / ((row.v1 as number) + (row.v2 as number) || 1)) * 100}%` }} className="bg-orange-500 h-full shadow-[0_0_8px_rgba(249,115,22,0.3)]" />
                                              <div style={{ width: `${((row.v2 as number) / ((row.v1 as number) + (row.v2 as number) || 1)) * 100}%` }} className="bg-white/20 h-full" />
                                           </div>
                                        </div>
                                      ))}
                                   </div>
                                </div>
                              )
                           })()}
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                       <div className="bg-[#18181b] p-6 rounded-[32px] border border-white/5 text-center">
                          <p className="text-[10px] font-black text-gray-600 uppercase mb-2">Vitórias Totais</p>
                          <p className="text-4xl font-black italic">{p.wins}</p>
                       </div>
                       <div className="bg-[#18181b] p-6 rounded-[32px] border border-white/5 text-center">
                          <p className="text-[10px] font-black text-gray-600 uppercase mb-2">Experiência</p>
                          <p className="text-4xl font-black italic">{p.xp}</p>
                       </div>
                    </div>

                    <div className="space-y-4">
                       <div className="flex items-center justify-between px-1">
                          <h4 className="text-[10px] font-black text-gray-500 uppercase tracking-[3px]">Conquistas de Elite</h4>
                          <button onClick={() => setScreen('achievements')} className="text-orange-500 text-[10px] font-black uppercase hover:underline underline-offset-4">Ver Tudo</button>
                       </div>
                       <div className="flex gap-3 overflow-x-auto pb-2 no-scrollbar">
                          {p.achievements.filter(a => a.unlocked).slice(-4).map(a => (
                            <div key={a.id} className="flex-shrink-0 w-12 h-12 bg-orange-500/10 border border-orange-500/20 rounded-xl flex items-center justify-center text-xl shadow-lg relative group">
                               {a.icon}
                               <div className="absolute -bottom-1 -right-1 bg-orange-500 w-3 h-3 rounded-full flex items-center justify-center border border-zinc-900">
                                  <Check size={8} className="text-black" />
                               </div>
                            </div>
                          ))}
                          {p.achievements.filter(a => !a.unlocked).slice(0, 1).map(a => (
                            <div key={a.id} className="flex-shrink-0 w-12 h-12 bg-black/40 border border-white/5 rounded-xl flex items-center justify-center text-xl grayscale opacity-30">
                               {a.icon}
                            </div>
                          ))}
                       </div>
                    </div>

                    <div className="space-y-4">
                       <h4 className="text-[10px] font-black text-gray-500 uppercase tracking-[3px] ml-1">Assinatura Visual</h4>
                       <div className="flex gap-2 overflow-x-auto pb-4 no-scrollbar">
                          {p.titles.map(title => (
                            <button 
                              key={title}
                              onClick={() => setPlayers(prev => prev.map(x => x.id === p.id ? { ...x, currentTitle: title } : x))}
                              className={`flex-shrink-0 px-6 py-3 rounded-2xl border text-[10px] font-black uppercase tracking-widest transition-all ${
                                p.currentTitle === title ? 'bg-orange-500 text-black border-orange-500' : 'bg-[#18181b] border-white/5 text-gray-500'
                              }`}
                            >
                               {title}
                            </button>
                          ))}
                       </div>
                    </div>

                    <div className="grid gap-4">
                      <button 
                        onClick={() => setScreen('achievements')}
                        className="w-full py-5 bg-[#18181b] border border-orange-500/30 text-orange-500 font-black rounded-3xl flex items-center justify-center gap-3"
                      >
                        <Medal size={20} /> VER CONQUISTAS
                      </button>
                      
                      <button 
                        onClick={() => setScreen('leaderboard')}
                        className="w-full py-6 bg-white text-black font-black rounded-3xl shadow-xl transition-all active:scale-95"
                      >
                        CONFIRMAR MUDANÇAS
                      </button>
                    </div>
                  </div>
                );
              })()}
            </motion.div>
          )}

          {/* ACHIEVEMENTS SCREEN */}
          {screen === 'achievements' && customizingPlayerId && (
            <motion.div key="achievements" className="space-y-8">
              <div className="flex items-center justify-between">
                <button onClick={() => setScreen('profile')} className="p-3 bg-[#18181b] rounded-full text-gray-400"><ChevronLeft size={24} /></button>
                <h2 className="text-2xl font-black italic">CONQUISTAS</h2>
                <div className="w-10 h-10" />
              </div>
              <div className="space-y-4">
                {players.find(p => p.id === customizingPlayerId)?.achievements.map(a => (
                  <div key={a.id} className={`p-6 rounded-3xl border transition-all flex items-center gap-6 ${a.unlocked ? 'bg-orange-500/10 border-orange-500' : 'bg-[#18181b] border-white/5 opacity-40'}`}>
                    <div className="text-4xl">{a.unlocked ? a.icon : '🔒'}</div>
                    <div>
                      <h4 className="font-black text-sm uppercase">{a.name}</h4>
                      <p className="text-[10px] font-bold text-gray-500">{a.description}</p>
                    </div>
                    {a.unlocked && <div className="ml-auto text-orange-500"><ShieldCheck size={20} /></div>}
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* ADMIN LOGIN SCREEN */}
          {screen === 'admin-login' && (
            <motion.div key="admin-auth" className="space-y-8 py-12">
               <div className="flex items-center justify-between">
                <button onClick={() => setScreen('home')} className="p-3 bg-[#18181b] rounded-full text-gray-400"><ChevronLeft size={24} /></button>
                <h2 className="text-2xl font-black">ACESSO RESTRITO</h2>
                <div className="w-10 h-10" />
              </div>
              <div className="bg-[#18181b] p-8 rounded-[40px] border border-white/5 space-y-6">
                 <Shield size={48} className="mx-auto text-orange-500" />
                 <div className="space-y-4">
                    <div className="space-y-2">
                       <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-1">Usuário</p>
                       <input id="adminUser" type="text" className="w-full bg-black/40 border border-white/10 p-4 rounded-2xl outline-none focus:border-orange-500 font-bold" />
                    </div>
                    <div className="space-y-2">
                       <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest ml-1">Senha Mestra</p>
                       <input id="adminPass" type="password" className="w-full bg-black/40 border border-white/10 p-4 rounded-2xl outline-none focus:border-orange-500 font-bold" />
                    </div>
                 </div>
                 <button 
                  onClick={() => {
                    const user = (document.getElementById('adminUser') as HTMLInputElement).value;
                    const pass = (document.getElementById('adminPass') as HTMLInputElement).value;
                    if(user === 'joaopedro' && pass === '12345678910haha') {
                      setIsAdminAuthenticated(true);
                      setScreen('admin-dashboard');
                    } else {
                      alert("ACESSO NEGADO: Credenciais inválidas.");
                    }
                  }}
                  className="w-full py-5 bg-white text-black font-black rounded-3xl"
                 >
                   ENTRAR NO SISTEMA
                 </button>
              </div>
            </motion.div>
          )}

          {/* ADMIN DASHBOARD SCREEN */}
          {screen === 'admin-dashboard' && isAdminAuthenticated && (
            <motion.div key="admin" className="space-y-8 pb-32">
               <div className="flex items-center justify-between">
                <button onClick={() => setScreen('home')} className="p-3 bg-[#18181b] rounded-full text-gray-400"><ChevronLeft size={24} /></button>
                <h2 className="text-2xl font-black flex items-center gap-2">SISTEMA <Activity size={20} className="text-orange-500" /></h2>
                <div className="w-10 h-10" />
              </div>

              {/* Data Recovery Section */}
              <div className="grid grid-cols-2 gap-4">
                <button 
                  onClick={exportData}
                  className="py-5 bg-blue-600/10 border border-blue-500/20 rounded-3xl flex flex-col items-center gap-2 transition-all hover:bg-blue-600/20"
                >
                  <Search size={24} className="text-blue-500" />
                  <span className="text-[10px] font-black uppercase tracking-widest">Exportar Dados</span>
                </button>
                <div className="relative">
                  <input type="file" accept=".json" onChange={importData} className="absolute inset-0 opacity-0 cursor-pointer z-10" />
                  <button className="w-full h-full py-5 bg-green-600/10 border border-green-500/20 rounded-3xl flex flex-col items-center gap-2 transition-all hover:bg-green-600/20">
                    <History size={24} className="text-green-500" />
                    <span className="text-[10px] font-black uppercase tracking-widest">Importar Dados</span>
                  </button>
                </div>
              </div>

              {/* Shortcuts and Stats Section */}
              <div className="grid grid-cols-2 gap-3">
                <button 
                  onClick={() => setScreen('update-logs')}
                  className="py-5 bg-[#18181b] border border-white/5 rounded-3xl flex flex-col items-center gap-2 text-[10px] font-black uppercase hover:border-orange-500/30 transition-all pointer-events-auto"
                >
                  <List size={18} className="text-orange-500" />
                  Logs Sistema
                </button>
                <button 
                  onClick={() => setScreen('ai-lab')}
                  className="py-5 bg-[#18181b] border border-white/5 rounded-3xl flex flex-col items-center gap-2 text-[10px] font-black uppercase hover:border-blue-500/30 transition-all pointer-events-auto"
                >
                  <Sparkles size={18} className="text-blue-500" />
                  IA Lab Pro
                </button>
              </div>

              <div className="space-y-4">
                 <h3 className="text-xs font-black text-gray-500 uppercase tracking-widest flex items-center gap-2"><Trophy size={14} /> Estatísticas do Sistema</h3>
                 <div className="grid grid-cols-3 gap-3">
                    <div className="bg-[#18181b] p-4 rounded-2xl border border-white/5 text-center">
                       <p className="text-[8px] font-bold text-gray-600 uppercase mb-1">Temas</p>
                       <p className="text-lg font-black">{Object.keys(customWordPool).length}</p>
                    </div>
                    <div className="bg-[#18181b] p-4 rounded-2xl border border-white/5 text-center">
                       <p className="text-[8px] font-bold text-gray-600 uppercase mb-1">Palavras</p>
                       <p className="text-lg font-black">
                         {Object.values(customWordPool).reduce((a: number, b: any) => a + (b?.length || 0), 0)}
                       </p>
                    </div>
                    <div className="bg-[#18181b] p-4 rounded-2xl border border-white/5 text-center">
                       <p className="text-[8px] font-bold text-gray-600 uppercase mb-1">Jogadores</p>
                       <p className="text-lg font-black">{players.length}</p>
                    </div>
                 </div>
              </div>
              <div className="space-y-4">
                 <h3 className="text-xs font-black text-gray-500 uppercase tracking-widest flex items-center gap-2"><EyeOff size={14} /> Blacklist de Palavras</h3>
                 <div className="bg-[#18181b] p-6 rounded-3xl border border-white/5 space-y-4">
                    <div className="flex gap-2">
                       <input id="blackWordInput" type="text" placeholder="Palavra proibida..." className="flex-1 bg-black/40 border border-white/10 p-4 rounded-xl outline-none text-sm font-bold" />
                       <button 
                        onClick={() => {
                          const w = (document.getElementById('blackWordInput') as HTMLInputElement).value;
                          if(w) {
                            setGameState(prev => ({ ...prev, blacklist: [...(prev.blacklist || []), w] }));
                            (document.getElementById('blackWordInput') as HTMLInputElement).value = '';
                          }
                        }}
                        className="p-4 bg-red-500 text-white rounded-xl"
                       >
                         <Plus size={20} />
                       </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                       {gameState.blacklist?.map(w => (
                         <span key={w} className="px-3 py-1 bg-red-500/10 border border-red-500/20 text-red-500 text-[10px] font-black rounded-full flex items-center gap-2">
                            {w}
                            <button onClick={() => setGameState(prev => ({ ...prev, blacklist: prev.blacklist?.filter(x => x !== w) }))} className="hover:text-white">
                               <X size={12} />
                            </button>
                         </span>
                       ))}
                       {(!gameState.blacklist || gameState.blacklist.length === 0) && <p className="text-[10px] font-bold text-gray-700 italic">Nenhuma palavra banida</p>}
                    </div>
                 </div>
              </div>

              {/* Event Control Section */}
              <div className="space-y-4">
                 <h3 className="text-xs font-black text-gray-500 uppercase tracking-widest flex items-center gap-2"><Zap size={14} /> Controle de Eventos</h3>
                 <div className="bg-[#18181b] p-6 rounded-3xl border border-white/5 space-y-4">
                    <div className="flex items-center justify-between">
                       <p className="text-xs font-bold text-gray-400">Eventos Aleatórios</p>
                       <button 
                        onClick={() => setGameState(prev => ({ ...prev, config: { ...prev.config!, eventsEnabled: !prev.config?.eventsEnabled } }))}
                        className={`w-10 h-5 rounded-full relative transition-all ${gameState.config?.eventsEnabled ? 'bg-orange-500' : 'bg-gray-800'}`}
                       ><div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all ${gameState.config?.eventsEnabled ? 'right-0.5' : 'left-0.5'}`} /></button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                       {(['silêncio', 'confusão'] as RandomEvent[]).map(ev => (
                         <button 
                          key={ev}
                          onClick={() => {
                            setGameState(prev => ({ ...prev, randomEvent: ev }));
                            alert(`Evento forçado: ${ev}`);
                          }}
                          className="py-3 bg-white/5 border border-white/5 rounded-xl text-[10px] font-black uppercase text-gray-400 hover:border-orange-500/50 hover:text-orange-500"
                         >
                           {ev}
                         </button>
                       ))}
                    </div>
                 </div>
              </div>

              {/* Library Viewer Section */}
              <div className="space-y-4">
                 <h3 className="text-xs font-black text-gray-500 uppercase tracking-widest flex items-center gap-2"><List size={14} /> Visualizador de Biblioteca</h3>
                 <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2">
                    {Object.keys(customWordPool).sort().map(cat => (
                      <button 
                        key={cat}
                        onClick={() => setCustomizingPlayerId(cat)} // Reusing customizingPlayerId as temp cat storage for dashboard
                        className={`flex-shrink-0 px-5 py-2 rounded-xl border text-[10px] font-black transition-all ${
                          customizingPlayerId === cat ? 'bg-white text-black border-white' : 'bg-[#18181b] border-white/5 text-gray-500'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                 </div>
                 
                 {customizingPlayerId && customWordPool[customizingPlayerId] && (
                    <div className="bg-[#18181b] rounded-3xl border border-white/5 divide-y divide-white/5 max-h-[300px] overflow-y-auto no-scrollbar">
                       {customWordPool[customizingPlayerId].map((w, i) => (
                         <div key={i} className="p-4 flex flex-col gap-1">
                            <div className="flex items-center justify-between">
                               <p className="text-xs font-black uppercase text-white">{w.word}</p>
                               <span className={`text-[8px] px-2 py-0.5 rounded-full font-black ${
                                 w.difficulty === 'facil' ? 'bg-green-500/20 text-green-500' : 
                                 w.difficulty === 'medio' ? 'bg-yellow-500/20 text-yellow-500' : 
                                 'bg-red-500/20 text-red-500'
                               }`}>
                                 {w.difficulty?.toUpperCase() || 'NORMAL'}
                               </span>
                            </div>
                            <p className="text-[10px] font-bold text-gray-600 italic">Dica: {w.hint}</p>
                         </div>
                       ))}
                    </div>
                 )}
              </div>

              {/* Dangerous Zone */}
              <div className="space-y-4 pt-8">
                 <h3 className="text-xs font-black text-red-500 uppercase tracking-[4px] text-center">Protocolo de Limpeza</h3>
                 <div className="grid gap-3">
                    <button 
                      onClick={resetRanking}
                      className="w-full py-4 bg-red-500/10 border border-red-500/20 text-red-500 font-extrabold rounded-2xl text-xs uppercase"
                    >
                      Zerar Rankings e Níveis
                    </button>
                    <button 
                      onClick={resetWordPool}
                      className="w-full py-4 bg-red-500/10 border border-red-500/20 text-red-500 font-extrabold rounded-2xl text-xs uppercase"
                    >
                      Restaurar Temas de Fábrica
                    </button>
                    <button 
                      onClick={() => {
                        setIsAdminAuthenticated(false);
                        setScreen('home');
                      }}
                      className="w-full py-4 bg-gray-800 text-gray-500 font-extrabold rounded-2xl text-xs uppercase"
                    >
                      Sair do Admin
                    </button>
                 </div>
              </div>
            </motion.div>
          )}

          {/* MATCH CONFIG SCREEN */}
          {screen === 'match-config' && (
            <motion.div key="match-config" className="space-y-6 pb-20">
               <div className="flex items-center justify-between">
                <button onClick={() => setScreen(gameState.status === 'playing' || gameState.status === 'reveal' ? screen : 'setup')} className="p-3 bg-[#18181b] rounded-full text-gray-400">
                  <ChevronLeft size={24} />
                </button>
                <div className="text-center">
                  <h2 className="text-2xl font-black italic tracking-tighter leading-none">AJUSTES PREMIUM</h2>
                  <p className="text-[8px] font-black text-orange-500 uppercase tracking-widest mt-1">Sala de Controle</p>
                </div>
                <div className="w-10 h-10" />
              </div>

              <div className="space-y-4">
                {/* Time Card */}
                <div className="bg-[#18181b] p-6 rounded-[32px] border border-white/5 space-y-5">
                  <h3 className="text-[10px] font-black text-gray-600 uppercase tracking-[0.2em] flex items-center gap-2"><Clock size={14} className="text-orange-500" /> Gestão de Tempo</h3>
                  
                  <div className="flex items-center justify-between bg-black/20 p-4 rounded-2xl border border-white/5">
                    <div>
                      <p className="text-sm font-black text-white">Discussão</p>
                      <p className="text-[9px] text-gray-500 font-bold uppercase">Tempo total para blefar</p>
                    </div>
                    <select 
                      value={gameState.config?.discussionTime}
                      onChange={(e) => setGameState({...gameState, config: { ...gameState.config!, discussionTime: parseInt(e.target.value)}})}
                      className="bg-black/60 border border-white/10 rounded-xl px-4 py-2 text-xs font-black outline-none focus:border-orange-500"
                    >
                      <option value={30}>30s (Flash)</option>
                      <option value={60}>60s (Médio)</option>
                      <option value={120}>120s (Padrão)</option>
                      <option value={180}>180s (Longo)</option>
                      <option value={300}>300s (Hardcore)</option>
                    </select>
                  </div>
                </div>

                {/* Impostor Card */}
                <div className="bg-[#18181b] p-6 rounded-[32px] border border-white/5 space-y-5">
                  <h3 className="text-[10px] font-black text-gray-600 uppercase tracking-[0.2em] flex items-center gap-2"><Skull size={14} className="text-red-500" /> Config. do Impostor</h3>
                  
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-black text-white">Infiltrados</p>
                      <p className="text-[9px] text-gray-500 font-bold uppercase">Quantidade de Invasores</p>
                    </div>
                    <div className="flex gap-2">
                       {[1, 2, 3].map(n => (
                         <button 
                          key={n}
                          onClick={() => setGameState({ ...gameState, config: { ...gameState.config!, impostorCount: n } })}
                          className={`w-10 h-10 rounded-xl font-black transition-all ${
                            gameState.config?.impostorCount === n ? 'bg-orange-500 text-black shadow-[0_0_15px_rgba(249,115,22,0.3)]' : 'bg-black/40 text-gray-500'
                          }`}
                         >
                           {n}
                         </button>
                       ))}
                    </div>
                  </div>

                  <div className="space-y-3 pt-2">
                    <button 
                      onClick={() => setGameState(prev => ({ ...prev, config: { ...prev.config!, impostorSeesCategory: !prev.config?.impostorSeesCategory } }))}
                      className={`w-full flex items-center justify-between p-4 rounded-2xl border transition-all ${gameState.config?.impostorSeesCategory ? 'bg-orange-500/10 border-orange-500/30' : 'bg-black/20 border-white/5 opacity-50'}`}
                    >
                      <span className={`text-[10px] font-black uppercase tracking-widest ${gameState.config?.impostorSeesCategory ? 'text-orange-500' : 'text-gray-500'}`}>
                        {gameState.config?.impostorSeesCategory ? 'Impostor vê categoria' : 'Impostor não vê categoria'}
                      </span>
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${gameState.config?.impostorSeesCategory ? 'bg-orange-500 text-black' : 'bg-gray-800 text-gray-600'}`}>
                        {gameState.config?.impostorSeesCategory ? <Eye size={18} /> : <EyeOff size={18} />}
                      </div>
                    </button>

                    <button 
                      onClick={() => setGameState(prev => ({ ...prev, config: { ...prev.config!, impostorSeesHint: !prev.config?.impostorSeesHint } }))}
                      className={`w-full flex items-center justify-between p-4 rounded-2xl border transition-all ${gameState.config?.impostorSeesHint ? 'bg-blue-500/10 border-blue-500/30' : 'bg-black/20 border-white/5 opacity-50'}`}
                    >
                      <span className={`text-[10px] font-black uppercase tracking-widest ${gameState.config?.impostorSeesHint ? 'text-blue-500' : 'text-gray-500'}`}>
                        {gameState.config?.impostorSeesHint ? 'Impostor vê Dica' : 'Sem dica p/ Impostor'}
                      </span>
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${gameState.config?.impostorSeesHint ? 'bg-blue-500 text-black' : 'bg-gray-800 text-gray-600'}`}>
                        <Sparkles size={18} />
                      </div>
                    </button>
                  </div>
                </div>

                {/* Voting Card */}
                <div className="bg-[#18181b] p-6 rounded-[32px] border border-white/5 space-y-5">
                  <h3 className="text-[10px] font-black text-gray-600 uppercase tracking-[0.2em] flex items-center gap-2"><Briefcase size={14} className="text-blue-500" /> Votação</h3>
                  
                  <div className="flex items-center justify-between bg-black/20 p-4 rounded-2xl border border-white/5">
                    <div>
                      <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Segredo Absoluto</p>
                      <p className="text-[8px] text-gray-700 font-bold uppercase mt-1">Voto Secreto 🕵️</p>
                    </div>
                    <button 
                      onClick={() => setGameState(prev => ({ ...prev, config: { ...prev.config!, secretVoting: !prev.config?.secretVoting } }))}
                      className={`w-12 h-6 rounded-full relative transition-all ${gameState.config?.secretVoting ? 'bg-orange-500' : 'bg-gray-800'}`}
                    ><div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${gameState.config?.secretVoting ? 'right-1' : 'left-1'}`} /></button>
                  </div>
                </div>
              </div>

               <button 
                  onClick={() => setScreen(gameState.status === 'playing' || gameState.status === 'reveal' ? screen : 'setup')}
                  className="w-full py-6 bg-orange-500 text-black font-black rounded-3xl shadow-[0_10px_40px_rgba(249,115,22,0.3)] active:scale-95 transition-all text-sm tracking-widest uppercase mt-4"
                >
                  Confirmar Ajustes
                </button>
            </motion.div>
          )}

          {screen === 'ai-lab' && (
            <motion.div key="ai-lab" className="space-y-8">
              <div className="flex items-center justify-between">
                <button onClick={() => setScreen('admin-dashboard')} className="p-3 bg-[#18181b] rounded-full text-gray-400"><ChevronLeft size={24} /></button>
                <h2 className="text-2xl font-black flex items-center gap-2">GEMINI <Sparkles size={20} className="text-blue-500" /></h2>
                <div className="w-10 h-10" />
              </div>

              <div className="bg-gradient-to-br from-blue-600/20 to-purple-600/5 p-8 rounded-[40px] border border-blue-500/20 text-center space-y-6">
                <Sparkles size={48} className="mx-auto text-blue-400" />
                <div className="space-y-2">
                  <h3 className="text-xl font-black">Poder Infinito</h3>
                  <p className="text-sm text-gray-400 font-medium text-balance">Deixe a inteligência artificial criar temas e palavras únicas para sua próxima partida.</p>
                </div>
                
                <div className="space-y-4">
                  <input 
                    id="aiThemeInput"
                    type="text" 
                    placeholder="Ex: Harry Potter, NBA, Animes..."
                    className="w-full bg-black/40 border border-white/10 p-5 rounded-3xl outline-none focus:border-blue-500 transition-all font-bold text-sm"
                  />
                  <button 
                    disabled={aiGenerating}
                    onClick={() => {
                      const theme = (document.getElementById('aiThemeInput') as HTMLInputElement).value;
                      if(theme) handleGenerateAI(theme);
                    }}
                    className="w-full py-5 bg-blue-600 hover:bg-blue-500 text-white font-black rounded-3xl shadow-xl transition-all flex items-center justify-center gap-3"
                  >
                    {aiGenerating ? <Clock size={20} className="animate-spin" /> : <Zap size={20} fill="currentColor" />}
                    {aiGenerating ? 'GERANDO...' : 'CRIAR TEMA AGORA'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <button 
                  onClick={exportData}
                  className="py-4 bg-[#18181b] border border-white/5 hover:border-blue-500 rounded-2xl flex flex-col items-center gap-2 transition-all group"
                >
                  <History size={20} className="text-blue-500 group-hover:rotate-12 transition-transform" />
                  <span className="text-[10px] font-black uppercase tracking-widest">Exportar JSON</span>
                </button>
                <div className="relative">
                  <input 
                    type="file" 
                    accept=".json" 
                    onChange={importData} 
                    className="absolute inset-0 opacity-0 cursor-pointer z-10" 
                  />
                  <button className="w-full py-4 bg-[#18181b] border border-white/5 hover:border-green-500 rounded-2xl flex flex-col items-center gap-2 transition-all group">
                    <Search size={20} className="text-green-500 group-hover:scale-110 transition-transform" />
                    <span className="text-[10px] font-black uppercase tracking-widest">Importar JSON</span>
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="text-[10px] font-black text-gray-600 uppercase tracking-widest pl-2">Biblioteca de Temas ({Object.keys(customWordPool).length})</h4>
                <div className="space-y-3 max-h-60 overflow-y-auto pr-2 no-scrollbar">
                  {Object.keys(customWordPool).sort().map(cat => (
                     <div key={cat} className="flex items-center justify-between bg-[#18181b] p-4 rounded-2xl border border-white/5">
                        <span className="font-bold text-sm">{cat}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] text-gray-500 font-bold uppercase tracking-tighter">
                            {customWordPool[cat].length} Palavras
                          </span>
                          <div className={`w-2 h-2 rounded-full ${INITIAL_CATEGORIES.includes(cat) ? 'bg-orange-500 shadow-[0_0_8px_#f97316]' : 'bg-blue-500 shadow-[0_0_8px_#3b82f6]'}`} />
                        </div>
                     </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </main>
    </div>
  );
}
