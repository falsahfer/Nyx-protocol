import React, { createContext, useContext, useState } from 'react';

const ProModeContext = createContext({ proMode: false, setProMode: () => {} });

export const ProModeProvider = ({ children }) => {
  const [proMode, setProMode] = useState(false);
  return (
    <ProModeContext.Provider value={{ proMode, setProMode }}>
      {children}
    </ProModeContext.Provider>
  );
};

export const useProMode = () => useContext(ProModeContext);
