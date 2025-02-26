"use client";
import { createContext, useContext, useState, useEffect } from 'react';

const KeyboardContext = createContext({
  isKeyboardVisible: false,
  setKeyboardVisible: () => {},
  notifyInputFocused: () => {}
});

export function KeyboardProvider({ children }) {
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
  const [inputFocused, setInputFocused] = useState(false);
  
  useEffect(() => {
    const handleResize = () => {
      // Detect if keyboard is likely visible (window height significantly reduced)
      const isKeyboardOpen = window.innerHeight < window.outerHeight * 0.75;
      setIsKeyboardVisible(isKeyboardOpen);
      
      // Add class to body when keyboard is open
      if (isKeyboardOpen) {
        document.body.classList.add('keyboard-open');
      } else {
        document.body.classList.remove('keyboard-open');
      }
    };

    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      document.body.classList.remove('keyboard-open');
    };
  }, []);
  
  const notifyInputFocused = () => {
    setInputFocused(true);
    // Reset after a short delay
    setTimeout(() => setInputFocused(false), 500);
  };
  
  return (
    <KeyboardContext.Provider 
      value={{ 
        isKeyboardVisible, 
        setKeyboardVisible: setIsKeyboardVisible,
        inputFocused,
        notifyInputFocused
      }}
    >
      {children}
    </KeyboardContext.Provider>
  );
}

export const useKeyboard = () => useContext(KeyboardContext); 