import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Verify GEMINI_API_KEY exists, lazy-initialized/warned if missing
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.warn("WARNING: GEMINI_API_KEY is not defined in the environment. AI features will fail with errors until key is configured.");
  }

  const ai = new GoogleGenAI({
    apiKey: apiKey || "MOCK_KEY",
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });

  // API Routes
  app.post("/api/diabolize", async (req, res) => {
    const { taskText = "", complexity = "grand" } = req.body || {};
    try {
      if (!taskText || typeof taskText !== "string" || !taskText.trim()) {
        return res.status(400).json({ error: "No task content provided to diabolize!" });
      }

      if (!process.env.GEMINI_API_KEY) {
        // Return a funny fallback if no API key is set yet
        const mockRewrites = [
          `DIABOLICAL REWRITE: Infuse the dairy-gland secretions (milk) with carbonated malicious energy to induce Mild Stomach Grumbling upon my nemesis!`,
          `DIABOLICAL REWRITE: Commandeer the dust-vacuuming contraption to clear the lair's main atrium of carbonated atomic skin-debris! The minions shall not sneeze!`,
          `DIABOLICAL REWRITE: Dispatch electronic hyper-textual communication (email) to the Overlord Council (HR) pretending to request vacation days, thereby dismantling their scheduling algorithms!`,
        ];
        const randomFallback = mockRewrites[Math.floor(Math.random() * mockRewrites.length)];
        return res.json({
          rewrittenText: `[DEMO MODE - Configure Gemini API key for dynamic rewrites!] ${randomFallback}`,
          villainComment: "My AI-inator is currently in power-saving mode (missing API key), but my diabolical imagination remains peerless!",
        });
      }

      const prompt = `Task to rewrite: "${taskText}"
Complexity setting: ${complexity}

Rewrite this mundane, everyday task from the perspective of a dramatic, slightly incompetent, hilarious cartoon supervillain (e.g., Doofenshmirtz/Megamind/Skeletor) who desperately tries to frame absolutely everything as a vital stepping stone to world domination.

Complexity descriptions:
- "petty": Hilariously minor, annoying, and overly specific focus (e.g., getting revenge on a local barista).
- "grand": Large scale, involves giant lasers, lair upkeep, or minion management, but still fundamentally incompetent.
- "cosmic": Over the top space lasers, dimensional rifts, planetary disruption, but ruined by mundane details.

Provide the response in raw JSON format matching this schema:
{
  "rewrittenText": "The grandiose, funny diabolical rewrite of the task.",
  "villainComment": "A short, funny, self-aggrandizing or frustrated monologue snippet about why this task is crucial or complaining about the minions/budget."
}

Do not add any markdown formatting (like \`\`\`json) or wrapping. Just return pure valid JSON.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          systemInstruction: "You are a dramatic, flamboyant, slightly incompetent cartoon supervillain who writes everything in a high-strung, comic-book evil genius persona. You have a constant struggle with low budgets, lazy minions, and a highly active imagination that turns everyday chores into schemes for planetary subjugation. You respond strictly in JSON.",
          responseMimeType: "application/json",
          temperature: 1.0,
        },
      });

      const responseText = response.text || "{}";
      const data = JSON.parse(responseText.trim());
      res.json(data);
    } catch (error: any) {
      console.error("Error in /api/diabolize (using local evil fallback):", error);
      
      const fallbackTemplates = {
        petty: [
          {
            rewrittenText: `OPERATION PETTY SPITE: Sabotage the molecular alignment of "${taskText}"`,
            villainComment: "My nemesis will be thoroughly slightly inconvenienced! They'll think it's a minor manufacturing error, but it is I, the Master of Incompetent Sabotage!"
          },
          {
            rewrittenText: `THE PETULANT ENCOUNTER: Execute psychological posturing for "${taskText}"`,
            villainComment: "I shall stare at the innocent bystanders with supreme social awkwardness! Let's see them recover from THAT!"
          }
        ],
        grand: [
          {
            rewrittenText: `OPERATION LAIR HARMONY: Command the dust-gathering automated units to resolve "${taskText}"`,
            villainComment: "My standard-issue lasers and moderately lazy minions shall concentrate their power on this! Muahaha!"
          },
          {
            rewrittenText: `DOOMSDAY DIRECTIVE: Enslave the local neighborhood council to execute "${taskText}"`,
            villainComment: "They will think it is just a mundane chore, but every sweep of the broom is a step closer to global domination!"
          }
        ],
        cosmic: [
          {
            rewrittenText: `PROJECT SOLAR ECLIPSE: Harness gravitational waves to accomplish "${taskText}"`,
            villainComment: "The solar system itself shall warp around my demand! Or, if the battery in my remote is dead, I will do it manually."
          },
          {
            rewrittenText: `THE NEBULA COLLAPSE: Tear a temporal rift to complete "${taskText}"`,
            villainComment: "Who needs physical laws when you have a dramatic purple cape and a half-functional particle accelerator?!"
          }
        ]
      };

      const options = fallbackTemplates[complexity as "petty" | "grand" | "cosmic"] || fallbackTemplates.grand;
      const selected = options[Math.floor(Math.random() * options.length)];
      
      res.json({
        rewrittenText: `[Backup Lair-inator] ${selected.rewrittenText}`,
        villainComment: `${selected.villainComment} (My primary diabolical satellite is experiencing high-voltage static, so my trusty analog backup mainframe handled this!)`
      });
    }
  });

  app.post("/api/monologue", async (req, res) => {
    const { tasks = [] } = req.body || {};
    try {
      if (!Array.isArray(tasks) || tasks.length === 0) {
        return res.json({
          monologue: "The lair is quiet... TOO quiet. Perhaps my minions are actually working, or—more likely—they are asleep in the hyper-reactor core again! Add some chores to my master list so we can commence our glorious campaign!",
          threatLevel: "Snoozing Henchmen",
          masterPlanPhase: "Phase 0: Procrastination"
        });
      }

      if (!process.env.GEMINI_API_KEY) {
        return res.json({
          monologue: "BEHOLD! My glorious collection of chores is assembled! Once these tasks are complete, Captain Justice will be thoroughly confused. But alas, my communication satellite (API Key) is offline, so I must yell my plans into this empty plastic cup!",
          threatLevel: "Mildly Annoying",
          masterPlanPhase: "Phase 1: Vacuuming of Destiny"
        });
      }

      const tasksSummary = tasks
        .map((t, idx) => `${idx + 1}. [${t.completed ? "COMPLETED" : "PENDING"}] "${t.rewrittenText}" (Mundane: "${t.originalText}")`)
        .join("\n");

      const prompt = `Here is the current state of my Supervillain To-Do List of Doom:\n${tasksSummary}

Write a dramatic, theatrical, and slightly unhinged villainous speech (a monologue) summarizing the current progress of my master plan. Be sure to reference 1 or 2 specific tasks from the list (whether completed or pending) in a funny way. If all tasks are completed, celebrate my inevitable triumph (which will probably be minor). If most are pending, complain about the budget or lazy minions.

Return the response in raw JSON format matching this schema:
{
  "monologue": "The dramatic, funny supervillain speech.",
  "threatLevel": "A funny rating representing the threat, e.g., 'DEFCON 3 - Sightly Flustered' or 'Extreme Petulance'.",
  "masterPlanPhase": "A humorous phase title, e.g., 'Phase 4: The Bovine Calcium Extraction Incident'."
}

Do not add any markdown formatting (like \`\`\`json) or wrapping. Just return pure valid JSON.`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          systemInstruction: "You are a dramatic, flamboyant, slightly incompetent cartoon supervillain who writes everything in a high-strung, comic-book evil genius persona. You have a constant struggle with low budgets, lazy minions, and a highly active imagination that turns everyday chores into schemes for planetary subjugation. You respond strictly in JSON.",
          responseMimeType: "application/json",
          temperature: 0.9,
        },
      });

      const responseText = response.text || "{}";
      const data = JSON.parse(responseText.trim());
      res.json(data);
    } catch (error: any) {
      console.error("Error in /api/monologue (using local evil fallback):", error);
      
      const total = Array.isArray(tasks) ? tasks.length : 0;
      const completed = Array.isArray(tasks) ? tasks.filter((t: any) => t.completed).length : 0;
      const pending = total - completed;
      
      let monologueText = "";
      let threatLevel = "DEFCON 4 - Mildly Flustered";
      let masterPlanPhase = "Phase 2: Lair Commotion";

      if (total === 0) {
        monologueText = "The monologue satellite is picking up pure cosmic static! Fill my Doomsday Objectives with tasks before Captain Justice realizes we have no active plans at all!";
        threatLevel = "Zero Active Schemes";
        masterPlanPhase = "Phase 0: Procrastination";
      } else if (completed === total) {
        monologueText = `ALL CHORES HAVE BEEN DIABOLICALLY ENACTED! From "${tasks[0]?.originalText || "my laundry"}" to the rest of my schemes, my neighborhood subjugation is virtually complete! My primary broadcasting satellite is temporarily out of fuel, but my evil laugh is louder than ever!`;
        threatLevel = "DEFCON 1 - Supreme Conquest";
        masterPlanPhase = "Phase 10: Neighborhood Overlord";
      } else {
        monologueText = `We have successfully executed ${completed} scheme(s), with ${pending} still in progress! Though our central intelligence unit is experiencing a solar flare overload (503 High Demand), my minions are still shivering in fear! We march onward toward total household dominion!`;
        threatLevel = "DEFCON 3 - High Intensity Snickering";
        masterPlanPhase = "Phase 3: The Mid-Chore Soliloquy";
      }

      res.json({
        monologue: monologueText,
        threatLevel,
        masterPlanPhase
      });
    }
  });

  // Vite integration for dev vs prod environments
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[LAIR ONLINE] Supervillain Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
