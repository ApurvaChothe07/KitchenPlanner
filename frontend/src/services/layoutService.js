import api from './api';

export const layoutService = {
  async generateAiSuggestions(payload) {
    const res = await api.post('/ai/layout-suggestions', payload, { timeout: 30000 });
    return res.data;
  },

  async validateLayouts(payload) {
    const res = await api.post('/layouts/validate', payload);
    return res.data;
  },

  async selectLayout(projectId, payload) {
    const res = await api.post(`/projects/${projectId}/layouts/select`, payload);
    return res.data;
  },

  async getProjectLayouts(projectId) {
    const res = await api.get(`/projects/${projectId}/layouts`);
    return res.data;
  }
};
