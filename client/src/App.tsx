import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./auth/AuthContext";
import { LoginPage } from "./pages/LoginPage";
import { MenuPage } from "./pages/MenuPage";
import { MultiplayerPage } from "./pages/MultiplayerPage";
import { SettingsPage } from "./pages/SettingsPage";
import { SinglePlayerPage } from "./pages/SinglePlayerPage";
import { VsCpuPage } from "./pages/VsCpuPage";
import { OnlineBattlePage } from "./pages/OnlineBattlePage";
import { AudioPreferencesProvider } from "./audio/AudioPreferencesContext";
import { SettingsProvider } from "./settings/SettingsContext";

export function App() {
  return (
    <AuthProvider>
      <SettingsProvider>
        <AudioPreferencesProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/" element={<MenuPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/play/solo" element={<SinglePlayerPage />} />
              <Route path="/play/multi" element={<MultiplayerPage />} />
              <Route path="/play/cpu" element={<VsCpuPage />} />
              <Route path="/play/online" element={<OnlineBattlePage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AudioPreferencesProvider>
      </SettingsProvider>
    </AuthProvider>
  );
}
