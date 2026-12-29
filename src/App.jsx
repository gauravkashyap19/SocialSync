import { HashRouter, useLocation } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext.jsx'
import { useAuth } from './hooks/useAuth.js'
import AuthPage from './components/AuthPage.jsx'
import Workspace from './components/Workspace.jsx'
import './App.css'

function AppRoutes() {
  const { user, loading } = useAuth()
  const location = useLocation()
  const tokenFlow = ['/verify-email', '/reset-password'].includes(location.pathname)
  if (loading && !tokenFlow) return <div className="app-loading"><span className="brand-mark"><span className="brand-glyph">S</span></span><p>Getting your space ready…</p></div>
  if (tokenFlow || !user) return <AuthPage />
  return <Workspace key={user.id} />
}

function App() { return <HashRouter><AuthProvider><AppRoutes /></AuthProvider></HashRouter> }
export default App
