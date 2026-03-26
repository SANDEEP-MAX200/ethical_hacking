import React from "react";
import { BrowserRouter as Router, Routes, Route, useLocation } from "react-router-dom";
import Scanner from "./scanner/Scanner.jsx";




function AppRoutes() {
  

  return (
  
      <Routes>
        <Route path="/" element={<Scanner />} />
      </Routes>
    
  );
}

export default function App() {
  return (
    
      <Router>
        <AppRoutes />
      </Router>
    
  );
}