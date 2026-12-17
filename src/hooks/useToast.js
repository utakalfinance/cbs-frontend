import { useContext } from "react";
import { ToastContext } from "../context/toastContextStore";

export const useToast = () => {
  const context = useContext(ToastContext);

  if (!context) {
    throw new Error("useToast must be used inside ToastProvider");
  }

  return context;
};
