import { useState, useEffect, FormEvent } from "react";
import { 
  Skull, 
  Plus, 
  Trash2, 
  Check, 
  Zap, 
  RotateCcw, 
  Volume2, 
  VolumeX, 
  Flame, 
  Loader2, 
  Sparkles, 
  AlertTriangle,
  HelpCircle,
  HelpCircle as QuestionIcon
} from "lucide-react";
import { Task, MonologueData } from "./types";
import { playLaserZap, playChargeUp, playVaporize, playTriumph } from "./utils/audio";

const PRESET_SUGGESTIONS = [
  "Do the laundry",
  "Buy organic milk",
  "Wash the dishes",
  "Take out the trash",
  "Walk the dog",
  "Send email to boss",
  "Pay the electricity bill",
  "Clean the bathroom mirror",
  "Weed the garden",
];

export default function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [inputText, setInputText] = useState("");
  const [complexity, setComplexity] = useState<"petty" | "grand" | "cosmic">("grand");
  const [isDiabolizing, setIsDiabolizing] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  
  // Monologue state
  const [monologue, setMonologue] = useState<MonologueData>({
    monologue: "My glorious agenda is currently clean of chores! Input a mundane task, choose its level of malice, and click 'DIABOLIZE!' to transform your boring human life into a symphony of destruction!",
    threatLevel: "Slightly Sleepy Henchman",
    masterPlanPhase: "Phase 0: Lair Maintenance"
  });
  const [isGeneratingMonologue, setIsGeneratingMonologue] = useState(false);

  // Easter egg states
  const [panicActive, setPanicActive] = useState(false);
  const [panicCount, setPanicCount] = useState(0);
  const [showTutorial, setShowTutorial] = useState(false);

  // Initial load
  useEffect(() => {
    const saved = localStorage.getItem("villain_tasks");
    if (saved) {
      try {
        setTasks(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to parse tasks", e);
      }
    } else {
      // Seed initial funny tasks
      const initial: Task[] = [
        {
          id: "seed-1",
          originalText: "Buy organic milk",
          rewrittenText: "ACQUIRE THE SKELETAL REINFORCEMENT ELIXIR",
          villainComment: "My skeleton minions grow alarmingly brittle without their daily calcium injection! The lactose-tolerant shall inherit my wrath!",
          complexity: "grand",
          completed: false,
          createdAt: new Date().toISOString(),
        },
        {
          id: "seed-2",
          originalText: "Clean the bathroom mirror",
          rewrittenText: "PURIFY THE PORTAL OF DARK REFLECTION",
          villainComment: "How can I practice my sinister maniacal laughing expressions if the looking-glass is smudged with toothpaste splatters?! Absurd!",
          complexity: "petty",
          completed: true,
          createdAt: new Date().toISOString(),
        }
      ];
      setTasks(initial);
      localStorage.setItem("villain_tasks", JSON.stringify(initial));
    }
  }, []);

  // Save tasks
  const saveTasks = (newTasks: Task[]) => {
    setTasks(newTasks);
    localStorage.setItem("villain_tasks", JSON.stringify(newTasks));
  };

  // Sound toggler
  const triggerSound = (soundFn: () => void) => {
    if (soundEnabled) {
      soundFn();
    }
  };

  // Add chore & Diabolize
  const handleDiabolize = async (e?: FormEvent, customText?: string) => {
    if (e) e.preventDefault();
    const textToUse = (customText || inputText).trim();
    if (!textToUse) return;

    setIsDiabolizing(true);
    triggerSound(playChargeUp);

    try {
      const response = await fetch("/api/diabolize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taskText: textToUse, complexity }),
      });

      if (!response.ok) {
        throw new Error("Failed to diabolize chore.");
      }

      const data = await response.json();
      
      const newTask: Task = {
        id: "task-" + Date.now(),
        originalText: textToUse,
        rewrittenText: data.rewrittenText || `COGNITIVE SUBJUGATION: ${textToUse.toUpperCase()}`,
        villainComment: data.villainComment || "A masterpiece of villainy, despite my shoestring budget!",
        complexity,
        completed: false,
        createdAt: new Date().toISOString(),
      };

      const updated = [newTask, ...tasks];
      saveTasks(updated);
      setInputText("");
      
      // Auto-trigger a short delay and refresh monologue to reflect the updated tasks
      triggerMonologueUpdate(updated);

    } catch (err) {
      console.error(err);
      // Fallback in case of server error
      const mockRewrites = {
        petty: {
          rewrittenText: `REVENGE IN THE COLD AISLES: Hostage exchange for "${textToUse}"`,
          comment: "I shall glare at the clerk with maximum social awkwardness until they yield!"
        },
        grand: {
          rewrittenText: `OPERATION LAIR HARMONY: Eradicate anomalies resembling "${textToUse}"`,
          comment: "My titanium-clad boots shall stomp this objective into dust! Minions, fetch my cape!"
        },
        cosmic: {
          rewrittenText: `THE NEBULA COLLAPSE: Tear a rift to accomplish "${textToUse}"`,
          comment: "The stars themselves will align to ensure my laundry is folded! MUHAHAHA!"
        }
      };

      const selectedMock = mockRewrites[complexity];
      const newTask: Task = {
        id: "task-" + Date.now(),
        originalText: textToUse,
        rewrittenText: selectedMock.rewrittenText,
        villainComment: selectedMock.comment + " [Server Offline Fallback]",
        complexity,
        completed: false,
        createdAt: new Date().toISOString(),
      };
      const updated = [newTask, ...tasks];
      saveTasks(updated);
      setInputText("");
      triggerMonologueUpdate(updated);
    } finally {
      setIsDiabolizing(false);
    }
  };

  // Toggle complete (Enact plan)
  const handleToggleComplete = (id: string) => {
    const updated = tasks.map(t => {
      if (t.id === id) {
        const nextState = !t.completed;
        if (nextState) {
          triggerSound(playLaserZap);
        } else {
          triggerSound(playChargeUp);
        }
        return { ...t, completed: nextState };
      }
      return t;
    });
    saveTasks(updated);

    // If we completed a plan, maybe do a celebration sound!
    const justCompleted = updated.find(t => t.id === id)?.completed;
    const allDone = updated.length > 0 && updated.every(t => t.completed);
    if (allDone && justCompleted) {
      setTimeout(() => triggerSound(playTriumph), 300);
    }

    triggerMonologueUpdate(updated);
  };

  // Delete task (Vaporize)
  const handleDeleteTask = (id: string) => {
    triggerSound(playVaporize);
    const updated = tasks.filter(t => t.id !== id);
    saveTasks(updated);
    triggerMonologueUpdate(updated);
  };

  // Clear all tasks
  const handleResetAll = () => {
    triggerSound(playVaporize);
    if (confirm("Are you absolutely certain you wish to completely incinerate the current Villainous Agenda? This action is irreversible!")) {
      saveTasks([]);
      setMonologue({
        monologue: "The slate has been cleansed in nuclear plasma! Input new objectives before the Captain of Justice tracks our signal!",
        threatLevel: "Decommissioned Lair",
        masterPlanPhase: "Phase 0: Incineration"
      });
    }
  };

  // Add random suggestion
  const handleAddRandomPreset = () => {
    const randomChore = PRESET_SUGGESTIONS[Math.floor(Math.random() * PRESET_SUGGESTIONS.length)];
    setInputText(randomChore);
  };

  // Fetch updated monologue from server
  const triggerMonologueUpdate = async (currentTasks: Task[]) => {
    setIsGeneratingMonologue(true);
    try {
      const response = await fetch("/api/monologue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tasks: currentTasks }),
      });
      if (response.ok) {
        const data = await response.json();
        setMonologue({
          monologue: data.monologue,
          threatLevel: data.threatLevel || "Mildly Flustered",
          masterPlanPhase: data.masterPlanPhase || "Phase 2: Expansion"
        });
      }
    } catch (e) {
      console.error("Monologue error:", e);
    } finally {
      setIsGeneratingMonologue(false);
    }
  };

  // Trigger manual rant
  const handleManualRant = () => {
    triggerSound(playChargeUp);
    triggerMonologueUpdate(tasks);
  };

  // Secret Big Red Button interaction
  const handlePanicButton = () => {
    triggerSound(playLaserZap);
    setPanicCount(prev => prev + 1);
    setPanicActive(true);
    
    setTimeout(() => {
      setPanicActive(false);
    }, 1800);
  };

  // Calculate evil progress
  const completedCount = tasks.filter(t => t.completed).length;
  const totalCount = tasks.length;
  const progressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <div className="min-h-screen bg-[#2D033B] p-4 md:p-8 flex flex-col font-sans text-white border-[8px] md:border-[12px] border-black selection:bg-[#80FF00] selection:text-black">
      
      {/* HEADER SECTION */}
      <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-8 relative">
        <div className="relative w-full md:w-auto">
          {/* Top Secret Badge */}
          <div className="absolute -top-6 -left-2 bg-[#E100FF] px-4 py-1 border-4 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] -rotate-3 z-10 font-black text-sm md:text-base italic uppercase tracking-widest text-black flex items-center gap-1">
            <Flame className="w-4 h-4 text-black animate-pulse" />
            Top Secret
          </div>
          
          <h1 className="text-5xl md:text-7xl font-black italic text-[#80FF00] uppercase tracking-tighter leading-none border-b-8 border-[#80FF00] pb-2 pt-4 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] bg-black px-4 inline-block">
            Villainous Agenda
          </h1>
          <p className="mt-4 text-[#C197FF] font-black text-sm md:text-base uppercase tracking-widest">
            A Supervillain Chore Transformation & Domination Engine
          </p>
          <div className="mt-2 text-xs font-mono font-bold text-[#80FF00] bg-black inline-block px-3 py-1 border-2 border-[#80FF00] shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
            CREATED BY FARIS IZWAN
          </div>
        </div>

        {/* Evil Progress Meter Widget */}
        <div className="w-full md:w-auto flex items-center gap-4 bg-black p-4 border-4 border-[#80FF00] shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-2 h-full bg-[#80FF00] opacity-10 transform skew-x-12 group-hover:translate-x-12 transition-transform duration-700"></div>
          <div className="flex flex-col items-center justify-center">
            <div className="text-4xl md:text-5xl font-black text-[#80FF00] animate-pulse">
              {progressPercent}%
            </div>
            <div className="text-[10px] md:text-xs font-bold uppercase tracking-widest text-white">
              Evil Achieved
            </div>
          </div>
          <div className="h-12 w-[2px] bg-[#C197FF]/30"></div>
          <div className="flex flex-col text-xs font-mono font-semibold space-y-1">
            <div className="flex justify-between gap-4 text-emerald-400">
              <span>ENACTED:</span>
              <span className="font-bold">{completedCount}</span>
            </div>
            <div className="flex justify-between gap-4 text-rose-400">
              <span>PENDING:</span>
              <span className="font-bold">{totalCount - completedCount}</span>
            </div>
          </div>
        </div>
      </header>

      {/* QUICK STATUS BAR */}
      <div className="mb-6 flex flex-wrap gap-2 items-center justify-between bg-black/40 border-2 border-black px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#C197FF]">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-[#80FF00] animate-ping inline-block"></span>
            LAIR STATUS: <span className="text-emerald-400">ONLINE</span>
          </span>
          <span className="hidden md:inline text-neutral-600">|</span>
          <span className="hidden md:inline">
            THREAT RATING: <span className="text-[#FF005C]">{monologue.threatLevel}</span>
          </span>
        </div>

        <div className="flex items-center gap-4">
          {/* Sound toggle button */}
          <button 
            onClick={() => setSoundEnabled(!soundEnabled)} 
            className={`flex items-center gap-1.5 px-2.5 py-1 border-2 border-black transition-colors ${soundEnabled ? 'bg-[#80FF00] text-black' : 'bg-neutral-800 text-white'}`}
            title="Toggle Lair Audio Output-inator"
            id="audio-toggle-btn"
          >
            {soundEnabled ? (
              <>
                <Volume2 className="w-3.5 h-3.5" />
                <span>AUDIO ON</span>
              </>
            ) : (
              <>
                <VolumeX className="w-3.5 h-3.5" />
                <span>MUTED</span>
              </>
            )}
          </button>

          <button 
            onClick={() => setShowTutorial(!showTutorial)}
            className="bg-white text-black hover:bg-[#00D1FF] hover:text-black border-2 border-black px-2 py-1 flex items-center gap-1 transition-colors"
            id="help-toggle-btn"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>HOW TO USE</span>
          </button>
        </div>
      </div>

      {/* COMPACT TUTORIAL IF OPENED */}
      {showTutorial && (
        <div className="mb-6 bg-[#00D1FF] border-4 border-black p-4 text-black shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] animate-in fade-in duration-200">
          <div className="flex justify-between items-start mb-2">
            <h3 className="font-black text-xl uppercase tracking-tight flex items-center gap-1">
              <Skull className="w-5 h-5 text-black" />
              INSTRUCTIONS FOR EVIL SUBTERFUGE
            </h3>
            <button 
              onClick={() => setShowTutorial(false)}
              className="text-black hover:bg-black hover:text-[#00D1FF] border-2 border-black px-1.5 py-0.5 text-xs font-black"
            >
              [X] CLOSE
            </button>
          </div>
          <p className="text-xs font-bold leading-relaxed space-y-1">
            Welcome, fellow mastermind! Balancing daily routines with supervillainy can be tricky. We make your chores epic:
            <br />
            1. **Type any routine chore** (e.g., "Wash dishes", "Take out the trash") into our transceiver.
            <br />
            2. **Select your level of malice** (Petty, Grand, or Cosmic) based on how annoying the chore is.
            <br />
            3. **Click DIABOLIZE!** to transform that normal task into an essential milestone for world domination.
            <br />
            4. **Complete chores** to power up your Evil Achieved meter, or **Vaporize** them to clear space!
          </p>
        </div>
      )}

      {/* MAIN TWO-COLUMN CONTAINER */}
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* LEFT COLUMN: CONTROLS & AGENDA LIST (7 COLS) */}
        <section className="lg:col-span-7 space-y-6">
          
          {/* THE CHORE TRANSLATOR DEVICE CARD */}
          <div className="bg-[#FF005C] border-4 border-black p-5 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] text-white">
            <h2 className="text-2xl font-black uppercase tracking-tight mb-4 flex items-center gap-2">
              <Sparkles className="w-6 h-6 animate-spin text-[#FFD600]" />
              Chore Diabolizer-Inator
            </h2>

            <form onSubmit={handleDiabolize} className="space-y-4">
              <div>
                <label className="block text-xs font-black uppercase tracking-wider mb-1.5 text-white/95">
                  Enter Your Normal Routine / Daily Chore
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    placeholder="e.g. Wash the dishes, pay the credit card bill, buy cat food..."
                    className="flex-1 bg-black border-4 border-black text-white p-3 font-bold placeholder-neutral-500 focus:outline-none focus:border-[#80FF00] text-sm md:text-base"
                    maxLength={120}
                    disabled={isDiabolizing}
                    id="chore-input"
                  />
                  <button
                    type="button"
                    onClick={handleAddRandomPreset}
                    disabled={isDiabolizing}
                    className="bg-[#FFD600] text-black hover:bg-white border-4 border-black px-3 py-1 font-black text-xs uppercase tracking-tight transition-colors flex items-center gap-1 shrink-0"
                    title="Generate random chore suggestion"
                    id="preset-btn"
                  >
                    <span>AUTO-CHORE</span>
                  </button>
                </div>
              </div>

              {/* COMPLEXITY SELECTOR WITH COMIC LABEL */}
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setComplexity("petty")}
                  className={`border-4 border-black p-2 text-center transition-all ${
                    complexity === "petty" 
                    ? "bg-[#80FF00] text-black font-black translate-y-0.5 shadow-none" 
                    : "bg-black text-white hover:bg-neutral-800 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]"
                  }`}
                  id="complexity-petty"
                >
                  <div className="text-xs font-black uppercase">PETTY REVENGE</div>
                  <div className="text-[9px] font-bold opacity-80 mt-0.5 hidden sm:block">Mild annoyance</div>
                </button>

                <button
                  type="button"
                  onClick={() => setComplexity("grand")}
                  className={`border-4 border-black p-2 text-center transition-all ${
                    complexity === "grand" 
                    ? "bg-[#00D1FF] text-black font-black translate-y-0.5 shadow-none" 
                    : "bg-black text-white hover:bg-neutral-800 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]"
                  }`}
                  id="complexity-grand"
                >
                  <div className="text-xs font-black uppercase">GRAND MALICE</div>
                  <div className="text-[9px] font-bold opacity-80 mt-0.5 hidden sm:block">Lasers & Lairs</div>
                </button>

                <button
                  type="button"
                  onClick={() => setComplexity("cosmic")}
                  className={`border-4 border-black p-2 text-center transition-all ${
                    complexity === "cosmic" 
                    ? "bg-[#FFD600] text-black font-black translate-y-0.5 shadow-none" 
                    : "bg-black text-white hover:bg-neutral-800 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]"
                  }`}
                  id="complexity-cosmic"
                >
                  <div className="text-xs font-black uppercase">COSMIC CHAOS</div>
                  <div className="text-[9px] font-bold opacity-80 mt-0.5 hidden sm:block">Blot out the sun</div>
                </button>
              </div>

              {/* SUBMIT DIABOLIZE ACTION */}
              <button
                type="submit"
                disabled={isDiabolizing || !inputText.trim()}
                className={`w-full py-4 border-4 border-black font-black text-lg uppercase tracking-wider transition-all flex items-center justify-center gap-2 ${
                  isDiabolizing 
                  ? "bg-neutral-700 cursor-not-allowed" 
                  : inputText.trim() 
                    ? "bg-[#80FF00] text-black hover:translate-y-1 shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] hover:shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]" 
                    : "bg-neutral-800 text-neutral-500 cursor-not-allowed"
                }`}
                id="submit-diabolize-btn"
              >
                {isDiabolizing ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>CHARGING THE DIABOLIZE-INATOR...</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-5 h-5 text-black animate-bounce" />
                    <span>DIABOLIZE CHORE INTO PLAN!</span>
                  </>
                )}
              </button>
            </form>
          </div>

          {/* ACTIVE EXPLOITS (TASK LIST) */}
          <div className="space-y-4">
            <div className="flex justify-between items-center bg-black p-3 border-4 border-black">
              <h2 className="text-xl font-black uppercase tracking-tight flex items-center gap-1.5">
                <Skull className="w-5 h-5 text-[#80FF00]" />
                The Doomsday Objectives
              </h2>
              {tasks.length > 0 && (
                <button
                  onClick={handleResetAll}
                  className="bg-[#FF005C] text-white hover:bg-black border-2 border-white px-2 py-0.5 text-xs font-black uppercase"
                  id="clear-all-btn"
                >
                  INCINERATE ALL
                </button>
              )}
            </div>

            {tasks.length === 0 ? (
              <div className="bg-neutral-900 border-4 border-dashed border-neutral-700 p-8 text-center text-neutral-400">
                <AlertTriangle className="w-12 h-12 text-[#FFD600] mx-auto mb-3 opacity-60" />
                <p className="font-bold text-sm uppercase tracking-wide">
                  No nefarious deeds listed.
                </p>
                <p className="text-xs italic mt-1 text-neutral-500">
                  Fill in a chore above and run the Diabolize-inator! Our minions are growing restless and lazy playing solitaire.
                </p>
                <div className="mt-4 flex justify-center gap-2">
                  <button
                    onClick={() => {
                      setInputText("Pay the electricity bill");
                      setComplexity("grand");
                    }}
                    className="bg-zinc-800 hover:bg-zinc-700 text-white font-black text-xs px-3 py-1.5 border border-neutral-600 uppercase"
                  >
                    Quick Add "Electric Bill"
                  </button>
                  <button
                    onClick={() => {
                      setInputText("Take out the trash");
                      setComplexity("cosmic");
                    }}
                    className="bg-zinc-800 hover:bg-zinc-700 text-white font-black text-xs px-3 py-1.5 border border-neutral-600 uppercase"
                  >
                    Quick Add "Trash Chores"
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4 max-h-[600px] overflow-y-auto pr-1">
                {tasks.map((task) => {
                  // Choose dynamic background color based on level of malice
                  let bgClass = "bg-[#80FF00] text-black"; // default petty
                  if (task.complexity === "grand") bgClass = "bg-[#FF005C] text-white";
                  if (task.complexity === "cosmic") bgClass = "bg-[#00D1FF] text-black";
                  
                  // Completed tasks get styled differently
                  const opacityClass = task.completed ? "opacity-60 grayscale-[40%]" : "";

                  return (
                    <div
                      key={task.id}
                      className={`border-4 border-black p-5 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] relative transition-all group ${bgClass} ${opacityClass}`}
                      id={`task-card-${task.id}`}
                    >
                      {/* Checkmark Status Overlay Icon / Completed Slash Line */}
                      <div className="flex items-start gap-4 justify-between">
                        <div className="flex items-start gap-3">
                          
                          {/* Checkbox of Evil */}
                          <button
                            onClick={() => handleToggleComplete(task.id)}
                            className="w-8 h-8 border-4 border-black bg-white flex items-center justify-center shrink-0 hover:bg-yellow-300 transition-colors focus:outline-none"
                            title={task.completed ? "Re-open Masterplan Chore" : "Enact plan & Complete Chore!"}
                            id={`check-btn-${task.id}`}
                          >
                            {task.completed ? (
                              <Check className="w-6 h-6 text-black stroke-[4px]" />
                            ) : (
                              <div className="w-2.5 h-2.5 bg-black rounded-full opacity-0 hover:opacity-100 transition-opacity"></div>
                            )}
                          </button>

                          <div>
                            {/* Diabolized Masterplan Header */}
                            <h3 className={`font-black text-xl md:text-2xl leading-none mb-1 uppercase tracking-tight ${task.completed ? "line-through opacity-80 decoration-black decoration-4" : ""}`}>
                              {task.rewrittenText}
                            </h3>
                            
                            {/* Original Chore Subtitle */}
                            <div className={`text-xs font-mono font-bold uppercase tracking-wider mb-2 ${task.complexity === 'grand' ? 'text-rose-100' : 'text-neutral-900/70'}`}>
                              Mundane objective: <span className="underline italic">{task.originalText}</span>
                            </div>

                            {/* Supervillain rant comment bubble */}
                            <p className={`font-semibold italic text-sm leading-snug border-l-4 border-black pl-3 py-1 ${task.complexity === 'grand' ? 'text-zinc-100/90' : 'text-zinc-900/90'}`}>
                              "{task.villainComment}"
                            </p>
                          </div>
                        </div>

                        {/* Vaporize (Delete) button */}
                        <button
                          onClick={() => handleDeleteTask(task.id)}
                          className="text-black hover:text-white bg-black/10 hover:bg-black border-2 border-black p-1.5 rounded transition-colors self-start shrink-0"
                          title="Vaporize Plan into cosmic dust"
                          id={`delete-btn-${task.id}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Complexity Indicator Stamp in footer of card */}
                      <div className="mt-3 pt-2 border-t border-black/10 flex justify-between items-center text-[10px] font-black uppercase tracking-wider">
                        <span>EST. {new Date(task.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                        <span className="bg-black text-white px-2 py-0.5 border border-black">
                          {task.complexity} MALICE
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* RIGHT COLUMN: VILLAIN'S MONOLOGUE & PANIC BUTTON (5 COLS) */}
        <section className="lg:col-span-5 space-y-6">
          
          {/* MONOLOGUE / STRATEGIC TRANSMITTER CARD */}
          <div className="bg-white border-4 border-black p-5 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] text-black relative overflow-hidden">
            
            {/* Stamp decoration */}
            <div className="absolute -bottom-4 -right-4 text-black/10 font-black text-6xl -rotate-12 select-none uppercase pointer-events-none">
              Top Secret
            </div>

            <div className="flex justify-between items-center mb-4 border-b-4 border-black pb-2">
              <h4 className="font-black text-lg md:text-xl uppercase tracking-tight flex items-center gap-1">
                <Skull className="w-5 h-5 text-[#E100FF]" />
                Monologue Satellite
              </h4>
              <span className="text-[10px] bg-[#E100FF] text-white px-2 py-0.5 font-bold uppercase tracking-widest border-2 border-black">
                Transmitting
              </span>
            </div>

            <div className="min-h-[160px] flex flex-col justify-between space-y-4">
              {isGeneratingMonologue ? (
                <div className="flex flex-col items-center justify-center py-8 space-y-3 text-neutral-500 font-mono">
                  <Loader2 className="w-8 h-8 animate-spin text-[#FF005C]" />
                  <span className="text-xs uppercase font-bold tracking-widest text-black animate-pulse">RECONSTRUCTING MALICIOUS NARRATIVE...</span>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="font-bold text-sm md:text-base leading-relaxed italic text-zinc-800 font-mono bg-amber-50 p-3 border-2 border-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] relative">
                    "{monologue.monologue}"
                    <span className="absolute -bottom-2.5 right-4 bg-[#FFD600] border border-black px-1.5 text-[8px] font-mono uppercase text-black font-bold">
                      Direct Feed
                    </span>
                  </p>

                  <div className="grid grid-cols-2 gap-2 text-xs font-mono font-bold uppercase pt-2">
                    <div className="bg-neutral-100 p-2 border-2 border-black">
                      <span className="text-neutral-500 block text-[9px] font-sans">THREAT LEVEL</span>
                      <span className="text-[#FF005C]">{monologue.threatLevel}</span>
                    </div>
                    <div className="bg-neutral-100 p-2 border-2 border-black">
                      <span className="text-neutral-500 block text-[9px] font-sans">PLAN STATE</span>
                      <span className="text-blue-600">{monologue.masterPlanPhase}</span>
                    </div>
                  </div>
                </div>
              )}

              <button
                onClick={handleManualRant}
                disabled={isGeneratingMonologue}
                className="w-full bg-[#00D1FF] hover:bg-[#80FF00] hover:text-black text-black font-black py-2.5 border-4 border-black uppercase text-xs tracking-wider transition-all shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:translate-y-0.5"
                id="generate-rant-btn"
              >
                {isGeneratingMonologue ? "Calibrating..." : "RE-ROUTE MONOLOGUE FREQUENCY"}
              </button>
            </div>
          </div>

          {/* DOOMSDAY CONTROL / GLOBAL DOMINATION BUTTON */}
          <div className="bg-[#FFD600] border-4 border-black p-4 flex flex-col justify-between shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] text-black relative">
            <div className="flex items-center justify-between mb-2">
              <h5 className="font-black text-base uppercase leading-tight flex items-center gap-1">
                <AlertTriangle className="w-5 h-5 text-red-600 animate-bounce" />
                Global Domination Button
              </h5>
              <span className="text-[9px] bg-red-600 text-white font-bold px-1.5 py-0.5 border border-black">
                HIGH VOLTAGE
              </span>
            </div>

            <div className="flex items-center gap-4 py-2">
              <div className="relative">
                <button
                  onClick={handlePanicButton}
                  className={`w-20 h-20 rounded-full border-4 border-black flex items-center justify-center transition-all focus:outline-none shrink-0 ${
                    panicActive 
                    ? "bg-amber-400 scale-90 shadow-inner" 
                    : "bg-red-600 hover:bg-red-500 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-y-0.5"
                  }`}
                  title="DO NOT PUSH!"
                  id="panic-button"
                >
                  <div className={`w-8 h-8 rounded-full bg-red-800 ${panicActive ? "animate-ping bg-amber-200" : ""}`}></div>
                </button>
                {panicActive && (
                  <div className="absolute top-0 left-0 w-20 h-20 rounded-full bg-red-500 opacity-30 animate-ping pointer-events-none"></div>
                )}
              </div>

              <div className="flex-1 space-y-1">
                <p className="text-xs font-bold leading-tight">
                  {panicActive 
                    ? "🚨 INTRUDER ALARM INITIATED! Captain Justice's pager is buzzing!" 
                    : panicCount > 0 
                      ? `Failed presses: ${panicCount}. Error 503: The super-weapon is missing standard Wi-Fi credentials.`
                      : "Status: Standby. Connection is patchy. Minions are currently using all bandwidth to stream movies."
                  }
                </p>
                <p className="text-[10px] text-zinc-700 italic">
                  *Do not press unless ready to accept full cinematic consequences.
                </p>
              </div>
            </div>
          </div>

          {/* BUDGET CONSTRAINTS CARD / FUN FACTS */}
          <div className="bg-[#2D033B] border-4 border-black p-4 text-white/90 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] text-xs font-mono space-y-2 relative bg-gradient-to-br from-[#2D033B] to-[#12001F]">
            <div className="font-bold text-[#80FF00] uppercase tracking-wider border-b border-[#80FF00]/30 pb-1 flex items-center gap-1">
              <span>●</span> LAIR INTELLIGENCE SUMMARY
            </div>
            <ul className="space-y-1 text-[11px] list-disc pl-4 text-zinc-300">
              <li>Minion Health Insurance premiums are overdue.</li>
              <li>Shark tank heater is malfunctioning; sharks are mildly chilly.</li>
              <li>Laser cannon power bill is currently estimated at $1.2M.</li>
              <li>Skeletor fan club newsletter is scheduled for Friday.</li>
            </ul>
          </div>

        </section>
      </main>

      {/* FOOTER BAR */}
      <footer className="mt-12 pt-6 border-t-4 border-black flex flex-col md:flex-row justify-between items-center gap-4 text-[#C197FF] font-black text-[10px] md:text-xs tracking-widest uppercase">
        <div>
          Created by <span className="text-[#80FF00]">Faris Izwan</span> | Lair Time Era: {new Date().toLocaleDateString(undefined, {weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'})}
        </div>
        <div className="flex flex-wrap gap-2 md:gap-4 justify-center">
          <span className="text-[#80FF00]">Masterplan Revision: Version 4.2</span>
          <span>|</span>
          <span className="text-[#FF005C]">Minion Morale: Extremely Low</span>
          <span>|</span>
          <span className="text-[#00D1FF]">Coffee reserves: Depleted</span>
        </div>
      </footer>
    </div>
  );
}

