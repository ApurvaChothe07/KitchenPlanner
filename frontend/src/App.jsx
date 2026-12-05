import React, { useState, useEffect } from 'react';
import { AuthModal } from './components/auth/AuthModal';
import { ProjectDashboard } from './components/dashboard/ProjectDashboard';
import { KitchenEditor } from './components/editor/KitchenEditor';
import { AiLayoutAssistant } from './components/ai/AiLayoutAssistant';
import { authService } from './services/authService';
import api from './services/api';

export function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(authService.isAuthenticated());
  const [activeProject, setActiveProject] = useState(null);
  const [activeDesign, setActiveDesign] = useState(null);
  const [aiAssistantProject, setAiAssistantProject] = useState(null);

  useEffect(() => {
    // Pre-warm backend container immediately on app mount (reduces cold-start wait)
    api.get('/health', { timeout: 65000 }).catch(() => {});

    const handleAuthChange = () => {
      const auth = authService.isAuthenticated();
      setIsAuthenticated(auth);
      if (!auth) {
        setActiveProject(null);
        setActiveDesign(null);
        setAiAssistantProject(null);
      }
    };

    setIsAuthenticated(authService.isAuthenticated());
    window.addEventListener('kc_auth_change', handleAuthChange);
    return () => window.removeEventListener('kc_auth_change', handleAuthChange);
  }, []);

  const handleAuthSuccess = () => {
    setIsAuthenticated(true);
  };

  const handleOpenEditor = (project, design) => {
    setAiAssistantProject(null);
    setActiveProject(project);
    setActiveDesign(design);
  };

  const handleBackToProjects = () => {
    setActiveProject(null);
    setActiveDesign(null);
    setAiAssistantProject(null);
  };

  if (!isAuthenticated) {
    return <AuthModal onSuccess={handleAuthSuccess} />;
  }

  if (aiAssistantProject) {
    return (
      <AiLayoutAssistant
        project={aiAssistantProject}
        activeDesign={activeDesign}
        onBack={() => setAiAssistantProject(null)}
        onLayoutSelected={(design) => {
          setActiveProject(aiAssistantProject);
          setActiveDesign(design);
          setAiAssistantProject(null);
        }}
      />
    );
  }

  if (activeProject && activeDesign) {
    return (
      <KitchenEditor
        project={activeProject}
        initialDesign={activeDesign}
        onBackToProjects={handleBackToProjects}
        onOpenAiAssistant={() => setAiAssistantProject(activeProject)}
      />
    );
  }

  return (
    <ProjectDashboard
      onOpenEditor={handleOpenEditor}
      onOpenAiAssistant={(project) => {
        setActiveDesign(null);
        setAiAssistantProject(project);
      }}
    />
  );
}

export default App;
