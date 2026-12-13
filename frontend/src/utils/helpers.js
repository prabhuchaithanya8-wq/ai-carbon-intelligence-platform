import api from '../services/api.js'

export const formatCo2e = (v) => `${Number(v || 0).toFixed(2)} kgCO₂e`
export const dashboardFor = (role) => (role === 'INSTITUTIONAL_USER' ? '/app/institutional' : '/app/personal')
export const avatarUrl = (path) => (path ? `${api.defaults.baseURL}${path}` : null)
