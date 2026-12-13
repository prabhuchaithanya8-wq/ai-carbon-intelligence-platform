import AppRoutes from './routes/AppRoutes.jsx'
import Chatbot from './components/Chatbot.jsx'

export default function App() {
  return (
    <>
      <AppRoutes />
      {/* Floating project-scoped assistant — bottom right, all pages */}
      <Chatbot />
    </>
  )
}
