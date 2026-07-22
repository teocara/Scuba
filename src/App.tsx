import { HashRouter, Routes, Route } from "react-router-dom";
import { Layout } from "./components/Layout";
import { Dashboard } from "./pages/Dashboard";
import { ModulesList } from "./pages/ModulesList";
import { ModuleDetail } from "./pages/ModuleDetail";
import { Skills } from "./pages/Skills";

function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/modules" element={<ModulesList />} />
          <Route path="/modules/:moduleId" element={<ModuleDetail />} />
          <Route path="/skills" element={<Skills />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}

export default App;
