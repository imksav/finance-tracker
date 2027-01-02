"use client";
import { createContext, useContext, useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";

const CurrencyContext = createContext();

export function CurrencyProvider({ children }) {
  const [currency, setCurrency] = useState("£"); // Default

  useEffect(() => {
    let active = true;
    const fetchCurrency = async userId => {
      const { data } = await supabase
        .from("profiles")
        .select("currency")
        .eq("id", userId)
        .maybeSingle();

      if (active && data?.currency) setCurrency(data.currency);
    };

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (!session) setCurrency("£");
      else if (event === "INITIAL_SESSION" || event === "SIGNED_IN") {
        setTimeout(() => { if (active) fetchCurrency(session.user.id); }, 0);
      }
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const updateCurrency = (newSymbol) => {
    setCurrency(newSymbol); // Update locally immediately
  };

  return (
    <CurrencyContext.Provider value={{ currency, updateCurrency }}>
      {children}
    </CurrencyContext.Provider>
  );
}

// Custom hook to use it easily in other files
export function useCurrency() {
  return useContext(CurrencyContext);
}
