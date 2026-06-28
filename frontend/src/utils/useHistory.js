import { useState, useCallback } from "react";

export default function useHistory(initialState) {
  const [history, setHistory] = useState([initialState]);
  const [index, setIndex] = useState(0);
  const [current, setCurrent] = useState(initialState);

  const addHistoryState = useCallback((newState) => {
    setHistory((prev) => {
      const copy = prev.slice(0, index + 1);
      return [...copy, newState];
    });
    setIndex((prev) => prev + 1);
    setCurrent(newState);
  }, [index]);

  const updatePixelData = useCallback((newState) => {
    setCurrent(newState);
  }, []);

  const resetHistory = useCallback((newState) => {
    setHistory([newState]);
    setIndex(0);
    setCurrent(newState);
  }, []);

  const undo = useCallback(() => {
    if (index > 0) {
      const newIndex = index - 1;
      setIndex(newIndex);
      setCurrent(history[newIndex]);
    }
  }, [index, history]);

  const redo = useCallback(() => {
    if (index < history.length - 1) {
      const newIndex = index + 1;
      setIndex(newIndex);
      setCurrent(history[newIndex]);
    }
  }, [index, history]);

  const canUndo = index > 0;
  const canRedo = index < history.length - 1;

  return [
    current, 
    addHistoryState, 
    updatePixelData, 
    undo, 
    redo, 
    canUndo, 
    canRedo,
    resetHistory
  ];
}