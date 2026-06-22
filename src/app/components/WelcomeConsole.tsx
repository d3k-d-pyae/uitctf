"use client";
import { useEffect } from "react";

export default function WelcomeConsole() {
  useEffect(() => {
    console.log(
      "%cWelcome to UITCTF!",
      "font-size:24px; font-weight:bold; color:#077c8a;"
    );
    console.log(
      "%cpart 2: just_th3_b3g1nn1ng",
      "font-size:14px; color:#4ff;"
    );
  }, []);
  return null;
}
