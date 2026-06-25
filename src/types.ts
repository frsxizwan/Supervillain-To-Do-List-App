export interface Task {
  id: string;
  originalText: string;
  rewrittenText: string;
  villainComment: string;
  complexity: "petty" | "grand" | "cosmic";
  completed: boolean;
  createdAt: string;
  isGenerating?: boolean;
}

export interface MonologueData {
  monologue: string;
  threatLevel: string;
  masterPlanPhase: string;
  isLoading?: boolean;
}
