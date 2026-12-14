import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { WearablesProvider } from './context/WearablesContext';
import AppRoutes from './routes/AppRoutes';
import './styles/index.css';

export default function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <WearablesProvider>
            <AppRoutes />
          </WearablesProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
